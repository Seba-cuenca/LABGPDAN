import React, { useState } from 'react';
import axios from 'axios';
// Eliminado mockApi - solo Firebase en producción
import { userService, initializeDemoData } from '../services/firebaseService';
import { createSystemUsers, verifySystemUsers, showCredentials } from '../utils/createSystemUsers';

const Login = ({ onLogin }) => {
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [creatingUsers, setCreatingUsers] = useState(false);
  const [showSystemTools, setShowSystemTools] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Inicializar datos de demo si es necesario
      await initializeDemoData();

      // Autenticar usuario con Firebase
      const user = await userService.authenticate(credentials.username, credentials.password);
      const token = `firebase-token-${user.id}-${Date.now()}`;

      const response = {
        user: {
          id: user.id,
          username: user.username,
          role: user.role,
          empresa: user.empresa
        },
        token
      };

      onLogin(response.user, response.token);
    } catch (error) {
      console.error('Login error:', error);
      setError(error.message || 'Error de autenticación');
    } finally {
      setLoading(false);
    }
  };

  // Función para crear usuarios del sistema
  const handleCreateSystemUsers = async () => {
    setCreatingUsers(true);
    setError('');
    
    try {
      console.log('🔧 Iniciando creación de usuarios del sistema...');
      const result = await createSystemUsers();
      
      if (result.created > 0) {
        setError(`✅ ${result.created} usuarios creados exitosamente. ${result.skipped} ya existían.`);
      } else {
        setError(`ℹ️ Todos los usuarios ya existían (${result.total} usuarios verificados).`);
      }
      
      // Mostrar credenciales en consola
      showCredentials();
      
    } catch (error) {
      console.error('Error creando usuarios:', error);
      setError(`❌ Error creando usuarios: ${error.message}`);
    } finally {
      setCreatingUsers(false);
    }
  };

  // Función para verificar usuarios
  const handleVerifyUsers = async () => {
    setCreatingUsers(true);
    setError('');
    
    try {
      const result = await verifySystemUsers();
      
      if (result.allPresent) {
        setError(`✅ Todos los usuarios del sistema están presentes (${result.present.length})`);
      } else {
        setError(`⚠️ Faltan ${result.missing.length} usuarios. Presentes: ${result.present.length}`);
      }
      
      showCredentials();
      
    } catch (error) {
      console.error('Error verificando usuarios:', error);
      setError(`❌ Error verificando usuarios: ${error.message}`);
    } finally {
      setCreatingUsers(false);
    }
  };

  return (
    <div className="login-container">
      <form className="login-form" onSubmit={handleSubmit}>
        <div className="logo-container">
          <img src="/logo-web.jpg" alt="GPDAN Argentina" className="logo" />
          <h2>Sistema de Laboratorio</h2>
          <p>GPDAN Argentina</p>
        </div>

        {error && <div className="error-message">{error}</div>}

        <div className="form-group">
          <label>Usuario:</label>
          <input
            type="text"
            value={credentials.username}
            onChange={(e) => setCredentials({ ...credentials, username: e.target.value })}
            required
            placeholder="Ingrese su usuario"
          />
        </div>

        <div className="form-group">
          <label>Contraseña:</label>
          <input
            type="password"
            value={credentials.password}
            onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
            required
            placeholder="Ingrese su contraseña"
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Ingresando...' : 'Ingresar'}
        </button>

        {/* Herramientas del sistema */}
        <div style={{ marginTop: '1rem', borderTop: '1px solid #eee', paddingTop: '1rem' }}>
          <button
            type="button"
            onClick={() => setShowSystemTools(!showSystemTools)}
            className="btn btn-secondary"
            style={{ fontSize: '0.8rem', padding: '0.3rem 0.6rem' }}
          >
            {showSystemTools ? '🔧 Ocultar Herramientas' : '🔧 Herramientas del Sistema'}
          </button>
          
          {showSystemTools && (
            <div style={{ marginTop: '0.5rem', padding: '0.5rem', backgroundColor: '#f8f9fa', borderRadius: '4px' }}>
              <p style={{ fontSize: '0.8rem', margin: '0 0 0.5rem 0', fontWeight: 'bold' }}>
                Herramientas de Administración:
              </p>
              
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <button
                  type="button"
                  onClick={handleVerifyUsers}
                  disabled={creatingUsers}
                  className="btn btn-info"
                  style={{ fontSize: '0.7rem', padding: '0.2rem 0.4rem' }}
                >
                  {creatingUsers ? '⏳' : '🔍'} Verificar Usuarios
                </button>
                
                <button
                  type="button"
                  onClick={handleCreateSystemUsers}
                  disabled={creatingUsers}
                  className="btn btn-success"
                  style={{ fontSize: '0.7rem', padding: '0.2rem 0.4rem' }}
                >
                  {creatingUsers ? '⏳ Creando...' : '➕ Crear Usuarios'}
                </button>
              </div>
              
              <p style={{ fontSize: '0.7rem', color: '#666', margin: '0' }}>
                Si los usuarios no funcionan, usa "Crear Usuarios" para crearlos en Firebase.
              </p>
            </div>
          )}
        </div>

        <div style={{ marginTop: '1rem', fontSize: '0.9rem', color: '#666' }}>
          <p><strong>Usuarios de prueba:</strong></p>
          <p>Operarios: laboratorio1, laboratorio2, laboratorio3, laboratorio4 / lab123</p>
          <p>Admin: admin / admin123</p>
          <p>Comercial: comercial / comercial123</p>
          <p style={{ fontSize: '0.8rem', color: '#999', marginTop: '0.5rem' }}>
            💡 Si las credenciales no funcionan, usa las herramientas del sistema arriba.
          </p>
        </div>
      </form>
    </div>
  );
};

export default Login;