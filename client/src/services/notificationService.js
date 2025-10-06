// Servicio de Notificaciones Push para Navegador
class NotificationService {
  constructor() {
    this.permission = null;
    this.registration = null;
  }

  // Verificar si el navegador soporta notificaciones
  isSupported() {
    return 'Notification' in window && 'serviceWorker' in navigator;
  }

  // Solicitar permisos para notificaciones
  async requestPermission() {
    if (!this.isSupported()) {
      console.warn('Notificaciones no soportadas en este navegador');
      return false;
    }

    try {
      this.permission = await Notification.requestPermission();
      console.log('Permiso de notificaciones:', this.permission);
      return this.permission === 'granted';
    } catch (error) {
      console.error('Error solicitando permisos:', error);
      return false;
    }
  }

  // Registrar Service Worker para notificaciones
  async registerServiceWorker() {
    if (!('serviceWorker' in navigator)) {
      console.warn('Service Worker no soportado');
      return false;
    }

    try {
      this.registration = await navigator.serviceWorker.register('/sw.js');
      console.log('Service Worker registrado:', this.registration);
      return true;
    } catch (error) {
      console.error('Error registrando Service Worker:', error);
      return false;
    }
  }

  // Mostrar notificación inmediata
  showNotification(title, options = {}) {
    if (this.permission !== 'granted') {
      console.warn('Sin permisos para mostrar notificaciones');
      return;
    }

    const defaultOptions = {
      icon: '/logo-web.jpg',
      badge: '/logo-web.jpg',
      image: '/yorkshire.webp',
      vibrate: [200, 100, 200],
      requireInteraction: true,
      actions: [
        {
          action: 'hacer-pedido',
          title: '🛒 Hacer Pedido',
          icon: '/logo-web.jpg'
        },
        {
          action: 'recordar-luego',
          title: '⏰ Recordar Luego',
          icon: '/logo-web.jpg'
        }
      ],
      data: {
        url: window.location.origin,
        timestamp: Date.now()
      }
    };

    const finalOptions = { ...defaultOptions, ...options };

    if (this.registration && this.registration.showNotification) {
      // Usar Service Worker para notificaciones más avanzadas
      this.registration.showNotification(title, finalOptions);
    } else {
      // Fallback a notificación básica
      new Notification(title, finalOptions);
    }
  }

  // Programar notificación para más tarde
  scheduleNotification(title, options, delayMinutes) {
    const delay = delayMinutes * 60 * 1000; // Convertir a milisegundos
    
    setTimeout(() => {
      this.showNotification(title, options);
    }, delay);

    console.log(`Notificación programada para ${delayMinutes} minutos`);
  }

  // Verificar si es hora de recordatorio (una vez por día a las 10:00)
  shouldShowReminder() {
    const now = new Date();
    const hour = now.getHours();
    
    // Recordatorio diario a las 10:00
    if (hour === 10) {
      return { should: true, type: 'daily' };
    }

    return { should: false, reason: 'Fuera de horario de recordatorio' };
  }

  // Configurar recordatorios automáticos
  setupAutomaticReminders() {
    // Verificar cada 30 minutos
    setInterval(() => {
      const reminder = this.shouldShowReminder();
      
      if (reminder.should) {
        const lastNotification = localStorage.getItem('lastNotificationDate');
        const today = new Date().toDateString();
        
        // Solo mostrar una vez por día
        if (lastNotification !== today) {
          this.showOrderReminder(reminder.type);
          localStorage.setItem('lastNotificationDate', today);
        }
      }
    }, 30 * 60 * 1000); // 30 minutos
  }

  // Mostrar recordatorio de pedido específico
  showOrderReminder(type = 'daily') {
    const messages = {
      daily: {
        title: '🔔 Recordatorio GPDAN',
        body: '¿Ya realizaste tu pedido de hoy? Será procesado mañana en el laboratorio.',
        icon: '/logo-web.jpg'
      }
    };

    const message = messages[type] || messages.daily;
    
    this.showNotification(message.title, {
      body: message.body,
      icon: message.icon,
      tag: 'gpdan-order-reminder', // Evita duplicados
      renotify: true
    });
  }

  // Inicializar servicio completo
  async initialize() {
    console.log('🔔 Inicializando servicio de notificaciones...');
    
    if (!this.isSupported()) {
      console.warn('Notificaciones no soportadas en este dispositivo');
      return false;
    }

    // Solicitar permisos
    const hasPermission = await this.requestPermission();
    if (!hasPermission) {
      console.warn('Usuario denegó permisos de notificación');
      return false;
    }

    // Registrar Service Worker
    await this.registerServiceWorker();

    // Configurar recordatorios automáticos
    this.setupAutomaticReminders();

    console.log('✅ Servicio de notificaciones inicializado correctamente');
    return true;
  }

  // Mostrar notificación de prueba
  showTestNotification() {
    this.showNotification('🧪 Prueba - GPDAN', {
      body: 'Las notificaciones están funcionando correctamente',
      icon: '/logo-web.jpg'
    });
  }
}

// Exportar instancia única
export const notificationService = new NotificationService();
export default notificationService;