import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './components/Login';
import ClienteDashboard from './components/ClienteDashboard';
import LaboratorioDashboard from './components/LaboratorioDashboard';
import ComercialDashboard from './components/ComercialDashboard';
import TransportistaDashboard from './components/TransportistaDashboard';
import QRScanner from './components/QRScanner';
import FirebaseToggle from './components/FirebaseToggle';
import BackgroundImages from './components/BackgroundImages';
import './App.css'; // ← CAMBIADO: Usar App-full.css en lugar de App.css

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    if (token && userData) {
      setUser(JSON.parse(userData));
    }
    setLoading(false);
  }, []);

  const handleLogin = (userData, token) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  if (loading) {
    return (
      <div className="App">
        <BackgroundImages />
        <div className="loading">Cargando GPDAN...</div>
      </div>
    );
  }

  return (
    <div className="App">
      <BackgroundImages />
      <Router>
        <Routes>
          <Route 
            path="/login" 
            element={!user ? <Login onLogin={handleLogin} /> : <Navigate to="/" />} 
          />
          <Route 
            path="/qr-scanner" 
            element={<QRScanner />} 
          />
          <Route 
            path="/" 
            element={
              user ? (
                user.role === 'cliente' ? (
                  <ClienteDashboard user={user} onLogout={handleLogout} />
                ) : user.role === 'comercial' ? (
                  <ComercialDashboard user={user} onLogout={handleLogout} />
                ) : user.role === 'transportista' ? (
                  <TransportistaDashboard user={user} onLogout={handleLogout} />
                ) : user.role === 'laboratorio' || user.role === 'admin' ? (
                  <LaboratorioDashboard user={user} onLogout={handleLogout} />
                ) : (
                  <div>Rol no reconocido: {user.role}</div>
                )
              ) : (
                <Navigate to="/login" />
              )
            } 
          />
        </Routes>
        <FirebaseToggle />
      </Router>
    </div>
  );
}

export default App;