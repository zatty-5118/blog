/* Top page behavior (issue #44): theme toggle and scroll-linked
   entry reveal. MENU behavior lives in siteMenu.js. */

const THEME_KEY = 'zatty-blog-theme';

export function initTopPage() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  /* Theme toggle. The saved choice was already applied before
     first paint by the inline head script in index.astro. */
  const themeBtn = document.getElementById('themeBtn');
  const syncThemeBtn = () => {
    themeBtn.textContent =
      root.dataset.theme === 'dark'
        ? 'ライトモードに切り替える'
        : 'ダークモードに切り替える';
  };
  syncThemeBtn();
  themeBtn.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (e) {
      /* Storage may be unavailable; the toggle still applies. */
    }
    syncThemeBtn();
  });

  /* Scroll-linked entry progress (--p): each entry eases in as
     its thumbnail rises through the viewport. */
  const clamp01 = (v) => Math.min(1, Math.max(0, v));

  const updateEntries = () => {
    const vh = window.innerHeight || root.clientHeight;
    document.querySelectorAll('.entry').forEach((entry) => {
      if (reduced) {
        entry.style.setProperty('--p', '1');
        return;
      }
      const wrap = entry.querySelector('.photo-wrap');
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      if (!rect.height) return;
      const raw = clamp01((vh * 1.02 - rect.top) / (vh * 0.58));
      const eased = 1 - Math.pow(1 - raw, 3);
      entry.style.setProperty('--p', eased.toFixed(4));
    });
  };

  /* One-time reveals (curtain, speech bubble, ABOUT heading).
     Elements already scrolled past count as revealed too, so a
     mid-page reload never leaves them hidden. Without
     IntersectionObserver or with reduced motion, reveal at once. */
  const makeRevealer = ({
    selector,
    className,
    options,
    pastEdge,
    targetOf,
  }) => {
    let observer = null;

    return () => {
      const pending = document.querySelectorAll(selector);
      if (!pending.length) return;

      const reveal = (el) =>
        (targetOf ? targetOf(el) : el)?.classList.add(className);

      if (reduced || !('IntersectionObserver' in window)) {
        pending.forEach(reveal);
        return;
      }

      observer ??= new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          const past = entry.boundingClientRect[pastEdge] < 0;
          if (!entry.isIntersecting && !past) return;
          reveal(entry.target);
          observer.unobserve(entry.target);
        });
      }, options);

      pending.forEach((el) => observer.observe(el));
    };
  };

  const revealBubbles = makeRevealer({
    selector: '.catch-bubble:not(.in)',
    className: 'in',
    options: { threshold: 0.35, rootMargin: '0px 0px -6% 0px' },
    pastEdge: 'bottom',
  });

  /* Observe the photo wrap, but the curtain state class lives
     on its entry. */
  const revealCurtains = makeRevealer({
    selector: '.entry:not(.revealed) .photo-wrap',
    className: 'revealed',
    options: { threshold: 0.15, rootMargin: '0px 0px -4% 0px' },
    pastEdge: 'bottom',
    targetOf: (wrap) => wrap.closest('.entry'),
  });

  const revealAbout = makeRevealer({
    selector: '.about:not(.inview)',
    className: 'inview',
    options: { threshold: 0.18 },
    pastEdge: 'top',
  });

  const observeReveals = () => {
    updateEntries();
    revealBubbles();
    revealCurtains();
    revealAbout();
  };
  observeReveals();

  document.fonts?.ready.then(updateEntries);

  /* Throttle scroll work to one update per frame. */
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      updateEntries();
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('orientationchange', () => setTimeout(onScroll, 60));
}
