import { Suspense, useLayoutEffect, useEffect } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { CalendarDays, Clock, IndianRupee, UserRound } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext.js";
import { APP_NAME } from "../config/app.js";
import AskPush from "../notifications/AskPush.jsx";
import PanelLayout from "./PanelLayout.jsx";
import "../styles/admin.css";

const groups = [
  { title: "My work", links: [
    { to: "/driver", label: "Today", icon: Clock, end: true },
    { to: "/driver/jobs", label: "My jobs", icon: CalendarDays },
    { to: "/driver/work", label: "My salary", icon: IndianRupee },
    { to: "/driver/me", label: "Me", icon: UserRound },
  ] },
];

// The driver panel: a side menu that slides in on a phone.
export default function DriverLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  // The same colours and fonts as the admin panel (styles/admin.css)
  useLayoutEffect(() => {
    document.documentElement.classList.add("adm");
    return () => document.documentElement.classList.remove("adm");
  }, []);
  useEffect(() => { document.title = `Driver panel | ${APP_NAME}`; return () => { document.title = APP_NAME; }; }, []);

  async function signOut() {
    navigate("/", { replace: true });
    await logout();
    toast.success("Signed out");
  }

  return (
    <>
      <PanelLayout groups={groups} tabs={groups[0].links} onLogout={signOut} brandTo="/driver" name="driver panel" className="drv">
        <div className="mx-auto max-w-5xl">
          <Suspense fallback={null}><Outlet /></Suspense>
        </div>
      </PanelLayout>
      <AskPush />
    </>
  );
}
