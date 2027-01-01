// สไตล์แอปจีน (แนว QQ Music): แผ่นเสียงหมุน เนื้อเพลงกลางจอ สีเขียววิ่งตามคำ
(() => {
  const box = document.querySelector('#lyrics');
  const select = box.querySelector('header select');
  select.add(new Option('สไตล์ QQ', 'qq'));
  try { if (localStorage.getItem('lyricsFx') === 'qq') select.value = box.dataset.fx = 'qq'; } catch {}

  // หยุดหมุนแผ่นเมื่อหยุดเพลง
  setInterval(() => {
    if (!box.hidden) box.classList.toggle('qq-paused', ytPlayer?.getPlayerState?.() !== 1);
  }, 200);

  const on = 'html body #lyrics.lyrics-open[data-fx="qq"]';
  const line = `${on} #lines > button`;
  const css = document.createElement('style');
  css.textContent = `
    ${on} header img { border-radius: 50%; box-shadow: 0 0 0 7px #0d0d0f, 0 0 0 8px #3a3a40, 0 0 0 13px #0d0d0f, 0 0 0 16px #ffffff1f, 0 18px 40px #000a; margin: 16px; }
    ${line}, ${on} #lines > p { width: 100%; margin-inline: 0; text-align: center; transform-origin: center; font-size: clamp(1.25rem, 2.2vw, 1.9rem); font-weight: 500; line-height: 1.5; padding-block: 10px; }
    ${line} { opacity: .45; filter: none; transform: none; transition: opacity .4s, transform .45s cubic-bezier(.22,1,.36,1); animation: none; }
    ${line}.on { opacity: 1; transform: scale(1.18); font-weight: 700; }
    /* ย่อความกว้างบรรทัดที่ร้อง เพื่อให้ขยายแล้วไม่ล้นจอ */
    ${line}.on[data-start] { padding-inline: 8%; }
    ${line}.on[data-start] .lyric-word { translate: 0; scale: 1; filter: none; text-shadow: none; -webkit-text-fill-color: transparent;
      background-image: linear-gradient(90deg, var(--who, #31e08a) var(--word-progress, 0%), #fff var(--word-progress, 0%)); }
    @media (min-width: 761px) {
      ${on} header img { width: min(72%, 42vh); margin: 24px auto 32px; }
    }
    @media (prefers-reduced-motion: no-preference) {
      ${on} header img { animation: qqSpin 22s linear infinite; }
      ${on}.qq-paused header img { animation-play-state: paused; }
      @keyframes qqSpin { to { rotate: 360deg; } }
    }`;
  document.head.append(css);
})();
