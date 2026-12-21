/* Article collection helpers shared by the renewed pages
   (issue #44): newest-first ordering and category slug lookup. */

/* Newest first, regardless of the order the API returns.
   Returns a new array; the source data is left untouched. */
export const sortNewestFirst = (articles) =>
  [...articles].sort((a, b) => new Date(b.date) - new Date(a.date));

/* Category slug for a Japanese category name. Unknown categories
   fall back to diary, matching the pre-refactor behavior. */
export const categorySlugOf = (categories, name) =>
  categories.find((c) => c.category === name)?.categorySlug ?? 'diary';
