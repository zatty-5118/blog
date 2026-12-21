/* Article-list behavior (issue #44): category filter, keyword
   search and 10-per-page pagination over the articles embedded by
   ArticleList.astro. MENU behavior lives in siteMenu.js. */
import { BASE_URL } from './baseURL.js';

const CATEGORIES = {
  all: 'すべて',
  travel: '旅行',
  frontend: 'フロントエンド',
  diary: '日記',
  hobby: '趣味',
};

const CATEGORY_EN = {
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

const PAGE_SIZE = 10;

const ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/* CMS text goes into innerHTML, so escape it all. */
const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ESCAPES[c]);

const byId = (id) => document.getElementById(id);

export function initArticleList() {
  const dataEl = byId('articleListData');
  if (!dataEl) return;

  const { articles, initialCat, initialPage } = JSON.parse(dataEl.textContent);
  articles.sort((a, b) => b.date.localeCompare(a.date));

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = { cat: initialCat, q: '', page: initialPage, year: '' };

  /* Search route compatibility: ?keyword= / ?category= (slug or
     Japanese) / ?pubYear= (the pre-renewal search form linked
     with it). Any of them restarts from page 1. */
  try {
    const params = new URLSearchParams(window.location.search);
    const keyword = params.get('keyword');
    const year = params.get('pubYear');
    const category = params.get('category');

    if (keyword) state.q = keyword;
    if (year && /^\d{4}$/.test(year)) state.year = year;
    const matchedCat = Object.keys(CATEGORIES).find(
      (slug) => slug === category || CATEGORIES[slug] === category,
    );
    if (matchedCat) state.cat = matchedCat;
    if (keyword || state.year || matchedCat) state.page = 1;
  } catch (e) {
    /* Keep the initial state when the URL cannot be parsed. */
  }

  const grid = byId('grid');
  const pagination = byId('pagination');
  const resultBar = byId('resultBar');
  const resultCond = byId('resultCond');
  const searchInput = byId('searchInput');
  const searchField = byId('searchField');

  const countOf = (slug) =>
    slug === 'all'
      ? articles.length
      : articles.filter((a) => a.cat === slug).length;

  const filtered = () => {
    const q = state.q.trim().toLowerCase();
    return articles.filter((a) => {
      if (state.cat !== 'all' && a.cat !== state.cat) return false;
      if (state.year && !a.date.startsWith(`${state.year}.`)) return false;
      if (!q) return true;
      const haystack = `${a.title} ${a.desc} ${CATEGORIES[a.cat]}`;
      return haystack.toLowerCase().includes(q);
    });
  };

  /* Cards fade/slide in once when they enter the viewport. */
  const observer =
    'IntersectionObserver' in window && !reduced
      ? new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              entry.target.classList.add('in');
              observer.unobserve(entry.target);
            });
          },
          { rootMargin: '0px 0px -6% 0px', threshold: 0.08 },
        )
      : null;

  const cardHTML = (article, index) => {
    const [year, month, day] = article.date.split('.');
    const monthLabel = MONTHS[Number(month) - 1] ?? '';
    const number = `#${String(index + 1).padStart(2, '0')}`;
    const title = esc(article.title);

    /* Joined without whitespace so no stray text nodes appear
       between the inline parts of the card. */
    return [
      `<a class="card" data-cat="${article.cat}"`,
      ` href="${BASE_URL}/article/view/${esc(article.id)}"`,
      ` aria-label="${title}">`,
      `<time class="date-rail" datetime="${year}-${month}-${day}"`,
      ` aria-label="${year}年${Number(month)}月${Number(day)}日">`,
      `<span class="mon" aria-hidden="true">${monthLabel}</span>`,
      '<span class="dline" aria-hidden="true"></span>',
      `<span class="day" aria-hidden="true">${day}</span>`,
      `<span class="year" aria-hidden="true">${year}</span></time>`,
      '<div class="card-main"><div class="thumb"><div class="band">',
      `<span>${CATEGORY_EN[article.cat]}</span>`,
      '<span class="leader" aria-hidden="true"></span>',
      `<span class="num">${number} / ${articles.length}</span></div>`,
      '<div class="thumb-img">',
      `<img src="${esc(article.thumb)}" alt="${title}のサムネイル"`,
      ` loading="${index < 4 ? 'eager' : 'lazy'}"`,
      ' width="900" height="563"></div></div>',
      '<div class="card-body"><div class="tag-row">',
      '<span class="tag"><span class="cdot" aria-hidden="true"></span>',
      `${CATEGORIES[article.cat]}</span></div>`,
      `<h3>${title}</h3><p class="desc">${esc(article.desc)}</p>`,
      '<p class="read-row">',
      '<span class="arrow" aria-hidden="true">→</span>READ MORE</p>',
      '</div></div></a>',
    ].join('');
  };

  const pageButton = (page, label, { attrs = '', num = false } = {}) =>
    `<button class="page-btn${num ? ' page-num' : ''}" type="button"` +
    ` data-page="${page}" aria-label="${label}"${attrs}>`;

  const renderPagination = (totalPages) => {
    pagination.hidden = totalPages <= 1;
    if (totalPages <= 1) {
      pagination.innerHTML = '';
      return;
    }

    const numbers = Array.from({ length: totalPages }, (_, i) => i + 1)
      .map((page) =>
        [
          pageButton(page, `${page}ページ目`, {
            num: true,
            attrs: page === state.page ? ' aria-current="page"' : '',
          }),
          `${page}</button>`,
        ].join(''),
      )
      .join('');

    pagination.innerHTML = [
      pageButton(state.page - 1, '前のページ', {
        attrs: state.page === 1 ? ' disabled' : '',
      }),
      '‹ 前へ</button>',
      numbers,
      pageButton(state.page + 1, '次のページ', {
        attrs: state.page === totalPages ? ' disabled' : '',
      }),
      '次へ ›</button>',
    ].join('');
  };

  const syncChips = () => {
    document.querySelectorAll('[data-cat-chip]').forEach((btn) => {
      const pressed = btn.dataset.catChip === state.cat;
      btn.setAttribute('aria-pressed', String(pressed));
    });
  };

  const render = () => {
    const list = filtered();
    const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    state.page = Math.min(Math.max(state.page, 1), totalPages);

    if (list.length === 0) {
      grid.innerHTML =
        '<div class="empty"><p>該当する記事がありません</p>' +
        '<small>カテゴリーやキーワードを変えて、もう一度探してみてください。</small>' +
        '<button type="button" id="resetBtn">条件をリセット</button></div>';
      byId('resetBtn').addEventListener('click', () => {
        state.year = '';
        setCat('all');
        setQuery('');
      });
    } else {
      const start = (state.page - 1) * PAGE_SIZE;
      grid.innerHTML = list
        .slice(start, start + PAGE_SIZE)
        .map((article) => cardHTML(article, articles.indexOf(article)))
        .join('');

      grid.querySelectorAll('.card').forEach((card, i) => {
        if (!observer) {
          card.classList.add('in');
          return;
        }
        card.style.transitionDelay = `${(i % 2) * 90}ms`;
        observer.observe(card);
      });
    }

    const conditions = [
      state.cat !== 'all' && CATEGORIES[state.cat],
      state.year && `${state.year}年`,
      state.q.trim() && `「${state.q.trim()}」`,
    ].filter(Boolean);
    resultBar.hidden = conditions.length === 0;
    resultCond.textContent = conditions.length
      ? `${conditions.join(' × ')} の記事`
      : '';

    renderPagination(totalPages);
    syncChips();
  };

  const setCat = (slug) => {
    state.cat = slug;
    state.page = 1;
    render();
  };

  const setQuery = (q) => {
    state.q = q;
    state.page = 1;
    if (searchInput.value !== q) searchInput.value = q;
    searchField.classList.toggle('has-q', q.length > 0);
    render();
  };

  /* Category chips: sidebar list + MENU overlay share the state. */
  const catList = byId('catList');
  const menuChips = byId('menuChips');

  Object.entries(CATEGORIES).forEach(([slug, label]) => {
    const count = countOf(slug);

    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'cat-chip';
    chip.dataset.cat = slug;
    chip.dataset.catChip = slug;
    chip.setAttribute('aria-pressed', String(slug === state.cat));
    chip.innerHTML =
      '<span class="cdot" aria-hidden="true"></span>' +
      `${label}<span class="cnt">${count}</span>`;
    chip.addEventListener('click', () => setCat(slug));
    catList.appendChild(chip);

    const menuChip = document.createElement('button');
    menuChip.type = 'button';
    menuChip.className = 'chip';
    menuChip.dataset.catChip = slug;
    menuChip.setAttribute('aria-pressed', String(slug === state.cat));
    menuChip.textContent = `${label} ${count}`;
    menuChip.addEventListener('click', () => {
      setCat(slug);
      document.dispatchEvent(new CustomEvent('menu:close'));
      byId('top').scrollIntoView({
        behavior: reduced ? 'auto' : 'smooth',
      });
    });
    menuChips.appendChild(menuChip);
  });

  searchInput.addEventListener('input', (e) => setQuery(e.target.value));

  byId('clearBtn').addEventListener('click', () => {
    setQuery('');
    searchInput.focus();
  });

  pagination.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-page]');
    if (!btn || btn.disabled) return;

    const target = Number(btn.dataset.page);
    if (!target || target === state.page) return;

    state.page = target;
    render();

    /* Jump back to the list top without the smooth-scroll lag. */
    const root = document.documentElement;
    const prevBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    byId('articleList').scrollIntoView({ behavior: 'auto', block: 'start' });
    root.style.scrollBehavior = prevBehavior;
  });

  if (state.q) {
    searchInput.value = state.q;
    searchField.classList.add('has-q');
  }
  render();
}
