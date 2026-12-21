/* Top page behavior (issue #44): theme toggle and scroll-linked
   entry reveal. MENU behavior lives in siteMenu.js. */
export function initTopPage() {
    var reduced = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
    ).matches;

    /* theme (saved choice wins; the head script applied it already) */
    var themeBtn = document.getElementById('themeBtn');
    function syncThemeBtn() {
      themeBtn.textContent =
        document.documentElement.getAttribute('data-theme') === 'dark'
          ? 'ライトモードに切り替える'
          : 'ダークモードに切り替える';
    }
    syncThemeBtn();
    themeBtn.addEventListener('click', function () {
      var next =
        document.documentElement.getAttribute('data-theme') === 'dark'
          ? 'light'
          : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try {
        localStorage.setItem('zatty-blog-theme', next);
      } catch (e) {}
      syncThemeBtn();
    });

    /* scroll-linked entry progress (--p) + one-time curtain reveal +
       speech-bubble pop, from the approved prototype */
    function clamp01(v) {
      return v < 0 ? 0 : v > 1 ? 1 : v;
    }
    function updateEntries() {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      document.querySelectorAll('.entry').forEach(function (sec) {
        if (reduced) {
          sec.style.setProperty('--p', '1');
          return;
        }
        var wrap = sec.querySelector('.photo-wrap');
        if (!wrap) return;
        var r = wrap.getBoundingClientRect();
        if (!r.height) return;
        var raw = clamp01((vh * 1.02 - r.top) / (vh * 0.58));
        var p = 1 - Math.pow(1 - raw, 3);
        sec.style.setProperty('--p', p.toFixed(4));
      });
    }
    var bubbleIo = null;
    function observeBubbles() {
      var bubbles = document.querySelectorAll('.catch-bubble:not(.in)');
      if (!bubbles.length) return;
      if (reduced || !('IntersectionObserver' in window)) {
        bubbles.forEach(function (b) {
          b.classList.add('in');
        });
        return;
      }
      if (!bubbleIo) {
        bubbleIo = new IntersectionObserver(
          function (es) {
            es.forEach(function (en) {
              if (en.isIntersecting || en.boundingClientRect.bottom < 0) {
                en.target.classList.add('in');
                bubbleIo.unobserve(en.target);
              }
            });
          },
          { threshold: 0.35, rootMargin: '0px 0px -6% 0px' }
        );
      }
      bubbles.forEach(function (b) {
        bubbleIo.observe(b);
      });
    }
    var aboutIo = null;
    var revealIo = null;
    function observeReveals() {
      updateEntries();
      observeBubbles();
      var pending = document.querySelectorAll(
        '.entry:not(.revealed) .photo-wrap'
      );
      if (reduced || !('IntersectionObserver' in window)) {
        pending.forEach(function (w) {
          var s = w.closest('.entry');
          if (s) s.classList.add('revealed');
        });
      } else {
        if (!revealIo) {
          revealIo = new IntersectionObserver(
            function (es) {
              es.forEach(function (en) {
                if (en.isIntersecting || en.boundingClientRect.bottom < 0) {
                  var s = en.target.closest('.entry');
                  if (s) s.classList.add('revealed');
                  revealIo.unobserve(en.target);
                }
              });
            },
            { threshold: 0.15, rootMargin: '0px 0px -4% 0px' }
          );
        }
        pending.forEach(function (w) {
          revealIo.observe(w);
        });
      }
      var about = document.querySelector('.about');
      if (!about || about.classList.contains('inview')) return;
      if (reduced || !('IntersectionObserver' in window)) {
        about.classList.add('inview');
        return;
      }
      if (!aboutIo) {
        aboutIo = new IntersectionObserver(
          function (es) {
            es.forEach(function (en) {
              if (en.isIntersecting || en.boundingClientRect.top < 0) {
                en.target.classList.add('inview');
                aboutIo.unobserve(en.target);
              }
            });
          },
          { threshold: 0.18 }
        );
      }
      aboutIo.observe(about);
    }
    observeReveals();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        updateEntries();
      });
    }
    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        updateEntries();
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('orientationchange', function () {
      setTimeout(onScroll, 60);
    });
}
