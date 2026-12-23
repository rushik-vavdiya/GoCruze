import { PageHero } from "./scenes.jsx";
import { AccountNav } from "./ui.jsx";

// Slim header and the four account links, the same on every account page
export default function AccountTop({ title, text, ...hero }) {
  return <><PageHero slim {...hero}><h1>{title}</h1><p className="lead">{text}</p></PageHero><AccountNav /></>;
}
