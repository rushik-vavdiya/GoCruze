import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import * as pageApi from "../../api/page.api.js";
import PageHeader from "../../components/admin/PageHeader.jsx";
import Section from "../../components/admin/Section.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
import Input from "../../components/ui/Input.jsx";
import Textarea from "../../components/ui/Textarea.jsx";
import Button from "../../components/ui/Button.jsx";
import { PageLoader } from "../../components/Spinner.jsx";
import { helicopterDefaults } from "../../data/helicopter.js";
import { carCount, convoyDefaults, packagePrice } from "../../data/convoy.js";
import { formatRupees } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";

const clone = (value) => JSON.parse(JSON.stringify(value));
const newId = () => `x${Date.now().toString(36)}`;
const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24) || newId();
const num = (e) => (e.target.value === "" ? "" : Number(e.target.value));
const rupees = (n) => formatRupees((n || 0) * 100);
const nonEmpty = (list) => list.map((x) => String(x).trim()).filter(Boolean);

const select = "block h-11 w-full rounded-xl border border-stone-300 bg-white px-3 text-sm text-stone-900 outline-none focus:border-stone-900 focus:ring-[3px] focus:ring-stone-900/10";
const card = "rounded-2xl border border-stone-200 bg-stone-50/60 p-4 sm:p-5";

// One item per line in a text box.
function Lines({ label, hint, value, onChange, rows = 4 }) {
  return <Textarea label={label} hint={hint} rows={rows} value={value.join("\n")} onChange={(e) => onChange(e.target.value.split("\n"))} />;
}

function RemoveButton({ onClick, label }) {
  return (
    <Button variant="ghost" size="sm" onClick={onClick} aria-label={label} className="text-red-700 hover:bg-red-50 hover:text-red-800">
      <Trash2 className="size-4" aria-hidden="true" /> Remove
    </Button>
  );
}

// Conditions (list of sentences) and rules (title + text), the same on both pages.
function TermsEditor({ draft, setDraft }) {
  const setRule = (i, key, value) => setDraft((d) => ({ ...d, rules: d.rules.map((r, k) => (k === i ? { ...r, [key]: value } : r)) }));
  return (
    <>
      <Section title="Conditions" description="Shown as a numbered list. Write one condition per line.">
        <Lines value={draft.conditions} onChange={(conditions) => setDraft((d) => ({ ...d, conditions }))} rows={9} />
      </Section>
      <Section title="Rules" description="Each rule opens and closes on the page.">
        <div className="space-y-3">
          {draft.rules.map((r, i) => (
            <div key={i} className={card}>
              <Input label="Title" value={r.title} onChange={(e) => setRule(i, "title", e.target.value)} />
              <Textarea label="Text" rows={3} className="mt-3" value={r.text} onChange={(e) => setRule(i, "text", e.target.value)} />
              <div className="mt-2 flex justify-end"><RemoveButton label={`Remove rule ${r.title}`} onClick={() => setDraft((d) => ({ ...d, rules: d.rules.filter((_, k) => k !== i) }))} /></div>
            </div>
          ))}
          <Button variant="secondary" onClick={() => setDraft((d) => ({ ...d, rules: [...d.rules, { title: "", text: "" }] }))}><Plus className="size-4" aria-hidden="true" /> Add a rule</Button>
        </div>
      </Section>
    </>
  );
}

function HelicopterEditor({ draft, setDraft }) {
  const setPack = (i, patch) => setDraft((d) => ({ ...d, packages: d.packages.map((p, k) => (k === i ? { ...p, ...patch } : p)) }));
  const setGallery = (i, patch) => setDraft((d) => ({ ...d, gallery: d.gallery.map((g, k) => (k === i ? { ...g, ...patch } : g)) }));
  const moveGallery = (i, dir) => setDraft((d) => { const g = [...d.gallery]; [g[i], g[i + dir]] = [g[i + dir], g[i]]; return { ...d, gallery: g }; });
  const setExtra = (i, patch) => setDraft((d) => ({ ...d, extras: d.extras.map((x, k) => (k === i ? { ...x, ...patch } : x)) }));
  return (
    <>
      <Section title="Flight packages" description="The cards customers choose from. Prices are in rupees, before GST.">
        <div className="space-y-4">
          {draft.packages.map((p, i) => (
            <div key={p.id} className={card}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Package name" value={p.name} onChange={(e) => setPack(i, { name: e.target.value })} />
                <Input label="Flight time" value={p.flight} onChange={(e) => setPack(i, { flight: e.target.value })} hint="For example: 10 – 15 min" />
                <Input label="Price (₹)" type="number" min="0" value={p.price} onChange={(e) => setPack(i, { price: num(e) })} />
                <label className="flex items-end gap-2 pb-3 text-sm text-stone-700"><input type="checkbox" checked={p.featured} onChange={(e) => setPack(i, { featured: e.target.checked })} className="size-4 accent-stone-900" /> Show "Most booked" badge</label>
                <Input label="Short description" className="sm:col-span-2" value={p.note} onChange={(e) => setPack(i, { note: e.target.value })} />
                <Lines label="What is included" hint="One item per line" value={p.includes} onChange={(includes) => setPack(i, { includes })} />
              </div>
              <div className="mt-2 flex justify-end"><RemoveButton label={`Remove ${p.name}`} onClick={() => setDraft((d) => ({ ...d, packages: d.packages.filter((_, k) => k !== i) }))} /></div>
            </div>
          ))}
          <Button variant="secondary" onClick={() => setDraft((d) => ({ ...d, packages: [...d.packages, { id: newId(), name: "New package", flight: "", price: 0, note: "", featured: false, includes: [] }] }))}><Plus className="size-4" aria-hidden="true" /> Add a package</Button>
        </div>
      </Section>

      <Section title="Extras" description="Extra charges listed under the packages. The price can be a number or words.">
        <div className="space-y-3">
          {draft.extras.map((x, i) => (
            <div key={i} className={`${card} grid gap-3 sm:grid-cols-[1fr_150px_130px_auto] sm:items-end`}>
              <Input label="Label" value={x.label} onChange={(e) => setExtra(i, { label: e.target.value })} />
              <Input label="Price (₹ or text)" value={x.price} onChange={(e) => setExtra(i, { price: /^\d+$/.test(e.target.value) ? Number(e.target.value) : e.target.value })} />
              <Input label="Unit" value={x.unit || ""} placeholder="per trip" onChange={(e) => setExtra(i, { unit: e.target.value })} />
              <RemoveButton label={`Remove ${x.label}`} onClick={() => setDraft((d) => ({ ...d, extras: d.extras.filter((_, k) => k !== i) }))} />
            </div>
          ))}
          <Button variant="secondary" onClick={() => setDraft((d) => ({ ...d, extras: [...d.extras, { label: "", price: 0, unit: "" }] }))}><Plus className="size-4" aria-hidden="true" /> Add an extra</Button>
        </div>
      </Section>
      <Section title="Photo gallery" description="Photos shown on the Helicopter page. Paste the image link (starts with https://). The first photo is shown big. Landscape photos work best.">
        <div className="space-y-3">
          {(draft.gallery || []).map((g, i) => (
            <div key={i} className={`${card} grid gap-3 sm:grid-cols-[96px_1fr_auto] sm:items-center`}>
              <div className="h-16 w-24 overflow-hidden rounded-lg bg-stone-200">{g.url && <img src={g.url} alt="" loading="lazy" className="h-full w-full object-cover" />}</div>
              <div className="grid gap-3">
                <Input label="Image link" value={g.url} onChange={(e) => setGallery(i, { url: e.target.value })} placeholder="https://" />
                <Input label="Short description" value={g.alt} onChange={(e) => setGallery(i, { alt: e.target.value })} />
              </div>
              <div className="flex gap-1 sm:flex-col">
                <Button variant="ghost" size="sm" disabled={i === 0} aria-label="Move up" onClick={() => moveGallery(i, -1)}>↑</Button>
                <Button variant="ghost" size="sm" disabled={i === draft.gallery.length - 1} aria-label="Move down" onClick={() => moveGallery(i, 1)}>↓</Button>
                <RemoveButton label="Remove photo" onClick={() => setDraft((d) => ({ ...d, gallery: d.gallery.filter((_, k) => k !== i) }))} />
              </div>
            </div>
          ))}
          <Button variant="secondary" onClick={() => setDraft((d) => ({ ...d, gallery: [...(d.gallery || []), { url: "", alt: "" }] }))}><Plus className="size-4" aria-hidden="true" /> Add a photo</Button>
        </div>
      </Section>
      <TermsEditor draft={draft} setDraft={setDraft} />
    </>
  );
}

function ConvoyEditor({ draft, setDraft }) {
  const setCar = (i, patch) => setDraft((d) => ({ ...d, cars: d.cars.map((c, k) => (k === i ? { ...c, ...patch } : c)) }));
  const setPack = (i, patch) => setDraft((d) => ({ ...d, packages: d.packages.map((p, k) => (k === i ? { ...p, ...patch } : p)) }));
  const setPackCar = (i, carId, qty) =>
    setDraft((d) => ({ ...d, packages: d.packages.map((p, k) => { if (k !== i) return p; const cars = { ...p.cars }; if (qty === null) delete cars[carId]; else cars[carId] = qty; return { ...p, cars }; }) }));
  const usedBy = (carId) => draft.packages.filter((p) => carId in p.cars).map((p) => p.name);
  const carName = (id) => draft.cars.find((c) => c.id === id)?.name || id;

  return (
    <>
      <Section title="Cars for packages" description="Cars that can be put into a package, with the price per car per day (with driver). The keyword finds the car's photo in your Cars list, for example 'fortuner'.">
        <div className="space-y-3">
          {draft.cars.map((c, i) => (
            <div key={c.id} className={`${card} grid gap-3 sm:grid-cols-[1fr_150px_170px_auto] sm:items-end`}>
              <Input label="Car name" value={c.name} onChange={(e) => setCar(i, { name: e.target.value })} />
              <Input label="Price per day (₹)" type="number" min="0" value={c.price} onChange={(e) => setCar(i, { price: num(e) })} />
              <Input label="Photo keyword" value={c.keyword} onChange={(e) => setCar(i, { keyword: e.target.value })} />
              <RemoveButton label={`Remove ${c.name}`} onClick={() => {
                const used = usedBy(c.id);
                if (used.length) return toast.error(`Used in: ${used.join(", ")}. Remove it from those packages first.`);
                setDraft((d) => ({ ...d, cars: d.cars.filter((_, k) => k !== i) }));
              }} />
            </div>
          ))}
          <Button variant="secondary" onClick={() => setDraft((d) => ({ ...d, cars: [...d.cars, { id: newId(), name: "", price: 0, keyword: "" }] }))}><Plus className="size-4" aria-hidden="true" /> Add a car</Button>
        </div>
      </Section>

      <Section title="Convoy packages" description="Customers choose a package, not a number of cars. The price per day is worked out from the cars, the discount and the decoration.">
        <div className="space-y-4">
          {draft.packages.map((p, i) => (
            <div key={p.id} className={card}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm text-stone-500">{carCount(p)} cars</p>
                <p className="text-sm font-semibold text-stone-900">Customer price: {rupees(packagePrice(p, draft).total)} / day + GST</p>
              </div>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <Input label="Package name" value={p.name} onChange={(e) => setPack(i, { name: e.target.value })} />
                <Input label="Small label" value={p.tag} onChange={(e) => setPack(i, { tag: e.target.value })} hint="For example: Most booked" />
                <Input label="Bulk discount (%)" type="number" min="0" max="50" value={p.discount} onChange={(e) => setPack(i, { discount: num(e) })} />
                <label className="flex items-end gap-2 pb-3 text-sm text-stone-700"><input type="checkbox" checked={p.featured} onChange={(e) => setPack(i, { featured: e.target.checked })} className="size-4 accent-stone-900" /> Highlight this package</label>
              </div>

              <p className="mt-4 text-[13px] font-medium text-stone-700">Cars in this package</p>
              <div className="mt-2 space-y-2">
                {Object.entries(p.cars).map(([carId, qty]) => (
                  <div key={carId} className="flex items-center gap-2">
                    <span className="flex-1 rounded-xl bg-white px-3 py-2.5 text-sm ring-1 ring-stone-200">{carName(carId)}</span>
                    <input type="number" min="1" max="50" aria-label={`Number of ${carName(carId)}`} value={qty} onChange={(e) => setPackCar(i, carId, Math.max(1, Number(e.target.value) || 1))} className="h-11 w-20 rounded-xl border border-stone-300 px-3 text-sm" />
                    <Button variant="ghost" size="sm" aria-label={`Remove ${carName(carId)}`} onClick={() => setPackCar(i, carId, null)} className="text-red-700"><Trash2 className="size-4" aria-hidden="true" /></Button>
                  </div>
                ))}
                <select aria-label="Add a car to this package" className={select} value="" onChange={(e) => e.target.value && setPackCar(i, e.target.value, 1)}>
                  <option value="">+ Add a car…</option>
                  {draft.cars.filter((c) => !(c.id in p.cars)).map((c) => <option key={c.id} value={c.id}>{c.name || "(unnamed car)"}</option>)}
                </select>
              </div>
              <Lines label="What is included" hint="One item per line" value={p.perks} onChange={(perks) => setPack(i, { perks })} />
              <div className="mt-2 flex justify-end"><RemoveButton label={`Remove ${p.name}`} onClick={() => setDraft((d) => ({ ...d, packages: d.packages.filter((_, k) => k !== i) }))} /></div>
            </div>
          ))}
          <Button variant="secondary" onClick={() => setDraft((d) => ({ ...d, packages: [...d.packages, { id: newId(), name: "New package", tag: "", featured: false, discount: 0, cars: {}, perks: [] }] }))}><Plus className="size-4" aria-hidden="true" /> Add a package</Button>
        </div>
      </Section>

      <Section title="Charges" description="Used in the package price and the rules note.">
        <div className="grid gap-4 sm:grid-cols-3">
          <Input label="Flower decoration per car per day (₹)" type="number" min="0" value={draft.decorationPerCar} onChange={(e) => setDraft((d) => ({ ...d, decorationPerCar: num(e) }))} />
          <Input label="Extra km, per km (₹)" type="number" min="0" value={draft.extraKm} onChange={(e) => setDraft((d) => ({ ...d, extraKm: num(e) }))} />
          <Input label="Extra hour, per hour (₹)" type="number" min="0" value={draft.extraHour} onChange={(e) => setDraft((d) => ({ ...d, extraHour: num(e) }))} />
        </div>
      </Section>
      <TermsEditor draft={draft} setDraft={setDraft} />
    </>
  );
}

// Turns the form values into what the server accepts: no empty lines, numbers as numbers.
function clean(kind, draft) {
  const n = (v) => Number(v) || 0;
  const rules = draft.rules.filter((r) => r.title.trim() && r.text.trim());
  const base = { conditions: nonEmpty(draft.conditions), rules };
  if (kind === "helicopter") {
    return {
      ...base,
      packages: draft.packages.map((p) => ({ ...p, price: n(p.price), includes: nonEmpty(p.includes) })),
      gallery: (draft.gallery || []).filter((g) => g.url.trim()).map((g) => ({ url: g.url.trim(), alt: g.alt.trim() })),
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
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setDraft(null);
    setError("");
    pageApi.getPage(kind)
      .then((r) => { setSaved(Boolean(r.content)); setDraft(clone({ ...defaults, ...(r.content || {}) })); })
      .catch((err) => setError(getErrorMessage(err)));
  }, [kind, defaults]);

  useEffect(() => { load(); }, [load]);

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

  if (error) return <p role="alert" className="rounded-2xl bg-red-50 p-5 text-sm text-red-800">{error} <button type="button" onClick={load} className="font-semibold underline">Try again</button></p>;
  if (!draft) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 ring-1 ring-stone-200">
        <p className="text-sm text-stone-600">{saved ? "Showing your saved content on the website." : "Showing the original content. Save to publish your changes."}</p>
        <div className="flex flex-wrap gap-2">
          <Link to={url} target="_blank" className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-stone-300 px-4 text-sm font-medium text-stone-800 hover:bg-stone-50">View page <ExternalLink className="size-3.5" aria-hidden="true" /></Link>
          {saved && <Button variant="secondary" onClick={reset}><RotateCcw className="size-4" aria-hidden="true" /> Restore original</Button>}
          <Button variant="accent" loading={saving} onClick={save}><Save className="size-4" aria-hidden="true" /> Save changes</Button>
        </div>
      </div>
      <Editor draft={draft} setDraft={setDraft} />
      <div className="sticky bottom-4 flex justify-end"><Button variant="accent" size="lg" loading={saving} onClick={save} className="shadow-lg"><Save className="size-4" aria-hidden="true" /> Save changes</Button></div>
    </div>
  );
}

// Admin: edit the Helicopter and Wedding convoy pages. Booking requests arrive in Messages.
export default function ServicePages() {
  const [kind, setKind] = useState("helicopter");
  return (
    <div className="space-y-6">
      <PageHeader title="Wedding services" description="Change packages, prices, conditions and rules of the Helicopter and Wedding convoy pages. Booking requests from these pages arrive in Messages.">
        <Link to="/admin/messages" className="inline-flex h-11 items-center rounded-lg border border-stone-300 bg-white px-4 text-sm font-medium text-stone-800 hover:bg-stone-50">Open Messages</Link>
      </PageHeader>
      <Tabs label="Page" value={kind} onChange={setKind} tabs={Object.entries(kinds).map(([value, k]) => ({ value, label: k.label }))} />
      <PageEditor key={kind} kind={kind} />
    </div>
  );
}
