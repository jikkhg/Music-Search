// ไอคอนเส้นวาดเอง (ใช้แทนอิโมจิ)
const ICON_PATHS = {
  spark: 'M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8',
  note: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0M20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  people: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2 21c0-4 3-6 7-6s7 2 7 6M16 3.5a4 4 0 0 1 0 7.5M18 15.5c2.5 1 4 3 4 5.5',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3 2',
  headphones: 'M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v6H6a2 2 0 0 1-2-2zM20 14h-3v6h1a2 2 0 0 0 2-2z',
  crown: 'M3 7l5 4 4-7 4 7 5-4-2 12H5z',
  save: 'M12 3v12M7 10l5 5 5-5M5 21h14',
  close: 'M6 6l12 12M18 6 6 18'
};
const ico = (name, size = '1.2em') => `<svg viewBox="0 0 24 24" aria-hidden="true" style="width:${size};height:${size};flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;vertical-align:-.22em"><path d="${ICON_PATHS[name]}"/></svg>`;
const withIcon = (node, name, size) => { node.insertAdjacentHTML('afterbegin', ico(name, size) + ' '); return node; };
const iconBox = name => { const box = document.createElement('div'); box.style.cssText = 'color:#fff'; box.innerHTML = ico(name, '6rem'); return box; };

(() => {
  // แสงสะท้อนบนขอบกระจกเลื่อนตามนิ้วหรือเมาส์
  const player = matchMedia('(max-width:760px)').matches ? '#player' : '#player .bar';
  const glass = [...document.querySelectorAll(player + ', .side, .tab-lens')];
  glass.forEach(el => el.classList.add('gl'));
  let frame;
  addEventListener('pointermove', e => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => glass.forEach(el => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--lx', e.clientX - r.left + 'px');
      el.style.setProperty('--ly', e.clientY - r.top + 'px');
    }));
  }, { passive: true });
})();
// ปีใหม่ 2570: นับถอยหลังวันที่ 31 ธ.ค. 2026 และจุดพลุตอนเที่ยงคืน (ครั้งเดียว ปีอื่นไม่ทำงาน)
(() => {
  const test = location.search.includes('newyear'); // ลองก่อนเวลาได้ด้วย ?newyear
  const midnight = test ? Date.now() + 11000 : new Date(2027, 0, 1).getTime();
  const left = () => midnight - Date.now();
  window.fireworks = party; // ให้หน้าเมนูปีใหม่เรียกใช้ได้
  if (left() < -9e5) return; // ทำงานถึง 15 นาทีหลังเที่ยงคืน (เปิดแท็บค้างข้ามวันก็ยังนับ)

  const chip = document.createElement('div');
  chip.style.cssText = 'position:fixed;z-index:1000;left:50%;translate:-50% 0;top:calc(10px + env(safe-area-inset-top,0px));padding:8px 18px;border-radius:999px;background:#000b;color:#fff;font-weight:600;pointer-events:none;white-space:nowrap;text-align:center;font-variant-numeric:tabular-nums';
  document.documentElement.append(chip);

  const two = n => String(n).padStart(2, '0');
  let started = false;
  const timer = setInterval(tick, 200);
  function tick() {
    const s = Math.ceil(left() / 1000);
    if (s <= 3 && !started) { started = true; chip.style.zIndex = 1001; party(Math.max(0, left())); }
    if (s <= 0) { clearInterval(timer); chip.remove(); window.playNewYear?.(); setTimeout(() => window.yearCredits?.(), 6000); return; }
    if (s <= 10) {
      Object.assign(chip.style, { top: '35%', fontSize: '30vmin', background: 'none', textShadow: '0 0 30px #000' });
      chip.textContent = s;
    }
    chip.hidden = s > 10; // ไม่โชว์ป้ายด้านบน เหลือแค่เลข 10 วินาทีสุดท้าย
  }
  setTimeout(tick); // รอให้ไฟล์โหลดครบก่อน เพลงปีใหม่จะได้พร้อมถ้าเปิดหน้าหลังเที่ยงคืน

  function party(wait = 0) {
    const layer = document.createElement('div');
    layer.style.cssText = 'position:fixed;inset:0;z-index:1000;background:#000';
    layer.innerHTML = '<canvas style="width:100%;height:100%"></canvas><div style="position:absolute;top:30%;width:100%;text-align:center;color:#fff;font-weight:800;font-size:clamp(2rem,8vw,5rem);text-shadow:0 0 20px #000,0 0 40px #ff2d55">สวัสดีปีใหม่ 2570<br>Happy New Year 2027</div><button type="button" style="position:absolute;bottom:110px;left:50%;translate:-50% 0;pointer-events:auto;padding:10px 24px;border:0;border-radius:999px;background:#000b;color:#fff;font:inherit">ปิดพลุ</button>';
    document.documentElement.append(layer);
    const hello = layer.querySelector('div');
    hello.style.visibility = 'hidden';
    setTimeout(() => { hello.style.visibility = ''; }, wait);
    const canvas = layer.querySelector('canvas');
    const g = canvas.getContext('2d');
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    let sparks = [], frame, last = 0;
    const stop = () => { cancelAnimationFrame(frame); layer.remove(); };
    layer.querySelector('button').onclick = stop;
    window.stopFireworks = stop;
    function draw(now) {
      // ลบหางเก่าให้จางลง โดยพื้นยังโปร่งใส
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = 'rgba(0,0,0,.18)';
      g.fillRect(0, 0, canvas.width, canvas.height);
      g.globalCompositeOperation = 'source-over';
      if (now - last > 350) {
        last = now;
        boom();
        const x = canvas.width * (.1 + Math.random() * .8), y = canvas.height * (.1 + Math.random() * .45), hue = Math.random() * 360;
        for (let i = 0; i < 90; i++) {
          const angle = Math.random() * 6.283, speed = 1 + Math.random() * 5;
          sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 70, color: `hsl(${hue},100%,${55 + Math.random() * 25}%)` });
        }
      }
      sparks = sparks.filter(p => --p.life > 0);
      for (const p of sparks) {
        p.x += p.vx *= .97;
        p.y += p.vy = p.vy * .97 + .06;
        g.fillStyle = p.color;
        g.fillRect(p.x, p.y, 3, 3);
      }
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    setTimeout(stop, wait + 60000);
  }
})();
// เมนู "ปีใหม่": หน้านับถอยหลัง จุดพลุ และเพลงปีใหม่
(() => {
  const page = document.createElement('section');
  page.hidden = true;
  page.setAttribute('aria-label', 'ปีใหม่');
  page.style.cssText = 'position:fixed;inset:0;z-index:55;overflow:auto;color:#fff;text-align:center;background:#000';
  page.innerHTML = `<div style="min-height:100%;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:18px;padding:24px">
    <h2 style="margin:0;font-size:clamp(2rem,7vw,4rem)">ปีใหม่ 2570</h2>
    <p data-count style="margin:0;font-size:clamp(2.2rem,11vw,6rem);font-weight:800;font-variant-numeric:tabular-nums"></p>
    <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:12px">
      <button type="button" data-do="fire">จุดพลุ</button><button type="button" data-do="songs">ฟังเพลงปีใหม่</button><button type="button" data-do="credits">เครดิตปี 2026</button><button type="button" data-do="close">ปิด</button>
    </div></div>`;
  for (const b of page.querySelectorAll('button')) b.style.cssText = 'padding:12px 26px;border:1px solid #fff5;border-radius:999px;background:#ffffff26;color:#fff;font:inherit;font-weight:600;cursor:pointer';
  document.body.append(page);

  const count = page.querySelector('[data-count]');
  let timer;
  function tick() {
    const s = Math.ceil((new Date(2027, 0, 1) - Date.now()) / 1000);
    const two = n => String(n).padStart(2, '0');
    const days = Math.floor(s / 86400);
    count.textContent = s <= 0 ? 'สวัสดีปีใหม่!' : (days ? days + ' วัน ' : '') + `${two(Math.floor(s / 3600) % 24)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
  }
  function show(open) {
    page.hidden = !open;
    clearInterval(timer);
    if (open) { tick(); timer = setInterval(tick, 250); }
  }
  page.addEventListener('click', e => {
    const action = e.target.dataset.do;
    if (action === 'fire') window.fireworks();
    if (action === 'close') show(false);
    if (action === 'credits') { show(false); window.pickCredits(); }
    if (action === 'songs') { show(false); window.playNewYear(); }
  });

  // ปุ่มในแถบข้าง (คอม) และปุ่มลอย (โทรศัพท์)
  const side = Object.assign(document.createElement('button'), { type: 'button', textContent: 'ปีใหม่' });
  withIcon(side, 'spark');
  side.onclick = () => show(true);
  document.querySelector('#pins').before(side);
  const float = Object.assign(document.createElement('button'), { type: 'button', className: 'ny-float', ariaLabel: 'ปีใหม่' });
  float.innerHTML = ico('spark', '24px');
  float.onclick = () => show(true);
  document.body.append(float);
  const css = document.createElement('style');
  css.textContent = '.ny-float{display:none}@media (max-width:760px){.ny-float{display:block;position:fixed;z-index:19;right:14px;top:calc(72px + env(safe-area-inset-top,0px));width:46px;height:46px;border:0;border-radius:50%;background:#000a;color:#fff}body.expanded-open .ny-float,body.lyrics-open .ny-float{display:none}}';
  document.head.append(css);
})();
// เสียงพลุสังเคราะห์ (เบราว์เซอร์ให้มีเสียงได้หลังผู้ใช้คลิกหน้าเว็บแล้วเท่านั้น)
let nyAudio;
for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => {
  try { nyAudio ||= new AudioContext(); nyAudio.resume(); } catch {}
}, true);
function boom() {
  if (nyAudio?.state !== 'running') return;
  const rate = nyAudio.sampleRate, buffer = nyAudio.createBuffer(1, rate * 1.6, rate), d = buffer.getChannelData(0);
  for (let i = 0; i < d.length; i++) {
    const t = i / rate;
    const bang = (Math.random() * 2 - 1) * Math.exp(-t * 7);
    const crackle = t > .25 && Math.random() < .004 ? (Math.random() * 2 - 1) * Math.exp(-(t - .25) * 2) : 0;
    d[i] = bang + crackle;
  }
  const source = nyAudio.createBufferSource(), filter = nyAudio.createBiquadFilter(), gain = nyAudio.createGain();
  source.buffer = buffer;
  filter.type = 'lowpass';
  filter.frequency.value = 900 + Math.random() * 2500;
  gain.gain.value = .35;
  source.connect(filter).connect(gain).connect(nyAudio.destination);
  source.start();
}
// ค้นเพลงปีใหม่แล้วเล่นทันที
window.playNewYear = async () => {
  try {
    const { songs } = await (await fetch('/api/search?q=' + encodeURIComponent('เพลงสวัสดีปีใหม่'))).json();
    if (!songs?.length) return toast('หาเพลงปีใหม่ไม่เจอ ลองกดฟังอีกครั้ง');
    queue = songs;
    current = 0;
    playCurrent();
  } catch { toast('เปิดเพลงปีใหม่ไม่ได้ ลองกดฟังอีกครั้ง'); }
};
// เครดิตปลายปีแบบสตอรี่ recap: สไลด์ละ 6 วินาที แตะซ้ายย้อน แตะขวาข้าม
window.yearCredits = chosen => {
  let plays = {};
  try { plays = JSON.parse(localStorage.getItem('music-plays')) || {}; } catch {}
  const all = Object.values(plays['2026'] || {}).sort((a, b) => b.n - a.n);
  const rows = chosen || all.slice(0, 30);
  if (!rows.length) return toast('ยังไม่มีประวัติการฟังของปี 2026 ในเบราว์เซอร์นี้');
  window.stopFireworks?.();

  const el = (tag, style, text) => {
    const node = document.createElement(tag);
    node.style.cssText = style;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const label = text => el('div', 'background:#fff;color:#111;border:2px solid #111;padding:10px 16px;font-weight:700;font-size:1.15rem;max-width:90%', text);
  const big = (text, size = '6rem') => el('div', `font-size:${size};max-width:100%;overflow-wrap:anywhere;font-weight:900;line-height:1.1;color:#fff;text-shadow:0 4px 18px #0006`, text);
  const pic = (src, style) => {
    const img = el('img', 'object-fit:cover;flex:none;' + style);
    img.alt = '';
    img.referrerPolicy = 'no-referrer';
    img.onerror = () => { img.onerror = null; img.src = placeholder; };
    img.src = src;
    return img;
  };
  // รูปศิลปินจากเซิร์ฟเวอร์ ระหว่างรอ (หรือหาไม่เจอ) ใช้ปกเพลงแทน
  const photos = new Map();
  const face = ({ name, song }, style) => {
    const img = pic(coverOf(song), 'border-radius:50%;' + style);
    if (!photos.has(name)) photos.set(name, api('/api/artist?' + new URLSearchParams({ id: song.artistId || '', name })).then(a => a.thumbnail).catch(() => ''));
    photos.get(name).then(url => { if (url) img.src = highRes(url); });
    return img;
  };
  const card = (rank, image, title, sub) => {
    const box = el('div', 'flex:none;width:min(100%,640px);box-sizing:border-box;display:flex;align-items:center;gap:10px;background:#fff;color:#111;border-radius:12px;padding:6px 12px;text-align:left;box-shadow:0 6px 16px #0003');
    const text = el('div', 'min-width:0');
    text.append(el('div', 'font-weight:700;overflow:hidden;white-space:nowrap;text-overflow:ellipsis', title), el('div', 'opacity:.6;font-size:.8rem', sub));
    box.append(el('b', 'width:1.6em;flex:none;text-align:center', rank), image, text);
    return box;
  };
  const songCard = ({ song, n }, i) => card(i + 1, pic(coverOf(song), 'width:44px;height:44px;border-radius:8px'), song.title, `${song.artist || ''} · ${n} ครั้ง`);
  const hero = 'flex:none;width:min(70%,38dvh);aspect-ratio:1;box-shadow:0 16px 40px #0006;';

  const rank = keyOf => {
    const map = new Map();
    rows.forEach(({ song, n }) => {
      const name = keyOf(song);
      if (!name) return;
      const item = map.get(name) || { name, song, n: 0 };
      item.n += n;
      map.set(name, item);
    });
    return [...map.values()].sort((a, b) => b.n - a.n);
  };
  const artists = rank(song => String(song.artist || '').split(', ')[0]);
  const albums = rank(song => song.album);
  const total = rows.reduce((sum, row) => sum + row.n, 0);
  const collage = () => {
    const grid = el('div', 'display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:min(100%,46dvh)');
    grid.append(...rows.slice(0, 9).map(({ song }) => pic(coverOf(song), 'width:100%;aspect-ratio:1;border-radius:10px')));
    return grid;
  };
  const [title, reason] = rows[0].n / total >= .3 ? ['สายฟังวนเพลงเดิม', `เพลงเดียวกินไป ${Math.round(rows[0].n / total * 100)}% ของทั้งปี`]
    : artists.length && artists[0].n / total >= .4 ? ['แฟนพันธุ์แท้', `ยกใจให้ ${artists[0].name}`]
    : rows.length >= 20 ? ['นักสำรวจเพลง', `ฟังไม่ซ้ำถึง ${rows.length} เพลง`]
    : ['สายฟังชิล', 'ฟังพอดี ๆ หลายแนวหลายอารมณ์'];
  const action = (text, run) => {
    const button = el('button', 'flex:none;padding:12px 26px;border:2px solid #111;border-radius:999px;background:#fff;color:#111;font:inherit;font-weight:700;cursor:pointer', text);
    button.type = 'button';
    button.onclick = () => run(button);
    return button;
  };
  // โหลดรูปแบบ CORS ถ้าโหลดไม่ได้ให้เว้นรูป จะได้ยังเซฟ canvas ได้
  const loadImage = src => new Promise(done => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => done(img);
    img.onerror = () => done(null);
    img.src = src;
  });
  async function saveCard(button) {
    timing?.pause();
    button.disabled = true;
    const five = rows.slice(0, 5);
    const covers = await Promise.all(five.map(({ song }) => loadImage(coverOf(song))));
    const c = Object.assign(document.createElement('canvas'), { width: 1080, height: 1920 });
    const x = c.getContext('2d');
    const gradient = x.createLinearGradient(0, 0, 1080, 1920);
    gradient.addColorStop(0, '#2c2c2e');
    gradient.addColorStop(1, '#000');
    x.fillStyle = gradient;
    x.fillRect(0, 0, 1080, 1920);
    const write = (text, left, y, size, width = 920) => {
      x.font = `800 ${size}px "IBM Plex Sans Thai Looped", sans-serif`;
      let t = String(text);
      if (x.measureText(t).width > width) {
        while (t && x.measureText(t + '…').width > width) t = t.slice(0, -1);
        t += '…';
      }
      x.fillText(t, left, y);
    };
    x.fillStyle = '#fff';
    write('เพลงของฉันปี 2026', 80, 180, 76);
    write(title, 80, 300, 100);
    write(`เล่นไป ${total} ครั้ง`, 80, 380, 48);
    five.forEach(({ song, n }, i) => {
      const y = 470 + i * 260;
      if (covers[i]) x.drawImage(covers[i], 80, y, 220, 220);
      else { x.fillStyle = '#fff3'; x.fillRect(80, y, 220, 220); x.fillStyle = '#fff'; }
      write(`${i + 1}. ${song.title}`, 340, y + 90, 50, 660);
      write(`${song.artist || ''} · ${n} ครั้ง`, 340, y + 165, 36, 660);
    });
    c.toBlob(async blob => {
      button.disabled = false;
      const file = new File([blob], 'my-2026-top5.png', { type: 'image/png' });
      // มือถือเปิดเมนูแชร์ (ลงสตอรี่ได้) คอมดาวน์โหลดไฟล์
      if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file] }); return; }
        catch (error) { if (error.name === 'AbortError') return; }
      }
      const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name });
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    });
  }
  const wish = () => {
    const input = el('input', 'flex:none;width:min(100%,460px);box-sizing:border-box;padding:14px 18px;border:2px solid #111;border-radius:999px;background:#fff;color:#111;font:inherit;text-align:center');
    input.placeholder = 'ปี 2027 อยากให้...';
    input.maxLength = 40;
    input.onfocus = () => timing?.pause(); // หยุดเวลาระหว่างพิมพ์
    const send = () => {
      const text = input.value.trim();
      if (!text) return toast('พิมพ์คำอธิษฐานก่อน');
      input.value = '';
      input.blur();
      const rocket = el('div', 'position:absolute;z-index:2;left:0;right:0;top:28%;padding:0 20px;font-size:2rem;font-weight:800;color:#fff;text-shadow:0 0 18px #ff2d55;pointer-events:none', text);
      stage.append(rocket);
      rocket.animate([{ transform: 'translateY(60dvh) scale(.4)' }, { transform: 'none' }], { duration: 1400, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => {
        [.25, .5, .75].forEach((at, i) => setTimeout(() => { boom(); burst(canvas.width * at, canvas.height * .28, 120); }, i * 220));
        rocket.animate([{ opacity: 1, scale: '1' }, { opacity: 0, scale: '1.8' }], { duration: 1600, fill: 'forwards' })
          .onfinish = () => { rocket.remove(); timing?.play(); };
      };
    };
    input.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) send(); };
    return [label('อธิษฐานปีใหม่ แล้วปล่อยขึ้นฟ้า'), input, withIcon(action('ปล่อยพลุ', send), 'spark')];
  };
  const slides = [
    ['#1c1c1e,#000', () => [label('ย้อนดูปี 2026 ของคุณกัน'), collage()]],
    ['#b3123a,#7a0c28', () => [label('ปีนี้คุณกดเล่นเพลงไปทั้งหมด'), Object.assign(big(total, 'clamp(6rem,22vw,14rem)'), { className: 'count' }), big('ครั้ง', '2rem')]],
    ['#2c2c2e,#000', () => [label('ฉายาของคุณปีนี้คือ'), iconBox('crown'), big(title, 'clamp(2.4rem,7vw,5rem)'), label(reason)]],
    artists.length && ['#1f2a44,#0b1020', () => [label('ศิลปินอันดับ 1 ของคุณ'), face(artists[0], hero), big(artists[0].name, '2.2rem'), label(`ฟังไป ${artists[0].n} ครั้ง`)]],
    artists.length && ['#1c1c1e,#000', () => [label('ศิลปินที่ฟังบ่อยที่สุด'), ...artists.slice(0, 5).map((a, i) => card(i + 1, face(a, 'width:48px;height:48px'), a.name, `${a.n} ครั้ง`))]],
    ['#8a3b12,#3d1806', () => [label('เพลงอันดับ 1 ของปี'), pic(coverOf(rows[0].song), hero + 'border-radius:18px'), big(rows[0].song.title, '1.8rem'), label(`${rows[0].song.artist || ''} · ${rows[0].n} ครั้ง`)]],
    ['#10394a,#06181f', () => [label('อันดับเพลง 1–5'), ...rows.slice(0, 5).map(songCard)]],
    rows.length > 5 && ['#123d33,#061a15', () => [label('อันดับเพลง 6–10'), ...rows.slice(5, 10).map((row, i) => songCard(row, i + 5))]],
    albums.length && ['#4a1030,#1d0513', () => [label('อัลบั้มที่ฟังบ่อย'), ...albums.slice(0, 5).map((a, i) => card(i + 1, pic(coverOf(a.song), 'width:48px;height:48px;border-radius:8px'), a.name, `${a.n} ครั้ง`))]],
    ['#4a3a08,#1c1602', () => {
      // ทายเพลง: ตัวเลือกมาจาก 3 อันดับแรก สลับตำแหน่ง
      const picks = rows.slice(0, 3).sort(() => Math.random() - .5);
      const most = Math.max(...picks.map(row => row.n));
      return [label('เพลงไหนที่คุณฟังบ่อยที่สุด?'), ...picks.map(row => {
        const button = el('button', 'width:100%;padding:14px;border:2px solid #111;border-radius:12px;background:#fff;color:#111;font:inherit;font-weight:700', row.song.title);
        button.type = 'button';
        button.onclick = () => { button.style.background = row.n === most ? '#8ef0a8' : '#ff9aa8'; button.textContent = `${row.song.title} · ${row.n} ครั้ง`; if (row.n === most) button.dispatchEvent(new CustomEvent('win', { bubbles: true })); };
        return button;
      })];
    }],
    ['#000,#1c1c1e', wish],
    ['#b3123a,#3a0614', () => [collage(), big('ขอบคุณที่ฟังด้วยกัน', '2rem'), label('สวัสดีปีใหม่ 2570'), withIcon(action('บันทึกการ์ด Top 5', saveCard), 'save')]]
  ].filter(Boolean);

  const layer = el('div', 'position:fixed;inset:0;z-index:900;background:#0008;backdrop-filter:blur(10px);display:grid;place-items:center;perspective:1400px');
  const stage = el('div', 'position:relative;overflow:hidden;isolation:isolate;width:min(1100px,92vw);height:min(820px,88dvh);border-radius:28px;box-shadow:0 40px 120px #000b,0 0 0 1px #fff4;text-align:center;transform-style:preserve-3d');
  const body = el('div', 'position:absolute;inset:0;display:flex;flex-direction:column;justify-content:safe center;align-items:center;gap:10px;padding:70px 24px 24px;box-sizing:border-box;overflow:auto');
  const bars = el('div', 'position:absolute;z-index:1;top:14px;left:18px;right:18px;display:flex;gap:4px');
  const fills = slides.map(() => {
    const track = el('div', 'flex:1;height:3px;background:#0004;border-radius:3px;overflow:hidden');
    const fill = el('div', 'height:100%;background:#fff;transform-origin:left;transform:scaleX(0)');
    track.append(fill); bars.append(track);
    return fill;
  });
  const close = el('button', 'position:absolute;z-index:1;top:28px;right:18px;width:36px;height:36px;border:0;border-radius:50%;background:#0006;color:#fff');
  close.innerHTML = ico('close', '18px');
  close.type = 'button';
  close.ariaLabel = 'ปิดเครดิต';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = el('canvas', 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none');
  const floaters = el('div', 'position:absolute;inset:0;pointer-events:none');
  stage.append(floaters, canvas, body, bars, close);
  layer.append(stage);
  document.body.append(layer);
  const spring = 'cubic-bezier(.2,1.5,.35,1)';
  const g = canvas.getContext('2d');
  let bits = [], frame;
  function burst(x, y, count) {
    if (calm) return;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * 6.283, speed = 4 + Math.random() * 13;
      bits.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 5, spin: Math.random() * 6, size: 6 + Math.random() * 9, life: 130, color: ['#ff2d55', '#ffffff', '#ffd60a'][i % 3] });
    }
  }
  function draw() {
    g.clearRect(0, 0, canvas.width, canvas.height);
    bits = bits.filter(p => --p.life > 0 && p.y < canvas.height + 20);
    for (const p of bits) {
      p.x += p.vx *= .97;
      p.y += p.vy = p.vy * .97 + .28;
      p.spin += .2;
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.spin);
      g.globalAlpha = Math.min(1, p.life / 40);
      g.fillStyle = p.color;
      g.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2 * Math.abs(Math.cos(p.spin)) + 1);
      g.restore();
    }
    const playing = ytPlayer?.getPlayerState?.() === 1;
    const beat = playing ? 1 + .11 * Math.exp(-(performance.now() % 500) / 110) : 1;
    body.querySelectorAll('img').forEach(img => { img.style.scale = beat; });
    frame = requestAnimationFrame(draw);
  }
  if (!calm) {
    draw();
    // ปกเพลงลอยหมุนอยู่ฉากหลัง
    for (let i = 0; i < 12; i++) {
      const size = 50 + Math.random() * 80;
      const img = pic(coverOf(rows[i % rows.length].song), `position:absolute;top:100%;left:${i * 8.3 + Math.random() * 4}%;width:${size}px;height:${size}px;border-radius:16px;opacity:.28`);
      floaters.append(img);
      img.animate([{ transform: 'translateY(0) rotate3d(1,1,0,0deg)' }, { transform: `translateY(calc(-88dvh - 260px)) rotate3d(1,1,.4,${360 + Math.random() * 360}deg)` }],
        { duration: 7000 + Math.random() * 7000, delay: -Math.random() * 12000, iterations: Infinity });
    }
    stage.animate([{ opacity: 0, transform: 'scale(.2) rotateX(70deg) rotateZ(-12deg)' }, { opacity: 1, transform: 'none' }], { duration: 1000, easing: spring });
    stage.onpointermove = e => {
      const box = stage.getBoundingClientRect();
      const x = (e.clientX - box.left) / box.width - .5, y = (e.clientY - box.top) / box.height - .5;
      stage.style.transform = `rotateY(${x * 7}deg) rotateX(${-y * 7}deg)`;
    };
    stage.onpointerleave = () => { stage.style.transform = ''; };
  }
  function animateSlide() {
    if (calm) return;
    [...body.children].forEach((node, i) => {
      const side = i % 2 ? 1 : -1;
      node.animate([
        { opacity: 0, filter: 'blur(18px)', transform: `translate(${side * 600}px, 120px) rotateY(${side * 100}deg) rotate(${side * 35}deg) scale(.2)` },
        { opacity: 1, filter: 'blur(0)', transform: 'none' }
      ], { duration: 950, delay: 200 + i * 130, easing: spring, fill: 'backwards' });
      if (node.tagName === 'IMG') node.animate([{ translate: '0 0', rotate: '-3deg' }, { translate: '0 -14px', rotate: '3deg' }],
        { duration: 1600, delay: 1200, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
      if (node.classList.contains('count')) {
        const end = Number(node.textContent), start = performance.now();
        (function count(now) {
          const t = Math.max(0, Math.min(1, (now - start - 300) / 2000));
          node.textContent = Math.round(end * (1 - (1 - t) ** 3));
          if (t < 1 && node.isConnected) requestAnimationFrame(count);
          else if (node.isConnected) { node.textContent = end; burst(canvas.width / 2, canvas.height / 2, 120); }
        })(start);
      }
    });
    body.animate([{ translate: '0 0' }, { translate: '-12px 8px' }, { translate: '10px -7px' }, { translate: '-6px 4px' }, { translate: '0 0' }], { duration: 350, delay: 650 });
  }

  const top = (chosen || rows.slice(0, 5)).map(row => row.song);
  let index = 0, timing, seek;
  function playSnippet(i) {
    clearTimeout(seek);
    queue = top;
    current = i % top.length;
    playCurrent();
    seek = setTimeout(() => ytPlayer?.seekTo?.(45, true), 2000); // ข้ามอินโทร
  }
  function show(next) {
    index = Math.max(0, Math.min(slides.length - 1, next));
    timing?.cancel();
    const [colors, build] = slides[index];
    const background = `linear-gradient(${colors})`;
    stage.querySelector('.wipe')?.remove();
    if (calm || !stage.style.background) stage.style.background = background;
    else {
      const wipe = el('div', `position:absolute;inset:0;background:${background}`);
      wipe.className = 'wipe';
      stage.prepend(wipe);
      wipe.animate([{ clipPath: 'circle(0% at 50% 60%)' }, { clipPath: 'circle(125% at 50% 60%)' }], { duration: 700, easing: 'cubic-bezier(.7,0,.2,1)' })
        .onfinish = () => { stage.style.background = background; wipe.remove(); };
    }
    canvas.width = stage.clientWidth;
    canvas.height = stage.clientHeight;
    burst(0, canvas.height, 70);
    burst(canvas.width, canvas.height, 70);
    body.replaceChildren(...build());
    animateSlide();
    fills.forEach((fill, i) => { fill.style.transform = `scaleX(${i < index ? 1 : 0})`; });
    timing = fills[index].animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 6000, fill: 'forwards' });
    if (index < slides.length - 1) timing.onfinish = () => show(index + 1);
    if (index % 2 === 0) playSnippet(index / 2);
  }
  close.onclick = () => { timing?.cancel(); clearTimeout(seek); cancelAnimationFrame(frame); layer.remove(); };
  stage.onclick = e => {
    if (e.target.closest('button, input')) return;
    const box = stage.getBoundingClientRect();
    show(index + (e.clientX - box.left < box.width / 3 ? -1 : 1));
  };
  stage.addEventListener('win', () => burst(canvas.width / 2, canvas.height / 2, 220));
  show(0);
};
// หน้าเลือกเพลงก่อนเริ่มเครดิต
window.pickCredits = () => {
  let plays = {};
  try { plays = JSON.parse(localStorage.getItem('music-plays')) || {}; } catch {}
  const rows = Object.values(plays['2026'] || {}).sort((a, b) => b.n - a.n);
  if (!rows.length) return toast('ยังไม่มีประวัติการฟังของปี 2026 ในเบราว์เซอร์นี้');
  const layer = document.createElement('div');
  layer.style.cssText = 'position:fixed;inset:0;z-index:900;overflow:auto;background:#0b0b14;color:#fff;padding:24px 16px';
  layer.innerHTML = '<div style="max-width:520px;margin:auto"><h2>เลือกเพลงใส่เครดิต</h2><div data-list></div><div style="position:sticky;bottom:0;display:flex;gap:10px;padding:12px 0;background:#0b0b14"><button type="button" data-go>เริ่มเครดิต</button><button type="button" data-cancel>ยกเลิก</button></div></div>';
  const boxes = rows.map(({ song, n }, i) => {
    const label = document.createElement('label');
    label.style.cssText = 'display:flex;gap:12px;align-items:center;padding:10px 0;border-bottom:1px solid #fff2;cursor:pointer';
    const box = Object.assign(document.createElement('input'), { type: 'checkbox', checked: i < 5 });
    box.style.cssText = 'width:20px;height:20px;flex:none;accent-color:#ff2d55';
    label.append(box, `${song.title} · ${song.artist || ''} (${n} ครั้ง)`);
    layer.querySelector('[data-list]').append(label);
    return box;
  });
  for (const b of layer.querySelectorAll('button')) b.style.cssText = 'flex:1;padding:12px;border:0;border-radius:999px;background:#ffffff26;color:#fff;font:inherit;font-weight:600;cursor:pointer';
  layer.querySelector('[data-go]').onclick = () => {
    const chosen = rows.filter((_, i) => boxes[i].checked);
    if (!chosen.length) return toast('เลือกอย่างน้อย 1 เพลง');
    layer.remove();
    window.yearCredits(chosen);
  };
  layer.querySelector('[data-cancel]').onclick = () => layer.remove();
  document.body.append(layer);
};
// นำเข้าเพลย์ลิสต์ YouTube จากลิงก์ (ปุ่มอยู่ในหน้าเพลย์ลิสต์)
async function importPlaylist() {
  const url = await askPlaylistLink();
  if (!url) return;
  toast('กำลังนำเข้า…');
  try {
    const data = await api('/api/playlist?url=' + encodeURIComponent(url.trim()));
    if (!data.songs.length) return toast('ไม่พบเพลงในเพลย์ลิสต์นี้');
    let name = data.name;
    for (let i = 2; playlists.some(list => list.name === name); i++) name = `${data.name} (${i})`;
    playlists.push({ name, songs: data.songs });
    saveLibrary();
    setActiveView('lists');
    showLists(playlists.length - 1);
    toast(`นำเข้า ${data.songs.length} เพลงแล้ว`);
  } catch (error) { toast(error.message); }
}
const listsBeforeImport = showLists;
showLists = (index = null) => {
  listsBeforeImport(index);
  if (playlists[index]) return;
  const button = Object.assign(document.createElement('button'), { type: 'button', className: 'chip', textContent: 'นำเข้าจาก YouTube', onclick: importPlaylist });
  results.querySelector('.album-actions')?.append(button);
};
// สร้างเพลย์ลิสต์จากรายชื่อเพลงที่วาง บรรทัดละเพลง
function pasteList() {
  openDialog('<h3>วางรายชื่อเพลง</h3><input id="pasteName" maxlength="40" placeholder="ชื่อเพลย์ลิสต์"><textarea id="pasteSongs" rows="9" style="width:100%;box-sizing:border-box;font:inherit;padding:10px;border-radius:12px" placeholder="บรรทัดละเพลง เช่น ชื่อเพลง - ศิลปิน (สูงสุด 50)"></textarea><button type="button" class="btn" id="pasteGo">สร้างเพลย์ลิสต์</button>');
  const go = dialog.querySelector('#pasteGo');
  go.onclick = async () => {
    const lines = dialog.querySelector('#pasteSongs').value.split('\n').map(line => line.replace(/^\s*\d+[.)]\s+/, '').trim()).filter(Boolean).slice(0, 50);
    if (!lines.length) return toast('วางรายชื่อเพลงก่อน');
    const base = dialog.querySelector('#pasteName').value.trim() || 'เพลงที่นำเข้า';
    go.disabled = true;
    const songs = [], missed = [];
    for (const [i, line] of lines.entries()) {
      go.textContent = `กำลังค้นหา ${i + 1}/${lines.length}`;
      try {
        const song = (await api('/api/search?q=' + encodeURIComponent(line))).songs[0];
        if (!song) missed.push(line);
        else if (!songs.some(s => s.videoId === song.videoId)) songs.push(song);
      } catch { missed.push(line); }
      if (!go.isConnected || !dialog.open) return; // ปิดหน้าต่าง = ยกเลิก
    }
    go.disabled = false;
    go.textContent = 'สร้างเพลย์ลิสต์';
    if (!songs.length) return toast('หาเพลงไม่เจอเลย ตรวจว่า server.py เปิดอยู่');
    let name = base;
    for (let i = 2; playlists.some(list => list.name === name); i++) name = `${base} (${i})`;
    playlists.push({ name, songs });
    saveLibrary();
    dialog.close();
    setActiveView('lists');
    showLists(playlists.length - 1);
    toast(missed.length ? `เพิ่ม ${songs.length} เพลง หาไม่เจอ ${missed.length}: ${missed.slice(0, 3).join(', ')}` : `เพิ่ม ${songs.length} เพลงแล้ว`);
  };
}
const listsBeforePaste = showLists;
showLists = (index = null) => {
  listsBeforePaste(index);
  if (playlists[index]) return;
  const button = Object.assign(document.createElement('button'), { type: 'button', className: 'chip', textContent: 'วางรายชื่อเพลง', onclick: pasteList });
  results.querySelector('.album-actions')?.append(button);
};

// ตู้เพลงปาร์ตี้ แคปซูลเวลา และเกมทายอินโทร
(() => {
  const el = (tag, text = '', style = '') => Object.assign(document.createElement(tag), { textContent: text, style });
  document.head.append(el('style', `
    .ios-back{position:fixed;inset:0;z-index:900;display:flex;align-items:center;justify-content:center;background:#0006;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
    .ios-sheet{width:min(560px,100%);max-height:86dvh;display:flex;flex-direction:column;border-radius:30px;overflow:hidden;color:CanvasText;background:color-mix(in srgb,Canvas 88%,transparent);box-shadow:0 30px 80px #0007,inset 0 1px #fff6;text-align:center}
    .ios-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:18px 20px 8px}
    .ios-head h2{margin:0;font-size:1.5rem;font-weight:800;text-align:left}
    .ios-body{overflow:auto;padding:8px 18px calc(22px + env(safe-area-inset-bottom,0px))}
    .ios-btn{padding:12px 20px;margin:5px;border:0;border-radius:999px;background:#ff2d55;color:#fff;font:inherit;font-weight:600;cursor:pointer;transition:scale .2s}
    .ios-btn:active{scale:.95}
    .ios-head .ios-btn{margin:0;padding:8px 16px;background:color-mix(in srgb,CanvasText 10%,transparent);color:#ff2d55}
    .ios-input{width:100%;box-sizing:border-box;padding:12px 16px;border:0;border-radius:14px;background:color-mix(in srgb,CanvasText 8%,transparent);color:inherit;font:inherit}
    .ios-list{margin-top:10px;border-radius:18px;overflow:hidden;background:color-mix(in srgb,CanvasText 5%,transparent)}
    .ios-row{display:flex;gap:12px;align-items:center;width:100%;padding:8px 12px;border:0;border-bottom:.5px solid #8884;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
    .ios-row img{width:48px;height:48px;border-radius:9px;object-fit:cover;flex:none}
    .ios-row span{min-width:0;flex:1}.ios-row b,.ios-row small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ios-row small{opacity:.6}
    .party-host-list{display:grid;gap:8px;margin-top:12px;text-align:left}
    .party-host-row{display:flex;align-items:center;gap:10px;padding:8px;border-radius:18px;background:color-mix(in srgb,CanvasText 7%,transparent)}
    .party-host-row img{width:46px;height:46px;border-radius:12px;object-fit:cover;flex:none}
    .party-host-row div{min-width:0;flex:1}.party-host-row b,.party-host-row small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.party-host-row small{opacity:.62}
    .party-code{margin:10px 0;font-size:2rem;letter-spacing:.18em;font-weight:900;color:#ff2d55}
    @media(max-width:760px){.ios-back{align-items:flex-end}.ios-sheet{border-radius:30px 30px 0 0;max-height:90dvh}}
    @media(prefers-reduced-motion:no-preference){.ios-sheet{animation:iosUp .45s cubic-bezier(.22,1,.36,1)}@keyframes iosUp{from{translate:0 60px;opacity:0}}}
    #toast{z-index:1200}`));
  const btn = (text, run) => Object.assign(el('button', text), { type: 'button', className: 'ios-btn', onclick: run });
  function screen(title, onClose) {
    const layer = el('div'), sheet = el('div'), head = el('div'), box = el('div');
    layer.className = 'ios-back';
    sheet.className = 'ios-sheet';
    head.className = 'ios-head';
    box.className = 'ios-body';
    const close = () => { layer.remove(); onClose?.(); };
    head.append(el('h2', title), btn('เสร็จ', close));
    sheet.append(head, box);
    layer.append(sheet);
    layer.onclick = e => { if (e.target === layer) close(); };
    document.body.append(layer);
    return { layer, box, close };
  }

  // ---------- เลือกเพลง ----------
  const blocked = new Set(); // เพลงที่เล่นบนเว็บไม่ได้
  function picker(title, onPick) {
    const view = screen(title);
    const input = el('input'), list = el('div');
    input.className = 'ios-input';
    input.type = 'search';
    input.placeholder = 'ค้นหาเพลงหรือศิลปิน';
    list.className = 'ios-list';
    view.box.append(input, list);
    function draw(songs) {
      const playable = songs.filter(song => !blocked.has(song.videoId));
      list.replaceChildren(...playable.map((song, i) => {
        const row = el('button'), img = el('img'), text = el('span');
        row.type = 'button';
        row.className = 'ios-row';
        img.alt = '';
        img.referrerPolicy = 'no-referrer';
        img.src = coverOf(song);
        text.append(el('b', song.title), el('small', song.artist || ''));
        row.append(img, text, el('span', '▶', 'flex:none;color:#ff2d55'));
        row.onclick = () => { view.close(); onPick(song, playable, i); };
        return row;
      }));
      if (!playable.length) list.append(el('p', 'ไม่มีเพลง ลองพิมพ์ค้นหา', 'opacity:.6'));
    }
    const mine = () => [...new Map([...recent, ...favs, ...saved].map(x => [x.videoId, x])).values()].slice(0, 30);
    let wait, latest = 0;
    input.oninput = () => {
      clearTimeout(wait);
      const id = ++latest, q = input.value.trim();
      if (!q) return draw(mine());
      wait = setTimeout(async () => {
        try {
          const { songs } = await api('/api/search?q=' + encodeURIComponent(q));
          if (id === latest) draw(songs);
        } catch { toast('ค้นหาไม่สำเร็จ'); }
      }, 350);
    };
    draw(mine());
  }
  const choose = () => picker('เลือกเพลง', (song, songs, i) => { queue = [...songs]; current = i; playCurrent(); });

  // ข้ามเพลงที่ฝังไม่ได้หรือถูกลบให้เอง
  let gaming = false, hooked = false, failures = 0;
  const playBeforeSkip = playCurrent;
  playCurrent = async () => {
    await playBeforeSkip();
    if (hooked || !ytPlayer?.addEventListener) return;
    hooked = true;
    ytPlayer.addEventListener('onStateChange', e => {
      if (e.data === 1) failures = 0;
      if ((e.data === 1 || e.data === 2) && queue[current]) sendPartyNowPlaying(queue[current]); // แจ้งเพื่อนทันทีตอนเล่น/หยุด
    });
    ytPlayer.addEventListener('onError', e => {
      if (gaming || ![100, 101, 150].includes(Number(e.data)) || !queue[current]) return;
      blocked.add(queue[current].videoId);
      if (++failures > 5) return;
      setTimeout(() => { toast('เพลงนี้เล่นบนเว็บไม่ได้ ข้ามไปเพลงถัดไป'); step(1); }, 600);
    });
  };

  // ---------- ปาร์ตี้ ----------
  let timer, busy = false, partySyncTimer = 0, partyHostList, partyPeer, partyCode, partyConnections = new Set(), partyRequests = new Map();
  const partyAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const newPartyCode = () => Array.from({ length: 6 }, () => partyAlphabet[Math.floor(Math.random() * partyAlphabet.length)]).join('');
  function loadPeer() {
    if (window.Peer) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
      script.onload = resolve;
      script.onerror = () => reject(new Error('โหลดระบบห้องปาร์ตี้ไม่ได้'));
      document.head.append(script);
    });
  }
  function partyRows() {
    return [...partyRequests.values()]
      .sort((a, b) => b.voters.size - a.voters.size)
      .map(item => ({ ...item.song, votes: item.voters.size }));
  }
  function partySong(song) {
    const copy = { ...song };
    delete copy.__remote;
    return copy;
  }
  function partyNowMessage(song, type = 'playing') {
    return { type, song: partySong(song), position: Number(ytPlayer?.getCurrentTime?.() || 0), playing: [1, 3].includes(ytPlayer?.getPlayerState?.()), at: Date.now() };
  }
  function sendPartyNowPlaying(song, sync = false) {
    if (!song?.videoId) return;
    const message = partyNowMessage(song, sync ? 'sync' : 'playing');
    partyConnections.forEach(connection => { if (connection.open) connection.send(message); });
  }
  function sendPartyState() {
    const message = { type: 'state', songs: partyRows() };
    partyConnections.forEach(connection => { if (connection.open) connection.send(message); });
    renderPartyHost(message.songs);
  }
  function receivePartyRequest(message) {
    const song = message?.song;
    if (!song?.videoId) return;
    const videoId = String(song.videoId);
    const guest = String(message.guest || 'guest').slice(0, 40);
    let item = partyRequests.get(videoId);
    if (!item) {
      item = { song: { ...song, __remote: undefined }, voters: new Set() };
      delete item.song.__remote;
      partyRequests.set(videoId, item);
    }
    item.voters.add(guest);
    sendPartyState();
    toast(`${guest} ขอเพลง: ${item.song.title}`);
  }
  function attachPartyConnection(connection) {
    partyConnections.add(connection);
    connection.on('data', message => message?.type === 'ping'
      ? connection.send({ type: 'pong', t0: message.t0, th: Date.now() })
      : receivePartyRequest(message));
    connection.on('close', () => partyConnections.delete(connection));
    connection.on('open', () => {
      connection.send({ type: 'state', songs: partyRows() });
      if (queue[current]?.videoId) connection.send(partyNowMessage(queue[current]));
    });
  }
  async function createPartyPeer() {
    await loadPeer();
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = newPartyCode();
      const peer = new Peer(code, { debug: 0 });
      const opened = await new Promise(resolve => {
        const done = value => { peer.off?.('error', failed); resolve(value); };
        const failed = error => { if (error.type === 'unavailable-id') done(false); else done(false); };
        peer.once('open', () => done(true));
        peer.once('error', failed);
      });
      if (!opened) { peer.destroy(); continue; }
      partyPeer = peer;
      partyCode = code;
      peer.on('connection', attachPartyConnection);
      peer.on('error', error => { if (error.type !== 'peer-unavailable') toast('การเชื่อมต่อห้องมีปัญหา'); });
      return code;
    }
    throw new Error('สร้างห้องไม่สำเร็จ');
  }
  function endParty() {
    clearInterval(timer);
    timer = 0;
    clearInterval(partySyncTimer);
    partySyncTimer = 0;
    partyConnections.forEach(connection => connection.close());
    partyConnections.clear();
    partyPeer?.destroy();
    partyPeer = null;
    partyCode = '';
    partyRequests.clear();
  }
  function renderPartyHost(songs = []) {
    if (!partyHostList) return;
    partyHostList.replaceChildren();
    if (!songs.length) {
      partyHostList.append(el('p', 'ยังไม่มีคนขอเพลง', 'margin:0;padding:12px;color:var(--muted);text-align:center'));
      return;
    }
    songs.forEach(song => {
      const img = el('img');
      img.src = coverOf(song);
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      const copy = el('div');
      copy.append(el('b', song.title || 'ไม่ทราบชื่อเพลง'), el('small', `${song.artist || ''} · ${song.votes || 0} โหวต`));
      const row = el('div');
      row.className = 'party-host-row';
      row.append(img, copy, btn('เลือกเล่น', () => selectPartySong(song.videoId)));
      partyHostList.append(row);
    });
  }
  function selectPartySong(videoId) {
    const item = partyRequests.get(videoId);
    if (!item) return toast('เพลงนี้ถูกเลือกไปแล้ว');
    const song = { ...item.song, votes: item.voters.size };
    partyRequests.delete(videoId);
    sendPartyState();
    const ended = ytPlayer?.getPlayerState?.() === 0;
    const idle = !queue.length || ended || !ytPlayer;
    if (idle) {
      queue.push(song);
      current = queue.length - 1;
      playCurrent();
    } else {
      queue.splice(current + 1, 0, song);
      showNow();
    }
    toast(`เลือกเพลงแล้ว: ${song.title}`);
  }
  async function party() {
    const { box, close, layer } = screen('ตู้เพลงปาร์ตี้', () => { clearInterval(timer); timer = 0; partyHostList = null; });
    layer.classList.add('lg'); // หน้าเจ้าภาพแบบ liquid glass
    if (!partyPeer || partyPeer.destroyed) {
      try { await createPartyPeer(); } catch { return box.append(el('p', 'สร้างห้องไม่ได้ ลองรีเฟรชเว็บอีกครั้ง')); }
    }
    const data = { code: partyCode, url: `${location.origin}/party?room=${partyCode}` };
    const qr = el('div', '', 'display:inline-block;background:#fff;padding:14px;border-radius:16px');
    partyHostList = el('div');
    partyHostList.className = 'party-host-list';
    box.append(
      el('p', 'ส่งรหัสหรือ QR ให้เพื่อนเข้าห้องจากเว็บได้เลย', 'margin:0 0 4px'),
      el('div', data.code, 'party-code'),
      qr,
      el('p', data.url, 'font-weight:700;word-break:break-all'),
      el('h3', 'คิวจากเพื่อน', 'margin:14px 0 0;text-align:left'),
      partyHostList,
      btn('คัดลอกลิงก์เข้าห้อง', async () => { try { await navigator.clipboard.writeText(data.url); toast('คัดลอกลิงก์แล้ว'); } catch { toast(data.url); } }),
      btn('จบปาร์ตี้', () => { endParty(); close(); })
    );
    renderPartyHost(partyRows());
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
    script.onload = () => new QRCode(qr, { text: data.url, width: 240, height: 240 });
    script.onerror = () => qr.remove();
    document.head.append(script);
    queue.splice(current + 1); // เจ้าภาพเลือกเพลงจากคิวเอง
    clearInterval(partySyncTimer);
    partySyncTimer = setInterval(() => { if (queue[current]?.videoId) sendPartyNowPlaying(queue[current], true); }, 2000);
  }

  // ---------- แคปซูลเวลา ----------
  function capsule() {
    const { box } = screen('แคปซูลเวลา');
    const saved = read('music-capsule', null);
    const opens = new Date(2027, 11, 31).getTime();
    if (saved && Date.now() < opens) return box.append(el('p', `ล็อกอยู่ เปิดได้ 31 ธ.ค. 2570 (อีก ${Math.ceil((opens - Date.now()) / 864e5)} วัน)`));
    if (saved) {
      box.append(el('p', saved.message, 'font-size:1.4rem;white-space:pre-wrap'), el('p', `${saved.song.title} · ${saved.song.artist || ''}`), btn('เล่นเพลงนี้', () => { queue = [saved.song]; current = 0; playCurrent(); }));
      return;
    }
    let song = queue[current];
    const name = el('p', song ? `เพลง: ${song.title}` : 'ยังไม่ได้เลือกเพลง');
    const change = withIcon(btn('เลือกเพลง', () => picker('เพลงในแคปซูล', picked => { song = picked; name.textContent = `เพลง: ${picked.title}`; })), 'note');
    const text = el('textarea');
    text.className = 'ios-input';
    text.rows = 5;
    text.maxLength = 500;
    text.placeholder = 'ข้อความถึงตัวเองปีหน้า';
    box.append(name, change, text, el('p', 'เก็บไว้ในเบราว์เซอร์นี้เท่านั้น ล้างข้อมูลเว็บแล้วจะหาย', 'opacity:.7'), btn('ล็อกแคปซูล', () => {
      if (!song) return toast('เลือกเพลงก่อน');
      if (!text.value.trim()) return toast('เขียนข้อความก่อน');
      write('music-capsule', { message: text.value.trim(), song });
      box.replaceChildren(el('p', 'ล็อกแล้ว เจอกัน 31 ธ.ค. 2570'));
    }));
  }

  // ---------- ทายอินโทร ----------
  async function game() {
    const history = Object.values(read('music-plays', {})).flatMap(year => Object.values(year).map(r => r.song));
    const pool = [...new Map([...history, ...favs, ...recent].map(s => [s.videoId, s])).values()];
    if (pool.length < 4) return toast('ต้องมีเพลงที่เคยฟังอย่างน้อย 4 เพลง');
    try { await loadYouTube(); } catch { return toast('โหลดตัวเล่นเพลงไม่ได้'); }
    let watch, score = 0, round = 0;
    const stop = () => { clearInterval(watch); ytPlayer.pauseVideo(); };
    gaming = true;
    const { box } = screen('ทายอินโทร', () => { gaming = false; stop(); if (queue[current]) ytPlayer.cueVideoById(queue[current].videoId); });
    const mix = list => list.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const songs = mix(pool).slice(0, 5);
    $('#player').hidden = false;
    function play(song) {
      clearInterval(watch);
      ytPlayer.loadVideoById({ videoId: song.videoId, startSeconds: 0 });
      let started = false;
      watch = setInterval(() => {
        const time = ytPlayer.getCurrentTime();
        if (time < 1) started = true;
        if (started && time >= 3) stop();
      }, 100);
    }
    function ask() {
      const answer = songs[round];
      if (!answer) return box.replaceChildren(el('p', `ได้ ${score}/${songs.length} คะแนน`, 'font-size:2rem;font-weight:800'));
      let done = false;
      const choices = mix([answer, ...mix(pool.filter(s => s.videoId !== answer.videoId)).slice(0, 3)]).map(song => {
        const b = btn(`${song.title} · ${song.artist || ''}`, () => {
          if (done) return;
          done = true;
          stop();
          const right = song === answer;
          if (right) score++;
          b.style.background = right ? '#1a9e55' : '#555';
          box.append(el('p', right ? 'ถูกต้อง' : `ผิด คำตอบคือ ${answer.title}`), btn('ข้อต่อไป', () => { round++; ask(); }));
        });
        b.style.cssText = 'display:block;width:100%;margin:8px 0';
        return b;
      });
      box.replaceChildren(el('p', `ข้อ ${round + 1}/${songs.length} · คะแนน ${score}`), btn('ฟังอีกครั้ง', () => play(answer)), ...choices);
      play(answer);
    }
    ask();
  }

  // ปุ่มในแถบข้าง (คอม) และในหน้าปีใหม่ (โทรศัพท์)
  const page = document.querySelector('section[aria-label="ปีใหม่"]');
  for (const [text, run, icon] of [['เลือกเพลง', choose, 'note'], ['ปาร์ตี้', party, 'people'], ['แคปซูลเวลา', capsule, 'clock'], ['ทายอินโทร', game, 'headphones']]) {
    document.querySelector('#pins').before(withIcon(Object.assign(el('button', text), { type: 'button', onclick: run }), icon));
    page.querySelector('div div').append(withIcon(btn(text, () => { page.querySelector('[data-do="close"]').click(); run(); }), icon));
  }
  const mobileParty = withIcon(Object.assign(el('button', 'ปาร์ตี้'), { type: 'button', id: 'partyLauncher', onclick: party }), 'people');
  document.body.append(mobileParty);
})();
// เมนูปีใหม่เป็นรายการแบบ iOS แถวละปุ่ม
(() => {
  const list = document.querySelector('section[aria-label="ปีใหม่"] div div');
  list.style.cssText = 'display:flex;flex-direction:column;width:min(100%,360px);border-radius:16px;overflow:hidden;background:#1c1c1e';
  for (const button of list.querySelectorAll('button')) {
    button.className = '';
    button.style.cssText = 'display:flex;align-items:center;gap:12px;padding:14px 18px;border:0;border-bottom:.5px solid #38383a;background:none;color:#fff;font:inherit;text-align:left;cursor:pointer';
  }
  const icons = { fire: 'spark', songs: 'note', credits: 'crown' };
  for (const [action, name] of Object.entries(icons)) withIcon(list.querySelector(`[data-do="${action}"]`), name);
  const close = list.querySelector('[data-do="close"]');
  close.style.cssText += ';order:1;justify-content:center;color:#ff2d55;border-bottom:0';
})();
