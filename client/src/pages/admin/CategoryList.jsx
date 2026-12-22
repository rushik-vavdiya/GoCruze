import { useCallback, useEffect, useRef, useState } from "react";
import { FolderTree, ImagePlus, Pencil, Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import * as adminApi from "../../api/admin.api.js";
import PageHeader from "../../components/admin/PageHeader.jsx";
import Modal from "../../components/ui/Modal.jsx";
import Input from "../../components/ui/Input.jsx";
import Button from "../../components/ui/Button.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import Pagination from "../../components/ui/Pagination.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import useListParams from "../../hooks/useListParams.js";
import { imageUrl } from "../../utils/image.js";
import { getErrorMessage } from "../../utils/errors.js";

const control =
  "h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-800 outline-none transition hover:border-stone-400 focus:border-stone-900 focus:ring-[3px] focus:ring-stone-900/10";

const emptyForm = { name: "", slug: "", description: "", parentId: "", active: true };
const imageTypes = ["image/jpeg", "image/png", "image/webp"];

function parentIdOf(category) {
  if (!category.parentId) return "";
  return typeof category.parentId === "object" ? category.parentId._id : category.parentId;
}

// Admin list of categories with search, sorting and pages.
export default function CategoryList() {
  const list = useListParams();
  const [result, setResult] = useState(null);
  const [allCategories, setAllCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [removeImage, setRemoveImage] = useState(false);
  const [imageError, setImageError] = useState("");
  const allLoaded = useRef(false);
  const queryKey = list.params.toString();

  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function resetImage() {
    setFile(null);
    setRemoveImage(false);
    setImageError("");
  }

  function pickImage(event) {
    const picked = event.target.files?.[0];
    event.target.value = "";
    if (!picked) return;
    if (!imageTypes.includes(picked.type)) return setImageError("Image must be JPG, PNG or WEBP");
    if (picked.size > 5 * 1024 * 1024) return setImageError("Image must be under 5 MB");
    setImageError("");
    setRemoveImage(false);
    setFile(picked);
  }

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

  function openAdd() {
    setEditing(null);
    setForm(emptyForm);
    resetImage();
    setModalOpen(true);
  }

  function openEdit(category) {
    setEditing(category);
    resetImage();
    setForm({
      name: category.name,
      slug: category.slug,
      description: category.description || "",
      parentId: parentIdOf(category),
      active: category.active,
    });
    setModalOpen(true);
  }

  async function handleSave(event) {
    event.preventDefault();
    if (!form.name.trim()) {
      toast.error("Name is required");
      return;
    }

    const body = new FormData();
    body.append("name", form.name.trim());
    body.append("description", form.description.trim());
    body.append("parentId", form.parentId || "");
    body.append("active", String(form.active));
    if (form.slug.trim()) body.append("slug", form.slug.trim());
    if (file) body.append("image", file);
    if (editing && removeImage && !file) body.append("removeImage", "true");

    setSaving(true);
    try {
      if (editing) {
        await adminApi.updateCategory(editing._id, body);
        toast.success("Category updated");
      } else {
        await adminApi.createCategory(body);
        toast.success("Category created");
      }
      setModalOpen(false);
      loadCategories(true);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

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
        <Button onClick={openAdd}>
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
        onRowClick={openEdit}
        actions={(category) => [
          { label: "Edit", icon: Pencil, onClick: () => openEdit(category) },
          { label: "Delete", icon: Trash2, danger: true, onClick: () => handleDelete(category) },
        ]}
      />

      {result && !error && result.total > 0 && (
        <Pagination page={result.page} pages={result.pages} total={result.total} limit={result.limit} onChange={list.setPage} onLimitChange={list.setLimit} />
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} labelledBy="category-title">
        <h2 id="category-title" className="text-lg font-semibold text-stone-900">{editing ? "Edit category" : "Add category"}</h2>
        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="SUV" />
          <Input label="Slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="Made from the name if left empty" />
          <div>
            <label htmlFor="category-parent" className="mb-1.5 block text-[13px] font-medium text-stone-700">Parent category</label>
            <select id="category-parent" value={form.parentId} onChange={(e) => setForm({ ...form, parentId: e.target.value })} className={control}>
              <option value="">No parent</option>
              {allCategories
                .filter((category) => category._id !== editing?._id)
                .map((category) => (
                  <option key={category._id} value={category._id}>{category.name}</option>
                ))}
            </select>
          </div>
          <div>
            <label htmlFor="category-description" className="mb-1.5 block text-[13px] font-medium text-stone-700">Description</label>
            <textarea
              id="category-description"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="block w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none transition focus:border-stone-900 focus:ring-[3px] focus:ring-stone-900/10"
            />
          </div>
          <div>
            <span className="mb-1.5 block text-[13px] font-medium text-stone-700">Image</span>
            {(preview || (editing?.image?.url && !removeImage)) && (
              <img
                src={preview || editing.image.url}
                alt="Category image preview"
                className="mb-3 aspect-[16/9] w-full rounded-xl border border-stone-200 object-cover"
              />
            )}
            <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-stone-300 bg-stone-50 px-4 py-3 text-sm font-medium text-stone-700 transition hover:border-stone-400 hover:bg-stone-100">
              <ImagePlus className="size-4" aria-hidden="true" />
              {file ? file.name : preview || editing?.image?.url ? "Choose a different image" : "Upload category image"}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pickImage} className="sr-only" />
            </label>
            <p className="mt-1.5 text-xs text-stone-500">JPG, PNG or WEBP · up to 5 MB</p>
            {imageError && <p className="mt-1.5 text-xs text-red-700">{imageError}</p>}
            {editing?.image?.url && !file && (
              <label className="mt-2 flex min-h-11 items-center gap-2 text-sm text-stone-700">
                <input type="checkbox" checked={removeImage} onChange={(e) => setRemoveImage(e.target.checked)} className="size-4 accent-stone-900" />
                Remove current image
              </label>
            )}
          </div>
          <label className="flex min-h-11 items-center gap-2 text-sm text-stone-700">
            <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="size-4 accent-stone-900" />
            Active
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editing ? "Save changes" : "Add category"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
