import { isStepped } from "../../utils/format.js";

// Where a ride with our driver, or a self drive, is now. The first step that is not done is the current one.
export default function RideSteps({ booking: b }) {
  const over = b.status === "completed", road = !!b.tripStartedAt;
  const steps = isStepped(b) ? [["Papers checked", !!b.papersOkAt], ["Driver chosen", !!b.deliverId || road], ["You get the car", road], ["Bring it back", !!b.agreedAt], ["Car checked", !!b.carCheck?.ok || !!b.carAnswer?.agree], ["Paid and key back", false]]
    : [["Driver chosen", !!b.driverId], ["Start photos checked", !!b.startOkAt || road], ["On the road", !!b.finishAskedAt], ["Both agree", !!b.agreedAt], ["Car checked", !!b.carAnswer?.agree], ["Paid and key back", false]];
  const now = over ? -1 : steps.findIndex(([, done]) => !done);
  return (
    <ol className="ride-steps" aria-label="Steps of your ride">
      {steps.map(([name], i) => { const done = over || i < now; return <li key={name} className={done ? "done" : undefined} aria-current={i === now ? "step" : undefined}><span aria-hidden="true">{done ? "✓" : i + 1}</span>{name}{done && <span className="vh"> (done)</span>}</li>; })}
    </ol>
  );
}
