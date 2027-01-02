// ปุ่มโปรไฟล์เด้งตอนกด
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const avatar = document.querySelector('.ui2-avatar');
  avatar?.addEventListener('pointerdown', () => avatar.animate(
    { scale: ['1', '1.12', '.96', '1'] }, { duration: 400, easing: 'ease-out' }));
})();
