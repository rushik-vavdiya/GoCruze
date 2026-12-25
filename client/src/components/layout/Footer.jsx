import { Link } from "react-router-dom";
import { CONTACT } from "../../config/app.js";
import { TEL } from "../../storefront/fleet.js";
import { LogoArt } from "../../storefront/logo.jsx";
import { FootRoad } from "../../storefront/scenes.jsx";

export default function Footer() {
  return (
    <FootRoad>
      <div className="wrap foot-in">
        <div className="foot-lead">
          <div className="mark"><LogoArt /></div>
          <div className="foot-pitch">
            <p>Where to next?</p>
            <span>Drive it yourself or sit back with a driver. Weddings and helicopter rides too.</span>
          </div>
          <div className="foot-cta">
            <Link className="btn big" to="/cars">Book a car <span aria-hidden="true">→</span></Link>
            <Link className="btn big line" to="/contact">Ask us</Link>
          </div>
        </div>
        <nav aria-label="Rent"><b>Rent</b><Link to="/cars?drive=self">Self drive</Link><Link to="/cars?drive=driver">With a driver</Link><Link to="/convoy">Wedding convoy</Link><Link to="/helicopter">Helicopter</Link><Link to="/trips">Group trips</Link></nav>
        <nav aria-label="Company"><b>GoCruze</b><Link to="/about">About</Link><Link to="/locations">Locations</Link><Link to="/drive">Drive with us</Link><Link to="/faq">FAQ</Link><Link to="/contact">Contact</Link></nav>
        <div className="foot-talk"><b>Talk to us</b><a className="foot-tel" href={TEL}>{CONTACT.phone}</a><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a><span>{CONTACT.address}</span><span>Open daily, 7 am to 10 pm</span></div>
      </div>
    </FootRoad>
  );
}
