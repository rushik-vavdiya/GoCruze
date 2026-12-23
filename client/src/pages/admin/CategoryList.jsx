import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FolderTree, Pencil, Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import * as adminApi from "../../api/admin.api.js";
import PageHeader from "../../components/admin/PageHeader.jsx";
import Button from "../../components/ui/Button.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import Pagination from "../../components/ui/Pagination.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import useListParams from "../../hooks/useListParams.js";
import { imageUrl } from "../../utils/image.js";
import { getErrorMessage } from "../../utils/errors.js";

function parentIdOf(category) {
  if (!category.parentId) return "";
  return typeof category.parentId === "object" ? category.parentId._id : category.parentId;
}

// Admin list of categories with search, sorting and pages.
export default function CategoryList() {
  const list = useListParams();
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [allCategories, setAllCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const allLoaded = useRef(false);
  const queryKey = list.params.toString();

  const loadCategories = useCallback((refreshAll = false) => {
    setLoading(true);
    setError("");
    const params = { page: list.page, limit: list.limit };
    if (list.get("search")) params.search = list.get("search");
    if (list.sort) params.sort = list.sort;

    // The full list (parent names, parent dropdown) is loaded once and after changes only.
    const needAll = refreshAll || !allLoaded.current;
    Promise.all([adminApi.getCategories(params), needAll ? adminApi.getCategories({ all: true }) : null])
      .then(([pageResult, allResult]) => {
        setResult(pageResult);
        if (allResult) {
          setAllCategories(allResult.items);
          allLoaded.current = true;
        }
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [queryKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  async function handleDelete(category) {
    if (!window.confirm(`Delete ${category.name}? This cannot be undone.`)) return;
    try {
      await adminApi.deleteCategory(category._id);
      toast.success("Category deleted");
      if (result.items.length === 1 && list.page > 1) list.setPage(list.page - 1);
      else loadCategories(true);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  function parentName(category) {
    if (category.parentId && typeof category.parentId === "object") return category.parentId.name;
    const id = parentIdOf(category);
    if (!id) return "—";
    return allCategories.find((item) => item._id === id)?.name || "—";
  }

  const columns = [
    {
      key: "name",
      label: "Category",
      sortable: true,
      className: "min-w-[260px]",
      render: (category) => (
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-[72px] shrink-0 place-items-center overflow-hidden rounded-lg bg-stone-100 text-stone-400">
            {category.image?.url ? (
              <img loading="lazy" decoding="async" src={imageUrl(category.image.url, 160)} alt="" className="h-full w-full object-cover" />
            ) : (
              <FolderTree className="size-5" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-stone-900">{category.name}</p>
            <p className="line-clamp-1 max-w-[320px] text-xs text-stone-500">{category.description || "No description"}</p>
          </div>
        </div>
      ),
    },
    {
      key: "slug",
      label: "Slug",
      sortable: true,
      className: "whitespace-nowrap",
      render: (category) => (
        <div>
          <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs text-stone-700">{category.slug}</code>
          {parentName(category) !== "—" && <p className="mt-1 text-xs text-stone-500">Inside {parentName(category)}</p>}
        </div>
      ),
    },
    {
      key: "active",
      label: "Status",
      sortable: true,
      className: "whitespace-nowrap",
      render: (category) => (
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${category.active ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20" : "bg-stone-100 text-stone-600 ring-stone-500/20"}`}>
          <span className="size-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />
          {category.active ? "Active" : "Archived"}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Categories" description="Group your cars by type. Click a category to edit it.">
        <Button onClick={() => navigate("/admin/categories/new")}>
          <Plus className="size-4" aria-hidden="true" />
          Add category
        </Button>
      </PageHeader>

      <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search categories" label="Search categories" className="sm:w-96" />

      <DataTable
        label="Categories"
        columns={columns}
        rows={result?.items || []}
        loading={loading}
        error={error}
        onRetry={() => loadCategories(true)}
        sort={list.sort}
        onSort={list.setSort}
        emptyIcon={FolderTree}
        emptyTitle="No categories found"
        emptyText={list.get("search") ? "Try a different search." : "Add a category to group your cars."}
        onRowClick={(category) => navigate(`/admin/categories/${category._id}/edit`)}
        actions={(category) => [
          { label: "Edit", icon: Pencil, onClick: () => navigate(`/admin/categories/${category._id}/edit`) },
          { label: "Delete", icon: Trash2, danger: true, onClick: () => handleDelete(category) },
        ]}
      />

      {result && !error && result.total > 0 && (
        <Pagination page={result.page} pages={result.pages} total={result.total} limit={result.limit} onChange={list.setPage} onLimitChange={list.setLimit} />
      )}
    </div>
  );
}
