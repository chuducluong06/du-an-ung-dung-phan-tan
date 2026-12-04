import React from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import AmbientBackground from './AmbientBackground';
import FloatingCartBar from './FloatingCartBar';
import { useCart } from '../context/CartContext';

export default function Layout({ children }) {
  const { totalItems } = useCart();

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        backgroundColor: 'var(--background)',
        position: 'relative',
        overflowX: 'clip'
      }}
    >
      <AmbientBackground />

      <Navbar cartCount={totalItems} />
      
      <main
        style={{
          flex: 1,
          paddingTop: '1.5rem',
          paddingBottom: '2.5rem',
          position: 'relative',
          zIndex: 1
        }}
      >
        <div className="container">
          {children}
        </div>
      </main>

      <FloatingCartBar />

      <div style={{ position: 'relative', zIndex: 1 }}>
        <Footer />
      </div>
    </div>
  );
}
