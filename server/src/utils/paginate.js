function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function searchRegex(value) {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }
  return new RegExp(escapeRegex(value.trim().slice(0, 80)), "i");
}

export function readPaging(query = {}) {
  const wantsAll = query.all === "true" || (query.page === undefined && query.limit === undefined);
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 10));
  return { wantsAll, page, limit };
}

export function readSort(query = {}, allowed = [], fallback = { createdAt: -1 }) {
  const value = typeof query.sort === "string" ? query.sort.trim() : "";
  if (!value) {
    return fallback;
  }

  const descending = value.startsWith("-");
  const field = descending ? value.slice(1) : value;
  if (!allowed.includes(field)) {
    return fallback;
  }
  return { [field]: descending ? -1 : 1 };
}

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

export async function pageOfQuery(
  model,
  filter,
  query,
  { sort, populate = [], lean = false, select = "" } = {}
) {
  const { wantsAll, page, limit } = readPaging(query);

  let find = model.find(filter).sort(sort || { createdAt: -1 });
  if (select) {
    find = find.select(select);
  }
  for (const item of populate) {
    find = find.populate(item);
  }

  if (!wantsAll) {
    find = find.skip((page - 1) * limit).limit(limit);
  }
  if (lean) {
    find = find.lean();
  }

  // Asking for every row already knows the total, so a second count query is skipped.
  if (wantsAll) {
    const items = await find;
    return { items, total: items.length, page: 1, limit: items.length, pages: 1 };
  }

  const [items, total] = await Promise.all([find, model.countDocuments(filter)]);

  return {
    items,
    total,
    page,
    limit,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

function readField(item, path) {
  let value = item;
  for (const key of path.split(".")) {
    value = value?.[key];
  }
  return value;
}

function compareValues(left, right) {
  if (typeof left === "string") {
    return left.localeCompare(String(right));
  }
  if (left < right) {
    return -1;
  }
  return 1;
}

export function sortList(items, sort) {
  const [[field, direction]] = Object.entries(sort);
  const copy = [...items];

  copy.sort((a, b) => {
    const left = readField(a, field);
    const right = readField(b, field);

    if (left === right) {
      return 0;
    }
    // Empty last
    if (left === undefined || left === null) {
      return 1;
    }
    if (right === undefined || right === null) {
      return -1;
    }

    const result = compareValues(left, right);
    if (direction === -1) {
      return -result;
    }
    return result;
  });

  return copy;
}
