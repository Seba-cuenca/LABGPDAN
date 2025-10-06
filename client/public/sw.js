// Service Worker para GPDAN - Notificaciones Push
const CACHE_NAME = 'gpdan-v1';
const urlsToCache = [
  '/',
  '/static/js/bundle.js',
  '/static/css/main.css',
  '/logo-web.jpg',
  '/yorkshire.webp',
  '/duroc.webp',
  '/landrace.webp'
];

// Instalación del Service Worker
self.addEventListener('install', (event) => {
  console.log('🔧 Service Worker instalándose...');
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('📦 Cache abierto');
        return cache.addAll(urlsToCache);
      })
  );
});

// Activación del Service Worker
self.addEventListener('activate', (event) => {
  console.log('✅ Service Worker activado');
  
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('🗑️ Eliminando cache antiguo:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// Interceptar requests para cache
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        // Devolver desde cache si existe, sino fetch de red
        if (response) {
          return response;
        }
        return fetch(event.request);
      }
    )
  );
});

// Manejar clics en notificaciones
self.addEventListener('notificationclick', (event) => {
  console.log('🔔 Click en notificación:', event.notification.tag);
  
  event.notification.close();

  if (event.action === 'hacer-pedido') {
    // Abrir la app y dirigir al formulario de pedidos
    event.waitUntil(
      clients.openWindow('/?action=new-order')
    );
  } else if (event.action === 'recordar-luego') {
    // Programar recordatorio en 2 horas
    console.log('⏰ Recordatorio programado para 2 horas');
    
    // Mostrar notificación en 2 horas
    setTimeout(() => {
      self.registration.showNotification('🔔 Recordatorio - GPDAN', {
        body: '¡No olvides hacer tu pedido hoy!',
        icon: '/logo-web.jpg',
        badge: '/logo-web.jpg',
        tag: 'gpdan-reminder-later',
        requireInteraction: true,
        actions: [
          {
            action: 'hacer-pedido',
            title: '🛒 Hacer Pedido Ahora',
            icon: '/logo-web.jpg'
          }
        ]
      });
    }, 2 * 60 * 60 * 1000); // 2 horas
  } else {
    // Click general en la notificación - abrir la app
    event.waitUntil(
      clients.openWindow('/')
    );
  }
});

// Manejar cierre de notificaciones
self.addEventListener('notificationclose', (event) => {
  console.log('❌ Notificación cerrada:', event.notification.tag);
});

// Función para mostrar notificaciones programadas
function showScheduledNotification(title, options) {
  self.registration.showNotification(title, {
    icon: '/logo-web.jpg',
    badge: '/logo-web.jpg',
    vibrate: [200, 100, 200],
    requireInteraction: true,
    ...options
  });
}

// Escuchar mensajes desde la aplicación principal
self.addEventListener('message', (event) => {
  console.log('📨 Mensaje recibido en SW:', event.data);
  
  if (event.data && event.data.type === 'SCHEDULE_NOTIFICATION') {
    const { title, options, delay } = event.data;
    
    setTimeout(() => {
      showScheduledNotification(title, options);
    }, delay);
  }
});

console.log('🚀 Service Worker de GPDAN cargado correctamente');