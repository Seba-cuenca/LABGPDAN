import React, { useState, useEffect } from 'react';
// Firebase siempre activo en producción

const FirebaseToggle = () => {
  const [isFirebaseMode, setIsFirebaseMode] = useState(false);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    setIsFirebaseMode(urlParams.get('firebase') === 'true');
  }, []);

  const toggleFirebase = () => {
    const url = new URL(window.location);
    if (isFirebaseMode) {
      url.searchParams.delete('firebase');
    } else {
      url.searchParams.set('firebase', 'true');
    }
    window.location.href = url.toString();
  };

  // No mostrar en producción
  return null;

  return (
    <div style={{
      position: 'fixed',
      bottom: '20px',
      right: '20px',
      background: isFirebaseMode ? '#4CAF50' : '#2196F3',
      color: 'white',
      padding: '10px 15px',
      borderRadius: '25px',
      cursor: 'pointer',
      boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
      fontSize: '0.9rem',
      fontWeight: 'bold',
      zIndex: 1000,
      transition: 'all 0.3s ease'
    }}
    onClick={toggleFirebase}
    title={`Cambiar a ${isFirebaseMode ? 'API Local' : 'Firebase'}`}
    >
      {isFirebaseMode ? '🔥 Firebase' : '💻 Local'}
    </div>
  );
};

export default FirebaseToggle;