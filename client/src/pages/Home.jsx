import { useAuth } from "../context/AuthContext.js";
import useAuthModal from "../hooks/useAuthModal.js";
import { Hero, Categories, FeaturedCars, HowItWorks, WhyUs, Reviews, FaqTeaser, CallToAction } from "../components/home";

// Public front page, built from section components in components/home.
export default function Home() {
  const { user } = useAuth();
  const { openAuth } = useAuthModal();
  const register = () => openAuth("register");

  return (
    <>
      <Hero user={user} onRegister={register} />
      <Categories />
      <FeaturedCars />
      <HowItWorks />
      <WhyUs />
      <Reviews />
      <FaqTeaser />
      <CallToAction user={user} onRegister={register} />
    </>
  );
}
