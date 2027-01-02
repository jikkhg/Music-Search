import json
import hashlib
import os
import re
import secrets
import smtplib
import socket
import sqlite3
import sys
import time
from contextlib import closing
from email.message import EmailMessage
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from flask import Flask, jsonify, redirect, request, send_from_directory, session
from werkzeug.security import check_password_hash, generate_password_hash
from ytmusicapi import YTMusic

# ไม่เปิดทั้งโฟลเดอร์เป็นไฟล์สาธารณะ ไม่งั้นคนอื่นดาวน์โหลดฐานข้อมูลสมาชิกได้
app = Flask(__name__, static_folder=None)
BASE = Path(__file__).resolve().parent
DATA_DIR = Path(os.getenv("MUSIC_SEARCH_DATA_DIR", "/tmp/music-search-data" if os.getenv("VERCEL") else str(BASE)))
DATA_DIR.mkdir(parents=True, exist_ok=True)
KEY_FILE = DATA_DIR / "secret.key"
if not KEY_FILE.exists():
    KEY_FILE.write_text(secrets.token_hex(32))
app.secret_key = KEY_FILE.read_text().strip()
app.config.update(SESSION_COOKIE_SAMESITE="Lax", MAX_CONTENT_LENGTH=2 * 1024 * 1024)
DB = DATA_DIR / "users.db"
VERIFICATION_LOG = DATA_DIR / "verification.log"


@app.after_request
def allow_browser_api_fallback(response):
    # ให้หน้าตู้เพลงบนโทรศัพท์ใช้ API ค้นหาสำรองได้ เมื่อ YouTube Music
    # ถูกบล็อกเฉพาะโปรแกรม Python ในเครื่องเจ้าภาพ
    if request.path.startswith("/api/") and request.headers.get("Origin"):
        response.headers["Access-Control-Allow-Origin"] = request.headers["Origin"]
        response.headers["Vary"] = "Origin"
    return response


def query_db(sql, args=()):
    with closing(sqlite3.connect(DB)) as con, con:
        return con.execute(sql, args).fetchone()


def init_users_db():
    with closing(sqlite3.connect(DB)) as con, con:
        con.execute("CREATE TABLE IF NOT EXISTS users (name TEXT PRIMARY KEY, password TEXT NOT NULL, library TEXT NOT NULL DEFAULT '{}')")
        columns = {row[1] for row in con.execute("PRAGMA table_info(users)")}
        additions = {
            "email": "TEXT",
            "email_verified": "INTEGER NOT NULL DEFAULT 0",
            "verify_token": "TEXT",
            "verify_expires": "INTEGER",
        }
        for column, definition in additions.items():
            if column not in columns:
                con.execute(f"ALTER TABLE users ADD COLUMN {column} {definition}")
        con.execute("CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users(email) WHERE email IS NOT NULL AND email <> ''")


init_users_db()


def token_digest(token):
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def valid_email(email):
    return bool(re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]{2,}", email))


def send_verification_email(email, verification_url):
    """ส่งอีเมลถ้าตั้งค่า SMTP แล้ว; ถ้ายังไม่ตั้งค่าให้บันทึกลิงก์ไว้สำหรับโหมดทดสอบ"""
    smtp_host = os.getenv("SMTP_HOST", "").strip()
    smtp_user = os.getenv("SMTP_USER", "").strip()
    smtp_password = os.getenv("SMTP_PASSWORD", "")
    smtp_from = os.getenv("SMTP_FROM", smtp_user).strip()
    try:
        smtp_port = int(os.getenv("SMTP_PORT", "465"))
    except ValueError:
        smtp_port = 465

    if smtp_host and smtp_user and smtp_password and smtp_from:
        message = EmailMessage()
        message["Subject"] = "ยืนยันอีเมลสำหรับ Music Search"
        message["From"] = smtp_from
        message["To"] = email
        message.set_content(f"กดลิงก์นี้เพื่อยืนยันอีเมลของคุณ:\n\n{verification_url}\n\nลิงก์นี้ใช้ได้ภายใน 24 ชั่วโมง")
        try:
            if smtp_port == 465:
                with smtplib.SMTP_SSL(smtp_host, smtp_port, timeout=15) as server:
                    server.login(smtp_user, smtp_password)
                    server.send_message(message)
            else:
                with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
                    server.starttls()
                    server.login(smtp_user, smtp_password)
                    server.send_message(message)
            return True
        except Exception as error:
            print(f"ส่งอีเมลยืนยันไม่สำเร็จ: {error}")

    with VERIFICATION_LOG.open("a", encoding="utf-8") as log:
        log.write(f"{time.strftime('%Y-%m-%d %H:%M:%S')} | {email} | {verification_url}\n")
    return False


@app.get("/api/cover")
def cover():
    from urllib.parse import urlparse

    def allowed(link):
        parts = urlparse(link)
        return parts.scheme == "https" and (parts.hostname or "").endswith(
            (".ytimg.com", ".googleusercontent.com", ".ggpht.com"))

    url = request.args.get("url", "")
    if not allowed(url):
        return "", 400
    try:
        with urlopen(url, timeout=10) as r:
            kind = r.headers.get_content_type()
            if not allowed(r.geturl()) or not kind.startswith("image/"):
                return "", 400
            return app.response_class(r.read(5_000_000), mimetype=kind)
    except OSError:
        return "", 502


@app.get("/<any('favicon.ico', 'style.css', 'app.js', 'features.js', 'bg.jpg', 'library.css', 'library.js', 'motion.css', 'motion.js', 'phone.css', 'lyrics-full.css', 'lyrics-full.js', 'tabbar.css', 'tabbar.js', 'ios.css', 'real.css', 'reference.css', 'real.js', 'clip.js', 'ui2.css', 'ui2.js', 'duet.css', 'duet.js', 'glow.js', 'apple.js', 'qq.js', 'wait.js'):name>")
def asset(name):
    return send_from_directory(BASE, name)


yt = YTMusic()
LYRICA_URL = os.getenv("LYRICA_URL", "http://127.0.0.1:9999").rstrip("/")


def high_res_thumbnail(url):
    return re.sub(r"=w\d+-h\d+[^&]*", "=w1200-h1200-l90-rj", url or "")


def to_song(item):
    album = item.get("album")
    artists = item.get("artists") or []
    if not isinstance(artists, list):
        artists = []
    return {
        "artistId": (artists[0].get("id") or artists[0].get("browseId")) if artists else None,
        "videoId": item.get("videoId"),
        "title": item.get("title") or "ไม่ทราบชื่อ",
        "artist": ", ".join(a.get("name", "") for a in item.get("artists") or []),
        "album": album if isinstance(album, str) else (album or {}).get("name", ""),
        "duration": item.get("duration") or "",
        "thumbnail": high_res_thumbnail((item.get("thumbnails") or [{}])[-1].get("url", "")),
    }


@app.get("/api/charts")
def charts():
    try:
        chart = yt.get_charts("TH")
        videos = chart.get("videos", []) if isinstance(chart, dict) else []
        if isinstance(videos, list) and videos and videos[0].get("videoId"):
            return jsonify({"songs": [to_song(t) for t in videos[:20] if t.get("videoId")], "source": "charts"})
        playlist_id = videos[0].get("playlistId") if isinstance(videos, list) and videos else None
        playlist_id = playlist_id or (videos.get("playlist") if isinstance(videos, dict) else None)
        if playlist_id:
            tracks = yt.get_playlist(playlist_id, limit=20).get("tracks", [])
            return jsonify({"songs": [to_song(t) for t in tracks[:20] if t.get("videoId")], "source": "charts"})
        raise RuntimeError("ไม่พบรายการเพลงในชาร์ต")
    except Exception:
        try:
            items = yt.search("เพลงฮิตไทย", filter="songs", limit=20)
            songs = [to_song(item) for item in items if item.get("videoId")]
            if songs:
                return jsonify({"songs": songs, "source": "search-fallback"})
        except Exception:
            pass
        return jsonify({"songs": [], "source": "offline", "warning": "YouTube Music ไม่ตอบสนองชั่วคราว"})


@app.get("/")
def home():
    return send_from_directory(BASE, "index.html")


@app.get("/api/search")
def search():
    query = request.args.get("q", "").strip()
    if not query:
        return jsonify({"error": "กรุณาระบุคำค้นหา"}), 400
    try:
        items = yt.search(query, filter="songs", limit=12)
        songs = [to_song(item) for item in items if item.get("videoId")]
        return jsonify({"query": query, "songs": songs})
    except Exception as error:
        return jsonify({"error": f"ค้นหาไม่สำเร็จ: {error}"}), 502


@app.get("/api/mv")
def music_video():
    query = request.args.get("q", "").strip()
    title = request.args.get("title", "").strip().lower()
    if not query:
        return jsonify({"error": "กรุณาระบุคำค้นหา"}), 400
    try:
        items = [item for item in yt.search(query, filter="videos", limit=8) if item.get("videoId")]
    except Exception as error:
        return jsonify({"error": f"ค้นหา MV ไม่สำเร็จ: {error}"}), 502
    match = next((item for item in items if title and title in str(item.get("title", "")).lower()), None)
    return jsonify({"videoId": match["videoId"] if match else None})


@app.get("/api/suggest")
def suggest():
    query = request.args.get("q", "").strip()
    if not query:
        return jsonify({"suggestions": []})
    try:
        return jsonify({"suggestions": yt.get_search_suggestions(query)[:8]})
    except Exception:
        return jsonify({"suggestions": []}), 502


@app.get("/api/lyrics")
def lyrics():
    """Proxy lyrics requests to a local Lyrica instance so the browser uses one origin."""
    artist = request.args.get("artist", "").strip()
    song = request.args.get("song", "").strip()
    if not artist or not song:
        return jsonify({"error": "ต้องมีชื่อศิลปินและชื่อเพลง"}), 400
    params = {"artist": artist, "song": song, "timestamps": "true"}
    for key in ("word", "syllabus", "translate", "romanize", "language"):
        if request.args.get(key):
            params[key] = request.args[key]
    url = f"{LYRICA_URL}/lyrics/?{urlencode(params)}"
    try:
        response = urlopen(Request(url, headers={"Accept": "application/json"}), timeout=60)
        payload = json.loads(response.read().decode("utf-8"))
        return jsonify(payload)
    except Exception as error:
        return jsonify({"error": f"เรียก Lyrica ไม่สำเร็จ: {error}", "hint": "เปิด Lyrica ด้วย python lyrica/run.py ก่อน"}), 502


def thumb(item):
    return high_res_thumbnail((item.get("thumbnails") or [{}])[-1].get("url", ""))


@app.get("/api/artist")
def artist():
    artist_id = request.args.get("id", "").strip()
    name = request.args.get("name", "").strip()
    try:
        if not artist_id:
            found = yt.search(name, filter="artists", limit=1)
            if not found:
                songs = yt.search(name, filter="songs", limit=12)
                first = next((item for item in songs if item.get("artists")), None)
                if first:
                    artist_data = first["artists"][0]
                    artist_id = artist_data.get("id") or artist_data.get("browseId")
                    name = artist_data.get("name") or name
            else:
                artist_id = found[0].get("browseId") or found[0].get("id")
        data = yt.get_artist(artist_id) if artist_id else None

        if not data:
            songs = yt.search(name, filter="songs", limit=12)
            songs = [to_song(item) for item in songs if item.get("videoId")]
            if not songs:
                return jsonify({"error": "ไม่พบศิลปิน"}), 404
            return jsonify({
                "name": name or songs[0].get("artist") or "ไม่ทราบศิลปิน",
                "description": "",
                "subscribers": "",
                "thumbnail": songs[0].get("thumbnail", ""),
                "songs": songs,
                "albums": [],
                "singles": [],
                "videos": [],
                "related": [],
            })

        def results_of(key):
            value = data.get(key) or {}
            if isinstance(value, dict):
                return value.get("results") or []
            return value if isinstance(value, list) else []

        def releases(key):
            return [{"id": a["browseId"], "title": a.get("title", ""), "year": a.get("year", ""), "thumbnail": thumb(a)}
                    for a in results_of(key) if a.get("browseId")]

        artist_name = data.get("name") or name
        return jsonify({
            "name": artist_name,
            "description": data.get("description") or "",
            "subscribers": data.get("subscribers") or "",
            "views": data.get("views") or "",
            "listeners": data.get("monthlyListeners") or "",
            "thumbnail": thumb(data),
            "songs": [to_song(t) for t in results_of("songs") if t.get("videoId")],
            "albums": releases("albums"),
            "singles": releases("singles"),
            "videos": [to_song({**t, "artists": t.get("artists") or [{"name": artist_name, "id": artist_id}]})
                       for t in results_of("videos") if t.get("videoId")],
            "related": [{"id": r["browseId"], "name": r.get("title", ""), "thumbnail": thumb(r)}
                        for r in results_of("related") if r.get("browseId")],
        })
    except Exception as error:
        return jsonify({"error": f"โหลดโปรไฟล์ไม่สำเร็จ: {error}"}), 502


@app.get("/api/album")
def album():
    try:
        data = yt.get_album(request.args.get("id", ""))
        songs = [to_song({**t, "thumbnails": t.get("thumbnails") or data.get("thumbnails")})
                 for t in data.get("tracks", []) if t.get("videoId")]
        return jsonify({"title": data.get("title", ""), "songs": songs})
    except Exception as error:
        return jsonify({"error": f"โหลดอัลบั้มไม่สำเร็จ: {error}"}), 502


@app.get("/api/playlist")
def import_playlist():
    """นำเข้าเพลย์ลิสต์ YouTube / YouTube Music แบบสาธารณะหรือไม่แสดงในรายการ"""
    match = re.search(r"[?&]list=([\w-]+)", request.args.get("url", ""))
    if not match:
        return jsonify({"error": "ลิงก์ต้องมี list=..."}), 400
    try:
        data = yt.get_playlist(match[1], limit=100)
        songs = [to_song(t) for t in data.get("tracks", []) if t.get("videoId")]
        return jsonify({"name": data.get("title") or "เพลย์ลิสต์จาก YouTube", "songs": songs})
    except Exception as error:
        return jsonify({"error": f"นำเข้าไม่สำเร็จ: {error}"}), 502


# ---------- ตู้เพลงปาร์ตี้แบบห้อง (เก็บในหน่วยความจำของเซิร์ฟเวอร์) ----------
party_rooms = {}
ROOM_TTL = 6 * 60 * 60


def clean_room_code(value):
    code = re.sub(r"[^A-Z0-9]", "", str(value or "").upper())
    return code if re.fullmatch(r"[A-Z0-9]{6}", code) else ""


def prune_party_rooms():
    cutoff = time.time() - ROOM_TTL
    for code, room in list(party_rooms.items()):
        if room["created"] < cutoff:
            party_rooms.pop(code, None)


def party_view(room):
    rows = sorted(list(room["songs"].values()), key=lambda r: -len(r["voters"]))
    return [{**r["song"], "votes": len(r["voters"])} for r in rows]


def party_public_url(code):
    origin = os.getenv("MUSIC_SEARCH_PUBLIC_URL", "https://music-search-roan.vercel.app").rstrip("/")
    return f"{origin}/party?room={code}"


@app.post("/api/party/room")
def party_room_create():
    prune_party_rooms()
    for _ in range(20):
        code = "".join(secrets.choice("ABCDEFGHJKLMNPQRSTUVWXYZ23456789") for _ in range(6))
        if code not in party_rooms:
            break
    else:
        return jsonify({"error": "สร้างห้องไม่สำเร็จ ลองใหม่อีกครั้ง"}), 503
    host_token = secrets.token_urlsafe(24)
    party_rooms[code] = {"host": host_token, "created": time.time(), "songs": {}, "found": {}}
    return jsonify({"code": code, "hostToken": host_token, "url": party_public_url(code)})


@app.get("/api/party")
def party_get():
    prune_party_rooms()
    code = clean_room_code(request.args.get("room"))
    room = party_rooms.get(code)
    if not room:
        return jsonify({"error": "ไม่พบห้องนี้ หรือห้องหมดอายุแล้ว"}), 404
    return jsonify({"code": code, "songs": party_view(room), "url": party_public_url(code)})


@app.get("/api/party/search")
def party_search():
    code = clean_room_code(request.args.get("room"))
    room = party_rooms.get(code) if code else None
    try:
        items = yt.search(request.args.get("q", "")[:80], filter="songs", limit=8)
    except Exception:
        return jsonify({"songs": []}), 502
    songs = [to_song(i) for i in items if i.get("videoId")]
    if room:
        room["found"].update({x["videoId"]: x for x in songs})
    return jsonify({"songs": songs})


@app.post("/api/party")
def party_add():
    data = request.get_json(silent=True) or {}
    code = clean_room_code(data.get("room"))
    room = party_rooms.get(code)
    video, guest = str(data.get("id", "")), str(data.get("guest", ""))[:40]
    candidate = data.get("song") if isinstance(data.get("song"), dict) else None
    if not room:
        return jsonify({"error": "ไม่พบห้องนี้ หรือห้องหมดอายุแล้ว"}), 404
    if not re.fullmatch(r"[A-Za-z0-9_-]{6,32}", video):
        return jsonify({"error": "รหัสเพลงไม่ถูกต้อง"}), 400
    if video not in room["songs"]:
        if video not in room["found"] and candidate and candidate.get("videoId") == video:
            room["found"][video] = {
                "videoId": video,
                "title": str(candidate.get("title") or "ไม่ทราบชื่อเพลง")[:180],
                "artist": str(candidate.get("artist") or "ไม่ทราบศิลปิน")[:180],
                "album": str(candidate.get("album") or "")[:180],
                "duration": str(candidate.get("duration") or "")[:20],
                "thumbnail": str(candidate.get("thumbnail") or "")[:1000],
            }
        if video not in room["found"] or len(room["songs"]) >= 50:
            return jsonify({"error": "เพิ่มเพลงไม่ได้ (คิวอาจเต็ม)"}), 400
        room["songs"][video] = {"song": room["found"][video], "voters": set()}
    room["songs"][video]["voters"].add(guest or "guest")
    return jsonify({"songs": party_view(room)})


@app.post("/api/party/next")
def party_next():
    data = request.get_json(silent=True) or {}
    code = clean_room_code(data.get("room"))
    room = party_rooms.get(code)
    if not room or not secrets.compare_digest(str(data.get("hostToken", "")), room["host"]):
        return jsonify({"error": "รหัสเจ้าภาพไม่ถูกต้อง"}), 403
    rows = party_view(room)
    if rows:
        room["songs"].pop(rows[0]["videoId"], None)
    return jsonify({"song": rows[0] if rows else None})


PARTY_PAGE = """<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#f7f7fb"><title>ตู้เพลงปาร์ตี้</title>
<style>
:root{color-scheme:light;--ink:#1d1d1f;--muted:#86868b;--line:#e5e5ea;--pink:#ff375f;--glass:#fffffff0}
*{box-sizing:border-box}body{margin:0;min-height:100dvh;color:var(--ink);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans Thai",sans-serif;background:radial-gradient(80vw 60vh at 100% 0,#ffd6e080,transparent 65%),radial-gradient(70vw 60vh at 0 35%,#d8d6ff90,transparent 68%),#f7f7fb}
.app{width:min(calc(100% - 24px),560px);margin:auto;padding:18px 0 38px}.glass{margin-top:14px;padding:16px;border:1px solid #ffffff;border-radius:28px;background:var(--glass);box-shadow:0 16px 45px #1d1d1f12,inset 0 1px #fff;backdrop-filter:blur(28px) saturate(150%);-webkit-backdrop-filter:blur(28px) saturate(150%)}
.hero{padding:24px 20px;border-radius:32px;color:#fff;background:linear-gradient(135deg,#ff375f,#8e5cff 58%,#2f80ed);box-shadow:0 20px 50px #6e49d544}.eyebrow{font-size:.72rem;font-weight:700;letter-spacing:.14em;opacity:.75}.hero h1{margin:5px 0 4px;font-size:clamp(1.8rem,8vw,2.5rem);letter-spacing:-.05em}.hero p{margin:0;opacity:.86}.section-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}.section-head h2{margin:0;font-size:1.15rem}.sound{border:0;border-radius:999px;padding:8px 12px;background:#f2f2f7;color:var(--pink);font:inherit;font-size:.78rem;font-weight:700}.search{display:flex;gap:8px}.search input{width:100%;min-width:0;padding:13px 15px;border:0;border-radius:17px;background:#f2f2f7;color:inherit;font:inherit;outline:0}.search input:focus{box-shadow:0 0 0 3px #ff375f25}.search button{padding:0 17px;border:0;border-radius:17px;background:var(--pink);color:#fff;font:inherit;font-weight:700}.list{display:grid;gap:8px;margin-top:12px}.song{display:flex;align-items:center;gap:11px;min-width:0;padding:9px;border:1px solid #ffffff;border-radius:20px;background:#ffffffb8;box-shadow:0 5px 16px #1d1d1f0b}.song img{width:54px;height:54px;flex:none;border-radius:13px;object-fit:cover;background:#e5e5ea}.copy{min-width:0;flex:1}.copy b,.copy small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.copy b{font-size:.92rem}.copy small{margin-top:2px;color:var(--muted);font-size:.76rem}.vote{flex:none;padding:9px 11px;border:0;border-radius:999px;background:#ffe1e8;color:var(--pink);font:inherit;font-size:.75rem;font-weight:700}.empty{padding:18px;text-align:center;color:var(--muted);font-size:.9rem}.hint{margin:10px 2px 0;color:var(--muted);font-size:.78rem;line-height:1.5}@media(max-width:430px){.app{width:calc(100% - 16px);padding-top:10px}.glass{padding:13px;border-radius:24px}.hero{padding:20px 17px}.search button{padding:0 13px}.song img{width:48px;height:48px}.vote{padding-inline:9px}}
</style></head><body><main class="app"><section class="hero"><div class="eyebrow">PARTY JUKEBOX</div><h1>ตู้เพลงปาร์ตี้</h1><p id="roomLabel">สร้างห้องหรือใส่รหัสเพื่อเริ่ม</p></section><section class="glass" id="join"><div class="section-head"><h2>เข้าห้องปาร์ตี้</h2></div><form class="search" id="joinForm"><input id="room" type="text" inputmode="text" maxlength="6" placeholder="รหัส 6 หลัก" autocomplete="off"><button>เข้าห้อง</button></form><p class="hint">ให้เจ้าภาพส่งรหัสหรือ QR Code มาให้</p></section><section class="glass" id="searchSection"><div class="section-head"><h2>ค้นหาเพลง</h2><button type="button" id="sound" class="sound">🔔 เสียงเปิด</button></div><form class="search"><input id="query" type="search" placeholder="ชื่อเพลงหรือศิลปิน" autocomplete="off" required><button>ค้นหา</button></form><div id="found" class="list"></div><p class="hint">แตะ “ขอเพลง” เพื่อเพิ่มเข้าคิว หรือแตะซ้ำเพื่อโหวตเพลงที่มีอยู่แล้ว</p></section><section class="glass" id="queueSection"><div class="section-head"><h2>คิวปาร์ตี้</h2><span id="status" class="hint" style="margin:0">กำลังเชื่อมต่อ…</span></div><div id="queue" class="list"></div></section><section class="glass" id="playerSection" hidden><div class="section-head"><h2>เสียงเพลงที่เจ้าภาพเลือก</h2><button type="button" id="musicSound" class="sound">▶ เปิดเสียงเพลง</button></div><p id="nowPlaying" class="hint" style="margin-top:0">รอเจ้าภาพเลือกเพลง</p><iframe id="remotePlayer" title="เสียงเพลงที่กำลังเล่น" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen style="position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;border:0" aria-hidden="true"></iframe><p class="hint">เล่นพร้อมกันแบบเสียงอย่างเดียว · ต้องกดเปิดเสียงครั้งแรก</p></section></main>
<script src="https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js"></script><script>
let guest;try{guest=localStorage.guest||String(Math.random());localStorage.guest=guest}catch{guest=String(Math.random())}
let room=new URLSearchParams(location.search).get('room')?.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6)||'';
let soundOn=true,musicOn=false,lastSignature='',firstPoll=true,audio,remoteSong=null,remotePosition=0,remoteVideoId='',remoteCurrentTime=null,remoteProbe=0;
try{soundOn=localStorage.getItem('party-sound')!=='off';musicOn=localStorage.getItem('party-music')==='on'}catch{}
const $=q=>document.querySelector(q), remoteSearch='https://music-search-roan.vercel.app/api/search?q=', placeholder='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#e5e5ea"/><path d="M35 57V25l26-5v32" fill="none" stroke="#86868b" stroke-width="5"/><circle cx="27" cy="58" r="7" fill="#86868b"/><circle cx="53" cy="53" r="7" fill="#86868b"/></svg>');
const join=$('#join'), searchSection=$('#searchSection'), queueSection=$('#queueSection'), roomInput=$('#room'), roomLabel=$('#roomLabel'), playerSection=$('#playerSection'), remotePlayer=$('#remotePlayer'), nowPlaying=$('#nowPlaying'), musicSound=$('#musicSound');
function unlock(){try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume()}catch{}}
function ping(){if(!soundOn)return;try{unlock();const now=audio.currentTime,g=audio.createGain(),o=audio.createOscillator();o.type='sine';o.frequency.setValueAtTime(660,now);o.frequency.setValueAtTime(880,now+.09);g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(.12,now+.02);g.gain.exponentialRampToValueAtTime(.0001,now+.24);o.connect(g).connect(audio.destination);o.start(now);o.stop(now+.25)}catch{}}
function updateMusicButton(){musicSound.textContent=musicOn?'🔊 ปิดเสียงเพลง':'▶ เปิดเสียงเพลง'}
function remoteCommand(func,args=[]){try{remotePlayer.contentWindow?.postMessage(JSON.stringify({event:'command',func,args}),'*')}catch{}}
window.addEventListener('message',event=>{if(event.source!==remotePlayer.contentWindow)return;try{const data=typeof event.data==='string'?JSON.parse(event.data):event.data;if(data?.event==='infoDelivery'&&Number.isFinite(Number(data.info?.currentTime)))remoteCurrentTime=Number(data.info.currentTime)}catch{}});
function messagePosition(message){return Math.max(0,Number(message?.position)||0)+(message?.playing?Math.max(0,(Date.now()-Number(message.sentAt||Date.now()))/1000):0)}
function playRemote(song,position=0,shouldPlay=true){if(!song?.videoId)return;remoteSong=song;remotePosition=Math.max(0,Number(position)||0);playerSection.hidden=false;nowPlaying.textContent=`${song.title||'ไม่ทราบชื่อเพลง'} · ${song.artist||''}`;if(!musicOn)return;const id=String(song.videoId);if(remoteVideoId===id&&remotePlayer.src&&!remotePlayer.src.endsWith('about:blank')){remoteCommand('seekTo',[remotePosition,true]);if(shouldPlay)remoteCommand('playVideo');return}remoteVideoId=id;remotePlayer.onload=()=>{setTimeout(()=>{remoteCommand('seekTo',[remotePosition,true]);if(shouldPlay)remoteCommand('playVideo');else remoteCommand('pauseVideo')},400)};remotePlayer.src=`https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=1&playsinline=1&controls=0&disablekb=1&fs=0&rel=0&modestbranding=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`}
function syncRemote(message){if(!message?.song?.videoId)return;const position=messagePosition(message);if(!remoteSong||String(remoteSong.videoId)!==String(message.song.videoId)){playRemote(message.song,position,message.playing!==false);return}remotePosition=position;if(!musicOn)return;const ticket=++remoteProbe;remoteCurrentTime=null;remoteCommand('getCurrentTime');setTimeout(()=>{if(ticket!==remoteProbe)return;const current=Number(remoteCurrentTime);if(Number.isFinite(current)&&Math.abs(current-remotePosition)>1.1)remoteCommand('seekTo',[remotePosition,true]);if(message.playing===false)remoteCommand('pauseVideo');else remoteCommand('playVideo')},180)}
musicSound.onclick=()=>{unlock();musicOn=!musicOn;try{localStorage.setItem('party-music',musicOn?'on':'off')}catch{};updateMusicButton();if(musicOn&&remoteSong)playRemote(remoteSong,remotePosition,true);else{remotePlayer.src='about:blank';remoteVideoId=''}};updateMusicButton();
let guestPeer,connection,connectionOpen=false,connecting=false,reconnectTimer=0,pendingRequest=null;
function cleanSong(s){const song={...s};delete song.__remote;return song}
function sendPending(){const item=pendingRequest;if(!item||!connectionOpen||!connection?.open)return;pendingRequest=null;try{connection.send({type:'request',guest,song:item.song});item.button.textContent='ส่งแล้ว';setTimeout(()=>item.button.textContent=item.label(),800)}catch{pendingRequest=item;connectionOpen=false;scheduleReconnect()}}
function row(s,action,label){const item=document.createElement('article');item.className='song';const img=document.createElement('img');img.src=s.thumbnail||placeholder;img.alt='';img.referrerPolicy='no-referrer';img.onerror=()=>img.src=placeholder;const copy=document.createElement('div');copy.className='copy';const title=document.createElement('b');title.textContent=s.title||'ไม่ทราบชื่อเพลง';const artist=document.createElement('small');artist.textContent=s.artist||'ไม่ทราบศิลปิน';copy.append(title,artist);const button=document.createElement('button');button.className='vote';button.type='button';const buttonLabel=()=>typeof label==='function'?label(s):label;button.textContent=buttonLabel();button.onclick=()=>{unlock();if(!connectionOpen||!connection?.open){pendingRequest={song:cleanSong(s),button,label:buttonLabel};$('#status').textContent='กำลังเชื่อมต่อห้อง…';connectRoom(true);return}try{connection.send({type:'request',guest,song:cleanSong(s)});button.textContent='ส่งแล้ว';setTimeout(()=>button.textContent=buttonLabel(),800)}catch{pendingRequest={song:cleanSong(s),button,label:buttonLabel};connectionOpen=false;scheduleReconnect()}};item.append(img,copy,button);return item}
function draw(box,songs,mode){box.replaceChildren(...(songs.length?songs.map(s=>row(s,mode==='queue'?'vote':'request',mode==='queue'?`โหวต ${s.votes||0}`:'ขอเพลง')):[Object.assign(document.createElement('p'),{className:'empty',textContent:mode==='queue'?'ยังไม่มีคนขอเพลง':'พิมพ์ชื่อเพลงเพื่อค้นหา'})]))}
function drawQueue(songs){draw($('#queue'),songs,'queue')}
$('#sound').onclick=()=>{soundOn=!soundOn;try{localStorage.setItem('party-sound',soundOn?'on':'off')}catch{};$('#sound').textContent=soundOn?'🔔 เสียงเปิด':'🔕 ปิดเสียง';if(soundOn)unlock()};$('#sound').textContent=soundOn?'🔔 เสียงเปิด':'🔕 ปิดเสียง';
async function searchSongs(q){try{const r=await fetch(remoteSearch+encodeURIComponent(q),{cache:'no-store'}),d=await r.json();if(r.ok&&Array.isArray(d.songs)&&d.songs.length)return d.songs.map(s=>({...s,__remote:true}))}catch{}const r=await fetch('/api/search?q='+encodeURIComponent(q),{cache:'no-store'}),d=await r.json().catch(()=>null);if(!r.ok||!Array.isArray(d?.songs))throw Error(d?.error||'ค้นหาไม่สำเร็จ');return d.songs.map(s=>({...s,__remote:true}))}
$('#searchSection .search').onsubmit=async e=>{e.preventDefault();unlock();const q=$('#query').value.trim();if(!q)return;$('#found').innerHTML='<p class="empty">กำลังค้นหา…</p>';try{draw($('#found'),await searchSongs(q),'found')}catch(e){$('#found').innerHTML='<p class="empty">'+e.message+'</p>'}};
function applyState(songs){const sig=songs.map(s=>s.videoId+':'+s.votes).join('|');$('#status').textContent='เชื่อมต่อแล้ว';if(!firstPoll&&sig!==lastSignature)ping();firstPoll=false;lastSignature=sig;drawQueue(songs)}
function scheduleReconnect(){if(reconnectTimer||!room)return;reconnectTimer=setTimeout(()=>{reconnectTimer=0;connectRoom(true)},1500)}
function connectRoom(isRetry=false){if(!window.Peer)return $('#status').textContent='โหลดระบบห้องไม่ได้';if(connectionOpen&&connection?.open)return;if(connecting){$('#status').textContent='กำลังเชื่อมต่อห้อง…';return}connecting=true;connectionOpen=false;const oldPeer=guestPeer;guestPeer=null;try{connection?.close()}catch{}try{oldPeer?.destroy()}catch{}connection=null;$('#status').textContent=isRetry?'กำลังเชื่อมต่อห้องอีกครั้ง…':'กำลังเชื่อมต่อ…';const peer=new Peer();guestPeer=peer;const fail=(message,retry=true)=>{if(peer!==guestPeer)return;connecting=false;connectionOpen=false;$('#status').textContent=message;if(retry)scheduleReconnect()};peer.on('open',()=>{if(peer!==guestPeer)return;const link=peer.connect(room,{reliable:true});connection=link;link.on('open',()=>{if(peer!==guestPeer||link!==connection)return;connecting=false;connectionOpen=true;$('#status').textContent='เชื่อมต่อเจ้าภาพแล้ว';sendPending()});link.on('data',message=>{if(peer!==guestPeer)return;if(message?.type==='state')applyState(message.songs||[]);if(message?.type==='playing')playRemote(message.song,messagePosition(message),message.playing!==false);if(message?.type==='sync')syncRemote(message)});link.on('close',()=>fail('ห้องหลุด กำลังเชื่อมต่อใหม่…'));link.on('error',()=>fail('เชื่อมต่อเจ้าภาพไม่ได้ กำลังลองใหม่…'))});peer.on('error',error=>fail(error?.type==='peer-unavailable'?'ยังไม่พบเจ้าภาพ กำลังลองใหม่…':'การเชื่อมต่อขัดข้อง กำลังลองใหม่…'));peer.on('disconnected',()=>{if(peer===guestPeer){try{peer.reconnect()}catch{};fail('กำลังเชื่อมต่อห้องอีกครั้ง…')}});peer.on('close',()=>fail('ห้องหลุด กำลังเชื่อมต่อใหม่…'))}
function enterRoom(code){room=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);if(room.length!==6)return alert('กรอกรหัสห้อง 6 หลัก');history.replaceState(null,'','?room='+encodeURIComponent(room));join.hidden=true;searchSection.hidden=false;queueSection.hidden=false;roomLabel.textContent='ห้อง '+room;connectRoom()}
$('#joinForm').onsubmit=e=>{e.preventDefault();enterRoom(roomInput.value)};
if(room){roomInput.value=room;enterRoom(room)}else{searchSection.hidden=true;queueSection.hidden=true}
document.addEventListener('pointerdown',unlock,{once:true});
</script></body></html>"""


@app.get("/party")
def party_page():
    return PARTY_PAGE


@app.get("/api/me")
def me():
    return jsonify({"user": session.get("user")})


@app.get("/verify-email")
def verify_email():
    token = request.args.get("token", "").strip()
    row = query_db("SELECT name, email_verified, verify_expires FROM users WHERE verify_token = ?", (token_digest(token),)) if token else None
    if not row or row[1] or not row[2] or row[2] < int(time.time()):
        return "<h2>ลิงก์ยืนยันอีเมลไม่ถูกต้องหรือหมดอายุแล้ว</h2><p><a href='/'>กลับหน้าเว็บ</a></p>", 400
    query_db("UPDATE users SET email_verified = 1, verify_token = NULL, verify_expires = NULL WHERE name = ?", (row[0],))
    session["user"] = row[0]
    return "<h2>ยืนยันอีเมลสำเร็จแล้ว</h2><p>บัญชีของคุณพร้อมใช้งานแล้ว</p><p><a href='/'>กลับหน้าเว็บเพลง</a></p>"


@app.post("/api/<any(register, login):action>")
def auth(action):
    data = request.get_json(silent=True) or {}
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))
    if not valid_email(email) or len(email) > 254 or not 8 <= len(password) <= 128:
        return jsonify({"error": "กรุณาใช้อีเมลที่ถูกต้อง และรหัสผ่านอย่างน้อย 8 ตัว"}), 400
    if action == "register":
        token = secrets.token_urlsafe(32)
        expiry = int(time.time()) + 24 * 60 * 60
        existing = query_db("SELECT name, email_verified FROM users WHERE lower(email) = ?", (email,))
        if existing and existing[1]:
            return jsonify({"error": "อีเมลนี้สมัครไว้แล้ว กรุณาเข้าสู่ระบบ"}), 409
        try:
            if existing:
                query_db("UPDATE users SET password = ?, verify_token = ?, verify_expires = ? WHERE name = ?", (generate_password_hash(password), token_digest(token), expiry, existing[0]))
            else:
                query_db("INSERT INTO users (name, email, password, email_verified, verify_token, verify_expires) VALUES (?, ?, ?, 0, ?, ?)", (email, email, generate_password_hash(password), token_digest(token), expiry))
        except sqlite3.IntegrityError:
            return jsonify({"error": "อีเมลนี้ถูกใช้แล้ว"}), 409
        verification_url = f"{request.host_url.rstrip('/')}/verify-email?token={token}"
        sent = send_verification_email(email, verification_url)
        response = {"message": "สมัครสำเร็จ กรุณาตรวจสอบอีเมลเพื่อยืนยันบัญชี" if sent else "สมัครสำเร็จ เปิดลิงก์ยืนยันในหน้าต่างนี้ได้เลย (โหมดทดสอบ)", "email_sent": sent}
        local_host = request.remote_addr in {"127.0.0.1", "::1"}
        allow_dev_link = os.getenv("ALLOW_DEV_VERIFICATION_LINK", "1" if local_host else "0").lower() in {"1", "true", "yes"}
        if allow_dev_link:
            response["verification_url"] = verification_url
        return jsonify(response)
    else:
        row = query_db("SELECT name, password, email_verified, email FROM users WHERE lower(email) = ? OR lower(name) = ? LIMIT 1", (email, email))
        if not row or not check_password_hash(row[1], password):
            return jsonify({"error": "อีเมลหรือรหัสผ่านไม่ถูกต้อง"}), 401
        if row[3] and not row[2]:
            return jsonify({"error": "กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ"}), 403
        session["user"] = row[0]
        return jsonify({"user": row[0]})


@app.post("/api/logout")
def logout():
    session.clear()
    return jsonify({"user": None})


@app.route("/api/library", methods=["GET", "PUT"])
def library():
    user = session.get("user")
    if not user:
        return jsonify({"error": "กรุณาเข้าสู่ระบบ"}), 401
    if request.method == "PUT":
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify({"error": "ข้อมูลไม่ถูกต้อง"}), 400
        query_db("UPDATE users SET library = ? WHERE name = ?", (json.dumps(data), user))
    row = query_db("SELECT library FROM users WHERE name = ?", (user,))
    return jsonify(json.loads(row[0]) if row else {})


if __name__ == "__main__":
    lan = "--lan" in sys.argv  # py server.py --lan = เปิดให้โทรศัพท์ใน Wi-Fi เดียวกันเข้าได้
    if lan:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
            try:
                probe.connect(("8.8.8.8", 80))
                print(f"เปิดบนโทรศัพท์: http://{probe.getsockname()[0]}:5000")
            except OSError:
                print("หาเลข IP ไม่ได้ ลองดูด้วยคำสั่ง ipconfig")
    app.run(host="0.0.0.0" if lan else "127.0.0.1", port=5000)
