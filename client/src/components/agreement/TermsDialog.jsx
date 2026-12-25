import { useEffect, useRef, useState } from "react";
import Button from "../ui/Button.jsx";
import Modal from "../ui/Modal.jsx";

// The rules in a popup. With onAccept, the accept button works only after the rules were scrolled to the end.
export default function TermsDialog({ open, onClose, terms, onAccept }) {
  const box = useRef(null);
  const [end, setEnd] = useState(false);
  const look = () => { const el = box.current; if (el && el.scrollTop + el.clientHeight >= el.scrollHeight - 24) setEnd(true); };
  useEffect(() => {
    if (!open) return setEnd(false);
    const id = requestAnimationFrame(look); // short rules need no scrolling
    return () => cancelAnimationFrame(id);
  }, [open, terms]);

  return (
    <Modal open={open && !!terms} onClose={onClose} labelledBy="terms-title" width="max-w-2xl">
      {terms && (
        <div className="text-left text-stone-900" style={{ fontFamily: "Overpass, sans-serif" }}>
          <h2 id="terms-title" className="pr-8 text-xl font-extrabold">{terms.name}</h2>
          <p className="mt-1 text-sm text-stone-600">{onAccept ? "Read to the end, then accept." : "These are the rules for this ride."}</p>
          {/* biome-ignore: the box scrolls, so it takes keyboard focus */}
          <div ref={box} onScroll={look} tabIndex={0} className="mt-3 max-h-[55dvh] overflow-y-auto rounded-xl border border-stone-300 p-4 text-[15px] leading-relaxed">
            {terms.sections.map((s, i) => (
              <section key={s.heading} className="mb-4 last:mb-0">
                <h3 className="mb-1 font-extrabold">{i + 1}. {s.heading}</h3>
                <ul className="list-disc space-y-1 pl-5">{s.points.map((p) => <li key={p}>{p}</li>)}</ul>
              </section>
            ))}
          </div>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row-reverse">
            {onAccept && <Button size="lg" disabled={!end} onClick={onAccept}>{end ? "I accept these rules" : "Scroll to the end to accept"}</Button>}
            <Button size="lg" variant="secondary" onClick={onClose}>Close</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
