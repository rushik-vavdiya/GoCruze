import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.js";
import { NightDrive } from "./scenes.jsx";

// The last call before the footer: headlights write the line.
export default function NightCall() {
  const { user } = useAuth();
  return (
    <NightDrive>
      <p>{user ? "Pick a car and book it in minutes. Your details are already saved." : "Create a free account and book your first car in minutes."}</p>
      <div className="row">
        {user ? <Link className="btn big" to="/bookings">See your trips</Link> : <Link className="btn big" to="/register">Get started free</Link>}
        <Link className="btn big line" to="/cars">Browse cars</Link>
      </div>
    </NightDrive>
  );
}
