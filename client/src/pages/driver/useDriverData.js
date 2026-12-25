import { useCallback, useEffect, useState } from "react";
import { getErrorMessage } from "../../utils/errors.js";

// Loads something for a driver page, and again when a notification came in or the phone is opened again
export default function useDriverData(request) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(() => request().then((d) => { setData(d); setError(""); }).catch((err) => setError(getErrorMessage(err))), [request]);
  useEffect(() => {
    load();
    const look = () => document.visibilityState === "visible" && load();
    window.addEventListener("notified", load);
    document.addEventListener("visibilitychange", look);
    return () => { window.removeEventListener("notified", load); document.removeEventListener("visibilitychange", look); };
  }, [load]);
  return { data, setData, error, load };
}
