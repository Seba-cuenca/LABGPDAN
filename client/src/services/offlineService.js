// Servicio para manejo de conectividad offline/online
class OfflineService {
  constructor() {
    this.isOnline = navigator.onLine;
    this.pendingActions = JSON.parse(localStorage.getItem('gpdan_pending_actions') || '[]');
    this.listeners = [];
    this.syncInProgress = false;
    
    // Escuchar eventos de conectividad
    window.addEventListener('online', this.handleOnline.bind(this));
    window.addEventListener('offline', this.handleOffline.bind(this));
    
    // Verificar conectividad cada 30 segundos
    setInterval(this.checkConnectivity.bind(this), 30000);
  }

  // Agregar listener para cambios de conectividad
  addListener(callback) {
    this.listeners.push(callback);
  }

  // Remover listener
  removeListener(callback) {
    this.listeners = this.listeners.filter(l => l !== callback);
  }

  // Notificar a todos los listeners
  notifyListeners() {
    this.listeners.forEach(callback => {
      try {
        callback({
          isOnline: this.isOnline,
          pendingActions: this.pendingActions.length,
          syncInProgress: this.syncInProgress
        });
      } catch (error) {
        console.error('Error notificando listener:', error);
      }
    });
  }

  // Manejar evento online
  handleOnline() {
    console.log('🌐 Conexión restaurada');
    this.isOnline = true;
    this.notifyListeners();
    
    // Sincronizar acciones pendientes después de un breve delay
    setTimeout(() => {
      this.syncPendingActions();
    }, 1000);
  }

  // Manejar evento offline
  handleOffline() {
    console.log('📴 Conexión perdida - Modo offline activado');
    this.isOnline = false;
    this.notifyListeners();
  }

  // Verificar conectividad real (no solo el estado del navegador)
  async checkConnectivity() {
    try {
      // Verificar si estamos en modo demo
      const isDemoMode = window.location.hostname === 'localhost' && 
                        window.location.search.includes('demo=true') ||
                        window.location.hostname.includes('netlify') ||
                        window.location.hostname.includes('github.io');
      
      let isConnected = false;
      
      if (isDemoMode) {
        // En modo demo, siempre consideramos que hay "conexión"
        isConnected = true;
      } else {
        // Intentar múltiples endpoints para verificar conectividad
        const endpoints = ['/api/health-check', '/api/auth/verify', '/'];
        
        for (const endpoint of endpoints) {
          try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000);
            
            const response = await fetch(endpoint, {
              method: 'HEAD',
              cache: 'no-cache',
              signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            
            if (response.ok || response.status === 401) { // 401 significa que el servidor responde
              isConnected = true;
              break;
            }
          } catch (fetchError) {
            // Continuar con el siguiente endpoint
            continue;
          }
        }
      }
      
      const wasOnline = this.isOnline;
      this.isOnline = isConnected;
      
      if (wasOnline !== this.isOnline) {
        if (this.isOnline) {
          this.handleOnline();
        } else {
          this.handleOffline();
        }
      }
    } catch (error) {
      if (this.isOnline) {
        this.handleOffline();
      }
    }
  }

  // Agregar acción a la cola offline
  addPendingAction(action) {
    const actionWithId = {
      ...action,
      id: Date.now() + Math.random(),
      timestamp: new Date().toISOString(),
      retries: 0
    };
    
    this.pendingActions.push(actionWithId);
    this.savePendingActions();
    this.notifyListeners();
    
    console.log('📝 Acción agregada a cola offline:', action.type, actionWithId.id);
    
    // Si estamos online, intentar sincronizar inmediatamente
    if (this.isOnline) {
      setTimeout(() => this.syncPendingActions(), 500);
    }
  }

  // Guardar datos localmente para persistencia
  saveLocalData(key, data) {
    try {
      localStorage.setItem(`gpdan_local_${key}`, JSON.stringify(data));
    } catch (error) {
      console.error('Error guardando datos locales:', error);
    }
  }

  // Obtener datos locales
  getLocalData(key) {
    try {
      const data = localStorage.getItem(`gpdan_local_${key}`);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Error obteniendo datos locales:', error);
      return null;
    }
  }

  // Limpiar datos locales
  clearLocalData(key) {
    try {
      localStorage.removeItem(`gpdan_local_${key}`);
    } catch (error) {
      console.error('Error limpiando datos locales:', error);
    }
  }

  // Guardar acciones pendientes en localStorage
  savePendingActions() {
    localStorage.setItem('gpdan_pending_actions', JSON.stringify(this.pendingActions));
  }

  // Sincronizar acciones pendientes
  async syncPendingActions() {
    if (!this.isOnline || this.syncInProgress || this.pendingActions.length === 0) {
      return;
    }

    console.log(`🔄 Sincronizando ${this.pendingActions.length} acciones pendientes...`);
    this.syncInProgress = true;
    this.notifyListeners();

    const actionsToSync = [...this.pendingActions];
    const successfulActions = [];
    const failedActions = [];

    // Procesar acciones en orden de prioridad
    const sortedActions = actionsToSync.sort((a, b) => {
      const priority = { 'CREATE_PEDIDO': 1, 'UPDATE_PEDIDO': 2, 'CHANGE_ESTADO': 3, 'CREATE_CLIENTE': 4, 'SEND_EMAIL': 5 };
      return (priority[a.type] || 999) - (priority[b.type] || 999);
    });

    for (const action of sortedActions) {
      try {
        console.log(`🔄 Procesando acción: ${action.type} (ID: ${action.id})`);
        const success = await this.executeAction(action);
        
        if (success) {
          successfulActions.push(action);
          console.log(`✅ Acción sincronizada: ${action.type} (ID: ${action.id})`);
          
          // Disparar evento personalizado para que los componentes se actualicen
          window.dispatchEvent(new CustomEvent('gpdan-sync-success', { 
            detail: { action, type: action.type } 
          }));
        } else {
          action.retries = (action.retries || 0) + 1;
          if (action.retries < 3) {
            failedActions.push(action);
            console.log(`⚠️ Reintentando acción: ${action.type} (intento ${action.retries}/3)`);
          } else {
            console.error(`❌ Acción descartada tras 3 intentos: ${action.type} (ID: ${action.id})`);
          }
        }
      } catch (error) {
        console.error(`Error sincronizando acción ${action.type}:`, error);
        action.retries = (action.retries || 0) + 1;
        action.lastError = error.message;
        
        if (action.retries < 3) {
          failedActions.push(action);
        } else {
          console.error(`❌ Acción descartada tras 3 intentos: ${action.type} (ID: ${action.id})`);
        }
      }
      
      // Pequeña pausa entre acciones para no sobrecargar el servidor
      await new Promise(resolve => setTimeout(resolve, 200));
    }

    // Actualizar cola con acciones fallidas
    this.pendingActions = failedActions;
    this.savePendingActions();
    
    this.syncInProgress = false;
    this.notifyListeners();

    if (successfulActions.length > 0) {
      console.log(`✅ ${successfulActions.length} acciones sincronizadas exitosamente`);
      
      // Disparar evento de sincronización completa
      window.dispatchEvent(new CustomEvent('gpdan-sync-complete', { 
        detail: { 
          successful: successfulActions.length, 
          failed: failedActions.length 
        } 
      }));
    }
    
    if (failedActions.length > 0) {
      console.log(`⚠️ ${failedActions.length} acciones pendientes de reintento`);
    }
  }

  // Ejecutar una acción específica
  async executeAction(action) {
    const token = localStorage.getItem('token');
    
    try {
      switch (action.type) {
        case 'CREATE_PEDIDO':
          const response = await fetch('/api/pedidos', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(action.data)
          });
          return response.ok;

        case 'UPDATE_PEDIDO':
          const updateResponse = await fetch(`/api/pedidos/${action.pedidoId}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(action.data)
          });
          return updateResponse.ok;

        case 'CHANGE_ESTADO':
          const estadoResponse = await fetch(`/api/pedidos/${action.pedidoId}/cambiar-estado`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(action.data)
          });
          return estadoResponse.ok;

        case 'CREATE_CLIENTE':
          const clienteResponse = await fetch('/api/clientes', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(action.data)
          });
          return clienteResponse.ok;

        case 'SEND_EMAIL':
          const emailResponse = await fetch('/api/enviar-email', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(action.data)
          });
          return emailResponse.ok;

        default:
          console.warn('Tipo de acción no reconocido:', action.type);
          return false;
      }
    } catch (error) {
      console.error('Error ejecutando acción:', error);
      return false;
    }
  }

  // Obtener estado actual
  getStatus() {
    return {
      isOnline: this.isOnline,
      pendingActions: this.pendingActions.length,
      syncInProgress: this.syncInProgress
    };
  }

  // Limpiar acciones pendientes (para testing)
  clearPendingActions() {
    this.pendingActions = [];
    this.savePendingActions();
    this.notifyListeners();
  }
}

// Instancia singleton
export const offlineService = new OfflineService();

// Hook personalizado para React (si se necesita en el futuro)
// export const useOfflineStatus = (callback) => {
//   React.useEffect(() => {
//     offlineService.addListener(callback);
//     
//     // Notificar estado inicial
//     callback(offlineService.getStatus());
//     
//     return () => {
//       offlineService.removeListener(callback);
//     };
//   }, [callback]);
// };