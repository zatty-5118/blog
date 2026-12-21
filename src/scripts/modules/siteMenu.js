import { BASE_URL } from './baseURL.js';

/* MENU overlay behavior shared by the renewed pages (issue #44).
   menuOpen is the single source of truth; the overlay, the × icon
   and the aria state are all derived from it in setMenu(), so they
   cannot desync. The 280ms timer lock ignores a second toggle from
   a double-tap / ghost click in either direction.
   Page-specific wiring stays in the pages: they can close the menu
   by dispatching a `menu:close` event on document. */
export function initSiteMenu() {
    const menuBtn = document.getElementById('menuBtn');
    const menu = document.getElementById('menu');
    if (!menuBtn || !menu || menuBtn.dataset.ready) return;
    menuBtn.dataset.ready = '1';

    let menuOpen = false;
    let menuLock = false;
    function setMenu(open) {
        menuOpen = !!open;
        document.body.classList.toggle('menu-open', menuOpen);
        menuBtn.setAttribute('aria-expanded', menuOpen ? 'true' : 'false');
        menuBtn.setAttribute(
            'aria-label',
            menuOpen ? 'メニューを閉じる' : 'メニューを開く'
        );
        menu.setAttribute('aria-hidden', menuOpen ? 'false' : 'true');
        /* Keep keyboard focus out of the aria-hidden overlay: move it
           to the first menu link on open, back to the button on close
           when focus was inside the menu. */
        if (menuOpen) {
            const first = menu.querySelector('nav a');
            if (first) first.focus({ preventScroll: true });
        } else if (menu.contains(document.activeElement)) {
            menuBtn.focus({ preventScroll: true });
        }
    }

    menuBtn.addEventListener('click', () => {
        if (menuLock) return;
        menuLock = true;
        setTimeout(() => {
            menuLock = false;
        }, 280);
        setMenu(!menuOpen);
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && menuOpen) setMenu(false);
    });
    document.addEventListener('menu:close', () => setMenu(false));
    menu.querySelectorAll('a[data-close], a[data-anchor]').forEach((a) => {
        a.addEventListener('click', () => setMenu(false));
    });

    /* Menu search goes to the search page. The form carries the
       exact path each page used before the refactor. */
    const form = document.getElementById('menuSearchForm');
    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const q = document.getElementById('menuSearch').value.trim();
            const path = form.dataset.searchPath || '/search/';
            window.location.href =
                BASE_URL + path + (q ? '?keyword=' + encodeURIComponent(q) : '');
        });
    }
}
