// Script para verificar la validación de fechas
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

console.log('=== PRUEBA DE VALIDACIÓN DE FECHAS ===');

// Probar con diferentes fechas
const fechasPrueba = [
  '2025-10-09', // Miércoles 9 de octubre
  '2025-10-10', // Jueves 10 de octubre  
  '2025-10-11', // Viernes 11 de octubre
  '2025-10-12', // Sábado 12 de octubre
  '2025-10-13', // Domingo 13 de octubre
  '2025-10-14', // Lunes 14 de octubre
];

fechasPrueba.forEach(fecha => {
  const fechaObj = new Date(fecha + 'T00:00:00');
  const diaKey = getDayKey(fechaObj);
  const resultado = validarFechaLlegada(fecha);
  
  console.log(`${fecha} (${diaKey}): ${resultado.ok ? '✅ Permitido' : '❌ ' + resultado.razon}`);
});

console.log('\n=== DÍAS PERMITIDOS ===');
console.log('Días habilitados: lunes, martes, sabado');
console.log('Anticipación mínima: 24 hs');
