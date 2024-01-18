// components/Header.js
import Link from 'next/link';
import { Link as ScrollLink } from 'react-scroll';

const Header = () => {
  return (
    <header className="bg-gray-900 text-white p-4 fixed w-full top-0 z-10">
      <div className="container mx-auto flex justify-between items-center">
        <Link href="/">
          <span className="text-2xl font-bold">MoulBallon</span>
        </Link>
        <nav className="hidden md:flex space-x-4">
          <ScrollLink to="explore" spy={true} smooth={true} offset={-70} duration={500}>
            Explore
          </ScrollLink>
          <ScrollLink to="about" spy={true} smooth={true} offset={-70} duration={500}>
            About
          </ScrollLink>
          <ScrollLink to="contact" spy={true} smooth={true} offset={-70} duration={500}>
            Contact
          </ScrollLink>
        </nav>
        {/* Add span mobile menu button for smaller screens */}
        <div className="md:hidden">
          <button
            className="text-white focus:outline-none"
            // Implement mobile menu functionality here
          >
            <svg
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M4 6h16M4 12h16m-7 6h7"
              />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
