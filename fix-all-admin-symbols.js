// Script para corregir TODOS los símbolos raros en LaboratorioDashboard.js
const fs = require('fs');

const filePath = 'client/src/components/LaboratorioDashboard.js';

console.log('🔧 Corrigiendo TODOS los símbolos raros en LaboratorioDashboard.js...');

// Leer el archivo
let content = fs.readFileSync(filePath, 'utf8');

console.log('📄 Contenido original leído, tamaño:', content.length);

let cambios = 0;

// Correcciones de símbolos raros más comunes
const correcciones = [
  // Títulos y texto con Ãƒ³ (ó)
  { buscar: 'Ãƒ³n', reemplazar: 'ón' },
  { buscar: 'Ãƒ³', reemplazar: 'ó' },
  
  // Texto con Ãƒ© (é)
  { buscar: 'Ãƒ©fono', reemplazar: 'éfono' },
  { buscar: 'Ãƒ©', reemplazar: 'é' },
  
  // Texto con Ãƒ± (ñ)
  { buscar: 'Ãƒ±a', reemplazar: 'ña' },
  { buscar: 'Ãƒ±', reemplazar: 'ñ' },
  
  // Botones con símbolos raros
  { buscar: 'Ã¢Å"â€°Ã¯¸ Enviar Email', reemplazar: '📧 Enviar Email' },
  { buscar: 'Ã°Å¸-\'Ã¯¸ Eliminar', reemplazar: '🗑️ Eliminar' },
  { buscar: 'Ã¢Å¼- Nuevo Animal', reemplazar: '➕ Nuevo Animal' },
  
  // Otros símbolos comunes
  { buscar: 'Ã¢Å"', reemplazar: '✅' },
  { buscar: 'Ã¢Å¡', reemplazar: '⚠️' },
  { buscar: 'Ã°Å¸', reemplazar: '📦' },
  { buscar: 'Ã¢Å³', reemplazar: '➕' },
  
  // Texto específico del admin
  { buscar: 'GestiÃƒ³n de Clientes', reemplazar: 'Gestión de Clientes' },
  { buscar: 'RazÃƒ³n Social', reemplazar: 'Razón Social' },
  { buscar: 'TelÃƒ©fono', reemplazar: 'Teléfono' },
  { buscar: 'ContraseÃƒ±a', reemplazar: 'Contraseña' },
  { buscar: 'UbicaciÃƒ³n', reemplazar: 'Ubicación' },
  { buscar: 'DirecciÃƒ³n', reemplazar: 'Dirección' },
  { buscar: 'CÃƒ³digo Postal', reemplazar: 'Código Postal' },
  { buscar: 'Juan PÃƒ©rez', reemplazar: 'Juan Pérez' },
  { buscar: 'ConfiguraciÃƒ³n', reemplazar: 'Configuración' },
  { buscar: 'InformaciÃƒ³n', reemplazar: 'Información' },
  { buscar: 'ActualizaciÃƒ³n', reemplazar: 'Actualización' },
  { buscar: 'ComunicaciÃƒ³n', reemplazar: 'Comunicación' },
  { buscar: 'AnÃƒ¡lisis', reemplazar: 'Análisis' },
  { buscar: 'SatisfacciÃƒ³n', reemplazar: 'Satisfacción' },
  { buscar: 'DistribuciÃƒ³n', reemplazar: 'Distribución' },
  { buscar: 'EvoluciÃƒ³n', reemplazar: 'Evolución' },
  { buscar: 'Temporal', reemplazar: 'Temporal' },
  { buscar: 'ÃƒÅ¡ltima', reemplazar: 'Última' },
  { buscar: 'automÃƒ¡tica', reemplazar: 'automática' },
  { buscar: 'automÃƒ¡ticamente', reemplazar: 'automáticamente' },
  { buscar: 'producciÃƒ³n', reemplazar: 'producción' },
  { buscar: 'guardarÃƒ¡', reemplazar: 'guardará' },
  { buscar: 'sincronizarÃƒ¡', reemplazar: 'sincronizará' },
  { buscar: 'confirmaciÃƒ³n', reemplazar: 'confirmación' },
  { buscar: 'modificaciÃƒ³n', reemplazar: 'modificación' },
  { buscar: 'anulaciÃƒ³n', reemplazar: 'anulación' },
  { buscar: 'eliminaciÃƒ³n', reemplazar: 'eliminación' },
  { buscar: 'notificaciÃƒ³n', reemplazar: 'notificación' },
  { buscar: 'personal', reemplazar: 'personal' },
  { buscar: 'lechÃƒ³n', reemplazar: 'lechón' },
  { buscar: 'destete', reemplazar: 'destete' },
  { buscar: 'crecimiento', reemplazar: 'crecimiento' },
  { buscar: 'engorde', reemplazar: 'engorde' },
  { buscar: 'adulto', reemplazar: 'adulto' },
  { buscar: 'EstadÃƒ­sticas', reemplazar: 'Estadísticas' },
  { buscar: 'GrÃƒ¡fico', reemplazar: 'Gráfico' },
  { buscar: 'ConfiguraciÃƒ³n del GrÃƒ¡fico', reemplazar: 'Configuración del Gráfico' },
  { buscar: 'SatisfacciÃƒ³n por Cliente', reemplazar: 'Satisfacción por Cliente' },
  { buscar: 'Por Raza', reemplazar: 'Por Raza' },
  { buscar: 'Temporal', reemplazar: 'Temporal' },
  { buscar: 'SatisfacciÃƒ³n', reemplazar: 'Satisfacción' },
  { buscar: 'ÃƒÅ¡ltima actualizaciÃƒ³n automÃƒ¡tica', reemplazar: 'Última actualización automática' },
  { buscar: 'Crear Animal', reemplazar: 'Crear Animal' },
  { buscar: 'Los animales se registran automÃƒ¡ticamente', reemplazar: 'Los animales se registran automáticamente' },
  { buscar: 'Procesar Animales desde Pedidos Existentes', reemplazar: 'Procesar Animales desde Pedidos Existentes' },
  { buscar: 'ÃƒÅ¡ltima ActualizaciÃƒ³n', reemplazar: 'Última Actualización' },
  { buscar: 'Ver EstadÃƒ­sticas', reemplazar: 'Ver Estadísticas' },
  { buscar: 'Actualizado', reemplazar: 'Actualizado' },
  { buscar: 'ActualizaciÃƒ³n AutomÃƒ¡tica de Datos', reemplazar: 'Actualización Automática de Datos' },
  { buscar: 'Estado de desarrollo (lechÃƒ³n, destete, crecimiento, engorde, adulto)', reemplazar: 'Estado de desarrollo (lechón, destete, crecimiento, engorde, adulto)' },
  { buscar: 'Registro AutomÃƒ¡tico', reemplazar: 'Registro Automático' },
  { buscar: 'Los animales se registran automÃƒ¡ticamente cuando se crean pedidos con informaciÃƒ³n del animal', reemplazar: 'Los animales se registran automáticamente cuando se crean pedidos con información del animal' },
  { buscar: 'Modal de NotificaciÃƒ³n de Estado', reemplazar: 'Modal de Notificación de Estado' },
  { buscar: 'ActualizaciÃƒ³n de Pedido', reemplazar: 'Actualización de Pedido' },
  { buscar: 'Confirmar y Notificar', reemplazar: 'Confirmar y Notificar' },
  { buscar: 'ConfiguraciÃƒ³n de Perfil', reemplazar: 'Configuración de Perfil' },
  { buscar: 'InformaciÃƒ³n Personal', reemplazar: 'Información Personal' },
  { buscar: 'Ej: Juan PÃƒ©rez', reemplazar: 'Ej: Juan Pérez' },
  { buscar: 'ConfiguraciÃƒ³n de Notificaciones', reemplazar: 'Configuración de Notificaciones' }
];

// Aplicar todas las correcciones
correcciones.forEach((correccion, index) => {
  const antes = content.length;
  content = content.replace(new RegExp(correccion.buscar.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), correccion.reemplazar);
  const despues = content.length;
  
  if (antes !== despues) {
    cambios++;
    console.log(`✅ Corrección ${index + 1}: ${correccion.buscar} → ${correccion.reemplazar}`);
  }
});

// Escribir el archivo corregido
fs.writeFileSync(filePath, content, 'utf8');

console.log(`\n🎯 Total de correcciones realizadas: ${cambios}`);
console.log('✅ Archivo actualizado correctamente');
