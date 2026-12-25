import { NavLink } from "react-router-dom";
import "../../styles/tabbar.css";

// The bar at the bottom of a phone or tablet: the pages a person opens most, one thumb tap away
export default function TabBar({ items, label, more }) {
  return (
    <nav className="tabbar" aria-label={label}>
      {items.map(({ to, label: text, icon: Icon, end, badge }) => (
        <NavLink key={to} to={to} end={end}>
          <span><Icon aria-hidden="true" />{badge > 0 && <b>{badge > 99 ? "99+" : badge}<i className="sr-only"> waiting</i></b>}</span>{text}
        </NavLink>
      ))}
      {more}
    </nav>
  );
}
