// ฟีเจอร์เพิ่มเติมแบบ Apple Music เว็บ: คลังเพลง เล่นล่าสุด ปักหมุด เมนู ⋯ คิว เล่นอัตโนมัติ เรียงเพลง สรุปการฟัง
// ต้องโหลดหลัง app.js และ features.js

// ---------- ข้อมูลในเครื่อง ----------
const asArray = v => Array.isArray(v) ? v : [];
let saved = asArray(read('music-saved', []));      // เพลงในคลัง
let albumsSaved = asArray(read('music-albums', []));
let recent = asArray(read('music-recent', []));
let pins = asArray(read('music-pins', []));
let disliked = asArray(read('music-less', []));    // videoId ที่ขอให้แนะนำน้อยลง
let plays = read('music-plays', {});               // { ปี: { videoId: { song, n } } }
const prefs = Object.assign({ autoplay: true, repeat: 'off', volume: 80, hidden: [] }, read('music-prefs', {}));
const savePrefs = () => write('music-prefs', prefs);
const allowed = songs => songs.filter(s => s?.videoId && !disliked.includes(s.videoId));
const inList = (list, id) => list.some(s => s.videoId === id);
const emptyState = (title, text) => showState(icons.note, title, text);

// ---------- มุมมองคลังเพลง ----------
function openView(name) {
  leaveSearch();
  results.dataset.view = name;
  setActiveView(name);
  scrollTo(0, 0);
}
const songList = (title, songs) => { results.innerHTML = `<h1 class="page-title">${title}</h1><ul class="songs">${songs.map(songRow).join('')}</ul>`; };
const albumCard = a => `<button type="button" class="music-card" data-album="${escapeHtml(a.id)}"><span class="music-card-art"><img src="${escapeHtml(coverOf(a))}" alt="" referrerpolicy="no-referrer"></span><span class="music-card-title">${escapeHtml(a.title)}</span><span class="music-card-meta">${escapeHtml(a.year || '')}</span></button>`;

const views = {
  recent() {
    openView('recent');
    if (!recent.length) return emptyState('ยังไม่มีเพลงที่เล่น', 'เพลงที่คุณเปิดจะแสดงที่นี่');
    songList('เล่นล่าสุด', recent);
  },
  songs() {
    openView('songs');
    if (!saved.length) return emptyState('คลังเพลงยังว่าง', 'กด ⋯ ที่เพลง แล้วเลือก "เพิ่มในคลัง"');
    songList('เพลง', saved);
  },
  albums() {
    openView('albums');
    if (!albumsSaved.length) return emptyState('ยังไม่มีอัลบั้ม', 'เปิดอัลบั้มจากหน้าศิลปิน แล้วกด "เพิ่มในคลัง"');
    results.innerHTML = `<h1 class="page-title">อัลบั้ม</h1><div class="cards-grid">${albumsSaved.map(albumCard).join('')}</div>`;
  },
  artists() {
    openView('artists');
    const map = new Map();
    [...saved, ...favs].forEach(s => { const name = String(s.artist || '').split(', ')[0]; if (name && !map.has(name)) map.set(name, s); });
    if (!map.size) return emptyState('ยังไม่มีศิลปิน', 'ศิลปินของเพลงในคลังและเพลงโปรดจะแสดงที่นี่');
    results.innerHTML = `<h1 class="page-title">ศิลปิน</h1><div class="cards-grid">${[...map].sort((a, b) => a[0].localeCompare(b[0], 'th')).map(([name, s]) =>
      `<button type="button" class="person" data-artist="${escapeHtml(name)}" data-artist-id="${escapeHtml(s.artistId || '')}"><img src="${escapeHtml(coverOf(s))}" alt="" referrerpolicy="no-referrer"><span>${escapeHtml(name)}</span></button>`).join('')}</div>`;
  },
  replay(pick) {
    openView('replay');
    const year = new Date().getFullYear();
    const years = Object.keys(plays).sort().reverse();
    if (!years.length) return emptyState('ยังไม่มีสถิติ', 'ฟังเพลงสักหน่อย แล้วกลับมาดูสรุปของปีนี้');
    const show = y => {
      const rows = Object.values(plays[y]).sort((a, b) => b.n - a.n);
      const artists = {};
      rows.forEach(r => { const name = String(r.song.artist || 'ไม่ทราบศิลปิน').split(', ')[0]; artists[name] = (artists[name] || 0) + r.n; });
      const top = Object.entries(artists).sort((a, b) => b[1] - a[1]).slice(0, 5);
      results.innerHTML = `<h1 class="page-title">สรุปการฟัง ${Number(y) + 543}</h1>
        <p>${years.map(v => `<button type="button" class="chip${v === y ? ' on' : ''}" data-year="${escapeHtml(v)}">${Number(v) + 543}</button>`).join(' ')}</p>
        <p class="meta">เล่นทั้งหมด ${rows.reduce((t, r) => t + r.n, 0)} ครั้ง • ${rows.length} เพลง</p>
        <h2>ศิลปินที่ฟังบ่อย</h2><ol>${top.map(([name, n]) => `<li>${escapeHtml(name)} <span class="meta">${n} ครั้ง</span></li>`).join('')}</ol>
        <h2>เพลงที่ฟังบ่อย</h2><ul class="songs">${rows.slice(0, 25).map(r => songRow(r.song, 0)).join('')}</ul>`;
    };
    show(plays[pick] ? pick : plays[year] ? String(year) : years[0]);
  }
};
results.addEventListener('click', e => { const y = e.target.closest('[data-year]')?.dataset.year; if (y) views.replay(y); });
$('.tabs').addEventListener('click', e => {
  const name = e.target.closest('[data-view]')?.dataset.view;
  if (views[name]) views[name]();
});

// ---------- หน้าหลัก: เล่นล่าสุด + แนะนำสำหรับคุณ ----------
const baseHome = renderHome;
renderHome = songs => {
  baseHome(allowed(songs));
  const title = results.querySelector('.page-title');
  if (!recent.length || !title) return;
  title.insertAdjacentHTML('afterend', `<section class="music-section"><div class="section-heading"><h2>เล่นล่าสุด</h2></div><div class="music-carousel">${recent.slice(0, 10).map(musicCard).join('')}</div></section>`);
  const artist = String(recent[0].artist || '').split(', ')[0];
  const mine = view;
  if (artist) api(`/api/search?q=${encodeURIComponent(artist)}`).then(data => {
    const picks = allowed(asArray(data.songs)).filter(s => !inList(recent, s.videoId)).slice(0, 10);
    if (mine !== view || results.dataset.view !== 'home' || !picks.length) return;
    results.insertAdjacentHTML('beforeend', `<section class="music-section"><div class="section-heading"><h2>เพราะคุณฟัง ${escapeHtml(artist)}</h2></div><div class="music-carousel">${picks.map(musicCard).join('')}</div></section>`);
  }).catch(() => {});
};

// ---------- หน้าค้นหา: หมวดหมู่ ----------
showBrowse = () => {
  leaveSearch();
  results.dataset.view = 'browse';
  const cats = [['ไทยป็อป', 'เพลงไทยป็อปใหม่'], ['ลูกทุ่ง', 'เพลงลูกทุ่งฮิต'], ['ฮิปฮอป', 'ฮิปฮอปไทย'], ['อินดี้', 'เพลงอินดี้ไทย'], ['ร็อก', 'เพลงร็อกไทย'], ['เคป็อป', 'K-pop hits'], ['เจป็อป', 'J-pop hits'], ['สากล', 'global top hits'], ['อาร์แอนด์บี', 'R&B hits'], ['แจ๊ส', 'jazz classics'], ['คลาสสิก', 'classical music'], ['ออกกำลังกาย', 'workout music'], ['นอนหลับ', 'เพลงกล่อมนอน'], ['ปาร์ตี้', 'เพลงปาร์ตี้'], ['อกหัก', 'เพลงอกหัก'], ['ยุค 90', 'เพลงไทยยุค 90']];
  results.innerHTML = `<h1 class="page-title">เลือกดูตามหมวดหมู่</h1><div class="station-grid">${cats.map(([t, q]) => stationCard(t, q)).join('')}</div>`;
  input.focus();
};

// ---------- อัลบั้ม ----------
showAlbum = async id => {
  const mine = leaveSearch();
  results.dataset.view = 'album';
  results.innerHTML = '<div class="skeleton"></div>'.repeat(4);
  try {
    const album = await api(`/api/album?id=${encodeURIComponent(id)}`);
    if (mine !== view) return;
    const songs = asArray(album.songs);
    songList(escapeHtml(album.title), songs);
    const info = { id, title: album.title, thumbnail: album.thumbnail || songs[0]?.thumbnail, year: album.year };
    const bar = document.createElement('p');
    bar.className = 'album-actions';
    const addAlbum = document.createElement('button'), pin = document.createElement('button');
    const label = () => {
      addAlbum.textContent = albumsSaved.some(a => a.id === id) ? 'เอาออกจากคลัง' : 'เพิ่มในคลัง';
      pin.textContent = isPinned('album', id) ? 'เลิกปักหมุด' : 'ปักหมุด';
    };
    [addAlbum, pin].forEach(b => { b.type = 'button'; b.className = 'chip'; });
    addAlbum.onclick = () => {
      albumsSaved = albumsSaved.some(a => a.id === id) ? albumsSaved.filter(a => a.id !== id) : [info, ...albumsSaved];
      write('music-albums', albumsSaved); label();
    };
    pin.onclick = () => { togglePin('album', id, album.title); label(); };
    label(); bar.append(addAlbum, pin);
    results.querySelector('.page-title').after(bar);
  } catch (error) {
    if (mine === view) showState(icons.alert, 'เปิดอัลบั้มไม่ได้', error.message);
  }
};

// ---------- ปักหมุด ----------
const isPinned = (type, key) => pins.some(p => p.type === type && p.key === key);
function togglePin(type, key, name) {
  if (isPinned(type, key)) pins = pins.filter(p => !(p.type === type && p.key === key));
  else if (pins.length >= 6) return toast('ปักหมุดได้สูงสุด 6 รายการ');
  else pins.push({ type, key, name, song: type === 'song' ? known.get(key) : undefined });
  write('music-pins', pins);
  drawPins();
}
function drawPins() {
  $('#pins').innerHTML = pins.length ? '<p class="nav-label">ปักหมุด</p>' + pins.map((p, i) => `<button type="button" data-pin="${i}">${escapeHtml(p.name)}</button>`).join('') : '';
}
$('#pins').addEventListener('click', e => {
  const p = pins[e.target.closest('[data-pin]')?.dataset.pin];
  if (!p) return;
  if (p.type === 'album') showAlbum(p.key);
  if (p.type === 'playlist') {
    const i = playlists.findIndex(l => l.name === p.key);
    if (i < 0) return togglePin('playlist', p.key);
    setActiveView('lists'); showLists(i);
  }
  if (p.type === 'song' && p.song) { queue = [p.song]; current = 0; playCurrent(); }
});

// ---------- เพลย์ลิสต์: สร้าง เปลี่ยนชื่อ ปักหมุด ----------
const baseLists = showLists;
showLists = (index = null) => {
  baseLists(index);
  const list = playlists[index];
  const title = results.querySelector('.page-title');
  const button = (text, run) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = text; b.onclick = run; return b; };
  const askName = (heading, value, done) => {
    openDialog(`<h3>${heading}</h3><input id="listName" maxlength="40" placeholder="ชื่อเพลย์ลิสต์"><button type="button" class="btn" id="listOk">บันทึก</button>`);
    const field = dialog.querySelector('#listName');
    field.value = value;
    dialog.querySelector('#listOk').onclick = () => {
      const name = field.value.trim();
      if (!name) return toast('ใส่ชื่อเพลย์ลิสต์ก่อน');
      if (name !== value && playlists.some(l => l.name === name)) return toast('มีชื่อนี้แล้ว');
      dialog.close(); done(name);
    };
  };
  const bar = document.createElement('p');
  bar.className = 'album-actions';
  if (list) {
    bar.append(
      button('เปลี่ยนชื่อ', () => askName('เปลี่ยนชื่อ', list.name, name => {
        pins.forEach(p => { if (p.type === 'playlist' && p.key === list.name) p.key = p.name = name; });
        write('music-pins', pins); drawPins();
        list.name = name; saveLibrary(); showLists(index);
      })),
      button(isPinned('playlist', list.name) ? 'เลิกปักหมุด' : 'ปักหมุด', () => { togglePin('playlist', list.name, list.name); showLists(index); }));
  } else {
    bar.append(button('+ เพลย์ลิสต์ใหม่', () => askName('เพลย์ลิสต์ใหม่', '', name => { playlists.push({ name, songs: [] }); saveLibrary(); showLists(); })));
  }
  title.after(bar);
};

// ---------- แถบ เล่น / สุ่ม / เรียง / กรอง เหนือรายการเพลง ----------
const seconds = text => String(text || '').split(':').reduce((t, n) => t * 60 + Number(n), 0) || 0;
function addToolbar() {
  const list = results.querySelector('ul.songs');
  if (!list || list.previousElementSibling?.classList.contains('toolbar') || !list.children.length) return;
  const bar = document.createElement('div');
  bar.className = 'toolbar';
  bar.innerHTML = `<button type="button" class="btn" data-all>เล่น</button><button type="button" class="btn" data-mix>สุ่มเล่น</button>
    <input type="search" placeholder="กรองในรายการ" aria-label="กรองในรายการ">
    <select aria-label="เรียงเพลง"><option value="">ลำดับเดิม</option><option value="title">ชื่อเพลง</option><option value="artist">ศิลปิน</option><option value="time">ความยาว</option></select>`;
  list.before(bar);
  const rows = [...list.children];
  const songOf = row => known.get(row.querySelector('[data-act="play"]').dataset.id);
  const start = mix => {
    const songs = rows.filter(r => r.isConnected && !r.hidden).sort((a, b) => [...list.children].indexOf(a) - [...list.children].indexOf(b)).map(songOf);
    if (!songs.length) return;
    if (mix) for (let i = songs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [songs[i], songs[j]] = [songs[j], songs[i]]; }
    queue = songs; current = 0; playCurrent();
  };
  bar.querySelector('[data-all]').onclick = () => start(false);
  bar.querySelector('[data-mix]').onclick = () => start(true);
  bar.querySelector('input').oninput = e => {
    const q = e.target.value.trim().toLowerCase();
    rows.forEach(r => { const s = songOf(r); r.hidden = !`${s.title} ${s.artist} ${s.album || ''}`.toLowerCase().includes(q); });
  };
  bar.querySelector('select').onchange = e => {
    const key = e.target.value;
    const sorted = [...rows];
    if (key) sorted.sort((a, b) => key === 'time'
      ? seconds(songOf(a).duration) - seconds(songOf(b).duration)
      : String(songOf(a)[key] || '').localeCompare(String(songOf(b)[key] || ''), 'th'));
    list.append(...sorted);
  };
}
new MutationObserver(addToolbar).observe(results, { childList: true });

// ---------- เมนู ⋯ ----------
const baseRow = songRow;
songRow = (song, i) => baseRow(song, i).replace('<div class="actions">', `<div class="actions"><button type="button" class="dots" data-menu="${escapeHtml(song.videoId)}" aria-label="ตัวเลือกเพิ่มเติม">⋯</button>`);

const menu = $('#menu');
const closeMenu = () => { menu.hidden = true; };
function playNext(song) {
  if (!queue.length) { queue = [song]; current = 0; return playCurrent(); }
  queue.splice(current + 1, 0, song); showNow(); toast('จะเล่นเป็นเพลงถัดไป');
}
function share(song) {
  const url = `https://music.youtube.com/watch?v=${encodeURIComponent(song.videoId)}`;
  if (navigator.share) return navigator.share({ title: song.title, text: song.artist, url }).catch(() => {});
  navigator.clipboard?.writeText(url).then(() => toast('คัดลอกลิงก์แล้ว'), () => toast(url));
}
function showInfo(song) {
  const count = plays[new Date().getFullYear()]?.[song.videoId]?.n || 0;
  openDialog(`<h3>ข้อมูลเพลง</h3><dl>${[['ชื่อเพลง', song.title], ['ศิลปิน', song.artist], ['อัลบั้ม', song.album], ['ความยาว', song.duration], ['เล่นปีนี้', `${count} ครั้ง`]]
    .filter(r => r[1]).map(([k, v]) => `<dt>${k}</dt><dd>${escapeHtml(v)}</dd>`).join('')}</dl>`);
}
function openMenu(song, x, y, row) {
  if (!song) return;
  const id = song.videoId;
  known.set(String(id), song);
  const list = results.dataset.view === 'lists' && row?.closest('ul.songs') ? playlists[openList] : null;
  const move = step => {
    const i = list.songs.findIndex(s => s.videoId === id), j = i + step;
    if (i < 0 || !list.songs[j]) return;
    [list.songs[i], list.songs[j]] = [list.songs[j], list.songs[i]];
    saveLibrary(); showLists(openList);
  };
  const items = [
    ['เล่นถัดไป', () => playNext(song)],
    ['เพิ่มท้ายคิว', () => { if (!queue.length) return playNext(song); queue.push(song); showNow(); toast('เพิ่มในคิวแล้ว'); }],
    [isFav(id) ? 'เลิกชอบ' : 'ชอบ (เพลงโปรด)', () => {
      favs = isFav(id) ? favs.filter(s => s.videoId !== id) : [song, ...favs];
      write('music-favs', favs);
      results.querySelectorAll('[data-act="fav"]').forEach(b => { if (b.dataset.id === id) b.setAttribute('aria-pressed', isFav(id)); });
      if (queue[current]) showNow();
      if (results.dataset.view === 'favs') showFavs();
    }],
    [disliked.includes(id) ? 'เลิกแนะนำน้อยลง' : 'แนะนำแบบนี้น้อยลง', () => {
      disliked = disliked.includes(id) ? disliked.filter(x => x !== id) : [...disliked, id];
      write('music-less', disliked); toast('บันทึกแล้ว');
    }],
    [inList(saved, id) ? 'เอาออกจากคลัง' : 'เพิ่มในคลัง', () => {
      saved = inList(saved, id) ? saved.filter(s => s.videoId !== id) : [song, ...saved];
      write('music-saved', saved);
      if (results.dataset.view === 'songs') views.songs(); else toast('บันทึกแล้ว');
    }],
    ['เพิ่มลงเพลย์ลิสต์…', () => addToPlaylist(song)],
    list && ['เลื่อนขึ้นในเพลย์ลิสต์', () => move(-1)],
    list && ['เลื่อนลงในเพลย์ลิสต์', () => move(1)],
    list && ['เอาออกจากเพลย์ลิสต์', () => { list.songs = list.songs.filter(s => s.videoId !== id); saveLibrary(); showLists(openList); }],
    [isPinned('song', id) ? 'เลิกปักหมุด' : 'ปักหมุด', () => togglePin('song', id, song.title)],
    song.artist && ['ไปที่ศิลปิน', () => { setActiveView(''); showArtist(song.artistId, song.artist.split(', ')[0]); }],
    ['ข้อมูลเพลง', () => showInfo(song)],
    ['แชร์เพลง', () => share(song)],
    ['เปิดใน YouTube', `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`]
  ].filter(Boolean);
  // ⋯ ในหน้าเล่นเพลง: รวม MV และคาราโอเกะไว้บนสุด (แทนปุ่ม ⋮ มุมขวาบน)
  if (row?.dataset.menu === '') {
    const modes = [...document.querySelectorAll('.mode-buttons button:not(.mode-dots)')];
    items.unshift(...modes.map(button => [button.textContent, () => button.click()]));
  }
  menu.replaceChildren(...items.map(([text, run]) => {
    const link = typeof run === 'string'; // ข้อความคือที่อยู่เว็บ ให้เป็นลิงก์จริง
    const b = document.createElement(link ? 'a' : 'button');
    if (link) Object.assign(b, { href: run, target: '_blank', rel: 'noopener noreferrer' }); else b.type = 'button';
    b.setAttribute('role', 'menuitem'); b.textContent = text;
    b.onclick = () => { closeMenu(); if (!link) run(); };
    return b;
  }));
  menu.hidden = false;
  menu.style.left = `${Math.max(8, Math.min(x, innerWidth - menu.offsetWidth - 8))}px`;
  menu.style.top = `${Math.max(8, Math.min(y, innerHeight - menu.offsetHeight - 8))}px`;
  menu.style.transformOrigin = `${x - menu.offsetLeft}px ${y - menu.offsetTop}px`; // ให้เมนูเด้งออกจากตำแหน่งปุ่ม
  menu.firstChild.focus({ preventScroll: true });
}
document.addEventListener('click', e => {
  const dots = e.target.closest('[data-menu]');
  if (dots) {
    const r = dots.getBoundingClientRect();
    return openMenu(dots.dataset.menu ? known.get(dots.dataset.menu) : queue[current], r.left, r.bottom + 4, dots);
  }
  if (!e.target.closest('#menu')) closeMenu();
});
document.addEventListener('contextmenu', e => {
  const el = e.target.closest('.song, .music-card[data-id], .track, .q-song');
  if (!el) return;
  const song = el.dataset.jump !== undefined ? queue[el.dataset.jump]
    : known.get(el.dataset.id || el.querySelector('[data-id]')?.dataset.id);
  if (!song) return;
  e.preventDefault();
  openMenu(song, e.clientX, e.clientY, el);
});
addEventListener('scroll', closeMenu, { passive: true });
// กด Esc ปิดเมนูก่อน โดยไม่ปิดหน้าเล่นเต็มจอไปด้วย
addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { closeMenu(); e.stopPropagation(); } }, true);
addEventListener('keydown', e => {
  if (e.code === 'Space' && queue.length && !e.target.closest('input, textarea, select, button, a, dialog, [role="link"]')) { e.preventDefault(); togglePlayback(); }
});
const more = document.createElement('button');
more.type = 'button'; more.className = 'expanded-star'; more.textContent = '⋯';
more.dataset.menu = ''; more.setAttribute('aria-label', 'ตัวเลือกเพิ่มเติม');
$('.expanded-head').append(more);

// ---------- เสียง ประวัติการเล่น ----------
const volume = $('#volume');
const applyVolume = () => ytPlayer?.setVolume?.(Number(volume.value));
volume.value = prefs.volume;
volume.addEventListener('input', () => { prefs.volume = Number(volume.value); savePrefs(); applyVolume(); });
function logPlay(song) {
  recent = [song, ...recent.filter(s => s.videoId !== song.videoId)].slice(0, 40);
  write('music-recent', recent);
  const year = new Date().getFullYear();
  const entry = ((plays[year] ??= {})[song.videoId] ??= { song, n: 0 });
  entry.n += 1;
  write('music-plays', plays);
}
const playWithResume = playCurrent;
playCurrent = async () => {
  const song = queue[current];
  if (song) logPlay(song);
  await playWithResume();
  applyVolume();
};

// ---------- เล่นซ้ำ 3 แบบ + เล่นอัตโนมัติ ----------
function paintRepeat() {
  repeatEnabled = prefs.repeat === 'one';
  document.querySelectorAll('[data-player="repeat"], [data-expanded="repeat"]').forEach(b => {
    b.setAttribute('aria-pressed', prefs.repeat !== 'off');
    b.classList.toggle('one', prefs.repeat === 'one');
  });
}
const baseMode = toggleMode;
toggleMode = mode => {
  if (mode !== 'repeat') return baseMode(mode);
  prefs.repeat = { off: 'all', all: 'one', one: 'off' }[prefs.repeat];
  savePrefs(); paintRepeat();
  toast({ off: 'เล่นซ้ำ: ปิด', all: 'เล่นซ้ำทั้งคิว', one: 'เล่นซ้ำเพลงเดียว' }[prefs.repeat]);
};
let filling = false;
const baseStep = step;
step = async direction => {
  if (queue[current + direction]) return baseStep(direction);
  if (direction !== 1 || !queue.length) return;
  if (prefs.repeat === 'all') { current = 0; return playCurrent(); }
  if (!prefs.autoplay || filling) return;
  filling = true;
  const last = queue[current];
  try {
    const data = await api(`/api/search?q=${encodeURIComponent(String(last.artist || last.title).split(', ')[0])}`);
    const more = allowed(asArray(data.songs)).filter(s => !inList(queue, s.videoId)).slice(0, 10);
    if (more.length && queue[current] === last) { queue.push(...more); current += 1; await playCurrent(); }
  } catch { toast('หาเพลงคล้ายกันไม่ได้'); }
  filling = false;
};

// ---------- คิว: เลื่อนลำดับ ล้าง เล่นอัตโนมัติ ----------
const baseQueue = drawQueue;
drawQueue = () => {
  baseQueue();
  $('#autoplay').setAttribute('aria-pressed', prefs.autoplay);
  $('#queueList').querySelectorAll('li').forEach((li, i) => {
    if (!queue[i]) return;
    li.draggable = true; li.dataset.i = i;
    li.insertAdjacentHTML('beforeend', `<button type="button" data-shift="-1" aria-label="เลื่อนขึ้น">↑</button><button type="button" data-shift="1" aria-label="เลื่อนลง">↓</button>`);
  });
};
function moveInQueue(from, to) {
  if (from === to || !queue[from] || !queue[to]) return;
  const playing = queue[current];
  queue.splice(to, 0, ...queue.splice(from, 1));
  current = queue.indexOf(playing);
  showNow(); drawQueue();
}
let dragFrom;
const queueList = $('#queueList');
queueList.addEventListener('dragstart', e => { dragFrom = Number(e.target.closest('li')?.dataset.i); e.dataTransfer.setData('text/plain', ''); });
queueList.addEventListener('dragover', e => e.preventDefault());
queueList.addEventListener('drop', e => { e.preventDefault(); const li = e.target.closest('li'); if (li) moveInQueue(dragFrom, Number(li.dataset.i)); });
queueList.addEventListener('click', e => {
  const b = e.target.closest('[data-shift]');
  if (!b) return;
  e.stopPropagation();
  const i = Number(b.closest('li').dataset.i);
  moveInQueue(i, i + Number(b.dataset.shift));
});
$('#autoplay').onclick = () => { prefs.autoplay = !prefs.autoplay; savePrefs(); $('#autoplay').setAttribute('aria-pressed', prefs.autoplay); };
$('#queueClear').onclick = () => { queue.splice(current + 1); if (queue.length) showNow(); drawQueue(); };

// ---------- ปรับแต่งแถบข้าง ----------
function applySidebar() {
  document.querySelectorAll('.tabs > [data-view]').forEach(b => { b.hidden = prefs.hidden.includes(b.dataset.view); });
}
$('#customize').onclick = () => {
  openDialog('<h3>แถบข้าง</h3>' + [...document.querySelectorAll('.tabs > [data-view]')].filter(b => b.dataset.view !== 'home').map(b =>
    `<label class="check"><input type="checkbox" value="${b.dataset.view}" ${prefs.hidden.includes(b.dataset.view) ? '' : 'checked'}> ${escapeHtml(b.textContent.trim())}</label>`).join(''));
  dialog.querySelectorAll('[type="checkbox"]').forEach(box => { box.onchange = () => {
    prefs.hidden = [...dialog.querySelectorAll('[type="checkbox"]:not(:checked)')].map(x => x.value);
    savePrefs(); applySidebar();
  }; });
};

// ---------- ออกจากระบบ: ล้างข้อมูลส่วนตัวในเครื่องด้วย ----------
const baseSetUser = setUser;
setUser = name => {
  if (!name && user) {
    saved = []; albumsSaved = []; recent = []; pins = []; disliked = []; plays = {};
    ['music-saved', 'music-albums', 'music-recent', 'music-pins', 'music-less', 'music-plays'].forEach(k => localStorage.removeItem(k));
    drawPins();
  }
  baseSetUser(name);
};

applySidebar();
drawPins();
paintRepeat();
if (results.dataset.view === 'home') showHome();

// ---------- หน้าเล่นเพลง: ขยายจากรูปปกเล็กจนเต็มจอ ----------
let wentFullscreen = false, zooms = [];
const artWrap = expanded.querySelector('.expanded-art-wrap');
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const stopZoom = () => { zooms.forEach(z => z.cancel()); zooms = []; };
function zoom(closing) {
  stopZoom();
  if (still()) return;
  const from = $('#miniCover').getBoundingClientRect(), box = expanded.getBoundingClientRect(), art = artWrap.getBoundingClientRect();
  if (!from.width || !art.width) return;
  const run = (el, small, full) => zooms.push(el.animate(closing ? [full, small] : [small, full],
    { duration: closing ? 300 : 520, easing: 'cubic-bezier(.32,.72,0,1)', fill: closing ? 'forwards' : 'none' }));
  // พื้นหลังเปิดออกจากกรอบรูปเล็ก ส่วนรูปใหญ่เลื่อนและขยายออกมาจากตำแหน่งเดียวกัน
  run(expanded,
    { clipPath: `inset(${from.top - box.top}px ${box.right - from.right}px ${box.bottom - from.bottom}px ${from.left - box.left}px round 8px)` },
    { clipPath: 'inset(0px 0px 0px 0px round 0px)' });
  run(artWrap,
    { transformOrigin: '0 0', transform: `translate(${from.left - art.left}px, ${from.top - art.top}px) scale(${from.width / art.width})` },
    { transformOrigin: '0 0', transform: 'none' });
  // ชื่อเพลงและปุ่มค่อยๆ ปรากฏตามหลังรูป ไม่ซ้อนทับกันระหว่างขยาย
  [expanded.querySelector('.expanded-info'), $('#expandedClose')].forEach(el => zooms.push(el.animate(
    closing ? [{ opacity: 1 }, { opacity: 0, offset: .35 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 0, offset: .55 }, { opacity: 1 }],
    { duration: closing ? 300 : 520, fill: closing ? 'forwards' : 'none' })));
}
$('#miniCover').addEventListener('click', async () => {
  if (expanded.hidden) return;
  expanded.style.opacity = '0'; // รอให้ขนาดจอนิ่งก่อนค่อยเริ่มขยาย
  // ให้เต็มแค่หน้าเว็บ ไม่เข้าโหมดเต็มจอของเครื่อง
  requestAnimationFrame(() => requestAnimationFrame(() => {
    expanded.style.opacity = '';
    if (!expanded.hidden && !expanded.classList.contains('closing')) zoom(false);
  }));
});
let wasClosing = false;
new MutationObserver(() => {
  const closing = expanded.classList.contains('closing');
  if (closing && !wasClosing) zoom(true);
  wasClosing = closing;
  if (!expanded.hidden) return;
  stopZoom();
  if (wentFullscreen && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  wentFullscreen = false;
}).observe(expanded, { attributes: true, attributeFilter: ['class', 'hidden'] });

// ---------- ปรับเสียงได้ทั้งในหน้าเล่นเต็มจอ: ปุ่มลด แถบเลื่อน ปุ่มเพิ่ม ----------
expanded.querySelector('.expanded-controls').insertAdjacentHTML('afterend', `<div class="volume-row">
  <button type="button" class="expanded-star" data-vol="-10" aria-label="ลดเสียง">−</button>
  <input id="expandedVolume" type="range" min="0" max="100" aria-label="ระดับเสียง">
  <button type="button" class="expanded-star" data-vol="10" aria-label="เพิ่มเสียง">+</button>
  <output id="volumeText"></output></div>`);
const bigVolume = $('#expandedVolume');
function showVolume() {
  bigVolume.value = volume.value;
  bigVolume.style.setProperty('--p', volume.value / 100);
  volume.style.setProperty('--p', volume.value / 100);
  $('#volumeText').textContent = `${volume.value}%`;
}
function setVolumeTo(value) {
  volume.value = Math.max(0, Math.min(100, Number(value)));
  volume.dispatchEvent(new Event('input'));
}
volume.addEventListener('input', showVolume);
bigVolume.addEventListener('input', () => setVolumeTo(bigVolume.value));
expanded.querySelectorAll('[data-vol]').forEach(b => { b.onclick = () => setVolumeTo(Number(volume.value) + Number(b.dataset.vol)); });
showVolume();
