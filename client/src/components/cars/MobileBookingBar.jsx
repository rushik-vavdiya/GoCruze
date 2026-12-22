import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import Button from "../ui/Button.jsx";
import { formatRupees } from "../../utils/format.js";
import BookingCard from "./BookingCard.jsx";
import { shownPlan } from "./filterOptions.js";

// Phone bottom bar with the price. The button opens the booking form in a sheet.
export default function MobileBookingBar({ car, search }) {
  const [open, setOpen] = useState(false);
  const plan = shownPlan(car);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (event) => event.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-stone-200 bg-white/95 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgba(28,25,23,0.25)] backdrop-blur lg:hidden">
        <div className="min-w-0">
          {plan ? (
            <p>
              <span className="text-lg font-semibold text-stone-900">{formatRupees(plan.ratePaise)}</span>
              <span className="text-xs text-stone-500"> {plan.pricingType === "daily" ? "/ day" : "/ km"}</span>
            </p>
          ) : (
            <p className="text-sm text-stone-500">Price on request</p>
          )}
          <p className="truncate text-xs text-stone-500">{car.displayName}</p>
        </div>
        <Button className="shrink-0" onClick={() => setOpen(true)} disabled={car.availability !== "available"}>
          {car.availability === "available" ? "Book now" : "Unavailable"}
        </Button>
      </div>

      {open &&
        createPortal(
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="absolute inset-0 animate-fade-in bg-stone-950/40 backdrop-blur-sm" onClick={() => setOpen(false)} />
            <div role="dialog" aria-modal="true" aria-label="Book this car" className="absolute inset-x-0 bottom-0 max-h-[92dvh] animate-pop-in overflow-y-auto rounded-t-2xl bg-stone-50 p-3">
              <button type="button" onClick={() => setOpen(false)} className="absolute top-5 right-5 z-10 grid size-11 place-items-center rounded-lg text-stone-500 hover:bg-stone-100" aria-label="Close booking form">
                <X className="size-5" aria-hidden="true" />
              </button>
              <BookingCard car={car} search={search} />
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
