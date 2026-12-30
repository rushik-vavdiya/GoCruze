import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Gamepad2, X } from "lucide-react";

// "Play game" button at the bottom right. It opens the GoCruze parking game in a chat-style panel.
// On phones (upright or sideways) the game takes the whole screen.
export default function GameWidget() {
  const [open, setOpen] = useState(false);
  const frameRef = useRef(null);
  // car pages have a fixed price bar at the bottom on phones
  const onCarPage = /^\/cars\/[^/]+/.test(useLocation().pathname);

  useEffect(() => {
    if (!open) return;
    const onKey = (event) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    // the page behind must not scroll while playing
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = before;
    };
  }, [open]);

  return (
    <div className={`fixed right-4 flex flex-col items-end gap-3 print:hidden sm:right-6 lg:bottom-6 ${open ? "z-[60]" : "z-40"} ${onCarPage ? "bottom-24" : "bottom-5"}`}>
      {open && (
        <section
          role="dialog"
          aria-label="GoCruze parking game"
          className="flex h-[min(720px,calc(100dvh-11rem))] w-[min(440px,calc(100vw-2rem))] animate-pop-in flex-col overflow-hidden rounded-3xl border border-stone-200 bg-stone-50 shadow-[0_30px_70px_-20px_rgba(28,25,23,0.45)] lg:h-[min(720px,calc(100dvh-7rem))] max-sm:fixed max-sm:inset-0 max-sm:h-dvh max-sm:w-screen max-sm:rounded-none max-sm:border-0 [@media(max-height:560px)]:fixed [@media(max-height:560px)]:inset-0 [@media(max-height:560px)]:h-dvh [@media(max-height:560px)]:w-screen [@media(max-height:560px)]:rounded-none [@media(max-height:560px)]:border-0"
        >
          <header className="flex items-center justify-between gap-3 border-b border-stone-200 bg-white px-4 py-3 text-stone-900 max-sm:py-1.5 [@media(max-height:560px)]:py-0.5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-400 text-stone-900">
                <Gamepad2 className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-xl leading-tight">GoCruze Parking</p>
                <p className="truncate text-xs text-stone-500">12 levels · touch a divider and you are out</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="grid size-11 shrink-0 place-items-center rounded-full text-stone-500 transition hover:bg-stone-100 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-amber-500"
              aria-label="Close game"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </header>
          <iframe
            ref={frameRef}
            src="/car-game/index.html?embedded=1"
            title="GoCruze parking game"
            onLoad={() => frameRef.current?.contentWindow?.focus()}
            className="min-h-0 w-full flex-1 border-0 bg-stone-50"
          />
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? "Close game" : "Play game"}
        className={`group ${open ? "max-sm:hidden [@media(max-height:560px)]:hidden" : ""} inline-flex size-12 items-center justify-center gap-2.5 rounded-full bg-stone-900 text-sm sm:h-14 sm:w-auto sm:px-5 font-semibold text-white shadow-[0_14px_34px_-10px_rgba(28,25,23,0.55)] ring-1 ring-white/10 transition-all duration-200 hover:-translate-y-0.5 hover:bg-stone-800 hover:shadow-[0_18px_40px_-10px_rgba(28,25,23,0.6)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500`}
      >
        <span className="grid size-8 place-items-center rounded-full bg-amber-400 text-stone-900 transition-transform duration-300 group-hover:rotate-12">
          {open ? <X className="size-4" aria-hidden="true" /> : <Gamepad2 className="size-4" aria-hidden="true" />}
        </span>
        <span className="hidden sm:inline" style={open ? undefined : { fontFamily: '"Inter Label", var(--font-sans)' }}>{open ? "Close game" : "Play game"}</span>
      </button>
    </div>
  );
}
