// Script para verificar el cálculo de días de la semana
function getDayKey(date) {
  const days = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
  return days[date.getDay()];
}

// Probar con diferentes formatos de fecha
const testDate = '2025-10-09'; // 9 de octubre de 2025
const fechaObj1 = new Date(testDate);
const fechaObj2 = new Date('2025-10-09T00:00:00');
const fechaObj3 = new Date(2025, 9, 9); // Mes 9 = octubre (0-indexado)

console.log('=== PRUEBA DE CÁLCULO DE DÍAS ===');
console.log('Fecha de prueba:', testDate);
console.log('Fecha 1 (new Date(string)):', fechaObj1.toDateString(), 'Día:', getDayKey(fechaObj1));
console.log('Fecha 2 (con hora):', fechaObj2.toDateString(), 'Día:', getDayKey(fechaObj2));
console.log('Fecha 3 (constructor):', fechaObj3.toDateString(), 'Día:', getDayKey(fechaObj3));

// Verificar qué día es realmente el 9 de octubre de 2025
const fechaReal = new Date(2025, 9, 9); // Octubre es mes 9 (0-indexado)
console.log('\n=== VERIFICACIÓN REAL ===');
console.log('9 de octubre de 2025:', fechaReal.toDateString());
console.log('Día calculado:', getDayKey(fechaReal));
console.log('getDay() devuelve:', fechaReal.getDay()); // 0=domingo, 1=lunes, etc.

// Verificar días permitidos
const diasPermitidos = ['lunes', 'martes', 'sabado'];
console.log('\n=== VALIDACIÓN ===');
console.log('Días permitidos:', diasPermitidos);
console.log('¿Jueves está permitido?', diasPermitidos.includes('jueves'));
console.log('¿El día calculado está permitido?', diasPermitidos.includes(getDayKey(fechaReal)));
