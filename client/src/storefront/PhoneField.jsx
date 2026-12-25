import { useEffect, useId, useRef, useState } from "react";
import { countryOf, phoneCodes, splitPhone } from "../data/phoneCodes.js";

const Flag = ({ iso }) => <img className="flag" src={`/flags/${iso}.svg`} alt="" width="27" height="18" loading="lazy" />;

/* Phone number with the country's flag and code in front.
   The form always gets one full number such as +919876543210, or "" while no number is typed. */
export default function PhoneField({ label, name, value, error, all, onChange }) {
  const id = useId(), box = useRef(null), button = useRef(null), search = useRef(null), list = useRef(null);
  const now = splitPhone(value);
  const [iso, setIso] = useState(now.iso), [open, setOpen] = useState(false), [up, setUp] = useState(false), [text, setText] = useState(""), [at, setAt] = useState(0);

  // Some countries share a code (USA and Canada), so the chosen one stays as long as its code fits.
  let country = countryOf(iso);
  let number = now.number;
  if (value && country[2] !== now.code) {
    const digits = value.replace(/\D/g, "");
    if (value.startsWith("+") && digits.startsWith(country[2])) number = digits.slice(country[2].length);
    else country = countryOf(now.iso);
  }
  const send = (c, digits) => onChange({ target: { name, type: "tel", value: digits ? `+${c[2]}${digits}`.slice(0, 16) : "" } });

  function type(e) {
    const typed = e.target.value;
    // A full number was pasted or filled in by the browser: take its country too
    if (typed.trim().startsWith("+") && typed.replace(/\D/g, "").length > 6) {
      const full = splitPhone(typed), same = country[2] === full.code ? country : countryOf(full.iso);
      setIso(same[0]);
      return send(same, full.number);
    }
    let digits = typed.replace(/\D/g, "");
    if (country[0] === "IN" && digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
    // The 0 in front is only for calls inside the country. Italy keeps it.
    if (country[2] !== "39") digits = digits.replace(/^0+/, "");
    setIso(country[0]);
    send(country, digits);
  }

  const word = text.trim().toLowerCase().replace(/^\+/, "");
  const found = word ? phoneCodes.filter((c) => (/^\d+$/.test(word) ? c[2].startsWith(word) : c[1].toLowerCase().includes(word) || c[0].toLowerCase() === word)) : phoneCodes;

  function toggle() {
    const r = box.current.getBoundingClientRect(), below = innerHeight - r.bottom;
    setUp(below < 340 && r.top > 340);
    setText("");
    setAt(phoneCodes.indexOf(country));
    setOpen(!open);
  }
  function close(back) {
    setOpen(false);
    if (back) button.current.focus();
  }
  function choose(c) {
    setIso(c[0]);
    send(c, number);
    setOpen(false);
    box.current.querySelector("input[type=tel]").focus();
  }
  function keys(e) {
    if (e.key === "ArrowDown") { e.preventDefault(); setAt(Math.min(at + 1, found.length - 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setAt(Math.max(at - 1, 0)); }
    if (e.key === "Enter") { e.preventDefault(); if (found[at]) choose(found[at]); }
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(true); }
  }

  useEffect(() => {
    if (!open) return;
    search.current.focus({ preventScroll: true });
    const away = (e) => { if (!box.current.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("focusin", away); };
  }, [open]);

  // Keep the marked country in view without moving the page
  useEffect(() => {
    const row = open && list.current?.children[at];
    if (!row) return;
    const top = row.offsetTop, end = top + row.offsetHeight, l = list.current;
    if (top < l.scrollTop || end > l.scrollTop + l.clientHeight) l.scrollTop = top - l.clientHeight / 2 + row.offsetHeight / 2;
  }, [open, at, text]);

  return (
    <div className={`field${all ? " all" : ""}`}>
      <label htmlFor={id}><span>{label}</span></label>
      <div className={`phone${error ? " bad" : ""}`} ref={box}>
        <button type="button" className="phone-code" ref={button} onClick={toggle} aria-haspopup="listbox" aria-expanded={open} aria-label={`Country code: ${country[1]} +${country[2]}`}>
          <Flag iso={country[0]} /><b>+{country[2]}</b><svg viewBox="0 0 12 8" width="11" aria-hidden="true"><path d="M1 1.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        </button>
        <input id={id} name={name} type="tel" inputMode="tel" autoComplete="tel" placeholder={country[0] === "IN" ? "98765 43210" : "Phone number"} value={number} onChange={type} aria-invalid={!!error} aria-describedby={error ? `${id}e` : undefined} />
        {open && (
          <div className={`phone-list${up ? " up" : ""}`}>
            <input ref={search} type="text" role="combobox" aria-expanded="true" aria-controls={`${id}l`} aria-activedescendant={found[at] ? `${id}${found[at][0]}` : undefined} aria-label="Search country" placeholder="Search country or code" autoComplete="off" value={text} onChange={(e) => { setText(e.target.value); setAt(0); }} onKeyDown={keys} />
            <ul role="listbox" id={`${id}l`} aria-label="Countries" ref={list}>
              {found.map((c, i) => <li key={c[0]} id={`${id}${c[0]}`} role="option" aria-selected={c === country} className={i === at ? "on" : undefined} onPointerMove={() => i !== at && setAt(i)} onClick={() => choose(c)}><Flag iso={c[0]} /><span>{c[1]}</span><b>+{c[2]}</b></li>)}
            </ul>
            {!found.length && <p>No country found</p>}
          </div>
        )}
      </div>
      <p className="err" role="alert" id={`${id}e`}>{error}</p>
    </div>
  );
}
