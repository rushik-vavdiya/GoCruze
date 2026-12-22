import { useAuth } from "../context/AuthContext.js";
import useAuthModal from "../hooks/useAuthModal.js";
import { Hero, Categories, FeaturedCars, DriveStyle, TripIdeas, HowItWorks, WhyUs, Reviews, FaqTeaser, CallToAction } from "../components/home";

// Public front page, built from section components in components/home.
export default function Home() {
  const { user } = useAuth();
  const { openAuth } = useAuthModal();
  const register = () => openAuth("register");

  return (
    <>
      <Hero user={user} onRegister={register} />
      {/* Space for the booking bar that overlaps the bottom of the hero */}
      <div className="hidden lg:block lg:h-20" aria-hidden="true" />
      <Categories />
      <FeaturedCars />
      <DriveStyle />
      <TripIdeas />
      <HowItWorks />
      <WhyUs />
      <Reviews />
      <FaqTeaser />
      <CallToAction user={user} onRegister={register} />
    </>
  );
}
