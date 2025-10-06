import React from 'react';
// No usar en producción

const DemoBanner = () => {
  return null; // No mostrar en producción

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      background: 'linear-gradient(90deg, #ff6b6b, #feca57)',
      color: 'white',
      padding: '0.5rem',
      textAlign: 'center',
      fontSize: '0.9rem',
      fontWeight: 'bold',
      zIndex: 9999,
      boxShadow: '0 2px 10px rgba(0,0,0,0.2)'
    }}>
      🚀 DEMO INTERACTIVA - Sistema GPDAN | 
      Usuarios: laboratorio/lab123, admin/admin123, cliente1/cliente123 |
      📧 Emails simulados en consola
    </div>
  );
};

export default DemoBanner;