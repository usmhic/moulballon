// components/Layout.js
import Head from 'next/head';
import Header from './Landing/Header';
import Footer from './Landing/Footer';

const Layout = ({ children }) => {
  return (
    <div>
      <Header />
      <main className="flex-grow container mx-auto px-4 md:px-8 py-8">
        {children}
      </main>
      <Footer />
    </div>
  );
};

export default Layout;
