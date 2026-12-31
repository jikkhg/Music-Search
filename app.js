const form = document.querySelector('#searchForm');
const input = document.querySelector('#query');
const layout = document.querySelector('#layout');
const services = document.querySelector('#services');
const results = document.querySelector('#results');

const icon = paths => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
const icons = {
  play: icon('<path d="M8 5v14l11-7z"/>'),
  note: icon('<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'),
  waves: icon('<path d="M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4"/>'),
  heart: icon('<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z"/>'),
  alert: icon('<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 17h.01"/>')
};

const providers = [
  { name: 'YouTube', icon: icons.play, url: q => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}` },
  { name: 'Spotify', icon: icons.waves, url: q => `https://open.spotify.com/search/${encodeURIComponent(q)}` },
  { name: 'Apple Music', icon: icons.note, url: q => `https://music.apple.com/us/search?term=${encodeURIComponent(q)}` }
];

const placeholder = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" fill="#222"/><g fill="none" stroke="#777" stroke-width="1.2"><path d="M10 16V8l6-1v8"/><circle cx="8.5" cy="16" r="1.5"/><circle cx="14.5" cy="15" r="1.5"/></g></svg>');

const escapeHtml = value => String(value ?? '').replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));
const highRes = value => String(value || '').replace(/=w\d+-h\d+[^&]*/, '=w1200-h1200-l90-rj');

let controller;
let view = 0;
const known = new Map();

function showState(iconSvg, title, text, retry = false) {
  results.innerHTML = `<div class="state">${iconSvg}<h2>${title}</h2><p>${escapeHtml(text)}</p>${retry ? '<button type="button" class="btn" data-retry>ลองอีกครั้ง</button>' : ''}</div>`;
}

function renderServices(query) {
  services.innerHTML = '<h2>ค้นหาต่อใน</h2>' + providers.map(p =>
    `<a class="service" href="${escapeHtml(p.url(query))}" target="_blank" rel="noopener noreferrer">${p.icon}<span>${p.name}</span></a>`).join('');
  services.hidden = false;
  layout.classList.add('has-services');
}

// ชื่อศิลปินที่กดเปิดโปรไฟล์ได้
function artistLink(song) {
  const all = song.artist || 'ไม่ทราบศิลปิน';
  return `<span class="artist-link" role="link" tabindex="0" data-artist="${escapeHtml(all.split(', ')[0])}" data-artist-id="${escapeHtml(song.artistId || '')}">${escapeHtml(all)}</span>`;
}

function songRow(song, i) {
  known.set(String(song.videoId), song);
  const id = escapeHtml(song.videoId);
  const fav = isFav(song.videoId);
  const title = escapeHtml(song.title || 'ไม่ทราบชื่อเพลง');
  const term = `${song.title || ''} ${song.artist || ''}`.trim();
  const cover = String(song.thumbnail || '').startsWith('https://') ? highRes(song.thumbnail) : placeholder;
  const meta = [song.artist || 'ไม่ทราบศิลปิน', song.album].filter(Boolean).map(escapeHtml).join(' • ');
  const who = artistLink(song);
  const more = providers.map(p =>
    `<a href="${escapeHtml(p.url(term))}" target="_blank" rel="noopener noreferrer" aria-label="ค้นหา ${title} ใน ${p.name}">${p.name}</a>`).join('');

  return `<li class="song" style="--i:${i}">
    <button type="button" class="play" data-act="play" data-id="${id}" aria-label="เล่น ${title}"><img class="cover" src="${escapeHtml(cover)}" alt="" loading="lazy" referrerpolicy="no-referrer">${icons.play}</button>
    <div class="info">
      <p class="title" title="${title}">${title}</p>
      <p class="meta" title="${meta}">${who}${song.album ? ' • ' + escapeHtml(song.album) : ''}</p>
      <div class="actions">
        <button type="button" class="heart" data-act="fav" data-id="${id}" aria-pressed="${fav}" aria-label="เพลงโปรด">${icons.heart}</button>
        <button type="button" data-act="queue" data-id="${id}">เพิ่มในคิว</button>
        <button type="button" data-add="${id}">เพิ่มลงเพลย์ลิสต์</button>
        <button type="button" data-act="copy" data-id="${id}">คัดลอกลิงก์</button>
      </div>
      <div class="more">${more}</div>
    </div>
    <span class="duration">${escapeHtml(song.duration)}</span>
    <a class="btn" href="https://music.youtube.com/watch?v=${encodeURIComponent(song.videoId)}" target="_blank" rel="noopener noreferrer">เปิดเพลง</a>
  </li>`;
}

async function search(query) {
  controller?.abort(); // ยกเลิกคำค้นก่อนหน้า กันผลลัพธ์สลับกัน
  controller = new AbortController();
  const { signal } = controller;

  renderServices(query);
  results.setAttribute('aria-busy', 'true');
  results.innerHTML = `<h2>กำลังค้นหา “${escapeHtml(query)}”</h2>` + '<div class="skeleton"></div>'.repeat(4);

  try {
    const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal });
    const data = await response.json().catch(() => null);
    if (!response.ok || !Array.isArray(data?.songs)) {
      throw new Error(data?.error || `เซิร์ฟเวอร์ตอบกลับผิดพลาด (${response.status})`);
    }
    const songs = data.songs.filter(song => song?.videoId);
    if (!songs.length) {
      showState(icons.note, 'ไม่พบเพลง', `ไม่มีผลสำหรับ “${query}” ลองสะกดใหม่หรือค้นด้วยชื่อศิลปิน`);
    } else {
      results.innerHTML = `<h2>ผลจาก YouTube Music ${songs.length} เพลง</h2><ul class="songs">${songs.map(songRow).join('')}</ul>`;
    }
  } catch (error) {
    if (error.name === 'AbortError') return;
    const message = error instanceof TypeError
      ? 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ตรวจสอบว่าเปิด server.py อยู่'
      : error.message;
    showState(icons.alert, 'ค้นหาไม่สำเร็จ', message, true);
  }
  results.removeAttribute('aria-busy');
}

form.addEventListener('submit', event => {
  event.preventDefault(); // ปุ่ม Enter ส่งฟอร์มนี้อยู่แล้ว
  const query = input.value.trim();
  if (query) search(query);
});

let lastQuery = '';
form.addEventListener('submit', () => { lastQuery = input.value.trim() || lastQuery; });
results.addEventListener('click', event => {
  if (event.target.closest('[data-retry]')) search(lastQuery);
});

// เหตุการณ์ error ของรูปไม่ bubble จึงต้องดักแบบ capture
results.addEventListener('error', ({ target }) => {
  if (target.matches('img') && target.src !== placeholder) target.src = placeholder;
}, true);


// เสียงคลิกตอนกดปุ่มและลิงก์ (สร้างด้วย Web Audio ไม่ต้องใช้ไฟล์เสียง)
let audio;
document.addEventListener('click', event => {
  if (!event.target.closest('button, .btn, .service, .more a')) return;
  try {
    audio ??= new AudioContext();
    audio.resume();
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    const now = audio.currentTime;
    tone.frequency.setValueAtTime(880, now);
    tone.frequency.exponentialRampToValueAtTime(440, now + 0.08);
    volume.gain.setValueAtTime(0.15, now);
    volume.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    tone.connect(volume).connect(audio.destination);
    tone.start(now);
    tone.stop(now + 0.1);
  } catch {} // ถ้าเบราว์เซอร์เล่นเสียงไม่ได้ ปุ่มยังทำงานตามปกติ
});

// ประวัติการค้นหา + คำแนะนำขณะพิมพ์
const list = document.querySelector('#suggest');
const HISTORY = 'music-history';
let history_ = [];
try { history_ = JSON.parse(localStorage.getItem(HISTORY)).filter(x => typeof x === 'string'); } catch {}
let timer, active = -1;

const saveHistory = () => { try { localStorage.setItem(HISTORY, JSON.stringify(history_)); } catch {} };
const closeList = () => { clearTimeout(timer); list.hidden = true; active = -1; };

function addItem(text, tag, onPick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.append(text); // append ข้อความตรงๆ จึงไม่เกิด XSS
  const small = document.createElement('small');
  small.textContent = tag;
  button.append(small);
  button.addEventListener('click', onPick ?? (() => { input.value = text; form.requestSubmit(); }));
  const li = document.createElement('li');
  li.append(button);
  list.append(li);
}

function draw(query, suggestions = []) {
  list.replaceChildren();
  active = -1;
  const past = history_.filter(x => x.toLowerCase().startsWith(query.toLowerCase()));
  past.forEach(x => addItem(x, 'เคยค้นหา'));
  suggestions.filter(x => !past.includes(x)).forEach(x => addItem(x, 'แนะนำ'));
  if (!query && past.length) addItem('ล้างประวัติการค้นหา', '', () => { history_ = []; saveHistory(); closeList(); input.focus(); });
  list.hidden = !list.children.length;
}

function updateList() {
  clearTimeout(timer);
  const query = input.value.trim();
  draw(query);
  if (!query) return;
  timer = setTimeout(async () => {
    try {
      const response = await fetch(`/api/suggest?q=${encodeURIComponent(query)}`);
      const data = await response.json();
      if (input.value.trim() === query && document.activeElement === input) draw(query, data.suggestions);
    } catch {} // ดึงคำแนะนำไม่ได้ ก็ยังแสดงประวัติ
  }, 250);
}

input.addEventListener('input', updateList);
input.addEventListener('focus', updateList);
input.addEventListener('click', () => { if (list.hidden) updateList(); });
input.addEventListener('keydown', event => {
  if (event.isComposing) return;
  if (event.key === 'Escape') return closeList();
  const items = list.querySelectorAll('button');
  if (list.hidden || !items.length) return;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    const step = event.key === 'ArrowDown' ? 1 : -1;
    active = active < 0 && step < 0 ? items.length - 1 : (active + step + items.length) % items.length;
    items.forEach((item, i) => item.classList.toggle('active', i === active));
    items[active].scrollIntoView({ block: 'nearest' });
  } else if (event.key === 'Enter' && active >= 0) {
    event.preventDefault();
    items[active].click();
  }
});
document.addEventListener('pointerdown', event => { if (!event.target.closest('.searchbox')) closeList(); });
document.querySelector('.searchbox').addEventListener('focusout', event => {
  if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) closeList();
});
form.addEventListener('submit', () => {
  const query = input.value.trim();
  if (!query) return;
  history_ = [query, ...history_.filter(x => x !== query)].slice(0, 8);
  saveHistory();
  closeList();
});

// เพลงโปรด เพลงฮิต คิว ตัวเล่นเพลง และคัดลอกลิงก์
function load(key) {
  try { return JSON.parse(localStorage.getItem(key)).filter(s => s?.videoId); } catch { return []; }
}
let favs = load('music-favs');
function isFav(id) { return favs.some(s => s.videoId === id); }

function leaveSearch() {
  controller?.abort();
  results.removeAttribute('aria-busy');
  services.hidden = true;
  layout.classList.remove('has-services');
  return ++view;
}
const list_ = (title, songs) => { results.innerHTML = `<h2>${title}</h2><ul class="songs">${songs.map(songRow).join('')}</ul>`; };

let chartSongs;
let chartsRequest;

async function getCharts() {
  if (chartSongs) return chartSongs;
  chartsRequest ??= fetch('/api/charts').then(async response => {
    const data = await response.json().catch(() => null);
    if (!response.ok || !Array.isArray(data?.songs)) throw new Error(data?.error || 'โหลดเพลงไม่ได้');
    chartSongs = data.songs.filter(song => song?.videoId);
    return chartSongs;
  }).catch(error => {
    chartsRequest = undefined;
    throw error;
  });
  return chartsRequest;
}

function setActiveView(target) {
  document.querySelectorAll('.tabs [data-view], .mobile-nav [data-view]').forEach(button => {
    button.classList.toggle('on', button.dataset.view === target);
  });
}

function musicCard(song, i = 0) {
  known.set(String(song.videoId), song);
  const title = escapeHtml(song.title || 'ไม่ทราบชื่อเพลง');
  const artist = escapeHtml(song.artist || 'ไม่ทราบศิลปิน');
  const cover = String(song.thumbnail || '').startsWith('https://') ? highRes(song.thumbnail) : placeholder;
  return `<button type="button" class="music-card" data-act="play" data-id="${escapeHtml(song.videoId)}" style="--i:${i}" aria-label="เล่น ${title}">
    <span class="music-card-art"><img src="${escapeHtml(cover)}" alt="" loading="lazy" referrerpolicy="no-referrer">${icons.play}</span>
    <span class="music-card-title">${title}</span>
    <span class="music-card-meta">${artistLink(song)}</span>
  </button>`;
}

function carousel(title, songs) {
  if (!songs.length) return '';
  return `<section class="music-section"><div class="section-heading"><h2>${title}</h2><button type="button" class="section-link" data-view="charts">ดูทั้งหมด</button></div><div class="music-carousel">${songs.map(musicCard).join('')}</div></section>`;
}

function stationCard(title, query) {
  return `<button type="button" class="station-card" data-q="${query}">${title}</button>`;
}

const stations = () => `<section class="music-section"><div class="section-heading"><h2>เลือกตามอารมณ์</h2></div><div class="station-grid">
  ${stationCard('ตั้งใจทำงาน', 'เพลงฟังตอนทำงาน')}${stationCard('ฟังสบาย', 'เพลงชิลไทย')}
  ${stationCard('เพลงรัก', 'เพลงรักไทย')}${stationCard('ปลุกพลัง', 'เพลงมันส์ๆ')}
</div></section>`;

function trackGrid(title, songs) {
  if (!songs.length) return '';
  const rows = songs.map(song => {
    known.set(String(song.videoId), song);
    const cover = String(song.thumbnail || '').startsWith('https://') ? highRes(song.thumbnail) : placeholder;
    return `<button type="button" class="track" data-act="play" data-id="${escapeHtml(song.videoId)}"><img src="${escapeHtml(cover)}" alt="" loading="lazy" referrerpolicy="no-referrer"><span><b>${escapeHtml(song.title)}</b><small>${artistLink(song)}</small></span></button>`;
  }).join('');
  return `<section class="music-section"><div class="section-heading"><h2>${title}</h2></div><div class="track-grid">${rows}</div></section>`;
}

function mobileLibraryPreview(songs) {
  const picks = songs.slice(0, 6).map((song, i) => {
    known.set(String(song.videoId), song);
    const cover = String(song.thumbnail || '').startsWith('https://') ? highRes(song.thumbnail) : placeholder;
    return `<button type="button" class="mobile-library-pick" data-act="play" data-id="${escapeHtml(song.videoId)}" style="--i:${i}">
      <img src="${escapeHtml(cover)}" alt="" loading="lazy" referrerpolicy="no-referrer">
      <span>${escapeHtml(song.title || 'เพลง')}</span>
      <small>${escapeHtml(song.artist || 'ศิลปิน')}</small>
    </button>`;
  }).join('');

  return `<section class="mobile-library" aria-label="คลังเพลงบนโทรศัพท์">
    <div class="mobile-library-head"><h2>คลังเพลง</h2><button type="button" class="mobile-more" aria-label="ตัวเลือกเพิ่มเติม">•••</button></div>
    <div class="mobile-library-picks">${picks}</div>
    <div class="mobile-library-links">
      <button type="button" data-library-route="lists"><span class="library-symbol playlist-symbol">☷</span><b>เพลย์ลิสต์</b><span>›</span></button>
      <button type="button" data-library-route="charts"><span class="library-symbol chart-symbol">▥</span><b>เพลงฮิต</b><span>›</span></button>
      <button type="button" data-library-route="favs"><span class="library-symbol heart-symbol">♡</span><b>เพลงโปรด</b><span>›</span></button>
      <button type="button" data-library-route="browse"><span class="library-symbol note-symbol">♫</span><b>ค้นหาเพลงเพิ่ม</b><span>›</span></button>
    </div>
  </section>`;
}

function renderHome(songs) {
  results.innerHTML = `<h1 class="page-title">หน้าหลัก</h1>
    ${mobileLibraryPreview(songs)}
    ${carousel('เพลงฮิตตอนนี้', songs.slice(0, 8))}
    ${trackGrid('ฟังต่อ', songs.slice(8, 20))}
    ${stations()}`;
}

function renderRadio(songs) {
  results.innerHTML = `<h1 class="page-title">วิทยุ</h1>${stations()}${trackGrid('กำลังเล่นในสถานี', songs.slice(0, 12))}`;
}

function showFavs() {
  leaveSearch();
  if (favs.length) list_(`เพลงโปรด ${favs.length} เพลง`, favs);
  else showState(icons.heart, 'ยังไม่มีเพลงโปรด', 'กดรูปหัวใจที่เพลงเพื่อเก็บไว้ที่นี่');
  results.dataset.view = 'favs';
}

async function showCharts() {
  const mine = leaveSearch();
  results.dataset.view = 'charts';
  results.innerHTML = '<h2>กำลังโหลดเพลงฮิต</h2>' + '<div class="skeleton"></div>'.repeat(4);
  try {
    const songs = await getCharts();
    if (mine === view) list_('เพลงฮิตในไทย', songs);
  } catch {
    if (mine === view) showState(icons.waves, 'ยังไม่ได้ค้นหา', 'โหลดเพลงฮิตไม่ได้ พิมพ์ชื่อเพลงหรือศิลปินเพื่อค้นหา');
  }
}

async function showHome() {
  const mine = leaveSearch();
  results.dataset.view = 'home';
  results.innerHTML = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
  try {
    const songs = await getCharts();
    if (mine === view) renderHome(songs);
  } catch {
    if (mine === view) showState(icons.waves, 'เปิดหน้าแรกไม่ได้', 'ลองเปิด server.py แล้วกดปุ่มลองอีกครั้ง', true);
  }
}

async function showNew() {
  const mine = leaveSearch();
  results.dataset.view = 'new';
  results.innerHTML = '<h2>กำลังโหลดเพลงมาแรง</h2>' + '<div class="skeleton"></div>'.repeat(5);
  try {
    const songs = await getCharts();
    if (mine === view) {
      results.innerHTML = `<h1 class="page-title">มาแรง</h1>${carousel('กำลังมาแรงในไทย', songs.slice(0, 10))}`;
    }
  } catch {
    if (mine === view) showState(icons.waves, 'โหลดเพลงมาแรงไม่ได้', 'ลองใหม่อีกครั้ง', true);
  }
}

async function showRadio() {
  const mine = leaveSearch();
  results.dataset.view = 'radio';
  results.innerHTML = '<div class="radio-hero skeleton-hero"></div>';
  try {
    const songs = await getCharts();
    if (mine === view) renderRadio(songs);
  } catch {
    if (mine === view) showState(icons.waves, 'โหลดวิทยุไม่ได้', 'ลองใหม่อีกครั้ง', true);
  }
}

function showBrowse() {
  leaveSearch();
  results.dataset.view = 'browse';
  showState(icons.note, 'ค้นหาเพลงที่อยากฟัง', 'พิมพ์ชื่อเพลงหรือศิลปินด้านบน แล้วเริ่มฟังได้เลย');
  input.focus();
}

form.addEventListener('submit', () => { setActiveView('browse'); view++; results.dataset.view = 'search'; });
document.querySelector('.tabs').addEventListener('click', event => {
  const target = event.target.closest('[data-view]')?.dataset.view;
  if (!target) return;
  setActiveView(target);
  if (target === 'home') showHome();
  if (target === 'browse') showBrowse();
  if (target === 'new') showNew();
  if (target === 'radio') showRadio();
  if (target === 'favs') showFavs();
  if (target === 'charts') showCharts();
});

document.querySelector('.mobile-nav')?.addEventListener('click', event => {
  const target = event.target.closest('[data-view]')?.dataset.view;
  if (!target) return;
  const desktopButton = document.querySelector(`.tabs [data-view="${target}"]`);
  desktopButton?.click();
});

results.addEventListener('click', event => {
  const target = event.target.closest('[data-view]')?.dataset.view;
  if (target) {
    setActiveView(target);
    if (target === 'charts') showCharts();
  }
  const route = event.target.closest('[data-library-route]')?.dataset.libraryRoute;
  if (route === 'lists' && typeof showLists === 'function') showLists();
  if (route === 'charts') showCharts();
  if (route === 'favs') showFavs();
  if (route === 'browse') showBrowse();
});

let toastTimer;
function toast(text) {
  const box = document.querySelector('#toast');
  box.textContent = text;
  box.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { box.hidden = true; }, 3000);
}

const playerBox = document.querySelector('#player');
let queue = [], current = 0, ytPlayer, ytReady;
let shuffleEnabled = false;
let repeatEnabled = false;
let lyricFrame;
let lyricLines = [];
let lyricWords = [];
let lastLyricTarget;
let lastLyricLine = -1;
let progressTimer;
const expanded = document.querySelector('#expandedPlayer');
const artPlaceholder = placeholder;

function loadYouTube() {
  ytReady ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = () => { ytReady = undefined; script.remove(); reject(); };
    window.onYouTubeIframeAPIReady = () => {
      ytPlayer = new YT.Player('yt', {
        width: 200, height: 200,
        playerVars: {
          playsinline: 1,
          enablejsapi: 1,
          origin: /^https?:$/.test(window.location.protocol) ? window.location.origin : undefined,
          rel: 0
        },
        events: {
          onReady: resolve,
          onStateChange: e => {
            if (e.data === YT.PlayerState.ENDED) {
              if (repeatEnabled) playCurrent();
              else if (shuffleEnabled) playRandom();
              else step(1);
            }
            updatePlayButton(e.data === YT.PlayerState.PLAYING);
          },
          onError: event => {
            const messages = {
              2: 'รหัสเพลงไม่ถูกต้อง',
              5: 'เบราว์เซอร์เล่นวิดีโอนี้ไม่ได้',
              100: 'ไม่พบเพลงนี้ หรือเพลงถูกลบแล้ว',
              101: 'เพลงนี้ไม่อนุญาตให้ฝังในเว็บ',
              150: 'เพลงนี้ไม่อนุญาตให้ฝังในเว็บ',
              153: 'YouTube ปฏิเสธการเล่นจากเว็บนี้'
            };
            updatePlayButton(false);
            toast(`${messages[Number(event?.data)] || 'เพลงนี้เล่นบนเว็บไม่ได้'} กด ⋯ แล้วเลือก “เปิดใน YouTube” เพื่อฟังต่อ`);
          }
        }
      });
    };
    document.head.append(script);
  });
  return ytReady;
}

function showNow() {
  const song = queue[current];
  document.querySelector('.expanded-star[data-expanded="fav"]').setAttribute('aria-pressed', isFav(song.videoId));
  // เปลี่ยนเพลงตอนแผงเปิดอยู่ ให้โหลดเนื้อเพลงใหม่ตาม
  const panel = document.querySelector('#lyrics').classList;
  if (panel.contains('lyrics-open') && !panel.contains('closing') && song !== lyricSong) loadLyrics();
  document.querySelector('#nowTitle').textContent = song.title;
  document.querySelector('#nowMeta').textContent = `${song.artist} (${current + 1}/${queue.length})`;
  const cover = highRes(song.thumbnail) || artPlaceholder;
  document.querySelector('#miniCoverImage').src = cover;
  document.querySelector('#expandedArt').src = cover;
  document.querySelector('#expandedTitle').textContent = song.title || 'ไม่ทราบชื่อเพลง';
  document.querySelector('#expandedArtist').textContent = song.artist || 'ไม่ทราบศิลปิน';
  document.querySelector('#expandedPlayer').style.setProperty('--art', `url("${cover}")`);
  const openYouTube = document.querySelector('#openYouTube');
  if (openYouTube) openYouTube.href = `https://www.youtube.com/watch?v=${encodeURIComponent(song.videoId)}`;
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
}

function updatePlayButton(playing) {
  document.querySelector('#expandedPlayIcon').setAttribute('d', playing ? 'M7 5h3v14H7zM14 5h3v14h-3z' : 'M7 4v16l13-8z');
  document.querySelector('[data-player="toggle"] #playIcon')?.setAttribute('d', playing ? 'M7 5h3v14H7zM14 5h3v14h-3z' : 'M7 4v16l13-8z');
}

function updateProgress() {
  if (!ytPlayer || typeof ytPlayer.getDuration !== 'function') return;
  const duration = ytPlayer.getDuration();
  const elapsed = ytPlayer.getCurrentTime();
  if (!duration) return;
  const progress = (elapsed / duration) * 100;
  document.querySelector('#expandedProgress').value = progress;
  document.querySelector('#miniProgress').value = progress;
  document.querySelector('#expandedElapsed').textContent = formatTime(elapsed);
  document.querySelector('#expandedRemaining').textContent = `-${formatTime(duration - elapsed)}`;
}

function openExpanded() {
  if (!queue.length) return toast('กรุณาเปิดเพลงก่อน');
  clearTimeout(closeExpanded.timer);
  expanded.classList.remove('closing');
  expanded.hidden = false;
  document.body.classList.add('expanded-open');
  updateProgress();
}

function closeExpanded() {
  if (expanded.hidden) return;
  expanded.classList.add('closing');
  clearTimeout(closeExpanded.timer);
  closeExpanded.timer = setTimeout(() => {
    expanded.hidden = true;
    expanded.classList.remove('closing');
    document.body.classList.remove('expanded-open');
  }, 320);
}

function togglePlayback() {
  if (!ytPlayer) return playCurrent();
  const state = ytPlayer.getPlayerState?.();
  if (state === YT.PlayerState.PLAYING) ytPlayer.pauseVideo();
  else ytPlayer.playVideo();
}

function playRandom() {
  if (!queue.length) return;
  let next = current;
  if (queue.length > 1) while (next === current) next = Math.floor(Math.random() * queue.length);
  current = next;
  playCurrent();
}

function toggleMode(mode) {
  if (mode === 'shuffle') shuffleEnabled = !shuffleEnabled;
  if (mode === 'repeat') repeatEnabled = !repeatEnabled;
  const enabled = mode === 'shuffle' ? shuffleEnabled : repeatEnabled;
  document.querySelectorAll(`[data-player="${mode}"], [data-expanded="${mode}"]`).forEach(button => button.setAttribute('aria-pressed', enabled));
  toast(`${mode === 'shuffle' ? 'สุ่มเพลง' : 'เล่นซ้ำ'}: ${enabled ? 'เปิด' : 'ปิด'}`);
}

async function playCurrent() {
  playerBox.hidden = false;
  document.body.classList.add('playing');
  showNow();
  clearInterval(progressTimer);
  progressTimer = setInterval(updateProgress, 500);
  try {
    await loadYouTube();
    if (!playerBox.hidden) ytPlayer.loadVideoById(queue[current].videoId);
  } catch { toast('โหลดตัวเล่นเพลงไม่ได้ กด “เปิดเพลง” แทน'); }
}
function step(direction) {
  if (!queue[current + direction]) return;
  current += direction;
  playCurrent();
}

function closeLyrics() {
  cancelAnimationFrame(lyricFrame);
  lyricFrame = undefined;
  const box = document.querySelector('#lyrics');
  if (box.hidden) return;
  document.querySelector('[data-player="lyrics"]').setAttribute('aria-pressed', 'false');
  box.classList.add('closing');
  clearTimeout(closeLyrics.timer);
  closeLyrics.timer = setTimeout(() => {
    box.hidden = true;
    box.classList.remove('lyrics-open', 'closing');
    document.body.classList.remove('lyrics-open');
  }, 300);
  lyricLines = [];
}

function syncLyrics() {
  if (!ytPlayer || !lyricLines.length) return;
  const now = ytPlayer.getCurrentTime() * 1000;
  let active = -1;
  lyricLines.forEach((line, index) => {
    if (Number(line.dataset.start) <= now) active = index;
  });
  if (active !== lastLyricLine) {
    lyricLines.forEach((line, index) => line.classList.toggle('on', index === active));
    lastLyricLine = active;
  }
  let activeWord = null;
  lyricWords.forEach(word => {
    const start = Number(word.dataset.wordStart);
    const end = Number(word.dataset.wordEnd);
    const isActive = start <= now && (!end || now < end);
    const isPassed = Boolean(end) && end <= now;
    const progress = end > start ? Math.min(1, Math.max(0, (now - start) / (end - start))) : (isPassed ? 1 : 0);
    word.classList.toggle('active', isActive);
    word.classList.toggle('passed', isPassed);
    word.style.setProperty('--word-progress', `${progress * 100}%`);
    if (isActive) activeWord = word;
  });
  // Highlight changes every word, but scroll once per lyric line so the panel does not jitter.
  const target = active >= 0 ? lyricLines[active] : activeWord;
  if (target && target !== lastLyricTarget) {
    target.scrollIntoView({ block: 'center', behavior: 'smooth' });
    lastLyricTarget = target;
  }
}

function startLyricSync() {
  cancelAnimationFrame(lyricFrame);
  const tick = () => {
    const box = document.querySelector('#lyrics');
    if (box.hidden || !lyricLines.length) return;
    syncLyrics();
    lyricFrame = requestAnimationFrame(tick);
  };
  lyricFrame = requestAnimationFrame(tick);
}

const lyricSegmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('th', { granularity: 'word' })
  : null;

function approximateLyricWords(text, start, end) {
  const pieces = lyricSegmenter
    ? [...lyricSegmenter.segment(String(text || ''))].map(part => part.segment)
    : String(text || '').match(/\s+|[^\s]+/g) || [];
  const visible = pieces.filter(piece => piece.trim());
  if (!visible.length) return [];
  const duration = Math.max(Number(end) - Number(start), 1000, visible.length * 90);
  let index = 0;
  return pieces.map(piece => {
    if (!piece.trim()) return { text: piece };
    const wordStart = Number(start) + Math.round(duration * index / visible.length);
    const wordEnd = Number(start) + Math.round(duration * (index + 1) / visible.length);
    index += 1;
    return { text: piece, start: wordStart, end: wordEnd };
  });
}

function drawLyrics(payload, song) {
  const data = payload?.data || payload || {};
  const box = document.querySelector('#lyrics');
  const lines = document.querySelector('#lines');
  document.querySelector('#lyricsTitle').textContent = 'เนื้อเพลง';
  const timed = Array.isArray(data.timed_lyrics) ? data.timed_lyrics : [];
  if (timed.length) {
    lines.innerHTML = timed.map((line, index) => {
      const text = line.text || line.content || '';
      const start = Number(line.start_time ?? line.start ?? 0);
      const nextStart = Number(timed[index + 1]?.start_time ?? timed[index + 1]?.start ?? 0);
      const lineEnd = Number(line.end_time ?? line.end ?? (nextStart || start + 3000));
      const exactWords = Array.isArray(line.words) ? line.words : [];
      const words = exactWords.length ? exactWords : approximateLyricWords(text, start, lineEnd);
      const content = words.length
        ? words.map(word => {
          const wordText = String(word.text ?? word.word ?? '');
          // Lyrica keeps spaces as timed items. Preserve them as text nodes so Thai/English wrapping stays natural.
          if (!wordText.trim()) return escapeHtml(wordText);
          const wordStart = Number(word.start ?? word.start_time ?? 0);
          const wordEnd = Number(word.end ?? word.end_time ?? 0);
          return `<span class="lyric-word" data-word-start="${wordStart}" data-word-end="${wordEnd}">${escapeHtml(wordText)}</span>`;
        }).join('')
        : escapeHtml(text);
      return `<button type="button" data-start="${start}" data-index="${index}">${content}</button>`;
    }).join('');
  } else if (data.lyrics) {
    lines.innerHTML = data.lyrics.split(/\r?\n/).map(line => `<p>${escapeHtml(line || ' ')}</p>`).join('');
  } else {
    lines.innerHTML = '<p>ไม่พบเนื้อเพลงสำหรับเพลงนี้</p>';
  }
  lyricLines = [...lines.querySelectorAll('[data-start]')];
  lyricWords = [...lines.querySelectorAll('[data-word-start]')];
  lastLyricTarget = undefined;
  lastLyricLine = -1;
  box.hidden = false;
  cancelAnimationFrame(lyricFrame);
  if (lyricLines.length) startLyricSync();
  syncLyrics();
}

function openLyrics() {
  if (document.body.classList.contains('lyrics-open')) return closeLyrics(); // กดซ้ำเพื่อปิด
  if (!queue[current]) return toast('กรุณาเปิดเพลงก่อน');
  return loadLyrics();
}

let lyricSong;
async function loadLyrics() {
  const song = queue[current];
  lyricSong = song;
  cancelAnimationFrame(lyricFrame);
  lyricLines = [];
  const box = document.querySelector('#lyrics');
  const lines = document.querySelector('#lines');
  clearTimeout(closeLyrics.timer);
  box.classList.remove('closing');
  box.classList.add('lyrics-open');
  document.body.classList.add('lyrics-open');
  box.hidden = false;
  document.querySelector('#lyricsTitle').textContent = 'เนื้อเพลง';
  document.querySelector('[data-player="lyrics"]').setAttribute('aria-pressed', 'true');
  lines.innerHTML = '<p>กำลังค้นหาเนื้อเพลง…</p>';
  try {
    const response = await fetch(`/api/lyrics?${new URLSearchParams({ artist: song.artist || '', song: song.title || '', word: 'true' })}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'โหลดเนื้อเพลงไม่ได้');
    if (!box.classList.contains('lyrics-open') || box.classList.contains('closing') || queue[current] !== song) return; // ปิดหรือเปลี่ยนเพลงไปแล้ว
    drawLyrics(data, song);
  } catch (error) {
    if (queue[current] !== song) return;
    lines.innerHTML = `<p>${escapeHtml(error.message)}</p>`;
  }
}

document.querySelector('#lyricsClose')?.addEventListener('click', closeLyrics);

playerBox.addEventListener('click', event => {
  const action = event.target.closest('[data-player]')?.dataset.player;
  // เปิดจอเล่นเพลงเต็มจากรูปปกเท่านั้น ป้องกันการคลิกพื้นที่ว่างแล้วเด้งจอใหญ่
  if (!action) return;
  if (action === 'prev') step(-1);
  if (action === 'next') step(1);
  if (action === 'lyrics') openLyrics();
  if (action === 'toggle') togglePlayback();
  if (action === 'shuffle') toggleMode('shuffle');
  if (action === 'repeat') toggleMode('repeat');
  if (action === 'close') {
    ytPlayer?.stopVideo?.();
    playerBox.hidden = true;
    document.body.classList.remove('playing');
    queue = [];
  }
});

document.querySelector('#miniCover').addEventListener('click', openExpanded);
document.querySelector('#expandedClose').addEventListener('click', closeExpanded);
expanded.addEventListener('click', event => {
  const action = event.target.closest('[data-expanded]')?.dataset.expanded;
  if (action === 'prev') step(-1);
  if (action === 'next') step(1);
  if (action === 'toggle') togglePlayback();
  if (action === 'lyrics') openLyrics();
  if (action === 'fav' && queue[current]) {
    const song = queue[current];
    favs = isFav(song.videoId) ? favs.filter(s => s.videoId !== song.videoId) : [song, ...favs];
    try { localStorage.setItem('music-favs', JSON.stringify(favs)); } catch { toast('เบราว์เซอร์ไม่ให้บันทึก'); }
    showNow();
    if (results.dataset.view === 'favs') showFavs();
  }
  if (action === 'shuffle') toggleMode('shuffle');
  if (action === 'repeat') toggleMode('repeat');
});
document.querySelector('#expandedProgress').addEventListener('input', event => {
  if (!ytPlayer || !ytPlayer.getDuration) return;
  ytPlayer.seekTo(ytPlayer.getDuration() * Number(event.target.value) / 100, true);
});
document.querySelector('#miniProgress').addEventListener('input', event => {
  if (!ytPlayer || !ytPlayer.getDuration) return;
  ytPlayer.seekTo(ytPlayer.getDuration() * Number(event.target.value) / 100, true);
});
document.addEventListener('keydown', event => { if (event.key === 'Escape' && !expanded.hidden) closeExpanded(); });

results.addEventListener('click', event => {
  const q = event.target.closest('[data-q]')?.dataset.q;
  if (q) { input.value = q; form.requestSubmit(); }
});

results.addEventListener('click', async event => {
  const button = event.target.closest('[data-act]');
  if (!button) return;
  const { act, id } = button.dataset;
  const song = known.get(id);
  if (act === 'play') {
    queue = [...results.querySelectorAll('[data-act="play"]')].map(b => known.get(b.dataset.id));
    current = queue.findIndex(s => s.videoId === id);
    playCurrent();
  } else if (act === 'queue') {
    if (!queue.length) { queue = [song]; current = 0; playCurrent(); }
    else { queue.push(song); showNow(); toast('เพิ่มในคิวแล้ว'); }
  } else if (act === 'fav') {
    favs = isFav(id) ? favs.filter(s => s.videoId !== id) : [song, ...favs];
    try { localStorage.setItem('music-favs', JSON.stringify(favs)); } catch { toast('เบราว์เซอร์ไม่ให้บันทึก'); }
    button.setAttribute('aria-pressed', isFav(id));
    if (results.dataset.view === 'favs') showFavs();
  } else if (act === 'copy') {
    const link = `https://music.youtube.com/watch?v=${encodeURIComponent(id)}`;
    try { await navigator.clipboard.writeText(link); toast('คัดลอกลิงก์แล้ว'); }
    catch { toast(link); }
  }
});

showHome();

// Liquid glass: หักเหแสงตรงขอบกระจก (รองรับเฉพาะเบราว์เซอร์ตระกูล Chromium)
if (window.chrome) {
  const map = '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="60" preserveAspectRatio="none"><defs><linearGradient id="x"><stop offset="0" stop-color="#f00"/><stop offset=".08" stop-color="#800000"/><stop offset=".92" stop-color="#800000"/><stop offset="1" stop-color="#000"/></linearGradient><linearGradient id="y" x2="0" y2="1"><stop offset="0" stop-color="#0f0"/><stop offset=".3" stop-color="#008000"/><stop offset=".7" stop-color="#008000"/><stop offset="1" stop-color="#000"/></linearGradient></defs><rect width="400" height="60" fill="url(#x)"/><rect width="400" height="60" fill="url(#y)" style="mix-blend-mode:screen"/></svg>';
  document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="liquid" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feImage href="data:image/svg+xml,${encodeURIComponent(map)}" x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="map"/><feDisplacementMap in="SourceGraphic" in2="map" scale="28" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`);
  document.documentElement.classList.add('refract');
}

// ปุ่มยืดหยุ่น: กดค้างแล้วพอง ลากแล้วยืดตามนิ้ว ปล่อยแล้วเด้ง
const JELLY = '.expanded-close, .expanded-star, .expanded-control, .expanded-play, .ic, .search button, .dots, .chip, .toolbar .btn, .hero-go';
document.addEventListener('pointerdown', event => {
  const el = event.target.closest(JELLY);
  if (!el || event.button !== 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const { clientX: x0, clientY: y0, pointerId } = event;
  el.classList.add('jelly-down');
  el.style.scale = '1.3';
  const move = e => {
    if (e.pointerId !== pointerId) return;
    // แรงต้าน: ยิ่งลากไกล ยิ่งขยับเพิ่มน้อยลง
    const dx = Math.tanh((e.clientX - x0) / 120), dy = Math.tanh((e.clientY - y0) / 120);
    el.style.translate = `${dx * 18}px ${dy * 18}px`;
    el.style.scale = `${1.3 + Math.abs(dx) * .3 - Math.abs(dy) * .12} ${1.3 + Math.abs(dy) * .3 - Math.abs(dx) * .12}`;
  };
  const up = e => {
    if (e.pointerId !== pointerId) return;
    el.classList.remove('jelly-down');
    el.style.scale = el.style.translate = '';
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', up);
    removeEventListener('pointercancel', up);
  };
  addEventListener('pointermove', move);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
});

// ตัวเลื่อนกระจก: เติมสีตามตำแหน่ง และยืดตามความเร็วตอนลาก
const sliders = [...document.querySelectorAll('input[type="range"]')];
const paintSlider = el => el.style.setProperty('--p', (el.value - el.min) / (el.max - el.min));
setInterval(() => sliders.forEach(paintSlider), 200);
sliders.forEach(el => {
  let last = Number(el.value), timer;
  paintSlider(el);
  el.addEventListener('input', () => {
    paintSlider(el);
    const speed = Math.min(Math.abs(el.value - last) / 12, .35);
    last = Number(el.value);
    el.style.setProperty('--sx', 1 + speed);
    el.style.setProperty('--sy', 1 - speed / 2);
    clearTimeout(timer);
    timer = setTimeout(() => { el.style.removeProperty('--sx'); el.style.removeProperty('--sy'); }, 90);
  });
});
