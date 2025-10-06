import React, { useState, useEffect } from 'react';
import { offlineService } from '../services/offlineService';

const ConnectivityStatus = () => {
  const [status, setStatus] = useState({
    isOnline: true,
    pendingActions: 0,
    syncInProgress: false
  });

  useEffect(() => {
    const handleStatusChange = (newStatus) => {
      setStatus(newStatus);
    };

    offlineService.addListener(handleStatusChange);
    
    // Obtener estado inicial
    setStatus(offlineService.getStatus());

    return () => {
      offlineService.removeListener(handleStatusChange);
    };
  }, []);

  const handleSyncNow = () => {
    offlineService.syncPendingActions();
  };

  const handleClearQueue = () => {
    if (window.confirm('¿Estás seguro de que quieres limpiar la cola de sincronización?')) {
      offlineService.clearPendingActions();
    }
  };

  // No mostrar nada si está online y no hay acciones pendientes
  if (status.isOnline && status.pendingActions === 0 && !status.syncInProgress) {
    return null;
  }

  return (
    <div className={`connectivity-status ${status.isOnline ? 'online' : 'offline'}`}>
      <div className="connectivity-content">
        <div className="connectivity-icon">
          {status.isOnline ? '🌐' : '📴'}
        </div>
        
        <div className="connectivity-info">
          <div className="connectivity-title">
            {status.isOnline ? 'En Línea' : 'Sin Conexión'}
          </div>
          
          {status.pendingActions > 0 && (
            <div className="connectivity-subtitle">
              {status.pendingActions} acción{status.pendingActions > 1 ? 'es' : ''} pendiente{status.pendingActions > 1 ? 's' : ''}
            </div>
          )}
          
          {status.syncInProgress && (
            <div className="connectivity-subtitle">
              <span className="sync-spinner">⟳</span> Sincronizando...
            </div>
          )}
        </div>

        {status.isOnline && status.pendingActions > 0 && !status.syncInProgress && (
          <div className="connectivity-actions">
            <button 
              className="btn-sync"
              onClick={handleSyncNow}
              title="Sincronizar ahora"
            >
              🔄
            </button>
            <button 
              className="btn-clear"
              onClick={handleClearQueue}
              title="Limpiar cola"
            >
              🗑️
            </button>
          </div>
        )}
      </div>
      
      {!status.isOnline && (
        <div className="offline-message">
          Los cambios se guardarán localmente y se sincronizarán cuando se restaure la conexión.
        </div>
      )}
    </div>
  );
};

export default ConnectivityStatus;