// เอฟเฟกต์ Apple แบบลื่น: นาฬิกาเพลงละเอียด, เลื่อนบรรทัดแบบคลื่น, ไล่สีขอบนุ่ม
(() => {
  const box = document.querySelector('#lyrics');
  const lines = document.querySelector('#lines');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const isApple = () => ['apple', 'qq'].includes(box.dataset.fx);

  // YouTube รายงานเวลาเป็นช่วงๆ จึงคำนวณเวลาระหว่างช่วงให้ต่อเนื่องทุกเฟรม
  let raw = -1, at = 0, last = 0;
  function smoothTime(read) {
    const t = read(), now = performance.now();
    const playing = ytPlayer.getPlayerState?.() === 1;
    if (t !== raw || !playing) { raw = t; at = now; }
    const rate = ytPlayer.getPlaybackRate?.() || 1;
    const guess = raw + Math.min((now - at) / 1000 * rate, .5);
    // กันเวลาถอยหลังเล็กน้อย (ถ้าถอยมากคือผู้ใช้กดย้อน)
    last = playing && guess < last && last - guess < .3 ? last : guess;
    return last;
  }

  // เลื่อนไปตำแหน่งใหม่ทันที แล้วให้แต่ละบรรทัดไหลตามทีละนิด (ทำบน GPU จึงไม่กระตุก)
  function glide(line) {
    const view = lines.getBoundingClientRect();
    const rect = line.getBoundingClientRect();
    const shift = parseFloat(getComputedStyle(line).translate.split(' ')[1]) || 0;
    const before = lines.scrollTop;
    lines.scrollTop += rect.top - shift + rect.height / 2 - view.top - view.height * (box.dataset.fx === 'qq' ? .5 : .38);
    const delta = lines.scrollTop - before;
    if (!delta || still.matches) return;
    const all = [...lines.querySelectorAll('[data-start]')];
    const on = all.indexOf(line);
    all.forEach((el, i) => {
      if (Math.abs(i - on) > 12) return;
      el.animate([{ translate: `0 ${delta}px` }, { translate: '0 0' }], {
        duration: 900, delay: box.dataset.fx === 'qq' ? 0 : Math.min(Math.max(i - on + 1, 0), 7) * 45,
        easing: 'cubic-bezier(.32,.08,.12,1)', fill: 'backwards', composite: 'add'
      });
    });
  }

  const baseSync = syncLyrics;
  syncLyrics = () => {
    if (!isApple() || !ytPlayer || !lyricLines.length) return baseSync();
    for (const line of lyricLines) {
      line.scrollIntoView = function (options) {
        if (isApple()) glide(this);
        else Element.prototype.scrollIntoView.call(this, options);
      };
    }
    const read = ytPlayer.getCurrentTime;
    const time = smoothTime(() => read.call(ytPlayer));
    ytPlayer.getCurrentTime = () => time;
    try { baseSync(); } finally { ytPlayer.getCurrentTime = read; }
  };

  const root = 'html body #lyrics.lyrics-open[data-fx="apple"] #lines > button';
  const css = document.createElement('style');
  css.textContent = `
    ${root} { transition: opacity .7s ease, filter .7s ease, transform .8s cubic-bezier(.22,1,.36,1); animation: none; }
    ${root}.on[data-start] .lyric-word { -webkit-text-fill-color: transparent; text-shadow: none; scale: 1;
      background-image: linear-gradient(90deg, var(--who, #fff) calc(var(--word-progress, 0%) * 1.5 - 50%), #ffffff59 calc(var(--word-progress, 0%) * 1.5)); }
    ${root}.on[data-start] .lyric-word.active { filter: drop-shadow(0 0 9px #fff6); }
    @media (prefers-reduced-motion: no-preference) {
      ${root} .lyric-word { transition: translate 1s cubic-bezier(.22,1,.36,1), filter .6s ease; }
      ${root}.on[data-start] .lyric-word { translate: 0 0; }
      ${root}.on[data-start] .lyric-word:is(.active, .passed) { translate: 0 -.065em; }
    }`;
  document.head.append(css);
})();
