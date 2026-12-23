import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ImagePlus, X } from "lucide-react";
import toast from "react-hot-toast";
import * as tripApi from "../../api/trip.api.js";
import Section from "../../components/admin/Section.jsx";
import Input from "../../components/ui/Input.jsx";
import Textarea from "../../components/ui/Textarea.jsx";
import Select from "../../components/ui/Select.jsx";
import Button from "../../components/ui/Button.jsx";
import { PageLoader } from "../../components/Spinner.jsx";
import { imageUrl } from "../../utils/image.js";
import { getErrorMessage, getFieldErrors } from "../../utils/errors.js";

const lines = (text) => text.split("\n").map((x) => x.trim()).filter(Boolean);

const empty = { title: "", summary: "", description: "", banner: null, startDate: "", days: "1", maxMembers: "10", pricePerMember: "", status: "open", places: "", benefits: "", rules: "", images: [] };

const fromTrip = (t) => ({
  ...empty, ...t, banner: t.banner || null,
  startDate: (t.startDate || "").slice(0, 10), days: String(t.days), maxMembers: String(t.maxMembers), pricePerMember: String(t.pricePerMember),
  places: t.places.join("\n"), benefits: t.benefits.join("\n"), rules: t.rules.join("\n"),
});

// Admin page to add a trip (/admin/trips/new) or edit one (/admin/trips/:id/edit).
// /admin/trips/new?copy=ID starts from another trip, to make the next trip quickly.
export default function TripForm() {
  const { id } = useParams();
  const [search] = useSearchParams();
  const copyOf = search.get("copy");
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(isEdit || copyOf ? null : empty);
  const [booked, setBooked] = useState(0);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const source = id || copyOf;
    if (!source) return;
    tripApi.getTrip(source)
      .then(({ trip }) => {
        if (id) { setBooked(trip.bookedMembers); return setForm(fromTrip(trip)); }
        // A copy keeps the text and photo links, but has a new date and no bookings.
        // Photo ids are cleared, so deleting the copy never deletes the original's files.
        const strip = (i) => ({ url: i.url, publicId: "" });
        setForm({ ...fromTrip(trip), title: `${trip.title} (copy)`, startDate: "", banner: trip.banner ? strip(trip.banner) : null, images: trip.images.map(strip) });
      })
      .catch((err) => setLoadError(getErrorMessage(err)));
  }, [id, copyOf]);

  const set = (key) => (e) => { setForm((f) => ({ ...f, [key]: e.target.value })); setErrors((er) => ({ ...er, [key]: undefined })); };

  async function upload(files, then) {
    setUploading(true);
    try { then(await tripApi.uploadTripImages(files)); } catch (err) { toast.error(getErrorMessage(err)); } finally { setUploading(false); }
  }
  function pickBanner(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (file) upload([file], ([banner]) => setForm((f) => ({ ...f, banner })));
  }
  function pickImages(e) {
    const files = [...e.target.files];
    e.target.value = "";
    if (!files.length) return;
    if (form.images.length + files.length > 12) return toast.error("A trip can have up to 12 gallery photos");
    upload(files, (added) => setForm((f) => ({ ...f, images: [...f.images, ...added] })));
  }

  async function submit(e) {
    e.preventDefault();
    const found = {};
    if (!form.title.trim()) found.title = "Title is required";
    if (!form.startDate) found.startDate = "Choose the trip date";
    if (!(Number(form.days) >= 1)) found.days = "At least 1 day";
    if (!(Number(form.maxMembers) >= 1)) found.maxMembers = "At least 1 member";
    else if (Number(form.maxMembers) < booked) found.maxMembers = `${booked} members already booked`;
    if (form.pricePerMember === "" || Number(form.pricePerMember) < 0) found.pricePerMember = "Enter the price";
    setErrors(found);
    if (Object.keys(found).length) return toast.error("Please fix the highlighted fields");

    const body = {
      title: form.title.trim(), summary: form.summary.trim(), description: form.description.trim(),
      startDate: form.startDate, days: Number(form.days), maxMembers: Number(form.maxMembers), pricePerMember: Number(form.pricePerMember),
      status: form.status, places: lines(form.places), benefits: lines(form.benefits), rules: lines(form.rules),
      banner: form.banner ? { url: form.banner.url, publicId: form.banner.publicId || "" } : null,
      images: form.images.map(({ url, publicId }) => ({ url, publicId: publicId || "" })),
    };
    setSaving(true);
    try {
      if (isEdit) await tripApi.updateTrip(id, body);
      else await tripApi.createTrip(body);
      toast.success(isEdit ? "Trip saved" : "Trip added");
      navigate("/admin/trips");
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (loadError) return <p role="alert" className="rounded-2xl bg-red-50 p-5 text-sm text-red-800">{loadError} <Link to="/admin/trips" className="font-semibold underline">Back to trips</Link></p>;
  if (!form) return <PageLoader />;

  const actions = (
    <div className="flex gap-2">
      <Button variant="secondary" onClick={() => navigate("/admin/trips")}>Cancel</Button>
      <Button type="submit" loading={saving} disabled={uploading}>{isEdit ? "Save changes" : "Add trip"}</Button>
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="mx-auto max-w-3xl">
      <Link to="/admin/trips" className="inline-flex min-h-11 items-center gap-1.5 text-[13px] text-stone-500 hover:text-stone-900"><ArrowLeft className="size-3.5" aria-hidden="true" /> Back to trips</Link>
      <div className="mt-3 flex flex-col gap-4 border-b border-stone-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-4xl leading-tight tracking-tight text-stone-900 sm:text-5xl">{isEdit ? "Edit trip" : copyOf ? "Copy of a trip" : "Add a trip"}</h1>
          <p className="mt-1 text-sm text-stone-500">{isEdit ? `${booked} members booked so far.` : copyOf ? "Choose the new date and check the details." : "Fields with * are required."}</p>
        </div>
        {actions}
      </div>

      <div className="mt-6 space-y-6">
        <Section title="About the trip">
          <div className="space-y-4">
            <Input label="Title *" value={form.title} onChange={set("title")} error={errors.title} placeholder="Kutch Rann Utsav, 3 days" />
            <Input label="Short summary" value={form.summary} onChange={set("summary")} error={errors.summary} hint="One or two lines shown on the trip card" />
            <Textarea label="Full description" rows={4} value={form.description} onChange={set("description")} />
          </div>
        </Section>

        <Section title="Date, seats and price">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Trip date (start) *" type="date" value={form.startDate} onChange={set("startDate")} error={errors.startDate} />
            <Input label="How many days *" type="number" min="1" max="60" value={form.days} onChange={set("days")} error={errors.days} />
            <Input label="Total members (seats) *" type="number" min="1" value={form.maxMembers} onChange={set("maxMembers")} error={errors.maxMembers} hint="The trip closes when this many have booked" />
            <Input label="Price per member (₹) *" type="number" min="0" value={form.pricePerMember} onChange={set("pricePerMember")} error={errors.pricePerMember} />
            <Select label="Booking" value={form.status} onChange={set("status")} options={[{ value: "open", label: "Open for booking" }, { value: "closed", label: "Closed" }]} />
          </div>
        </Section>

        <Section title="Places, benefits and rules" description="Write one item per line.">
          <div className="space-y-4">
            <Textarea label="Places included (in order)" rows={4} value={form.places} onChange={set("places")} placeholder={"Delhi\nAgra\nJaipur"} />
            <Textarea label="Trip benefits" rows={4} value={form.benefits} onChange={set("benefits")} placeholder="AC car with driver" />
            <Textarea label="Trip rules" rows={4} value={form.rules} onChange={set("rules")} placeholder="Be at the pickup point 15 minutes early" />
          </div>
        </Section>

        <Section title="Photos">
          <div className="space-y-6">
            <div>
              <p className="text-[13px] font-medium text-stone-700">Banner photo</p>
              <p className="mb-2 text-xs text-stone-500">The big wide photo at the top of the trip page. Use a different photo from the gallery.</p>
              {form.banner ? (
                <div className="relative aspect-[21/9] max-w-lg overflow-hidden rounded-xl bg-stone-100 ring-1 ring-stone-200">
                  <img src={imageUrl(form.banner.url, 900)} alt="Banner preview" className="h-full w-full object-cover" />
                  <button type="button" aria-label="Remove banner" onClick={() => setForm((f) => ({ ...f, banner: null }))} className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-stone-950/80 text-white hover:bg-red-600"><X className="size-4" aria-hidden="true" /></button>
                </div>
              ) : (
                <label className="flex h-24 max-w-lg cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-stone-300 text-sm text-stone-500 hover:border-stone-500">
                  <ImagePlus className="size-5" aria-hidden="true" />{uploading ? "Uploading…" : "Add banner photo"}
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pickBanner} disabled={uploading} className="sr-only" />
                </label>
              )}
            </div>

            <div>
              <p className="text-[13px] font-medium text-stone-700">Gallery photos ({form.images.length}/12)</p>
              <p className="mb-2 text-xs text-stone-500">Shown below the trip details. The first photo is the cover on the trip card.</p>
              <div className="flex flex-wrap gap-3">
                {form.images.map((img, i) => (
                  <div key={img.url} className="relative size-28 overflow-hidden rounded-xl bg-stone-100 ring-1 ring-stone-200">
                    <img src={imageUrl(img.url, 240)} alt="" className="h-full w-full object-cover" />
                    <button type="button" aria-label="Remove photo" onClick={() => setForm((f) => ({ ...f, images: f.images.filter((_, k) => k !== i) }))} className="absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-full bg-stone-950/80 text-white hover:bg-red-600"><X className="size-4" aria-hidden="true" /></button>
                  </div>
                ))}
                <label className="grid size-28 cursor-pointer place-items-center rounded-xl border border-dashed border-stone-300 text-center text-xs text-stone-500 hover:border-stone-500">
                  <span><ImagePlus className="mx-auto mb-1 size-5" aria-hidden="true" />{uploading ? "Uploading…" : "Add photos"}</span>
                  <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={pickImages} disabled={uploading} className="sr-only" />
                </label>
              </div>
            </div>
          </div>
        </Section>
      </div>

      <div className="mt-6 flex justify-end border-t border-stone-200 pt-6">{actions}</div>
    </form>
  );
}
