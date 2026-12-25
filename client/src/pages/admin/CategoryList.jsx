import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Shapes, Pencil, Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import * as adminApi from "../../api/admin.api.js";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import CarPhoto from "../../components/admin/CarPhoto.jsx";
import PageHeader from "../../components/admin/PageHeader.jsx";
import Button from "../../components/ui/Button.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import Pagination from "../../components/ui/Pagination.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import useListParams from "../../hooks/useListParams.js";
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
      toast.success("Car type deleted");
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
      label: "Car type",
      sortable: true,
      className: "min-w-[260px]",
      render: (category) => (
        <div className="flex items-center gap-3">
          <CarPhoto src={category.image?.url} icon={Shapes} />
          <div className="min-w-0">
            <p className="font-bold text-stone-900">{category.name}</p>
            <p className="line-clamp-1 max-w-[320px] text-xs text-stone-600">{category.description}</p>
          </div>
        </div>
      ),
    },
    { key: "parent", label: "Inside", hideOnMobile: true, render: (category) => (parentName(category) === "—" ? <span className="text-stone-500">Stands alone</span> : parentName(category)) },
    { key: "active", label: "On the website", sortable: true, render: (category) => <StatusBadge status={category.active ? "published" : "hidden"} label={category.active ? "Shown" : "Hidden"} /> },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader title="Car types" description="Groups that help customers find a car, for example SUV or Sedan.">
        <Button onClick={() => navigate("/admin/categories/new")}>
          <Plus className="size-5" aria-hidden="true" />
          Add car type
        </Button>
      </PageHeader>

      <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search car types" label="Search car types" className="sm:w-96" />

      <DataTable
        label="Car types"
        columns={columns}
        rows={result?.items || []}
        loading={loading}
        error={error}
        onRetry={() => loadCategories(true)}
        sort={list.sort}
        onSort={list.setSort}
        emptyIcon={Shapes}
        emptyTitle="No car types found"
        emptyText={list.get("search") ? "Try a different search." : "Add a car type to group your cars."}
        onRowClick={(category) => navigate(`/admin/categories/${category._id}/edit`)}
        actions={(category) => [
          { label: "Edit", icon: Pencil, main: true, onClick: () => navigate(`/admin/categories/${category._id}/edit`) },
          { label: "Delete", icon: Trash2, danger: true, onClick: () => handleDelete(category) },
        ]}
      />

      {result && !error && result.total > 0 && (
        <Pagination page={result.page} pages={result.pages} total={result.total} limit={result.limit} onChange={list.setPage} onLimitChange={list.setLimit} />
      )}
    </div>
  );
}
