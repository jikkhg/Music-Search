// คิวเพลง ข้ามตามเนื้อร้อง ปุ่มควบคุมจากเครื่อง จำเพลงล่าสุด เพลย์ลิสต์ สมาชิก และโปรไฟล์ศิลปิน
const $ = selector => document.querySelector(selector);
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
const coverOf = song => String(song.thumbnail || '').startsWith('https://') ? highRes(song.thumbnail) : placeholder;
async function api(url, method = 'GET', body) {
  const response = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'เซิร์ฟเวอร์ผิดพลาด');
  return data;
}

// ---------- คิวเพลง ----------
const panel = $('#queuePanel');
function drawQueue() {
  $('#queueList').innerHTML = queue.length ? queue.map((song, i) => `<li class="${i === current ? 'on' : ''}">
    <button type="button" class="q-song" data-jump="${i}"><img src="${escapeHtml(coverOf(song))}" alt=""><span><b>${escapeHtml(song.title)}</b><small>${escapeHtml(song.artist)}</small></span></button>
    ${i === current ? '' : `<button type="button" data-remove="${i}" aria-label="เอาออกจากคิว">×</button>`}</li>`).join('') : '<li>ยังไม่มีเพลงในคิว</li>';
}
function toggleQueue(open = panel.hidden) {
  if (open && document.body.classList.contains('lyrics-open')) closeLyrics();
  panel.hidden = !open;
  document.body.classList.toggle('queue-open', open);
  $('#queueToggle').setAttribute('aria-pressed', open);
  if (open) drawQueue();
}
$('#queueToggle').addEventListener('click', () => toggleQueue());
$('#queueClose').addEventListener('click', () => toggleQueue(false));
document.addEventListener('click', event => { if (event.target.closest('[data-player="lyrics"], [data-expanded="lyrics"]')) toggleQueue(false); });
$('#queueList').addEventListener('click', event => {
  const { jump, remove } = event.target.closest('button')?.dataset || {};
  if (jump !== undefined) { current = Number(jump); playCurrent(); }
  if (remove !== undefined) {
    queue.splice(Number(remove), 1);
    if (Number(remove) < current) current--;
    showNow();
  }
});

// ---------- กดเนื้อร้องเพื่อข้าม ----------
$('#lines').addEventListener('click', event => {
  const line = event.target.closest('[data-start]');
  if (line) ytPlayer?.seekTo?.(Number(line.dataset.start) / 1000, true);
});

// ---------- ปุ่มควบคุมจากคีย์บอร์ด / หน้าจอล็อก ----------
if ('mediaSession' in navigator) {
  const actions = { play: () => togglePlayback(), pause: () => ytPlayer?.pauseVideo?.(), previoustrack: () => step(-1), nexttrack: () => step(1) };
  Object.entries(actions).forEach(([name, run]) => { try { navigator.mediaSession.setActionHandler(name, run); } catch {} });
}

const baseShowNow = showNow;
showNow = () => {
  baseShowNow();
  const song = queue[current];
  $('#nowMeta').innerHTML = `${artistLink(song)} (${current + 1}/${queue.length})`;
  $('#expandedArtist').innerHTML = artistLink(song);
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: song.title, artist: song.artist, artwork: [{ src: coverOf(song) }] });
  if (!panel.hidden) drawQueue();
};

// ---------- จำเพลงและคิวล่าสุด ----------
let resume = read('music-session', null);
const basePlay = playCurrent;
playCurrent = async () => {
  const at = resume && queue[current]?.videoId === resume.id ? resume.time : 0;
  resume = null;
  await basePlay();
  if (at) ytPlayer?.seekTo?.(at, true);
};
function remember() {
  if (!queue.length || resume) return;
  write('music-session', { queue, current, id: queue[current].videoId, time: ytPlayer?.getCurrentTime?.() || 0 });
}
setInterval(remember, 3000);
addEventListener('pagehide', remember);
if (resume?.queue?.[resume.current]) {
  queue = resume.queue;
  current = resume.current;
  $('#player').hidden = false;
  showNow();
}

// ---------- หน้าต่างเล็ก ----------
const dialog = $('#dialog');
function openDialog(html) {
  dialog.innerHTML = `<button type="button" class="x" aria-label="ปิด">×</button>${html}`;
  dialog.querySelector('.x').onclick = () => dialog.close();
  if (!dialog.open) dialog.showModal();
}

// ---------- เพลย์ลิสต์ ----------
let playlists = read('music-playlists', []);
let openList = null;
function saveLibrary() {
  write('music-favs', favs);
  write('music-playlists', playlists);
}
function addToPlaylist(song) {
  if (!song) return toast('กรุณาเปิดเพลงก่อน');
  openDialog(`<h3>เพิ่มลงเพลย์ลิสต์</h3>${playlists.map((p, i) => `<button type="button" class="row" data-i="${i}">${escapeHtml(p.name)} (${p.songs.length})</button>`).join('')}
    <input id="newList" placeholder="ชื่อเพลย์ลิสต์ใหม่" maxlength="40"><button type="button" class="btn" id="createList">สร้างและเพิ่ม</button>`);
  const put = list => {
    if (!list.songs.some(s => s.videoId === song.videoId)) list.songs.push(song);
    saveLibrary();
    dialog.close();
    toast(`เพิ่มลง ${list.name} แล้ว`);
  };
  dialog.querySelectorAll('[data-i]').forEach(b => { b.onclick = () => put(playlists[b.dataset.i]); });
  dialog.querySelector('#createList').onclick = () => {
    const name = dialog.querySelector('#newList').value.trim();
    if (!name) return toast('ใส่ชื่อเพลย์ลิสต์ก่อน');
    const list = { name, songs: [] };
    playlists.push(list);
    put(list);
  };
}
function showLists(index = null) {
  leaveSearch();
  results.dataset.view = 'lists';
  openList = index;
  const list = playlists[index];
  if (list) {
    results.innerHTML = `<h1 class="page-title">${escapeHtml(list.name)}</h1><p><button type="button" class="btn" data-back>กลับ</button> <button type="button" class="btn" data-delete>ลบเพลย์ลิสต์</button></p><ul class="songs">${list.songs.map(songRow).join('')}</ul>`;
  } else {
    results.innerHTML = `<h1 class="page-title">เพลย์ลิสต์</h1>${playlists.length
      ? `<div class="station-grid">${playlists.map((p, i) => `<button type="button" class="station-card" data-list="${i}">${escapeHtml(p.name)}<small>${p.songs.length} เพลง</small></button>`).join('')}</div>`
      : '<p class="state">ยังไม่มีเพลย์ลิสต์ กด "เพิ่มลงเพลย์ลิสต์" ที่เพลงในผลค้นหาเพื่อสร้าง</p>'}`;
  }
}
$('.tabs').addEventListener('click', event => { if (event.target.closest('[data-view="lists"]')) showLists(); });
results.addEventListener('click', event => {
  const data = event.target.closest('button')?.dataset;
  if (!data) return;
  if (data.add) addToPlaylist(known.get(data.add));
  if (data.list !== undefined) showLists(Number(data.list));
  if (data.back !== undefined) showLists();
  if (data.delete !== undefined) { playlists.splice(openList, 1); saveLibrary(); showLists(); }
  if (data.album) showAlbum(data.album);
});
const addButton = document.createElement('button');
addButton.type = 'button';
addButton.className = 'expanded-star';
addButton.textContent = '+';
addButton.setAttribute('aria-label', 'เพิ่มลงเพลย์ลิสต์');
addButton.onclick = () => addToPlaylist(queue[current]);
$('.expanded-head').append(addButton);

// ---------- สมาชิกและการซิงก์ ----------
let user = null;
let synced = '';
const snapshot = () => JSON.stringify({ favs: load('music-favs'), playlists: read('music-playlists', []) });
function apply(data) {
  favs = data.favs || [];
  playlists = data.playlists || [];
  saveLibrary();
}
function setUser(name) {
  user = name;
  write('music-user', name);
  $('#account').textContent = name ? `${name} (ออกจากระบบ)` : 'เข้าสู่ระบบ';
}
async function push() {
  const now = snapshot();
  if (!user || now === synced) return;
  try { await api('/api/library', 'PUT', JSON.parse(now)); synced = now; write('music-synced', now); } catch {}
}
setInterval(push, 2000);
async function signIn(action) {
  try {
    const result = await api(`/api/${action}`, 'POST', { email: dialog.querySelector('#email').value, password: dialog.querySelector('#upass').value });
    if (action === 'register') {
      dialog.close();
      const link = result.verification_url ? `<a class="btn" href="${escapeHtml(result.verification_url)}" target="_blank" rel="noopener">เปิดลิงก์ยืนยันอีเมล</a>` : '';
      openDialog(`<h3>ตรวจสอบอีเมล</h3><p>${escapeHtml(result.message)}</p>${link}<p class="muted">ถ้าจะส่งอีเมลจริง ต้องตั้งค่า SMTP บนเซิร์ฟเวอร์</p>`);
      return;
    }
    const name = result.user;
    const remote = await api('/api/library');
    // รวมของในเครื่องกับของในบัญชี
    const merge = (a, b, key) => [...new Map([...a, ...b].map(x => [x[key], x])).values()];
    apply({ favs: merge(remote.favs || [], favs, 'videoId'), playlists: merge(playlists, remote.playlists || [], 'name') });
    synced = '';
    setUser(name);
    await push();
    dialog.close();
    toast('เข้าสู่ระบบแล้ว');
  } catch (error) { toast(error.message); }
}
$('#account').addEventListener('click', async () => {
  if (user) {
    await push();
    if (snapshot() !== synced) return toast('ยังซิงก์ไม่สำเร็จ ลองออกจากระบบอีกครั้ง');
    try { await api('/api/logout', 'POST', {}); } catch (error) { return toast(error.message); }
    setUser(null);
    apply({});
    return toast('ออกจากระบบแล้ว');
  }
  openDialog('<h3>บัญชีของคุณ</h3><input id="email" type="email" placeholder="อีเมล" autocomplete="email" required><input id="upass" type="password" placeholder="รหัสผ่าน 8 ตัวขึ้นไป" autocomplete="current-password" minlength="8" required><button type="button" class="btn" id="signIn">เข้าสู่ระบบ</button><button type="button" class="row" id="signUp">สมัครสมาชิก</button>');
  dialog.querySelector('#signIn').onclick = () => signIn('login');
  dialog.querySelector('#signUp').onclick = () => signIn('register');
});
(async () => {
  try {
    const { user: name } = await api('/api/me');
    if (!name) return setUser(null);
    setUser(name);
    // มีการแก้ที่ยังไม่ได้ส่ง ให้ส่งก่อน ไม่งั้นใช้ข้อมูลจากบัญชี
    if (read('music-synced', '') && snapshot() !== read('music-synced', '')) return push();
    apply(await api('/api/library'));
    synced = snapshot();
    write('music-synced', synced);
  } catch {}
})();

// ---------- โปรไฟล์ศิลปิน ----------
function applyArtistTheme(name) {
  const hero = results.querySelector('.artist-hero');
  const image = hero?.querySelector('img');
  if (!hero || !image) return;

  const fallback = () => {
    const text = String(name || 'artist');
    let hash = 0;
    for (const char of text) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    const hue = hash % 360;
    document.body.style.setProperty('--artist-color', `hsl(${hue} 52% 42%)`);
    document.body.style.setProperty('--artist-deep', `hsl(${hue} 36% 13%)`);
    document.body.style.setProperty('--artist-glow', `hsla(${hue}, 75%, 58%, .34)`);
  };

  const sample = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 32;
      canvas.height = 32;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      context.drawImage(image, 0, 0, 32, 32);
      const pixels = context.getImageData(0, 0, 32, 32).data;
      let red = 0;
      let green = 0;
      let blue = 0;
      let weightTotal = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        const alpha = pixels[i + 3];
        const r = pixels[i];
        const g = pixels[i + 1];
        const b = pixels[i + 2];
        const brightness = (r + g + b) / 3;
        if (alpha < 180 || brightness < 12 || brightness > 248) continue;
        const weight = 1 + (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
        red += r * weight;
        green += g * weight;
        blue += b * weight;
        weightTotal += weight;
      }
      if (!weightTotal) throw new Error('ไม่มีสีจากภาพ');
      const r = Math.round(red / weightTotal);
      const g = Math.round(green / weightTotal);
      const b = Math.round(blue / weightTotal);
      document.body.style.setProperty('--artist-color', `rgb(${r}, ${g}, ${b})`);
      document.body.style.setProperty('--artist-deep', `rgb(${Math.round(r * .24)}, ${Math.round(g * .24)}, ${Math.round(b * .24)})`);
      document.body.style.setProperty('--artist-glow', `rgba(${r}, ${g}, ${b}, .38)`);
    } catch {
      fallback();
    }
  };

  fallback();
  if (image.complete && image.naturalWidth) sample();
  else image.addEventListener('load', sample, { once: true });
  image.addEventListener('error', fallback, { once: true });
}

function renderArtistPage(a) {
  const releaseCard = x => `<button type="button" class="music-card" data-album="${escapeHtml(x.id)}"><span class="music-card-art"><img src="${escapeHtml(coverOf(x))}" alt="" referrerpolicy="no-referrer"></span><span class="music-card-title">${escapeHtml(x.title)}</span><span class="music-card-meta">${escapeHtml(x.year)}</span></button>`;
  const shelf = (title, html) => html ? `<section class="music-section"><h2>${title}</h2><div class="music-carousel">${html}</div></section>` : '';
  const songs = Array.isArray(a.songs) ? a.songs : [];
  const albums = Array.isArray(a.albums) ? a.albums : [];
  const singles = Array.isArray(a.singles) ? a.singles : [];
  const latest = [...singles, ...albums].sort((x, y) => Number(y.year || 0) - Number(x.year || 0))[0];
  const videos = (Array.isArray(a.videos) ? a.videos : []).map(v => {
    known.set(String(v.videoId), v);
    return `<button type="button" class="music-card video" data-act="play" data-id="${escapeHtml(v.videoId)}"><span class="music-card-art"><img src="${escapeHtml(coverOf(v))}" alt="" referrerpolicy="no-referrer"></span><span class="music-card-title">${escapeHtml(v.title)}</span></button>`;
  }).join('');
  const related = (Array.isArray(a.related) ? a.related : []).map(r => `<button type="button" class="person" data-artist="${escapeHtml(r.name)}" data-artist-id="${escapeHtml(r.id)}"><img src="${escapeHtml(coverOf(r))}" alt="" referrerpolicy="no-referrer"><span>${escapeHtml(r.name)}</span></button>`).join('');
  results.innerHTML = `<header class="artist-hero"><img src="${escapeHtml(coverOf(a))}" alt="" crossorigin="anonymous" referrerpolicy="no-referrer">
      <h1>${escapeHtml(a.name)}</h1><p>${[a.listeners && `ผู้ฟังต่อเดือน ${escapeHtml(String(a.listeners).replace(/\s*monthly.*$/i, ''))}`, a.views && `ยอดฟัง ${escapeHtml(String(a.views).replace(/\s*views?$/i, ''))}`, a.subscribers && `ผู้ติดตาม ${escapeHtml(a.subscribers)}`].filter(Boolean).join(' · ')}</p>
      <div>${a.description ? '<button type="button" class="expanded-star" data-bio aria-label="เกี่ยวกับศิลปิน">i</button>' : ''}${songs.length ? '<button type="button" class="hero-go" data-top aria-label="เล่นเพลงยอดนิยม"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></button>' : ''}</div></header>
    <div class="artist-top">${latest ? `<section class="music-section latest"><h2>ล่าสุด</h2>${releaseCard(latest)}</section>` : ''}${trackGrid('เพลงยอดนิยม', songs)}</div>
    ${shelf('อัลบั้ม', albums.map(releaseCard).join(''))}
    ${shelf('ซิงเกิลและ EP', singles.map(releaseCard).join(''))}
    ${shelf('มิวสิกวิดีโอ', videos)}
    ${shelf('ศิลปินที่คล้ายกัน', related)}`;
  applyArtistTheme(a.name);
  results.querySelector('[data-top]')?.addEventListener('click', () => results.querySelector('.track')?.click());
  results.querySelector('[data-bio]')?.addEventListener('click', () => openDialog(`<h3>${escapeHtml(a.name)}</h3><p class="bio">${escapeHtml(a.description)}</p>`));
}

async function showArtist(id, name) {
  closeExpanded();
  const mine = leaveSearch();
  results.dataset.view = 'artist';
  results.innerHTML = '<div class="skeleton"></div>'.repeat(4);
  scrollTo(0, 0);
  try {
    const a = await api(`/api/artist?${new URLSearchParams({ id: id || '', name })}`);
    if (mine !== view) return;
    renderArtistPage(a);
  } catch (error) {
    if (mine !== view) return;
    const needle = String(name || '').trim().toLowerCase();
    const localSongs = needle
      ? [...known.values()].filter(song => String(song.artist || '').toLowerCase().split(', ').some(part => part === needle || part.includes(needle) || needle.includes(part)))
      : [];
    if (localSongs.length) {
      renderArtistPage({ name, description: '', subscribers: '', thumbnail: localSongs[0].thumbnail, songs: localSongs, albums: [], singles: [], videos: [], related: [] });
      toast('เปิดโปรไฟล์จากเพลงที่ค้นหาอยู่ เนื่องจากเซิร์ฟเวอร์ศิลปินไม่ตอบสนอง');
    } else {
      showState(icons.alert, 'เปิดโปรไฟล์ไม่ได้', 'เซิร์ฟเวอร์เพลงไม่ตอบสนอง ลองเปิด server.py ใหม่แล้วลองอีกครั้ง');
    }
  }
}
async function showAlbum(id) {
  const mine = leaveSearch();
  results.innerHTML = '<div class="skeleton"></div>'.repeat(4);
  try {
    const album = await api(`/api/album?id=${encodeURIComponent(id)}`);
    if (mine === view) list_(escapeHtml(album.title), album.songs);
  } catch (error) {
    if (mine === view) showState(icons.alert, 'เปิดอัลบั้มไม่ได้', error.message);
  }
}
// ดักก่อน เพื่อให้กดชื่อศิลปินแล้วไม่ไปเล่นเพลง
function openArtist(event) {
  const link = event.target.closest?.('[data-artist]');
  if (!link || (event.type === 'keydown' && event.key !== 'Enter')) return;
  event.preventDefault();
  event.stopPropagation();
  showArtist(link.dataset.artistId, link.dataset.artist);
}
document.addEventListener('click', openArtist, true);
document.addEventListener('keydown', openArtist, true);

// หน้าศิลปินใช้ธีมเข้ม
new MutationObserver(() => document.body.classList.toggle('artist-view', results.dataset.view === 'artist'))
  .observe(results, { attributes: true, attributeFilter: ['data-view'] });

// ---------- ชื่อเพลงยาวให้เลื่อนวิ่ง ----------
function marquee() {
  ['#nowTitle', '#nowMeta', '#expandedTitle', '#expandedArtist'].forEach(selector => {
    const el = $(selector);
    if (el.querySelector('.mq') || !el.clientWidth || el.scrollWidth <= el.clientWidth) return;
    const html = el.innerHTML;
    el.classList.add('marquee');
    el.innerHTML = `<span class="mq"><span>${html}</span><span aria-hidden="true">${html}</span></span>`;
    el.firstChild.style.animationDuration = `${Math.max(10, el.firstChild.scrollWidth / 60)}s`;
  });
}
const showWithoutMarquee = showNow;
showNow = () => { showWithoutMarquee(); requestAnimationFrame(marquee); };
$('#miniCover').addEventListener('click', () => requestAnimationFrame(marquee));
requestAnimationFrame(marquee);
