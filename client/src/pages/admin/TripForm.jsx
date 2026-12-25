import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import * as tripApi from "../../api/trip.api.js";
import FormPage, { FormLoadError } from "../../components/admin/FormPage.jsx";
import PhotoTile from "../../components/admin/PhotoTile.jsx";
import Section from "../../components/admin/Section.jsx";
import FieldLabel from "../../components/ui/FieldLabel.jsx";
import Switch from "../../components/ui/Switch.jsx";
import UploadBox from "../../components/ui/UploadBox.jsx";
import Input from "../../components/ui/Input.jsx";
import Textarea from "../../components/ui/Textarea.jsx";
import { PageLoader } from "../../components/Spinner.jsx";
import { imageUrl } from "../../utils/image.js";
import { getErrorMessage, getFieldErrors } from "../../utils/errors.js";

const sections = [["about", "About the trip"], ["price", "Date and price"], ["plan", "Places and rules"], ["photos", "Photos"]];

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
    if (!form.title.trim()) found.title = "Please write a name";
    if (!form.startDate) found.startDate = "Choose the trip date";
    if (!(Number(form.days) >= 1)) found.days = "At least 1 day";
    if (!(Number(form.maxMembers) >= 1)) found.maxMembers = "At least 1 seat";
    else if (Number(form.maxMembers) < booked) found.maxMembers = `${booked} seats are already booked`;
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

  if (loadError) return <FormLoadError back="/admin/trips" backLabel="All trips" text={loadError} />;
  if (!form) return <PageLoader />;

  return (
    <FormPage back="/admin/trips" backLabel="All trips" title={isEdit ? "Edit trip" : copyOf ? "Copy of a trip" : "Add a trip"}
      text={isEdit ? `${booked} ${booked === 1 ? "person has" : "people have"} booked so far.` : copyOf ? "Choose the new date and check the details." : "A group trip that customers book by the seat."}
      sections={sections} onSubmit={submit} saving={saving} disabled={uploading} saveLabel={isEdit ? "Save changes" : "Add trip"}>
      <Section id="about" title="About the trip">
        <div className="space-y-5">
          <Input label="Name of the trip *" value={form.title} onChange={set("title")} error={errors.title} placeholder="Kutch Rann Utsav, 3 days" />
          <Input label="Short text" value={form.summary} onChange={set("summary")} error={errors.summary} hint="One or two lines, shown on the trip card." />
          <Textarea label="Full description" rows={4} value={form.description} onChange={set("description")} />
        </div>
      </Section>

      <Section id="price" title="Date, seats and price">
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="Starts on *" type="date" value={form.startDate} onChange={set("startDate")} error={errors.startDate} />
          <Input label="How many days *" type="number" min="1" max="60" value={form.days} onChange={set("days")} error={errors.days} />
          <Input label="Seats *" type="number" min="1" value={form.maxMembers} onChange={set("maxMembers")} error={errors.maxMembers} hint="Booking closes by itself when all seats are taken." />
          <Input label="Price for one person (₹) *" type="number" min="0" value={form.pricePerMember} onChange={set("pricePerMember")} error={errors.pricePerMember} />
          <div className="sm:col-span-2"><Switch label="Open for booking" text="Turn it off to stop new bookings." checked={form.status === "open"} onChange={(on) => setForm((f) => ({ ...f, status: on ? "open" : "closed" }))} /></div>
        </div>
      </Section>

      <Section id="plan" title="Places, what is included, rules" description="Write one thing on each line.">
        <div className="space-y-5">
          <Textarea label="Places, in the order you visit them" rows={4} value={form.places} onChange={set("places")} placeholder={"Delhi\nAgra\nJaipur"} />
          <Textarea label="What is included" rows={4} value={form.benefits} onChange={set("benefits")} placeholder="AC car with driver" />
          <Textarea label="Rules" rows={4} value={form.rules} onChange={set("rules")} placeholder="Be at the pickup point 15 minutes early" />
        </div>
      </Section>

      <Section id="photos" title="Photos">
        <div className="space-y-7">
          <div>
            <FieldLabel as="p">Wide photo</FieldLabel>
            <p className="mb-2 text-xs text-stone-500">The big photo at the top of the trip page.</p>
            {form.banner
              ? <PhotoTile className="aspect-[21/9] max-w-xl" src={imageUrl(form.banner.url, 900)} alt="Wide photo" onRemove={() => setForm((f) => ({ ...f, banner: null }))} />
              : <UploadBox className="max-w-xl" label="Choose the wide photo" busy={uploading} onChange={pickBanner} />}
          </div>
          <div>
            <FieldLabel as="p">More photos ({form.images.length} of 12)</FieldLabel>
            <p className="mb-2 text-xs text-stone-500">The first one is the cover of the trip card.</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {form.images.map((img, i) => <PhotoTile key={img.url} src={imageUrl(img.url, 400)} tag={i === 0 ? "Cover" : ""} onRemove={() => setForm((f) => ({ ...f, images: f.images.filter((_, k) => k !== i) }))} />)}
              {form.images.length < 12 && <UploadBox label="Add photos" hint="Several at once is fine" multiple busy={uploading} onChange={pickImages} />}
            </div>
          </div>
        </div>
      </Section>
    </FormPage>
  );
}
