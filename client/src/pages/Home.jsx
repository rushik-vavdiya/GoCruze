import { useAuth } from "../context/AuthContext.js";
import useAuthModal from "../hooks/useAuthModal.js";
import { Hero, Destinations, Categories, FeaturedCars, DriveStyle, TripIdeas, HowItWorks, WhyUs, Reviews, FaqTeaser, CallToAction } from "../components/home";

// Public front page, built from section components in components/home.
// Order: hero search, browse by type, cars, trip ideas, how to travel,
// how it works, why us, reviews, FAQ, final call to action.
// Backgrounds alternate light and white, so neighbouring sections never blend together.
export default function Home() {
  const { user } = useAuth();
  const { openAuth } = useAuthModal();
  const register = () => openAuth("register");

  return (
    <>
      <Hero user={user} onRegister={register} />
      <Categories />
      <FeaturedCars />
      <Destinations />
      <TripIdeas />
      <DriveStyle />
      <HowItWorks />
      <WhyUs />
      <Reviews />
      <FaqTeaser />
      <CallToAction user={user} onRegister={register} />
    </>
  );
}
