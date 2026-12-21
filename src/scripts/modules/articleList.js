/* Article-list behavior (issue #44): category filter, keyword
   search and 10-per-page pagination over the articles embedded by
   ArticleList.astro. MENU behavior lives in siteMenu.js. */
import { BASE_URL } from './baseURL.js';

export function initArticleList() {
    const dataEl = document.getElementById('articleListData');
    if (!dataEl) return;
    const { articles: ARTICLES, initialCat, initialPage } =
        JSON.parse(dataEl.textContent);

    const CATS = {
      all: 'すべて',
      travel: '旅行',
      frontend: 'フロントエンド',
      diary: '日記',
      hobby: '趣味',
    };
    const CAT_EN = {
      travel: 'TRIP',
      frontend: 'FRONTEND',
      diary: 'DIARY',
      hobby: 'HOBBY',
    };
    const MONTHS = [
      'JAN',
      'FEB',
      'MAR',
      'APR',
      'MAY',
      'JUN',
      'JUL',
      'AUG',
      'SEP',
      'OCT',
      'NOV',
      'DEC',
    ];
    const PAGE = 10;
    const state = { cat: initialCat, q: '', page: initialPage, year: '' };
    /* Search route compatibility: ?keyword= / ?category= (slug or ja)
       / ?pubYear= (the pre-renewal search form linked with it) */
    try {
      const params = new URLSearchParams(window.location.search);
      const kw = params.get('keyword');
      if (kw) {
        state.q = kw;
        state.page = 1;
      }
      const yearParam = params.get('pubYear');
      if (yearParam && /^\d{4}$/.test(yearParam)) {
        state.year = yearParam;
        state.page = 1;
      }
      const catParam = params.get('category');
      if (catParam) {
        Object.keys(CATS).forEach(function (c) {
          if (c === catParam || CATS[c] === catParam) {
            state.cat = c;
            state.page = 1;
          }
        });
      }
    } catch (e) {}
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    ARTICLES.sort(function (a, b) {
      return b.date.localeCompare(a.date);
    });

    function esc(s) {
      return String(s).replace(/[&<>"']/g, function (c) {
        return {
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        }[c];
      });
    }
    function catCount(c) {
      return c === 'all'
        ? ARTICLES.length
        : ARTICLES.filter(function (a) {
            return a.cat === c;
          }).length;
    }
    function filtered() {
      const q = state.q.trim().toLowerCase();
      return ARTICLES.filter(function (a) {
        if (state.cat !== 'all' && a.cat !== state.cat) return false;
        if (state.year && a.date.indexOf(state.year + '.') !== 0)
          return false;
        if (!q) return true;
        return (
          (a.title + ' ' + a.desc + ' ' + CATS[a.cat])
            .toLowerCase()
            .indexOf(q) !== -1
        );
      });
    }

    const grid = document.getElementById('grid');
    let observer = null;
    if ('IntersectionObserver' in window && !reduced) {
      observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (e) {
            if (e.isIntersecting) {
              e.target.classList.add('in');
              observer.unobserve(e.target);
            }
          });
        },
        { rootMargin: '0px 0px -6% 0px', threshold: 0.08 }
      );
    }
    function cardHTML(a, idx) {
      const parts = a.date.split('.');
      const mon = MONTHS[parseInt(parts[1], 10) - 1] || '';
      const num = '#' + (idx + 1 < 10 ? '0' : '') + (idx + 1);
      return (
        '<a class="card" data-cat="' +
        a.cat +
        '" href="' +
        BASE_URL +
        '/article/view/' +
        esc(a.id) +
        '" aria-label="' +
        esc(a.title) +
        '">' +
        '<time class="date-rail" datetime="' +
        parts.join('-') +
        '" aria-label="' +
        parts[0] +
        '年' +
        parseInt(parts[1], 10) +
        '月' +
        parseInt(parts[2], 10) +
        '日"><span class="mon" aria-hidden="true">' +
        mon +
        '</span><span class="dline" aria-hidden="true"></span><span class="day" aria-hidden="true">' +
        parts[2] +
        '</span><span class="year" aria-hidden="true">' +
        parts[0] +
        '</span></time>' +
        '<div class="card-main"><div class="thumb"><div class="band"><span>' +
        CAT_EN[a.cat] +
        '</span><span class="leader" aria-hidden="true"></span><span class="num">' +
        num +
        ' / ' +
        ARTICLES.length +
        '</span></div>' +
        '<div class="thumb-img"><img src="' +
        esc(a.thumb) +
        '" alt="' +
        esc(a.title) +
        'のサムネイル" loading="' +
        (idx < 4 ? 'eager' : 'lazy') +
        '" width="900" height="563"></div></div>' +
        '<div class="card-body"><div class="tag-row"><span class="tag"><span class="cdot" aria-hidden="true"></span>' +
        CATS[a.cat] +
        '</span></div>' +
        '<h3>' +
        esc(a.title) +
        '</h3><p class="desc">' +
        esc(a.desc) +
        '</p>' +
        '<p class="read-row"><span class="arrow" aria-hidden="true">→</span>READ MORE</p></div></div></a>'
      );
    }
    function renderPagination(totalPages) {
      const nav = document.getElementById('pagination');
      nav.hidden = totalPages <= 1;
      if (totalPages <= 1) {
        nav.innerHTML = '';
        return;
      }
      let html =
        '<button class="page-btn" type="button" data-page="' +
        (state.page - 1) +
        '" aria-label="前のページ"' +
        (state.page === 1 ? ' disabled' : '') +
        '>‹ 前へ</button>';
      for (let p = 1; p <= totalPages; p++) {
        html +=
          '<button class="page-btn page-num" type="button" data-page="' +
          p +
          '" aria-label="' +
          p +
          'ページ目"' +
          (p === state.page ? ' aria-current="page"' : '') +
          '>' +
          p +
          '</button>';
      }
      html +=
        '<button class="page-btn" type="button" data-page="' +
        (state.page + 1) +
        '" aria-label="次のページ"' +
        (state.page === totalPages ? ' disabled' : '') +
        '>次へ ›</button>';
      nav.innerHTML = html;
    }
    function render() {
      const list = filtered();
      const totalPages = Math.max(1, Math.ceil(list.length / PAGE));
      if (state.page > totalPages) state.page = totalPages;
      if (state.page < 1) state.page = 1;
      const start = (state.page - 1) * PAGE;
      const visible = list.slice(start, start + PAGE);
      if (list.length === 0) {
        grid.innerHTML =
          '<div class="empty"><p>該当する記事がありません</p><small>カテゴリーやキーワードを変えて、もう一度探してみてください。</small><button type="button" id="resetBtn">条件をリセット</button></div>';
        document
          .getElementById('resetBtn')
          .addEventListener('click', function () {
            state.year = '';
            setCat('all');
            setQuery('');
          });
      } else {
        grid.innerHTML = visible
          .map(function (a) {
            return cardHTML(a, ARTICLES.indexOf(a));
          })
          .join('');
        const cards = grid.querySelectorAll('.card');
        cards.forEach(function (card, i) {
          if (observer) {
            card.style.transitionDelay = (i % 2) * 90 + 'ms';
            observer.observe(card);
          } else {
            card.classList.add('in');
          }
        });
      }
      const cond = [];
      if (state.cat !== 'all') cond.push(CATS[state.cat]);
      if (state.year) cond.push(state.year + '年');
      if (state.q.trim()) cond.push('「' + state.q.trim() + '」');
      document.getElementById('resultBar').hidden = cond.length === 0;
      document.getElementById('resultCond').textContent = cond.length
        ? cond.join(' × ') + ' の記事'
        : '';
      renderPagination(totalPages);
      syncChips();
    }
    function syncChips() {
      document.querySelectorAll('[data-cat-chip]').forEach(function (btn) {
        btn.setAttribute(
          'aria-pressed',
          btn.getAttribute('data-cat-chip') === state.cat ? 'true' : 'false'
        );
      });
    }
    function setCat(c) {
      state.cat = c;
      state.page = 1;
      render();
    }
    function setQuery(q) {
      state.q = q;
      state.page = 1;
      const input = document.getElementById('searchInput');
      if (input.value !== q) input.value = q;
      document
        .getElementById('searchField')
        .classList.toggle('has-q', q.length > 0);
      render();
    }

    const catList = document.getElementById('catList');
    const menuChips = document.getElementById('menuChips');
    Object.keys(CATS).forEach(function (c) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cat-chip';
      b.setAttribute('data-cat', c);
      b.setAttribute('data-cat-chip', c);
      b.setAttribute('aria-pressed', c === state.cat ? 'true' : 'false');
      b.innerHTML =
        '<span class="cdot" aria-hidden="true"></span>' +
        CATS[c] +
        '<span class="cnt">' +
        catCount(c) +
        '</span>';
      b.addEventListener('click', function () {
        setCat(c);
      });
      catList.appendChild(b);
      const m = document.createElement('button');
      m.type = 'button';
      m.className = 'chip';
      m.setAttribute('data-cat-chip', c);
      m.setAttribute('aria-pressed', c === state.cat ? 'true' : 'false');
      m.textContent = CATS[c] + ' ' + catCount(c);
      m.addEventListener('click', function () {
        setCat(c);
        document.dispatchEvent(new CustomEvent('menu:close'));
        document.getElementById('top').scrollIntoView({
          behavior: reduced ? 'auto' : 'smooth',
        });
      });
      menuChips.appendChild(m);
    });

    document
      .getElementById('searchInput')
      .addEventListener('input', function (e) {
        setQuery(e.target.value);
      });
    document
      .getElementById('clearBtn')
      .addEventListener('click', function () {
        setQuery('');
        document.getElementById('searchInput').focus();
      });
    document
      .getElementById('pagination')
      .addEventListener('click', function (e) {
        const btn = e.target.closest('[data-page]');
        if (!btn || btn.disabled) return;
        const target = parseInt(btn.getAttribute('data-page'), 10);
        if (!target || target === state.page) return;
        state.page = target;
        render();
        const listEl = document.getElementById('articleList');
        const prevScrollBehavior = document.documentElement.style.scrollBehavior;
        document.documentElement.style.scrollBehavior = 'auto';
        listEl.scrollIntoView({ behavior: 'auto', block: 'start' });
        document.documentElement.style.scrollBehavior = prevScrollBehavior;
      });

    if (state.q) {
      const input = document.getElementById('searchInput');
      input.value = state.q;
      document.getElementById('searchField').classList.add('has-q');
    }
    render();
    
}
