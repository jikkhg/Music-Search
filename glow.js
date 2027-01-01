// แอนิเมชันเนื้อเพลงเพิ่ม: ออโรรา, นีออน, ละอองดาว
(() => {
  const box = document.querySelector('#lyrics');
  const select = box.querySelector('header select');
  const lines = document.querySelector('#lines');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const mine = [['aurora', 'ออโรรา'], ['neon', 'นีออน'], ['stardust', 'ละอองดาว']];
  for (const [value, name] of mine) select.add(new Option(name, value));
  try {
    const saved = localStorage.getItem('lyricsFx');
    if (mine.some(([value]) => value === saved)) select.value = box.dataset.fx = saved;
  } catch {}

  const fx = name => `html body #lyrics.lyrics-open[data-fx="${name}"] #lines > button`;
  const css = document.createElement('style');
  css.textContent = `
    /* ออโรรา: สีไหลผ่านคำที่ร้องแล้ว ส่วนที่ยังไม่ร้องเป็นสีหม่น */
    ${fx('aurora')}.on .lyric-word {
      background-image: linear-gradient(90deg, transparent var(--word-progress, 0%), #a9a6c4 var(--word-progress, 0%)),
        linear-gradient(100deg, #7cf7d4, #7ab8ff, #c79bff, #ff9ed2, #7cf7d4);
      background-size: 100% 100%, 300% 100%; -webkit-text-fill-color: transparent; }
    ${fx('aurora')}.on .lyric-word.active { filter: drop-shadow(0 0 14px #9fc8ffaa); }

    /* นีออน: หลอดไฟค่อยๆ ติดทีละคำ */
    ${fx('neon')} { font-weight: 600; }
    ${fx('neon')}.on .lyric-word { background-image: linear-gradient(90deg, #fff0fa var(--word-progress, 0%), #ff7ad955 var(--word-progress, 0%)); -webkit-text-fill-color: transparent; }
    ${fx('neon')}.on .lyric-word:is(.active, .passed) { filter: drop-shadow(0 0 3px #ff4fd8) drop-shadow(0 0 14px #ff2bd0) drop-shadow(0 0 30px #7a3cff); }

    /* ละอองดาว: ตัวอักษรสีทอง */
    ${fx('stardust')}.on .lyric-word { background-image: linear-gradient(90deg, #ffe6a3 var(--word-progress, 0%), #ffffff73 var(--word-progress, 0%)); -webkit-text-fill-color: transparent; }
    ${fx('stardust')}.on .lyric-word.active { filter: drop-shadow(0 0 12px #ffcf5ccc); }

    .lyric-spark { position: fixed; z-index: 100; width: var(--s); height: var(--s); pointer-events: none; background: #ffe9a8;
      clip-path: polygon(50% 0, 61% 39%, 100% 50%, 61% 61%, 50% 100%, 39% 61%, 0 50%, 39% 39%); }

    @media (prefers-reduced-motion: no-preference) {
      ${fx('aurora')}.on .lyric-word { animation: auroraFlow 5s linear infinite alternate; translate: 0; scale: 1; }
      ${fx('aurora')}.on .lyric-word.active { translate: 0 -.09em; scale: 1.06; }
      @keyframes auroraFlow { from { background-position: 0 0, 0% 0; } to { background-position: 0 0, 100% 0; } }

      ${fx('neon')}.on { animation: neonOn .7s steps(1, end); }
      @keyframes neonOn { 0%, 20%, 45% { opacity: .25; } 10%, 30%, 60% { opacity: 1; } }
      ${fx('neon')}.on .lyric-word.active { translate: 0; scale: 1.05; }

      ${fx('stardust')}.on .lyric-word.active { translate: 0 -.12em; scale: 1.08; }
    }`;
  document.head.append(css);

  // ประกายดาวแตกออกจากคำที่เพิ่งเริ่มร้อง
  function burst(word) {
    const r = word.getBoundingClientRect();
    const view = lines.getBoundingClientRect();
    if (!r.width || r.bottom < view.top || r.top > view.bottom) return;
    for (let i = 0; i < 9; i++) {
      const spark = document.createElement('span');
      spark.className = 'lyric-spark';
      spark.style.left = `${r.left + Math.random() * r.width}px`;
      spark.style.top = `${r.top + r.height * (.2 + Math.random() * .5)}px`;
      spark.style.setProperty('--s', `${5 + Math.random() * 9}px`);
      document.body.append(spark);
      const x = (Math.random() - .5) * 90, y = -20 - Math.random() * 70;
      spark.animate([
        { opacity: 0, translate: '0 0', scale: 0, rotate: '0deg' },
        { opacity: 1, scale: 1, offset: .25 },
        { opacity: 0, translate: `${x}px ${y}px`, scale: .2, rotate: '180deg' }
      ], { duration: 700 + Math.random() * 600, easing: 'cubic-bezier(.22,1,.36,1)' }).onfinish = () => spark.remove();
    }
  }

  const lit = new WeakSet();
  new MutationObserver(records => {
    for (const { target } of records) {
      if (!target.matches('.lyric-word')) continue;
      if (!target.classList.contains('active')) { lit.delete(target); continue; }
      if (lit.has(target)) continue;
      lit.add(target);
      if (box.dataset.fx === 'stardust' && !box.hidden && !still.matches) burst(target);
    }
  }).observe(lines, { subtree: true, attributeFilter: ['class'] });
})();
