// Script para corregir símbolos raros en LaboratorioDashboard.js
const fs = require('fs');

const filePath = 'client/src/components/LaboratorioDashboard.js';

console.log('🔧 Corrigiendo símbolos raros en LaboratorioDashboard.js...');

// Leer el archivo
let content = fs.readFileSync(filePath, 'utf8');

// Correcciones de símbolos raros
const correcciones = [
  // Botón Editar
  {
    buscar: 'Ã¢Å"Ã¯¸ Editar',
    reemplazar: '✏️ Editar'
  },
  // Botón Nuevo Animal
  {
    buscar: "Ã¢' Cancelar' : 'Ã¢Å¾-  Nuevo Animal'",
    reemplazar: "❌ Cancelar' : '➕ Nuevo Animal'"
  },
  // Botón Procesar desde Pedidos
  {
    buscar: 'Ã°Å¸· Procesar desde Pedidos',
    reemplazar: '📦 Procesar desde Pedidos'
  }
];

let cambiosRealizados = 0;

correcciones.forEach((correccion, index) => {
  if (content.includes(correccion.buscar)) {
    content = content.replace(correccion.buscar, correccion.reemplazar);
    cambiosRealizados++;
    console.log(`✅ Corrección ${index + 1}: ${correccion.buscar} → ${correccion.reemplazar}`);
  } else {
    console.log(`⚠️ No se encontró: ${correccion.buscar}`);
  }
});

// Escribir el archivo corregido
fs.writeFileSync(filePath, content, 'utf8');

console.log(`\n🎯 Total de correcciones realizadas: ${cambiosRealizados}`);
console.log('✅ Archivo actualizado correctamente');
