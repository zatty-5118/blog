/* Date / category helpers shared by the renewed pages (issue #44). */

export const pad = (n) => String(n).padStart(2, '0');

export const monthName = (d) =>
    new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' }).format(
        new Date(d)
    );

/* Vertical date label on the top page: the English month is
   auto-converted from the article date value
   (e.g. 2026-12-03 -> "December 2026 — 12.03"). */
export const vdateLabel = (d) => {
    const date = new Date(d);
    return (
        `${monthName(d)} ${date.getUTCFullYear()} — ` +
        `${pad(date.getUTCMonth() + 1)}.${pad(date.getUTCDate())}`
    );
};

export const vdateAria = (d) => {
    const date = new Date(d);
    return `${date.getUTCFullYear()}年${date.getUTCMonth() + 1}月${date.getUTCDate()}日`;
};

export const categorySlugOf = (categories, name) =>
    categories.find((c) => c.category === name)?.categorySlug ?? 'diary';
