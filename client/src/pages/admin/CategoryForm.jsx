import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import * as adminApi from "../../api/admin.api.js";
import FormPage, { FormLoadError } from "../../components/admin/FormPage.jsx";
import More from "../../components/admin/More.jsx";
import Section from "../../components/admin/Section.jsx";
import FieldLabel from "../../components/ui/FieldLabel.jsx";
import Switch from "../../components/ui/Switch.jsx";
import UploadBox from "../../components/ui/UploadBox.jsx";
import Input from "../../components/ui/Input.jsx";
import Textarea from "../../components/ui/Textarea.jsx";
import Select from "../../components/ui/Select.jsx";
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
    if (!imageTypes.includes(picked.type)) return setImageError("The photo must be JPG, PNG or WEBP");
    if (picked.size > 5 * 1024 * 1024) return setImageError("The photo must be under 5 MB");
    setImageError("");
    setRemoveImage(false);
    setFile(picked);
  }

  async function submit(e) {
    e.preventDefault();
    if (!form.name.trim()) {
      setErrors({ name: "Please write a name" });
      return toast.error("Please write a name");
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
      toast.success(isEdit ? "Car type saved" : "Car type added");
      navigate("/admin/categories");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (loadError) return <FormLoadError back="/admin/categories" backLabel="All car types" text={loadError} />;
  if (!form) return <PageLoader />;

  const shownImage = preview || (current?.image?.url && !removeImage ? current.image.url : "");

  return (
    <FormPage back="/admin/categories" backLabel="All car types" title={isEdit ? "Edit car type" : "Add a car type"}
      text="Car types help customers find a car, for example SUV or Sedan." onSubmit={submit} saving={saving} saveLabel={isEdit ? "Save changes" : "Add car type"}>
      <Section title="Name and photo">
        <div className="space-y-5">
          <Input label="Name *" value={form.name} onChange={set("name")} error={errors.name} placeholder="SUV" />
          <Textarea label="Short description" rows={3} value={form.description} onChange={set("description")} placeholder="Big cars for families and rough roads" />
          <div>
            <FieldLabel as="p" className="mb-1.5">Photo</FieldLabel>
            {shownImage && <img src={preview ? shownImage : imageUrl(shownImage, 900)} alt="The photo of this car type" className="mb-3 aspect-[16/9] w-full max-w-md rounded-xl object-cover" />}
            <UploadBox className="max-w-md" label={file ? file.name : shownImage ? "Change the photo" : "Choose a photo"} error={imageError} onChange={pickImage} />
            {current?.image?.url && !file && <div className="mt-3"><Switch label="Remove this photo" checked={removeImage} onChange={setRemoveImage} /></div>}
          </div>
        </div>
      </Section>

      <Section title="On the website">
        <Switch label="Show this car type to customers" text="Turn it off to hide it without deleting it." checked={form.active} onChange={(active) => setForm((f) => ({ ...f, active }))} />
      </Section>

      <More text="Most car types do not need this.">
        <Select label="Belongs inside another car type" value={form.parentId} onChange={set("parentId")} placeholder="No, it stands alone"
          options={parents.filter((p) => p._id !== id).map((p) => ({ value: p._id, label: p.name }))} />
        <Input label="Name in the web address" value={form.slug} onChange={set("slug")} placeholder="suv" hint="Leave empty and it is made from the name." />
      </More>
    </FormPage>
  );
}
