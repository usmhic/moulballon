// components/HeroSection.js
import { FaFutbol } from 'react-icons/fa';
import { Link as ScrollLink } from 'react-scroll';

const HeroSection = () => {
  return (
    <div className="text-center mb-8">
      <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold mb-4">Welcome to MoulBallon</h1>
      <p className="text-lg md:text-xl mb-8">
        Your Ultimate Hub for Sports Activities and Connections
      </p>
      <ScrollLink to="explore" spy={true} smooth={true} offset={-70} duration={500}>
        <span className="bg-yellow-500 text-gray-800 py-3 px-8 rounded-full text-lg font-semibold transition hover:bg-yellow-400">
          Explore Sports
        </span>
      </ScrollLink>
    </div>
  );
};

export default HeroSection;
