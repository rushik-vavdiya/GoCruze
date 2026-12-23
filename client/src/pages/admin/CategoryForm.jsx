import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ImagePlus } from "lucide-react";
import toast from "react-hot-toast";
import * as adminApi from "../../api/admin.api.js";
import Section from "../../components/admin/Section.jsx";
import Input from "../../components/ui/Input.jsx";
import Textarea from "../../components/ui/Textarea.jsx";
import Select from "../../components/ui/Select.jsx";
import Button from "../../components/ui/Button.jsx";
import { PageLoader } from "../../components/Spinner.jsx";
import { imageUrl } from "../../utils/image.js";
import { getErrorMessage } from "../../utils/errors.js";

const imageTypes = ["image/jpeg", "image/png", "image/webp"];
const empty = { name: "", slug: "", description: "", parentId: "", active: true };
const idOf = (parent) => (!parent ? "" : typeof parent === "object" ? parent._id : parent);

// Admin page to add a category (/admin/categories/new) or edit one (/admin/categories/:id/edit).
export default function CategoryForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(isEdit ? null : empty);
  const [current, setCurrent] = useState(null); // the saved category, for its image
  const [parents, setParents] = useState([]);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [removeImage, setRemoveImage] = useState(false);
  const [imageError, setImageError] = useState("");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    adminApi.getCategories({ all: true }).then((r) => setParents(r.items)).catch(() => {});
    if (!isEdit) return;
    adminApi.getCategory(id)
      .then(({ category }) => {
        setCurrent(category);
        setForm({ name: category.name, slug: category.slug, description: category.description || "", parentId: idOf(category.parentId), active: category.active });
      })
      .catch((err) => setLoadError(getErrorMessage(err)));
  }, [id, isEdit]);

  useEffect(() => {
    if (!file) return setPreview("");
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const set = (key) => (e) => { setForm((f) => ({ ...f, [key]: e.target.value })); setErrors((er) => ({ ...er, [key]: undefined })); };

  function pickImage(e) {
    const picked = e.target.files?.[0];
    e.target.value = "";
    if (!picked) return;
    if (!imageTypes.includes(picked.type)) return setImageError("Image must be JPG, PNG or WEBP");
    if (picked.size > 5 * 1024 * 1024) return setImageError("Image must be under 5 MB");
    setImageError("");
    setRemoveImage(false);
    setFile(picked);
  }

  async function submit(e) {
    e.preventDefault();
    if (!form.name.trim()) {
      setErrors({ name: "Name is required" });
      return toast.error("Name is required");
    }
    const body = new FormData();
    body.append("name", form.name.trim());
    body.append("description", form.description.trim());
    body.append("parentId", form.parentId || "");
    body.append("active", String(form.active));
    if (form.slug.trim()) body.append("slug", form.slug.trim());
    if (file) body.append("image", file);
    if (isEdit && removeImage && !file) body.append("removeImage", "true");

    setSaving(true);
    try {
      if (isEdit) await adminApi.updateCategory(id, body);
      else await adminApi.createCategory(body);
      toast.success(isEdit ? "Category saved" : "Category added");
      navigate("/admin/categories");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (loadError) return <p role="alert" className="rounded-2xl bg-red-50 p-5 text-sm text-red-800">{loadError} <Link to="/admin/categories" className="font-semibold underline">Back to categories</Link></p>;
  if (!form) return <PageLoader />;

  const shownImage = preview || (current?.image?.url && !removeImage ? current.image.url : "");
  const actions = (
    <div className="flex gap-2">
      <Button variant="secondary" onClick={() => navigate("/admin/categories")}>Cancel</Button>
      <Button type="submit" loading={saving}>{isEdit ? "Save changes" : "Add category"}</Button>
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="mx-auto max-w-3xl">
      <Link to="/admin/categories" className="inline-flex min-h-11 items-center gap-1.5 text-[13px] text-stone-500 hover:text-stone-900"><ArrowLeft className="size-3.5" aria-hidden="true" /> Back to categories</Link>
      <div className="mt-3 flex flex-col gap-4 border-b border-stone-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-4xl leading-tight tracking-tight text-stone-900 sm:text-5xl">{isEdit ? "Edit category" : "Add a category"}</h1>
          <p className="mt-1 text-sm text-stone-500">{isEdit ? `Update ${current?.name || "this category"}.` : "Group your cars by type. Fields with * are required."}</p>
        </div>
        {actions}
      </div>

      <div className="mt-6 space-y-6">
        <Section title="About the category">
          <div className="space-y-4">
            <Input label="Name *" value={form.name} onChange={set("name")} error={errors.name} placeholder="SUV" />
            <Input label="Slug" value={form.slug} onChange={set("slug")} hint="Made from the name if left empty" />
            <Textarea label="Description" rows={3} value={form.description} onChange={set("description")} />
            <Select label="Parent category" value={form.parentId} onChange={set("parentId")} placeholder="No parent"
              options={parents.filter((p) => p._id !== id).map((p) => ({ value: p._id, label: p.name }))} />
          </div>
        </Section>

        <Section title="Image and status">
          <div className="space-y-4">
            {shownImage && <img src={preview ? shownImage : imageUrl(shownImage, 900)} alt="Category preview" className="aspect-[16/9] w-full max-w-lg rounded-xl border border-stone-200 object-cover" />}
            <label className="flex min-h-11 max-w-lg cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-stone-300 bg-stone-50 px-4 py-3 text-sm font-medium text-stone-700 hover:border-stone-400 hover:bg-stone-100">
              <ImagePlus className="size-4" aria-hidden="true" />
              {file ? file.name : shownImage ? "Choose a different image" : "Upload category image"}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pickImage} className="sr-only" />
            </label>
            <p className="text-xs text-stone-500">JPG, PNG or WEBP · up to 5 MB</p>
            {imageError && <p className="text-xs text-red-700">{imageError}</p>}
            {current?.image?.url && !file && (
              <label className="flex min-h-11 items-center gap-2 text-sm text-stone-700"><input type="checkbox" checked={removeImage} onChange={(e) => setRemoveImage(e.target.checked)} className="size-4 accent-stone-900" /> Remove current image</label>
            )}
            <label className="flex min-h-11 items-center gap-2 text-sm text-stone-700"><input type="checkbox" checked={form.active} onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))} className="size-4 accent-stone-900" /> Active</label>
          </div>
        </Section>
      </div>

      <div className="mt-6 flex justify-end border-t border-stone-200 pt-6">{actions}</div>
    </form>
  );
}
