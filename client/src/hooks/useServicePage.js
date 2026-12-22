import { useEffect, useState } from "react";
import * as pageApi from "../api/page.api.js";

// Content of a wedding page: the built-in defaults first, then whatever the admin saved.
export default function useServicePage(key, defaults) {
  const [content, setContent] = useState(defaults);
  useEffect(() => {
    let live = true;
    pageApi.getPage(key).then((r) => { if (live && r.content) setContent({ ...defaults, ...r.content }); }).catch(() => {});
    return () => { live = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return content;
}
