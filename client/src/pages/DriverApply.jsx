import { useEffect, useRef, useState } from "react";
import { ArrowDown, CheckCircle2, Clock, FileUp, IndianRupee, ShieldCheck, Wallet, XCircle, CalendarClock } from "lucide-react";
import toast from "react-hot-toast";
import * as driverApi from "../api/driver.api.js";
import * as locationApi from "../api/location.api.js";
import { pageImages } from "../data/images.js";
import Input from "../components/ui/Input.jsx";
import Select from "../components/ui/Select.jsx";
import Button from "../components/ui/Button.jsx";
import Skeleton from "../components/ui/Skeleton.jsx";
import { ErrorState } from "../components/ui/EmptyState.jsx";
import { getErrorMessage, getFieldErrors } from "../utils/errors.js";

const perks = [
  { icon: IndianRupee, title: "Daily pay + allowance", text: "Earn a fixed day rate plus a daily allowance on every trip." },
  { icon: CalendarClock, title: "You pick the days", text: "Mark yourself available only when it suits you." },
  { icon: Wallet, title: "Paid on time", text: "Earnings reach your account every week." },
  { icon: ShieldCheck, title: "Insured trips", text: "Every trip is covered from pickup to drop-off." },
];

const steps = ["Fill in your licence details", "Upload a photo or PDF of your licence", "We verify it, usually within 2 days"];

const empty = { licenceNumber: "", licenceExpiry: "", locationId: "", experienceYears: "" };

export default function DriverApply() {
  const [loading, setLoading] = useState(true);
  const [application, setApplication] = useState(null);
  const [locations, setLocations] = useState([]);
  const [form, setForm] = useState(empty);
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const fileRef = useRef(null);

  useEffect(() => {
    setLoading(true);
    setLoadError("");
    (async () => {
      try {
        const [{ items }, mine] = await Promise.all([
          locationApi.getLocations(),
          driverApi.getMyApplication().catch((e) => (e.response?.status === 404 ? null : Promise.reject(e))),
        ]);
        setLocations(items.filter((l) => l.active !== false));
        setApplication(mine?.driver || null);
      } catch (error) {
        setLoadError(getErrorMessage(error));
      } finally {
        setLoading(false);
      }
    })();
  }, [attempt]);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const pickFile = (e) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    const ok = ["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(picked.type);
    if (!ok) return setErrors((er) => ({ ...er, file: "File must be JPG, PNG, WEBP or PDF" }));
    if (picked.size > 5 * 1024 * 1024) return setErrors((er) => ({ ...er, file: "File must be under 5 MB" }));
    setFile(picked);
    setErrors((er) => ({ ...er, file: undefined }));
  };

  const validate = () => {
    const e = {};
    if (form.licenceNumber.trim().length < 5) e.licenceNumber = "Enter your licence number";
    if (!form.licenceExpiry) e.licenceExpiry = "Enter the expiry date";
    else if (new Date(form.licenceExpiry) < new Date()) e.licenceExpiry = "Your licence has expired";
    if (!form.locationId) e.locationId = "Choose a location";
    if (!file) e.file = "Upload your licence";
    return e;
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    const body = new FormData();
    Object.entries(form).forEach(([k, v]) => v !== "" && body.append(k, v));
    body.append("file", file);

    setSaving(true);
    try {
      await driverApi.applyAsDriver(body);
      const mine = await driverApi.getMyApplication();
      setApplication(mine.driver);
      toast.success("Application sent");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      setErrors(getFieldErrors(error));
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1700px] space-y-6 px-5 py-16 sm:px-8" role="status" aria-label="Loading driver application">
        <Skeleton className="h-40 w-full" />
        <div className="grid gap-8 lg:grid-cols-2">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-[1700px] px-5 py-16 sm:px-8">
        <ErrorState title="Could not load your application" text={loadError} onRetry={() => setAttempt(attempt + 1)} />
      </div>
    );
  }

  const needsForm = !application || application.verification === "rejected";

  return (
    <div>
      <section className="relative isolate overflow-hidden bg-stone-950 text-white">
        <img loading="lazy" src={pageImages.driverApply} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-60 object-[50%_35%]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-stone-950 via-stone-950/75 to-stone-950/20" />
        <div className="mx-auto flex min-h-[26rem] max-w-[1700px] flex-col justify-end px-5 py-14 sm:min-h-[32rem] sm:px-8 sm:py-20">
          <p className="text-xs font-medium tracking-[0.18em] text-amber-400 uppercase">Drive with us</p>
          <h1 className="mt-4 max-w-3xl font-display text-5xl leading-[1.02] tracking-tight sm:text-7xl">Get paid to drive people where they&apos;re going.</h1>
          <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-stone-300">
            Apply in five minutes. Once your licence is verified you can start taking trips as a driver.
          </p>
          {needsForm && (
            <a href="#apply" className="group mt-8 inline-flex h-12 w-fit items-center gap-2 rounded-full bg-amber-400 px-6 text-sm font-medium text-stone-900 transition hover:bg-amber-300">
              Start your application
              <ArrowDown className="size-4 transition-transform group-hover:translate-y-0.5" aria-hidden="true" />
            </a>
          )}
        </div>
      </section>

      <div className="mx-auto grid max-w-[1700px] gap-14 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[0.9fr_1.1fr] lg:gap-24">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="text-xs font-semibold tracking-[0.16em] text-amber-700 uppercase">Why drive with us</p>
          <h2 className="mt-4 font-display text-4xl leading-[1.1] text-stone-900 sm:text-5xl">Work that fits around your life.</h2>

          <ul className="mt-10 divide-y divide-stone-200 border-y border-stone-200">
            {perks.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4 py-5">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-stone-900 text-amber-400"><Icon className="size-5" aria-hidden="true" /></span>
                <div>
                  <h3 className="text-[15px] font-semibold text-stone-900">{title}</h3>
                  <p className="mt-0.5 text-sm leading-relaxed text-stone-600">{text}</p>
                </div>
              </li>
            ))}
          </ul>

          <h3 className="mt-12 text-xs font-semibold tracking-[0.16em] text-stone-500 uppercase">How it works</h3>
          <ol className="mt-5">
            {steps.map((st, i) => (
              <li key={st} className="relative flex gap-4 pb-6 last:pb-0">
                {i < steps.length - 1 && <span className="absolute top-9 bottom-0 left-4 w-px bg-stone-300" aria-hidden="true" />}
                <span className="relative grid size-8 shrink-0 place-items-center rounded-full bg-amber-400 text-xs font-semibold text-stone-900">{i + 1}</span>
                <p className="pt-1.5 text-[15px] text-stone-700">{st}</p>
              </li>
            ))}
          </ol>
        </div>

        <div id="apply" className="scroll-mt-28">
          {application && <Status application={application} />}

          {needsForm && (
            <form onSubmit={submit} noValidate className="rounded-[2rem] bg-white p-6 shadow-[0_30px_70px_-40px_rgba(28,25,23,0.45)] ring-1 ring-stone-900/5 sm:p-10">
              <h2 className="font-display text-3xl text-stone-900 sm:text-4xl">{application ? "Apply again" : "Driver application"}</h2>
              <p className="mt-1 text-sm text-stone-500">Your name and phone come from your account.</p>

              <FormStep n="1" title="Your licence">
                <Input label="Licence number" placeholder="e.g. KA0120230001234" value={form.licenceNumber} onChange={set("licenceNumber")} error={errors.licenceNumber} className="sm:col-span-2" />
                <Input label="Licence expiry" type="date" value={form.licenceExpiry} onChange={set("licenceExpiry")} error={errors.licenceExpiry} />
                <Input label="Years of experience" type="number" min="0" max="60" placeholder="0" value={form.experienceYears} onChange={set("experienceYears")} error={errors.experienceYears} />
              </FormStep>

              <FormStep n="2" title="Where you will work">
                <Select
                  label="Base location"
                  className="sm:col-span-2"
                  placeholder="Choose where you will work from"
                  value={form.locationId}
                  onChange={set("locationId")}
                  error={errors.locationId}
                  options={locations.map((l) => ({ value: l._id, label: l.address?.city ? `${l.name} · ${l.address.city}` : l.name }))}
                />
              </FormStep>

              <FormStep n="3" title="Upload your licence">
                <div className="sm:col-span-2">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className={`flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-9 text-center transition hover:bg-amber-50/60 ${errors.file ? "border-red-600" : file ? "border-amber-400 bg-amber-50/60" : "border-stone-300 hover:border-amber-400"}`}
                  >
                    <span className={`grid size-12 place-items-center rounded-full ${file ? "bg-amber-400 text-stone-900" : "bg-stone-100 text-stone-500"}`}>
                      {file ? <CheckCircle2 className="size-6" aria-hidden="true" /> : <FileUp className="size-6" aria-hidden="true" />}
                    </span>
                    <span className="text-sm font-medium break-all text-stone-800">{file ? file.name : "Click to upload a photo or PDF"}</span>
                    <span className="text-xs text-stone-500">{file ? "Click to choose a different file" : "JPG, PNG, WEBP or PDF · up to 5 MB"}</span>
                  </button>
                  <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={pickFile} className="hidden" />
                  {errors.file && <p className="mt-1.5 text-xs text-red-700">{errors.file}</p>}
                </div>
              </FormStep>

              <Button type="submit" size="lg" loading={saving} className="mt-9 w-full">Submit application</Button>
              <p className="mt-3 text-center text-xs text-stone-500">By applying you agree that we may verify your documents.</p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function FormStep({ n, title, children }) {
  return (
    <fieldset className="mt-9">
      <legend className="flex items-center gap-3 text-[15px] font-semibold text-stone-900">
        <span className="grid size-7 place-items-center rounded-full bg-stone-900 text-xs text-white">{n}</span>
        {title}
      </legend>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

function Status({ application }) {
  const map = {
    pending: { icon: Clock, tone: "border-amber-300 bg-amber-50 text-amber-900", title: "Application under review", text: "We are checking your licence. You will be able to take trips once it is verified." },
    verified: { icon: CheckCircle2, tone: "border-emerald-300 bg-emerald-50 text-emerald-900", title: "You are a verified driver", text: "Your licence is verified. You are ready to take trips." },
    rejected: { icon: XCircle, tone: "border-red-300 bg-red-50 text-red-900", title: "Application not approved", text: application.rejectReason || "Please check your details and apply again." },
  };
  const { icon: Icon, tone, title, text } = map[application.verification] || map.pending;
  return (
    <div className={`mb-6 flex gap-4 rounded-3xl border p-6 ${tone}`}>
      <Icon className="mt-0.5 size-5 shrink-0" />
      <div>
        <p className="font-medium">{title}</p>
        <p className="mt-1 text-sm opacity-90">{text}</p>
        <p className="mt-2 text-xs opacity-70">Licence {application.licenceNumber}</p>
      </div>
    </div>
  );
}
