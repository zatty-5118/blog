/* Date helpers shared by the renewed pages (issue #44).
   Article dates are ISO date strings (YYYY-MM-DD) from microCMS;
   labels are derived in UTC so the shown day never shifts with the
   viewer's timezone, except dottedDate which keeps the article
   page's original local-time formatting. */

export const pad = (n) => String(n).padStart(2, '0');

const monthFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  timeZone: 'UTC',
});

export const monthName = (date) => monthFormatter.format(new Date(date));

/* Vertical date label on the top page: the English month is
   auto-converted from the article date value
   (e.g. 2026-12-03 -> "December 2026 — 12.03"). */
export const vdateLabel = (date) => {
  const d = new Date(date);
  const monthDay = `${pad(d.getUTCMonth() + 1)}.${pad(d.getUTCDate())}`;
  return `${monthName(date)} ${d.getUTCFullYear()} — ${monthDay}`;
};

export const vdateAria = (date) => {
  const d = new Date(date);
  return `${d.getUTCFullYear()}年${d.getUTCMonth() + 1}月${d.getUTCDate()}日`;
};

/* { y, m } of an article date, for the top page period labels. */
export const yearMonthOf = (date) => {
  const d = new Date(date);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1 };
};

/* Article page date label (e.g. 2026.12.03), local time as before. */
export const dottedDate = (date) => {
  const d = new Date(date);
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
};
