import { useRef } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../ui/Button.jsx";
import { ErrorState } from "../ui/EmptyState.jsx";
import { BackLink } from "./Detail.jsx";

// Every admin form uses this page: a way back, a title, the fields, and one bar with Save that is always in view.
//   back      where Cancel and the back link go
//   sections  [[id, title]] shows a list beside a long form to jump to each part
//   variant   button colour, e.g. "danger" for a reject form
export default function FormPage({ back, backLabel, title, text, saveLabel, saving, disabled, variant = "primary", sections, onSubmit, children }) {
  const navigate = useNavigate();
  const form = useRef(null);

  // After a failed save, go to the first field that is wrong, so nobody has to look for it
  async function submit(event) {
    event.preventDefault();
    await onSubmit(event);
    setTimeout(() => {
      const wrong = form.current?.querySelector('[aria-invalid="true"], [role="alert"]');
      wrong?.focus({ preventScroll: true });
      (wrong?.closest("div") || wrong)?.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 60);
  }

  return (
    <form ref={form} onSubmit={submit} noValidate className={`mx-auto ${sections ? "max-w-[1120px]" : "max-w-[820px]"}`}>
      <BackLink to={back}>{backLabel}</BackLink>
      <h1 className="mt-1 text-[1.85rem] leading-tight text-stone-900 sm:text-[2.6rem]">{title}</h1>
      {text && <p className="mt-1 max-w-2xl text-base text-stone-600">{text}</p>}

      <div className={sections ? "mt-5 sm:mt-6 lg:grid lg:grid-cols-[210px_minmax(0,1fr)] lg:gap-8" : "mt-5 sm:mt-6"}>
        {sections && (
          <nav aria-label="Parts of this form" className="hidden lg:block">
            <ol className="sticky top-8 border-l-2 border-stone-300">
              {sections.map(([id, label]) => (
                <li key={id}>
                  <button type="button" onClick={() => document.getElementById(id)?.scrollIntoView({ block: "start", behavior: "smooth" })}
                    className="-ml-0.5 flex min-h-11 w-full items-center border-l-4 border-transparent pl-4 text-left text-sm font-bold text-stone-600 transition-colors hover:border-amber-400 hover:text-stone-900">{label}</button>
                </li>
              ))}
            </ol>
          </nav>
        )}
        <div>
          <div className="space-y-4">{children}</div>
          <div className="sticky bottom-3 z-20 mt-4 flex items-center justify-end gap-2.5 rounded-2xl bg-stone-900 p-2.5 shadow-[0_14px_34px_-14px_rgb(10_12_20/0.6)]">
            <Button variant="ghost" className="!text-white hover:!bg-white/15" disabled={saving} onClick={() => navigate(back)}>Cancel</Button>
            <Button type="submit" variant={variant === "danger" ? "danger" : "accent"} className="flex-1 hover:!border-white hover:!bg-white hover:!text-stone-900 sm:flex-none" loading={saving} disabled={disabled}>{saveLabel}</Button>
          </div>
        </div>
      </div>
    </form>
  );
}

// Shown when the thing to edit could not be loaded
export function FormLoadError({ back, backLabel, text }) {
  return <div className="space-y-4"><BackLink to={back}>{backLabel}</BackLink><ErrorState title="Could not open this page" text={text} /></div>;
}
