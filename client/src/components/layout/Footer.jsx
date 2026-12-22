import { Link } from "react-router-dom";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import Logo from "../Logo.jsx";
import { APP_NAME, CONTACT } from "../../config/app.js";

const columns = [
  {
    title: "Company",
    links: [
      { to: "/about", label: "About us" },
      { to: "/contact", label: "Contact" },
      { to: "/faq", label: "FAQ" },
    ],
  },
  {
    title: "Rent",
    links: [
      { to: "/cars", label: "Browse cars" },
      { to: "/locations", label: "Locations" },
      { to: "/helicopter", label: "Helicopter wedding entry" },
      { to: "/convoy", label: "Wedding convoy" },
      { to: "/drive", label: "Drive with us" },
      { to: "/bookings", label: "My bookings" },
      { to: "/profile", label: "My account" },
    ],
  },
];

// Simple social icons. No social profile addresses are set in the project, so these open the contact page.
const socials = [
  {
    label: "Facebook",
    path: "M14 8.5h2.5V5.2c-.4-.1-1.5-.2-2.7-.2-2.7 0-4.5 1.6-4.5 4.6v2.6H6.3v3.7h3V22h3.8v-6.1h3l.5-3.7h-3.5V9.9c0-1 .3-1.4 1.9-1.4z",
  },
  {
    label: "Instagram",
    path: "M12 7.3a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 0 0 0-9.4zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6zM17.9 7a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0zM21 8.1c-.1-1.5-.4-2.8-1.5-3.8S17.2 2.9 15.7 2.8C14.2 2.7 9.8 2.7 8.3 2.8 6.8 2.9 5.5 3.2 4.5 4.3S3.1 6.6 3 8.1c-.1 1.5-.1 6.3 0 7.8.1 1.5.4 2.8 1.5 3.8s2.3 1.4 3.8 1.5c1.5.1 5.9.1 7.4 0 1.5-.1 2.8-.4 3.8-1.5s1.4-2.3 1.5-3.8c.1-1.5.1-6.3 0-7.8zm-2 9.5c-.3.8-1 1.5-1.8 1.8-1.2.5-4.2.4-5.2.4s-4 .1-5.2-.4c-.8-.3-1.5-1-1.8-1.8-.5-1.2-.4-4.2-.4-5.6s-.1-4.4.4-5.6c.3-.8 1-1.5 1.8-1.8C8 4.1 11 4.2 12 4.2s4-.1 5.2.4c.8.3 1.5 1 1.8 1.8.5 1.2.4 4.2.4 5.6s.1 4.4-.4 5.6z",
  },
  {
    label: "X",
    path: "M17.5 3h3l-6.6 7.6L21.7 21h-6.1l-4.8-6.3L5.3 21h-3l7.1-8.1L2.3 3h6.3l4.3 5.7L17.5 3zm-1.1 16.2h1.7L7.7 4.7H5.9l10.5 14.5z",
  },
];

// Site footer with brand, link columns, contact details, social links and copyright.
export default function Footer() {
  return (
    <footer className="bg-stone-950 text-stone-400">
      <div className="mx-auto grid max-w-[1700px] gap-12 px-5 py-16 sm:grid-cols-2 sm:px-8 lg:grid-cols-[1.6fr_1fr_1fr_1.4fr]">
        <div className="sm:col-span-2 lg:col-span-1">
          <Logo light />
          <p className="mt-4 max-w-xs text-sm leading-relaxed">
            Clean cars, clear pricing and friendly support. Self-drive or with a driver, whenever you need.
          </p>
          <ul className="mt-6 flex gap-2" aria-label="Social media">
            {socials.map((social) => (
              <li key={social.label}>
                <Link
                  to="/contact"
                  aria-label={`${social.label}: contact us`}
                  className="grid size-11 place-items-center rounded-full border border-white/10 text-stone-300 transition hover:border-amber-400 hover:bg-amber-400 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
                >
                  <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden="true">
                    <path d={social.path} />
                  </svg>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="text-xs font-medium tracking-[0.14em] text-stone-200 uppercase">{column.title}</h2>
            <ul className="mt-4 space-y-1 text-sm">
              {column.links.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="inline-flex min-h-11 items-center transition hover:text-white focus-visible:text-white focus-visible:outline-2 focus-visible:outline-amber-400"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <div>
          <h2 className="text-xs font-medium tracking-[0.14em] text-stone-200 uppercase">Get in touch</h2>
          <ul className="mt-4 space-y-1 text-sm">
            <li className="flex min-h-11 items-center gap-3">
              <Mail className="size-4 shrink-0 text-amber-400" aria-hidden="true" />
              <a href={`mailto:${CONTACT.email}`} className="inline-flex items-center break-all hover:text-white">{CONTACT.email}</a>
            </li>
            <li className="flex min-h-11 items-center gap-3">
              <Phone className="size-4 shrink-0 text-amber-400" aria-hidden="true" />
              <a href={`tel:${CONTACT.phone.replace(/\s/g, "")}`} className="inline-flex items-center hover:text-white">{CONTACT.phone}</a>
            </li>
            <li className="flex min-h-11 items-center gap-3">
              <MapPin className="size-4 shrink-0 text-amber-400" aria-hidden="true" />
              <span>{CONTACT.address}</span>
            </li>
            <li className="flex min-h-11 items-center gap-3">
              <Clock className="size-4 shrink-0 text-amber-400" aria-hidden="true" />
              <span>{CONTACT.hours}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1700px] flex-wrap items-center justify-between gap-2 px-5 pt-5 pb-24 text-xs sm:px-8 sm:pb-5">
          <span>© {new Date().getFullYear()} {APP_NAME}. All rights reserved.</span>
          <span>Secured with email verification and rotating sessions.</span>
        </div>
      </div>
    </footer>
  );
}
