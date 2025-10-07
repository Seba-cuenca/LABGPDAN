// Script para verificar la corrección
function getDayKey(date) {
  const days = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
  return days[date.getDay()];
}

function validarFechaLlegada(fecha) {
  if (!fecha) return { ok: false, razon: 'Fecha requerida' };
  
  // Crear fecha de manera segura para evitar problemas de zona horaria
  let fechaObj;
  if (typeof fecha === 'string') {
    // Si es string, agregar hora local para evitar problemas de UTC
    fechaObj = new Date(fecha + 'T00:00:00');
  } else {
    fechaObj = new Date(fecha);
  }
  
  const hoy = new Date();
  
  // Verificar anticipación mínima (24 horas)
  const horasAnticipacion = 24;
  const fechaMinima = new Date(hoy.getTime() + (horasAnticipacion * 60 * 60 * 1000));
  
  if (fechaObj < fechaMinima) {
    return { ok: false, razon: `Mínimo ${horasAnticipacion} horas de anticipación` };
  }
  
  // Verificar día permitido
  const diaKey = getDayKey(fechaObj);
  const diasPermitidos = ['lunes', 'martes', 'sabado'];
  
  if (!diasPermitidos.includes(diaKey)) {
    return { ok: false, razon: `Día ${diaKey} no permitido` };
  }
  
  return { ok: true };
}

console.log('=== PRUEBA DE LA CORRECCIÓN ===');
const testDate = '2025-10-09'; // 9 de octubre de 2025
const resultado = validarFechaLlegada(testDate);

console.log('Fecha de prueba:', testDate);
console.log('Resultado:', resultado);

// Verificar qué día calcula ahora
const fechaObj = new Date(testDate + 'T00:00:00');
console.log('Fecha calculada:', fechaObj.toDateString());
console.log('Día calculado:', getDayKey(fechaObj));
console.log('¿Es jueves?', getDayKey(fechaObj) === 'jueves');
