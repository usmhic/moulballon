// components/Landing.js
import HeroSection from './Landing/HeroSection';
import FeatureSection from './Landing/FeatureSection';
import AboutSection from './Landing/AboutSection';
import ContactSection from './Landing/ContactSection';

const Landing = () => {
  return (
    <div className="bg-gradient-to-r from-indigo-700 to-purple-600 text-white min-h-screen flex flex-col items-center justify-center">
      <HeroSection />
      <FeatureSection />
      <AboutSection />
      <ContactSection />
    </div>
  );
};

export default Landing;
