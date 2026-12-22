// Shared list settings for page, limit, search and sort.

const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Turns the search text into a case-insensitive pattern. Empty search gives null.
export function searchRegex(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  return new RegExp(escapeRegex(value.trim().slice(0, 80)), "i");
}

// Reads page and limit from the query.
// Calls that send neither page nor limit, and calls with all=true, get the full list,
// so dropdowns and storefront pages that load everything keep working.
export function readPaging(query = {}) {
  const wantsAll = query.all === "true" || (query.page === undefined && query.limit === undefined);
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 10));
  return { wantsAll, page, limit };
}

// sort=name means A to Z, sort=-name means Z to A. Only fields in `allowed` are used.
export function readSort(query = {}, allowed = [], fallback = { createdAt: -1 }) {
  const value = typeof query.sort === "string" ? query.sort.trim() : "";
  if (!value) return fallback;

  const descending = value.startsWith("-");
  const field = descending ? value.slice(1) : value;
  if (!allowed.includes(field)) return fallback;
  return { [field]: descending ? -1 : 1 };
}

// Cuts a list that is already in memory into one page.
export function pageOfList(items, query = {}) {
  const { wantsAll, page, limit } = readPaging(query);
  const total = items.length;

  if (wantsAll) {
    return { items, total, page: 1, limit: total, pages: 1 };
  }

  const start = (page - 1) * limit;
  return {
    items: items.slice(start, start + limit),
    total,
    page,
    limit,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

// Runs a database query for one page and counts all matching rows.
export async function pageOfQuery(model, filter, query, { sort, populate = [], lean = false, select = "" } = {}) {
  const { wantsAll, page, limit } = readPaging(query);

  let find = model.find(filter).sort(sort || { createdAt: -1 });
  if (select) find = find.select(select);
  for (const item of populate) find = find.populate(item);

  if (!wantsAll) find = find.skip((page - 1) * limit).limit(limit);
  if (lean) find = find.lean(); // plain objects: much faster for read-only lists

  // Load the rows and count them at the same time.
  const [items, total] = await Promise.all([find, model.countDocuments(filter)]);

  if (wantsAll) {
    return { items, total, page: 1, limit: total, pages: 1 };
  }

  return {
    items,
    total,
    page,
    limit,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

// Sorts a list that is already in memory.
export function sortList(items, sort) {
  const [[field, direction]] = Object.entries(sort);
  return [...items].sort((a, b) => {
    const left = field.split(".").reduce((value, key) => value?.[key], a);
    const right = field.split(".").reduce((value, key) => value?.[key], b);
    if (left === right) return 0;
    if (left === undefined || left === null) return 1;
    if (right === undefined || right === null) return -1;
    const result = typeof left === "string" ? left.localeCompare(String(right)) : left < right ? -1 : 1;
    return direction === -1 ? -result : result;
  });
}
