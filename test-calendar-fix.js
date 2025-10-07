// Script para probar la corrección
function getDayKey(date) {
  const days = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
  return days[date.getDay()];
}

function validarFechaLlegada(fecha) {
  if (!fecha) return { ok: false, razon: 'Fecha requerida' };
  
  // Crear fecha de manera segura para evitar problemas de zona horaria
  let fechaObj;
  if (typeof fecha === 'string') {
    // Si es string, verificar si ya tiene hora, si no agregar hora local
    if (fecha.includes('T')) {
      fechaObj = new Date(fecha);
    } else {
      fechaObj = new Date(fecha + 'T00:00:00');
    }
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

console.log('=== PRUEBA DE LA CORRECCIÓN ===\n');

// Simular lo que hace el input HTML ahora
const fechaInput = '2025-10-09'; // Lo que selecciona el usuario
const fechaParaValidacion = fechaInput + 'T00:00:00'; // Lo que enviamos a validar

console.log('1. INPUT HTML:');
console.log('Fecha seleccionada:', fechaInput);

console.log('\n2. VALIDACIÓN:');
console.log('Fecha para validación:', fechaParaValidacion);

const fechaObj = new Date(fechaParaValidacion);
console.log('Fecha calculada:', fechaObj.toDateString());
console.log('Día calculado:', getDayKey(fechaObj));

const resultado = validarFechaLlegada(fechaParaValidacion);
console.log('Resultado:', resultado);

console.log('\n3. CONSISTENCIA:');
console.log('¿El día calculado coincide con el mensaje de error?');
console.log('Día calculado:', getDayKey(fechaObj));
console.log('Mensaje de error:', resultado.razon);

if (resultado.razon && resultado.razon.includes(getDayKey(fechaObj))) {
  console.log('✅ CONSISTENTE: El mensaje coincide con el día calculado');
} else {
  console.log('❌ INCONSISTENTE: El mensaje no coincide con el día calculado');
}

console.log('\n4. PRUEBA CON DIFERENTES FECHAS:');
const fechasPrueba = [
  '2025-10-09', // Jueves (no permitido)
  '2025-10-11', // Sábado (permitido)
  '2025-10-13', // Lunes (permitido)
];

fechasPrueba.forEach(fecha => {
  const fechaParaValidar = fecha + 'T00:00:00';
  const fechaObj = new Date(fechaParaValidar);
  const resultado = validarFechaLlegada(fechaParaValidar);
  
  console.log(`${fecha} (${getDayKey(fechaObj)}): ${resultado.ok ? '✅ Permitido' : '❌ ' + resultado.razon}`);
});
