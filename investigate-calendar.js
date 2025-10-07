// Script detallado para investigar el problema del calendario
function getDayKey(date) {
  const days = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
  return days[date.getDay()];
}

console.log('=== INVESTIGACIÓN DETALLADA DEL PROBLEMA DEL CALENDARIO ===\n');

// Probar diferentes formas de crear la fecha 9 de octubre de 2025
const fechaPrueba = '2025-10-09';

console.log('1. DIFERENTES FORMAS DE CREAR LA FECHA:');
console.log('Fecha de prueba:', fechaPrueba);

// Forma 1: new Date(string) - como lo hace el input HTML
const fecha1 = new Date(fechaPrueba);
console.log('new Date("2025-10-09"):', fecha1.toDateString(), 'Día:', getDayKey(fecha1), 'getDay():', fecha1.getDay());

// Forma 2: new Date(string + T00:00:00) - como lo hace nuestra validación
const fecha2 = new Date(fechaPrueba + 'T00:00:00');
console.log('new Date("2025-10-09T00:00:00"):', fecha2.toDateString(), 'Día:', getDayKey(fecha2), 'getDay():', fecha2.getDay());

// Forma 3: new Date(year, month, day) - constructor explícito
const fecha3 = new Date(2025, 9, 9); // Mes 9 = octubre (0-indexado)
console.log('new Date(2025, 9, 9):', fecha3.toDateString(), 'Día:', getDayKey(fecha3), 'getDay():', fecha3.getDay());

// Forma 4: new Date(string + T12:00:00) - mediodía
const fecha4 = new Date(fechaPrueba + 'T12:00:00');
console.log('new Date("2025-10-09T12:00:00"):', fecha4.toDateString(), 'Día:', getDayKey(fecha4), 'getDay():', fecha4.getDay());

console.log('\n2. INFORMACIÓN DE ZONA HORARIA:');
console.log('Zona horaria del sistema:', Intl.DateTimeFormat().resolvedOptions().timeZone);
console.log('Offset UTC (minutos):', new Date().getTimezoneOffset());
console.log('Offset UTC (horas):', new Date().getTimezoneOffset() / 60);

console.log('\n3. PRUEBA CON DIFERENTES ZONAS HORARIAS:');
// Simular diferentes zonas horarias
const zonas = ['UTC', 'America/Argentina/Buenos_Aires', 'America/New_York', 'Europe/Madrid'];

zonas.forEach(zona => {
  try {
    const fecha = new Date(fechaPrueba + 'T00:00:00');
    const formatter = new Intl.DateTimeFormat('es-ES', {
      timeZone: zona,
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    console.log(`${zona}: ${formatter.format(fecha)}`);
  } catch (e) {
    console.log(`${zona}: Error - ${e.message}`);
  }
});

console.log('\n4. VERIFICACIÓN MANUAL DEL 9 DE OCTUBRE DE 2025:');
// Verificar manualmente qué día es el 9 de octubre de 2025
const fechaManual = new Date(2025, 9, 9); // Octubre es mes 9
console.log('Fecha manual:', fechaManual.toDateString());
console.log('Día de la semana:', fechaManual.getDay()); // 0=domingo, 1=lunes, etc.
console.log('Nombre del día:', getDayKey(fechaManual));

console.log('\n5. COMPARACIÓN CON CALENDARIO REAL:');
console.log('Según el calendario real:');
console.log('- Octubre 2025 empieza en miércoles (día 1)');
console.log('- Por lo tanto, día 9 sería: miércoles + 8 días = jueves');
console.log('- Pero si hay diferencia de zona horaria, podría aparecer como miércoles');

console.log('\n6. SOLUCIÓN PROPUESTA:');
console.log('El problema está en que el input HTML usa new Date(string)');
console.log('Y nuestra validación usa new Date(string + "T00:00:00")');
console.log('Necesitamos usar la misma lógica en ambos lugares');
