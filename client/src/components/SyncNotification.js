import React, { useState, useEffect } from 'react';

const SyncNotification = () => {
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    const handleSyncSuccess = (event) => {
      const { action } = event.detail;
      addNotification(`✅ ${getActionMessage(action.type)}`, 'success');
    };

    const handleSyncComplete = (event) => {
      const { successful, failed } = event.detail;
      if (successful > 0) {
        addNotification(`🔄 ${successful} acciones sincronizadas`, 'info');
      }
      if (failed > 0) {
        addNotification(`⚠️ ${failed} acciones pendientes`, 'warning');
      }
    };

    window.addEventListener('gpdan-sync-success', handleSyncSuccess);
    window.addEventListener('gpdan-sync-complete', handleSyncComplete);

    return () => {
      window.removeEventListener('gpdan-sync-success', handleSyncSuccess);
      window.removeEventListener('gpdan-sync-complete', handleSyncComplete);
    };
  }, []);

  const addNotification = (message, type) => {
    const id = Date.now();
    const notification = { id, message, type };
    
    setNotifications(prev => [...prev, notification]);
    
    // Auto-remover después de 4 segundos
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 4000);
  };

  const getActionMessage = (actionType) => {
    const messages = {
      'CREATE_PEDIDO': 'Pedido creado',
      'UPDATE_PEDIDO': 'Pedido actualizado',
      'CHANGE_ESTADO': 'Estado actualizado',
      'CREATE_CLIENTE': 'Cliente creado',
      'SEND_EMAIL': 'Email enviado'
    };
    return messages[actionType] || 'Acción completada';
  };

  const removeNotification = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  if (notifications.length === 0) return null;

  return (
    <div className="sync-notifications">
      {notifications.map(notification => (
        <div 
          key={notification.id}
          className={`sync-notification sync-notification-${notification.type}`}
          onClick={() => removeNotification(notification.id)}
        >
          <span>{notification.message}</span>
          <button className="sync-notification-close">×</button>
        </div>
      ))}
    </div>
  );
};

export default SyncNotification;