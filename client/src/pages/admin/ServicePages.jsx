import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, ExternalLink, Plus, RotateCcw, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import * as pageApi from "../../api/page.api.js";
import PageHeader from "../../components/admin/PageHeader.jsx";
import { ErrorState } from "../../components/ui/EmptyState.jsx";
import FieldLabel from "../../components/ui/FieldLabel.jsx";
import Switch from "../../components/ui/Switch.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
import Input from "../../components/ui/Input.jsx";
import Textarea from "../../components/ui/Textarea.jsx";
import Button from "../../components/ui/Button.jsx";
import { PageLoader } from "../../components/Spinner.jsx";
import { helicopterDefaults } from "../../data/helicopter.js";
import { convoyDefaults } from "../../data/convoy.js";
import { formatRupees } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";

const clone = (value) => JSON.parse(JSON.stringify(value));
const newId = () => `x${Date.now().toString(36)}`;
const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24) || newId();
const num = (e) => (e.target.value === "" ? "" : Number(e.target.value));
const rupees = (n) => formatRupees((n || 0) * 100);
const nonEmpty = (list) => list.map((x) => String(x).trim()).filter(Boolean);

// A section that opens and closes. The title shows how many items are inside.
function Group({ title, hint, count, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="rounded-3xl bg-white">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-18 w-full items-center gap-3 rounded-3xl px-5 py-3 text-left sm:px-7">
        <span className="flex-1">
          <span className="block font-display text-[1.35rem] leading-tight text-stone-900">{title}{count !== undefined && <span className="text-stone-500"> ({count})</span>}</span>
          {hint && <span className="block text-sm text-stone-600">{hint}</span>}
        </span>
        <ChevronDown className={`size-6 shrink-0 text-stone-900 transition ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && <div className="space-y-3 px-5 pb-6 sm:px-7">{children}</div>}
    </section>
  );
}

// One item (a package, a car, a rule) shown as a single line. Click to edit it.
function Item({ title, meta, onRemove, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-2xl border-2 border-stone-200">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-14 w-full items-center gap-3 rounded-2xl px-4 text-left">
        <span className="flex-1 truncate text-sm font-bold text-stone-900">{title || "Untitled"}</span>
        {meta && <span className="shrink-0 text-sm text-stone-600">{meta}</span>}
        <ChevronDown className={`size-5 shrink-0 text-stone-900 transition ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && (
        <div className="space-y-5 border-t-2 border-stone-200 p-4 sm:p-5">
          {children}
          <Button variant="danger" size="sm" onClick={onRemove}><Trash2 className="size-4" aria-hidden="true" /> Remove</Button>
        </div>
      )}
    </div>
  );
}

const AddButton = ({ onClick, children }) => (
  <Button variant="secondary" onClick={onClick}><Plus className="size-4" aria-hidden="true" /> {children}</Button>
);

// One item per line in a text box.
const Lines = ({ label, hint, value, onChange, rows = 4 }) => (
  <Textarea label={label} hint={hint} rows={rows} value={value.join("\n")} onChange={(e) => onChange(e.target.value.split("\n"))} />
);

// Conditions and rules are the same on both pages.
function Terms({ draft, setDraft }) {
  const setRule = (i, key, value) => setDraft((d) => ({ ...d, rules: d.rules.map((r, k) => (k === i ? { ...r, [key]: value } : r)) }));
  return (
    <>
      <Group title="What customers agree to" count={draft.conditions.filter((c) => c.trim()).length} hint="Write one on each line">
        <Lines value={draft.conditions} onChange={(conditions) => setDraft((d) => ({ ...d, conditions }))} rows={8} />
      </Group>
      <Group title="Rules" count={draft.rules.length} hint="Customers can open and read each one">
        {draft.rules.map((r, i) => (
          <Item key={i} title={r.title} onRemove={() => setDraft((d) => ({ ...d, rules: d.rules.filter((_, k) => k !== i) }))}>
            <Input label="Title" value={r.title} onChange={(e) => setRule(i, "title", e.target.value)} />
            <Textarea label="Text" rows={3} value={r.text} onChange={(e) => setRule(i, "text", e.target.value)} />
          </Item>
        ))}
        <AddButton onClick={() => setDraft((d) => ({ ...d, rules: [...d.rules, { title: "", text: "" }] }))}>Add a rule</AddButton>
      </Group>
    </>
  );
}

function HelicopterEditor({ draft, setDraft }) {
  const setPack = (i, patch) => setDraft((d) => ({ ...d, packages: d.packages.map((p, k) => (k === i ? { ...p, ...patch } : p)) }));
  const setExtra = (i, patch) => setDraft((d) => ({ ...d, extras: d.extras.map((x, k) => (k === i ? { ...x, ...patch } : x)) }));
  const setPhoto = (i, patch) => setDraft((d) => ({ ...d, gallery: d.gallery.map((g, k) => (k === i ? { ...g, ...patch } : g)) }));
  const moveUp = (i) => setDraft((d) => { const g = [...d.gallery]; [g[i - 1], g[i]] = [g[i], g[i - 1]]; return { ...d, gallery: g }; });
  const gallery = draft.gallery || [];
  return (
    <>
      <Group title="Flight packages" count={draft.packages.length} hint="The cards customers choose from" defaultOpen>
        {draft.packages.map((p, i) => (
          <Item key={p.id} title={p.name} meta={rupees(p.price)} onRemove={() => setDraft((d) => ({ ...d, packages: d.packages.filter((_, k) => k !== i) }))}>
            <div className="grid gap-4 sm:grid-cols-3">
              <Input label="Name" value={p.name} onChange={(e) => setPack(i, { name: e.target.value })} />
              <Input label="Flight time" value={p.flight} onChange={(e) => setPack(i, { flight: e.target.value })} placeholder="10 – 15 min" />
              <Input label="Price (₹)" type="number" min="0" value={p.price} onChange={(e) => setPack(i, { price: num(e) })} />
            </div>
            <Input label="Short description" value={p.note} onChange={(e) => setPack(i, { note: e.target.value })} />
            <Lines label="What is included" hint="Write one on each line." rows={3} value={p.includes} onChange={(includes) => setPack(i, { includes })} />
            <Switch label="Show the words “Most booked” on it" checked={p.featured} onChange={(featured) => setPack(i, { featured })} />
          </Item>
        ))}
        <AddButton onClick={() => setDraft((d) => ({ ...d, packages: [...d.packages, { id: newId(), name: "New package", flight: "", price: 0, note: "", featured: false, includes: [] }] }))}>Add a package</AddButton>
      </Group>

      <Group title="Extra charges" count={draft.extras.length} hint="Shown under the packages">
        {draft.extras.map((x, i) => (
          <Item key={i} title={x.label} meta={typeof x.price === "number" ? `${rupees(x.price)} ${x.unit || ""}` : x.price} onRemove={() => setDraft((d) => ({ ...d, extras: d.extras.filter((_, k) => k !== i) }))}>
            <div className="grid gap-4 sm:grid-cols-3">
              <Input label="What is it for?" value={x.label} onChange={(e) => setExtra(i, { label: e.target.value })} className="sm:col-span-3" />
              <Input label="Price (₹ or words)" value={x.price} onChange={(e) => setExtra(i, { price: /^\d+$/.test(e.target.value) ? Number(e.target.value) : e.target.value })} />
              <Input label="Charged" value={x.unit || ""} placeholder="per trip" onChange={(e) => setExtra(i, { unit: e.target.value })} />
            </div>
          </Item>
        ))}
        <AddButton onClick={() => setDraft((d) => ({ ...d, extras: [...d.extras, { label: "", price: 0, unit: "" }] }))}>Add an extra charge</AddButton>
      </Group>

      <Group title="Photos" count={gallery.length} hint="Paste the web address of a photo. The first one is shown big.">
        {gallery.map((g, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-stone-200 max-sm:hidden">{g.url && <img src={g.url} alt="" loading="lazy" className="h-full w-full object-cover" />}</span>
            <input aria-label={`Photo ${i + 1} link`} value={g.url} onChange={(e) => setPhoto(i, { url: e.target.value })} placeholder="https://" className="field min-w-0 flex-1" />
            <Button variant="ghost" size="sm" disabled={i === 0} aria-label="Move up" onClick={() => moveUp(i)}>↑</Button>
            <Button variant="ghost" size="sm" aria-label="Remove photo" onClick={() => setDraft((d) => ({ ...d, gallery: d.gallery.filter((_, k) => k !== i) }))} className="text-red-700"><Trash2 className="size-4" aria-hidden="true" /></Button>
          </div>
        ))}
        <AddButton onClick={() => setDraft((d) => ({ ...d, gallery: [...(d.gallery || []), { url: "", alt: "" }] }))}>Add a photo</AddButton>
      </Group>
      <Terms draft={draft} setDraft={setDraft} />
    </>
  );
}

function ConvoyEditor({ draft, setDraft }) {
  const setCar = (i, patch) => setDraft((d) => ({ ...d, cars: d.cars.map((c, k) => (k === i ? { ...c, ...patch } : c)) }));
  const setPack = (i, patch) => setDraft((d) => ({ ...d, packages: d.packages.map((p, k) => (k === i ? { ...p, ...patch } : p)) }));
  const setPackCar = (i, carId, qty) =>
    setDraft((d) => ({ ...d, packages: d.packages.map((p, k) => { if (k !== i) return p; const cars = { ...p.cars }; if (qty === null) delete cars[carId]; else cars[carId] = qty; return { ...p, cars }; }) }));
  const carName = (id) => draft.cars.find((c) => c.id === id)?.name || id;
  const usedBy = (carId) => draft.packages.filter((p) => carId in p.cars).map((p) => p.name);
  const carsIn = (p) => Object.values(p.cars).reduce((a, b) => a + b, 0);

  return (
    <>
      <Group title="Convoy packages" count={draft.packages.length} hint="The price is worked out from the cars in each package" defaultOpen>
        {draft.packages.map((p, i) => (
          <Item key={p.id} title={p.name} meta={`${carsIn(p)} cars`} onRemove={() => setDraft((d) => ({ ...d, packages: d.packages.filter((_, k) => k !== i) }))}>
            <div className="grid gap-4 sm:grid-cols-3">
              <Input label="Name" value={p.name} onChange={(e) => setPack(i, { name: e.target.value })} />
              <Input label="Words on the corner" value={p.tag} onChange={(e) => setPack(i, { tag: e.target.value })} placeholder="Most booked" />
              <Input label="Discount (%)" type="number" min="0" max="50" value={p.discount} onChange={(e) => setPack(i, { discount: num(e) })} />
            </div>
            <div>
              <FieldLabel as="p" className="mb-2">Cars in this package</FieldLabel>
              <div className="space-y-2">
                {Object.entries(p.cars).map(([carId, qty]) => (
                  <div key={carId} className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate text-sm">{carName(carId)}</span>
                    <input type="number" min="1" max="50" aria-label={`Number of ${carName(carId)}`} value={qty} onChange={(e) => setPackCar(i, carId, Math.max(1, Number(e.target.value) || 1))} className="field" style={{ width: "5.5rem" }} />
                    <Button variant="ghost" size="sm" aria-label={`Remove ${carName(carId)}`} onClick={() => setPackCar(i, carId, null)} className="text-red-700"><Trash2 className="size-4" aria-hidden="true" /></Button>
                  </div>
                ))}
                <select aria-label="Add a car to this package" className="field" value="" onChange={(e) => e.target.value && setPackCar(i, e.target.value, 1)}>
                  <option value="">+ Add a car…</option>
                  {draft.cars.filter((c) => !(c.id in p.cars)).map((c) => <option key={c.id} value={c.id}>{c.name || "(unnamed car)"}</option>)}
                </select>
              </div>
            </div>
            <Lines label="What is included" hint="Write one on each line." rows={3} value={p.perks} onChange={(perks) => setPack(i, { perks })} />
            <Switch label="Make this package stand out" checked={p.featured} onChange={(featured) => setPack(i, { featured })} />
          </Item>
        ))}
        <AddButton onClick={() => setDraft((d) => ({ ...d, packages: [...d.packages, { id: newId(), name: "New package", tag: "", featured: false, discount: 0, cars: {}, perks: [] }] }))}>Add a package</AddButton>
      </Group>

      <Group title="Cars" count={draft.cars.length} hint="Cars you can put in a package, with the price for a day">
        {draft.cars.map((c, i) => (
          <Item key={c.id} title={c.name} meta={`${rupees(c.price)} / day`} onRemove={() => {
            const used = usedBy(c.id);
            if (used.length) return toast.error(`Used in: ${used.join(", ")}. Remove it from those packages first.`);
            setDraft((d) => ({ ...d, cars: d.cars.filter((_, k) => k !== i) }));
          }}>
            <div className="grid gap-4 sm:grid-cols-3">
              <Input label="Car name" value={c.name} onChange={(e) => setCar(i, { name: e.target.value })} />
              <Input label="Price per day (₹)" type="number" min="0" value={c.price} onChange={(e) => setCar(i, { price: num(e) })} />
              <Input label="Word to find its photo" value={c.keyword} onChange={(e) => setCar(i, { keyword: e.target.value })} placeholder="fortuner" hint="Looks for this word in your list of cars." />
            </div>
          </Item>
        ))}
        <AddButton onClick={() => setDraft((d) => ({ ...d, cars: [...d.cars, { id: newId(), name: "", price: 0, keyword: "" }] }))}>Add a car</AddButton>
      </Group>

      <Group title="Other prices" hint="Decoration, extra km and extra hours">
        <div className="grid gap-4 sm:grid-cols-3">
          <Input label="Decoration, one car for one day (₹)" type="number" min="0" value={draft.decorationPerCar} onChange={(e) => setDraft((d) => ({ ...d, decorationPerCar: num(e) }))} />
          <Input label="Each extra km (₹)" type="number" min="0" value={draft.extraKm} onChange={(e) => setDraft((d) => ({ ...d, extraKm: num(e) }))} />
          <Input label="Each extra hour (₹)" type="number" min="0" value={draft.extraHour} onChange={(e) => setDraft((d) => ({ ...d, extraHour: num(e) }))} />
        </div>
      </Group>
      <Terms draft={draft} setDraft={setDraft} />
    </>
  );
}

// Turns the form values into what the server accepts: no empty lines, numbers as numbers.
function clean(kind, draft) {
  const n = (v) => Number(v) || 0;
  const base = { conditions: nonEmpty(draft.conditions), rules: draft.rules.filter((r) => r.title.trim() && r.text.trim()) };
  if (kind === "helicopter") {
    return {
      ...base,
      packages: draft.packages.map((p) => ({ ...p, price: n(p.price), includes: nonEmpty(p.includes) })),
      gallery: (draft.gallery || []).filter((g) => g.url.trim()).map((g) => ({ url: g.url.trim(), alt: (g.alt || "").trim() })),
      extras: draft.extras.filter((x) => String(x.label).trim()).map((x) => ({ label: x.label, price: x.price === "" ? 0 : x.price, unit: x.unit || undefined })),
    };
  }
  return {
    ...base,
    decorationPerCar: n(draft.decorationPerCar), extraKm: n(draft.extraKm), extraHour: n(draft.extraHour),
    cars: draft.cars.filter((c) => c.name.trim()).map((c) => ({ ...c, id: /^[a-z0-9-]+$/.test(c.id) ? c.id : slug(c.name), price: n(c.price) })),
    packages: draft.packages.map((p) => ({ ...p, discount: n(p.discount), perks: nonEmpty(p.perks) })),
  };
}

const kinds = {
  helicopter: { label: "Helicopter", defaults: helicopterDefaults, Editor: HelicopterEditor, url: "/helicopter" },
  convoy: { label: "Wedding convoy", defaults: convoyDefaults, Editor: ConvoyEditor, url: "/convoy" },
};

function PageEditor({ kind }) {
  const { defaults, Editor, url, label } = kinds[kind];
  const [draft, setDraft] = useState(null);
  const [base, setBase] = useState(""); // what is saved now, to know when something changed
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setDraft(null);
    setError("");
    pageApi.getPage(kind)
      .then((r) => {
        const next = clone({ ...defaults, ...(r.content || {}) });
        setSaved(Boolean(r.content));
        setDraft(next);
        setBase(JSON.stringify(clean(kind, next)));
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, [kind, defaults]);

  useEffect(() => { load(); }, [load]);

  const changed = useMemo(() => draft && JSON.stringify(clean(kind, draft)) !== base, [draft, base, kind]);

  async function save() {
    setSaving(true);
    try {
      await pageApi.savePage(kind, clean(kind, draft));
      toast.success(`${label} page saved`);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function reset() {
    if (!window.confirm(`Bring back the original ${label.toLowerCase()} content? Your changes will be lost.`)) return;
    try {
      await pageApi.resetPage(kind);
      toast.success("Original content restored");
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  if (error) return <ErrorState title="Could not load this page" text={error} onRetry={load} />;
  if (!draft) return <PageLoader />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-base text-stone-600">{saved ? "Customers see the text you saved." : "Customers see the original text."}</p>
        <div className="flex flex-wrap gap-2.5">
          {saved && <Button variant="ghost" size="sm" onClick={reset}><RotateCcw className="size-4" aria-hidden="true" /> Bring back the original</Button>}
          <Button variant="secondary" size="sm" to={url} target="_blank">See on website <ExternalLink className="size-4" aria-hidden="true" /></Button>
        </div>
      </div>

      <Editor draft={draft} setDraft={setDraft} />

      {/* The save bar appears only when there is something to save */}
      {changed && (
        <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-end gap-2.5 rounded-2xl bg-stone-900 p-2.5 shadow-[0_14px_34px_-14px_rgb(10_12_20/0.6)]">
          <p className="flex-1 pl-3 text-sm font-bold text-white max-sm:hidden">You have changes that are not saved.</p>
          <Button variant="ghost" className="!text-white hover:!bg-white/15" onClick={load} disabled={saving}>Undo all</Button>
          <Button variant="accent" className="flex-1 hover:!border-white hover:!bg-white hover:!text-stone-900 sm:flex-none" loading={saving} onClick={save}>Save changes</Button>
        </div>
      )}
    </div>
  );
}

// Admin: edit the Helicopter and Wedding convoy pages. Booking requests arrive in Wedding bookings.
export default function ServicePages() {
  const [kind, setKind] = useState("helicopter");
  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader title="Wedding pages" description="Change the packages, prices and rules of the helicopter and convoy pages.">
        <Button variant="secondary" to="/admin/weddings">Wedding bookings</Button>
      </PageHeader>
      <Tabs label="Page" value={kind} onChange={setKind} tabs={Object.entries(kinds).map(([value, k]) => ({ value, label: k.label }))} />
      <PageEditor key={kind} kind={kind} />
    </div>
  );
}
