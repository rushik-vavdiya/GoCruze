import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

// Keeps page, limit, search, sort and filters in the address, for example ?page=2&search=suv.
// `search` is the text in the search box; it is copied to the address 300ms after typing stops.
export default function useListParams(defaultLimit = 10) {
  const [params, setParams] = useSearchParams();
  const urlSearch = params.get("search") || "";
  const [search, setSearch] = useState(urlSearch);

  const page = Math.max(1, Number.parseInt(params.get("page"), 10) || 1);
  const limit = Number.parseInt(params.get("limit"), 10) || defaultLimit;
  const sort = params.get("sort") || "";

  function update(changes, { resetPage = true } = {}) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        Object.entries(changes).forEach(([key, value]) => {
          if (value === "" || value === undefined || value === null) next.delete(key);
          else next.set(key, String(value));
        });
        if (resetPage && !("page" in changes)) next.delete("page");
        if (next.get("page") === "1") next.delete("page");
        return next;
      },
      { replace: true }
    );
  }

  // Follow the address when the user presses back or forward
  useEffect(() => {
    setSearch(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    if (search === urlSearch) return;
    const timer = setTimeout(() => update({ search: search.trim() }), 300);
    return () => clearTimeout(timer);
  }, [search]); // eslint-disable-line react-hooks/exhaustive-deps

  // Values to send to the API
  const query = Object.fromEntries([...params.entries()]);
  query.page = page;
  query.limit = limit;

  return {
    params,
    query,
    page,
    limit,
    sort,
    search,
    setSearch,
    update,
    get: (key) => params.get(key) || "",
    setFilter: (key, value) => update({ [key]: value }),
    setPage: (value) => update({ page: value }, { resetPage: false }),
    setLimit: (value) => update({ limit: value === defaultLimit ? "" : value }),
    setSort: (value) => update({ sort: value }),
  };
}
