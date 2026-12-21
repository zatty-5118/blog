/* Article image lightbox (issue #44): key visual and body images
   open full-size and uncropped. Prev/next buttons, arrow keys and
   swipe move between images; Esc, the close button or a backdrop
   click closes. Focus is trapped on the buttons while open and
   returned to the image that opened it. */
export function initLightbox() {
  const box = document.getElementById('lightbox');
  if (!box || box.dataset.ready) return;
  box.dataset.ready = '1';

  const img = document.getElementById('lightboxImg');
  const count = document.getElementById('lightboxCount');
  const closeBtn = box.querySelector('.lightbox-close');
  const prevBtn = box.querySelector('.lightbox-prev');
  const nextBtn = box.querySelector('.lightbox-next');
  const targets = [
    ...document.querySelectorAll('#mainView .image img, #mainContent img'),
  ];

  let index = 0;
  let lastFocus = null;

  const show = () => {
    const target = targets[index];
    img.src = target.currentSrc || target.src;
    img.alt = target.alt || '';
    count.textContent = `${index + 1} / ${targets.length}`;
  };

  const open = (i) => {
    index = i;
    show();
    lastFocus = document.activeElement;
    box.classList.add('open');
    document.body.style.overflow = 'hidden';
    closeBtn.focus();
  };

  const close = () => {
    box.classList.remove('open');
    document.body.style.overflow = '';
    lastFocus?.focus();
  };

  const step = (delta) => {
    index = (index + delta + targets.length) % targets.length;
    show();
  };

  targets.forEach((target, i) => {
    target.addEventListener('click', () => open(i));

    /* Images are click targets, so make them keyboard operable. */
    target.tabIndex = 0;
    target.setAttribute('role', 'button');
    target.setAttribute('aria-label', `${target.alt || '画像'}を拡大表示`);
    target.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      open(i);
    });
  });

  closeBtn.addEventListener('click', close);
  prevBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    step(-1);
  });
  nextBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    step(1);
  });
  box.addEventListener('click', (e) => {
    if (e.target === box) close();
  });

  document.addEventListener('keydown', (e) => {
    if (!box.classList.contains('open')) return;

    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);

    /* Keep Tab cycling through the lightbox buttons. */
    if (e.key !== 'Tab') return;
    const buttons = [closeBtn, prevBtn, nextBtn];
    const first = buttons[0];
    const last = buttons[buttons.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  let touchStartX = null;
  box.addEventListener(
    'touchstart',
    (e) => {
      touchStartX = e.touches[0].clientX;
    },
    { passive: true },
  );
  box.addEventListener(
    'touchend',
    (e) => {
      if (touchStartX === null) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 48) step(dx < 0 ? 1 : -1);
      touchStartX = null;
    },
    { passive: true },
  );
}
