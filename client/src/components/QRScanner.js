import React, { useState, useEffect } from 'react';
import { animalService } from '../services/firebaseService';

const QRScanner = () => {
  const [scannedData, setScannedData] = useState(null);
  const [animalData, setAnimalData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [operador, setOperador] = useState('');
  const [cantidadDosis, setCantidadDosis] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [showForm, setShowForm] = useState(false);

  // Función para procesar datos del QR escaneado
  const procesarQR = (qrText) => {
    try {
      // Formato esperado: GPDAN-ANIMAL:A001|Pepito|yorkshire|Granja San Martin|31/01/2025
      if (!qrText.startsWith('GPDAN-ANIMAL:')) {
        throw new Error('QR no válido. Debe ser un QR de animal GPDAN.');
      }

      const datos = qrText.replace('GPDAN-ANIMAL:', '').split('|');
      
      if (datos.length < 4) {
        throw new Error('QR incompleto. Faltan datos del animal.');
      }

      const animalInfo = {
        animalId: datos[0],
        nombre: datos[1],
        raza: datos[2],
        propietario: datos[3],
        fechaGeneracion: datos[4] || new Date().toLocaleDateString('es-AR')
      };

      setScannedData(qrText);
      setAnimalData(animalInfo);
      setShowForm(true);
      setMessage('✅ QR escaneado correctamente. Complete los datos de extracción.');

    } catch (error) {
      setMessage('❌ Error: ' + error.message);
      setScannedData(null);
      setAnimalData(null);
      setShowForm(false);
    }
  };

  // Función para registrar la extracción
  const registrarExtraccion = async (e) => {
    e.preventDefault();
    
    if (!animalData || !operador || !cantidadDosis) {
      setMessage('❌ Complete todos los campos obligatorios');
      return;
    }

    setLoading(true);
    
    try {
      // Crear registro de extracción
      const extraccionData = {
        animalId: animalData.animalId,
        animalNombre: animalData.nombre,
        animalRaza: animalData.raza,
        propietario: animalData.propietario,
        operador: operador,
        cantidadDosis: parseInt(cantidadDosis),
        fechaExtraccion: new Date(),
        observaciones: observaciones.trim(),
        ubicacion: 'corral',
        registradoPor: 'qr_scanner',
        qrOriginal: scannedData
      };

      // Guardar en Firebase
      await animalService.registrarExtraccion(extraccionData);
      
      setMessage(`✅ Extracción registrada exitosamente para ${animalData.nombre} (${animalData.animalId})`);
      
      // Limpiar formulario
      setOperador('');
      setCantidadDosis('');
      setObservaciones('');
      setShowForm(false);
      setAnimalData(null);
      setScannedData(null);
      
    } catch (error) {
      console.error('Error registrando extracción:', error);
      setMessage('❌ Error al registrar extracción: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Función para simular escaneo (para testing)
  const simularEscaneo = () => {
    const qrEjemplo = 'GPDAN-ANIMAL:A001|Pepito|yorkshire|Granja San Martin|31/01/2025';
    procesarQR(qrEjemplo);
  };

  return (
    <div className="qr-scanner-container">
      <div className="qr-scanner-header">
        <img src="/logo-web.jpg" alt="GPDAN" className="logo-small" />
        <h2>🐷 Registro de Extracciones</h2>
        <p>GPDAN Argentina - Sistema de Corral</p>
      </div>

      {message && (
        <div className={`message ${message.includes('Error') || message.includes('❌') ? 'error' : 'success'}`}>
          {message}
        </div>
      )}

      {!showForm && (
        <div className="scanner-instructions">
          <div className="instruction-card">
            <h3>📱 Instrucciones de Uso</h3>
            <ol>
              <li>Abra la cámara de su teléfono</li>
              <li>Apunte al código QR de la ficha del animal</li>
              <li>Copie el texto que aparece</li>
              <li>Péguelo en el campo de abajo</li>
            </ol>
          </div>

          <div className="manual-input">
            <label>Datos del QR escaneado:</label>
            <textarea
              placeholder="Pegue aquí el texto del QR escaneado..."
              rows="3"
              onChange={(e) => {
                if (e.target.value.trim()) {
                  procesarQR(e.target.value.trim());
                }
              }}
            />
          </div>

          <button 
            className="btn btn-info"
            onClick={simularEscaneo}
            style={{ marginTop: '1rem' }}
          >
            🧪 Probar con Ejemplo
          </button>
        </div>
      )}

      {showForm && animalData && (
        <div className="extraction-form">
          <div className="animal-info-card">
            <h3>🐷 Información del Animal</h3>
            <div className="animal-details">
              <div className="detail-row">
                <strong>ID/Caravana:</strong> {animalData.animalId}
              </div>
              <div className="detail-row">
                <strong>Nombre:</strong> {animalData.nombre}
              </div>
              <div className="detail-row">
                <strong>Raza:</strong> {animalData.raza}
              </div>
              <div className="detail-row">
                <strong>Propietario:</strong> {animalData.propietario}
              </div>
            </div>
          </div>

          <form onSubmit={registrarExtraccion} className="extraction-data-form">
            <h3>📋 Datos de la Extracción</h3>
            
            <div className="form-group">
              <label>Operador: *</label>
              <select
                value={operador}
                onChange={(e) => setOperador(e.target.value)}
                required
              >
                <option value="">Seleccionar operador...</option>
                <option value="Operador 1">Operador 1 (Mañana)</option>
                <option value="Operador 2">Operador 2 (Tarde)</option>
                <option value="Operador 3">Operador 3 (Noche)</option>
                <option value="Operador 4">Operador 4 (Extra)</option>
              </select>
            </div>

            <div className="form-group">
              <label>Cantidad de Dosis Extraídas: *</label>
              <input
                type="number"
                value={cantidadDosis}
                onChange={(e) => setCantidadDosis(e.target.value)}
                min="1"
                max="50"
                required
                placeholder="Ej: 12"
              />
            </div>

            <div className="form-group">
              <label>Observaciones:</label>
              <textarea
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
                rows="3"
                placeholder="Observaciones sobre la extracción (opcional)..."
              />
            </div>

            <div className="form-actions">
              <button 
                type="submit" 
                className="btn btn-success"
                disabled={loading}
              >
                {loading ? 'Registrando...' : '✅ Registrar Extracción'}
              </button>
              <button 
                type="button" 
                className="btn btn-secondary"
                onClick={() => {
                  setShowForm(false);
                  setAnimalData(null);
                  setScannedData(null);
                  setMessage('');
                }}
              >
                ❌ Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="scanner-footer">
        <p>© 2025 GPDAN Argentina - Sistema de Gestión de Laboratorio</p>
      </div>
    </div>
  );
};

export default QRScanner;