import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// Scrolls to the top whenever the page path changes. Opening the login popup (?auth=login) keeps the scroll position.
export default function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}
