import React from 'react';
import { createRoot } from 'react-dom/client';
import { useColors } from '../src/stores/themeStore';

function WebApp() {
  const colors = useColors();
  
  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: colors.background,
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, "Open Sans", "Helvetica Neue", sans-serif',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px'
    }}>
      <h1 style={{ 
        color: colors.primary,
        fontSize: '2.5rem',
        marginBottom: '1rem'
      }}>
        Interview App
      </h1>
      <p style={{ 
        color: colors.text,
        fontSize: '1.1rem',
        margin: '0.5rem 0'
      }}>
        🎨 Theme: White & Aqua
      </p>
      <p style={{ 
        color: colors.text,
        fontSize: '1.1rem',
        margin: '0.5rem 0'
      }}>
        📱 Responsive Design
      </p>
      <p style={{ 
        color: colors.text,
        fontSize: '1.1rem',
        margin: '0.5rem 0'
      }}>
        🌐 Web Ready
      </p>
    </div>
  );
}

// Wait for DOM to be ready
if (typeof window !== 'undefined') {
  const root = createRoot(document.getElementById('root') || document.body);
  root.render(<WebApp />);
}
