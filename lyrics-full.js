(() => {
  const box = document.querySelector('#lyrics');
  const head = box.querySelector('header');
  const lines = document.querySelector('#lines');
  const title = document.querySelector('#lyricsTitle');
  const close = document.querySelector('#lyricsClose');
  const art = document.createElement('img');
  art.alt = '';
  const play = Object.assign(document.createElement('button'), { type: 'button', ariaLabel: 'เล่นหรือหยุด' });
  const star = Object.assign(document.createElement('button'), { type: 'button', ariaLabel: 'เพิ่มเพลงโปรด' });
  const svg = (d, fill = 'currentColor') => `<svg viewBox="0 0 24 24" aria-hidden="true" style="width:18px;height:18px;vertical-align:middle;fill:${fill};stroke:currentColor;stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round"><path d="${d}"/></svg>`;
  play.innerHTML = svg('M4 5v14l9-7zM16 5v14M20 5v14');
  head.prepend(art);
  close.before(play, star);
  close.innerHTML = svg('M6 6l12 12M18 6 6 18', 'none');
  close.ariaLabel = 'ปิด';
  const fav = document.querySelector('[data-expanded="fav"]');
  play.onclick = () => togglePlayback();
  star.onclick = () => { fav.click(); refresh(); };

  function refresh() {
    const song = queue[current];
    if (!song) return;
    art.src = document.querySelector('#miniCoverImage').src;
    box.style.setProperty('--art', `url("${art.src}")`);
    const small = document.createElement('small');
    small.textContent = song.artist || '';
    title.replaceChildren(song.title || '', small);
    star.innerHTML = svg('M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z', fav.getAttribute('aria-pressed') === 'true' ? 'currentColor' : 'none');
  }

  // บรรทัดยิ่งไกลจากบรรทัดที่ร้องยิ่งเบลอ
  function blur() {
    const all = [...lines.querySelectorAll('[data-start]')];
    const on = Math.max(0, all.findIndex(line => line.classList.contains('on')));
    all.forEach((line, i) => line.style.setProperty('--d', Math.min(Math.abs(i - on), 4)));
  }

  new MutationObserver(() => { refresh(); blur(); }).observe(lines, { childList: true });
  new MutationObserver(records => { if (records.some(r => r.target.matches('[data-start]'))) blur(); })
    .observe(lines, { subtree: true, attributeFilter: ['class'] });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) closeLyrics(); });
})();
(() => {
  const lines = document.querySelector('#lines');
  let last;
  // เปลี่ยนบรรทัดแล้วบรรทัดถัดไปเด้งตามกันเป็นคลื่น
  new MutationObserver(() => {
    const on = lines.querySelector('[data-start].on');
    if (!on || on === last || ['apple', 'qq'].includes(lines.closest('#lyrics').dataset.fx) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    last = on;
    for (let line = on, i = 0; line && i < 7; line = line.nextElementSibling, i++) {
      line.animate([{ translate: '0 26px' }, { translate: '0 0' }],
        { duration: 750, delay: i * 55, easing: 'cubic-bezier(.22,1.3,.36,1)', fill: 'backwards' });
    }
  }).observe(lines, { subtree: true, attributeFilter: ['class'] });
})();
(() => {
  const box = document.querySelector('#lyrics');
  const select = document.createElement('select');
  select.ariaLabel = 'แบบแอนิเมชันเนื้อเพลง';
  for (const [value, name] of [['apple', 'Apple'], ['fade', 'เฟด'], ['zoom', 'ซูม'], ['slide', 'สไลด์'], ['sad', 'เศร้า'], ['rock', 'ร็อก']]) select.add(new Option(name, value));
  let saved;
  try { saved = localStorage.getItem('lyricsFx'); } catch {}
  select.value = saved || 'apple';
  if (!select.value) select.value = 'apple';
  box.dataset.fx = select.value;
  select.onchange = () => {
    box.dataset.fx = select.value;
    try { localStorage.setItem('lyricsFx', select.value); } catch {}
  };
  document.querySelector('#lyricsClose').before(select);
})();
// โหมดคาราโอเกะ: ใช้ชั่วคราวเมื่อกดจากหน้าเล่นเพลง ปิดแล้วกลับเป็นแบบเดิม
(() => {
  const box = document.querySelector('#lyrics');
  const select = box.querySelector('header select');
  select.add(new Option('คาราโอเกะ', 'karaoke'));
  try { if (localStorage.getItem('lyricsFx') === 'karaoke') select.value = box.dataset.fx = 'karaoke'; } catch {}
  let before = null;
  document.addEventListener('karaoke', () => {
    before = before || box.dataset.fx;
    select.value = box.dataset.fx = 'karaoke';
  });
  new MutationObserver(() => {
    if (box.hidden && before) { select.value = box.dataset.fx = before; before = null; }
  }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
})();
