// Script para corregir símbolos raros específicos en LaboratorioDashboard.js
const fs = require('fs');

const filePath = 'client/src/components/LaboratorioDashboard.js';

console.log('🔧 Corrigiendo símbolos raros específicos en LaboratorioDashboard.js...');

// Leer el archivo
let content = fs.readFileSync(filePath, 'utf8');

// Correcciones específicas con los símbolos exactos encontrados
const correcciones = [
  // Botón Editar (línea 2354)
  {
    buscar: 'Ã¢Å"Ã¯¸ Editar',
    reemplazar: '✏️ Editar'
  },
  // Botón Nuevo Animal (línea 3818)
  {
    buscar: "Ã¢' Cancelar' : 'Ã¢Å¾-  Nuevo Animal'",
    reemplazar: "❌ Cancelar' : '➕ Nuevo Animal'"
  },
  // Botón Procesar desde Pedidos (línea 3839)
  {
    buscar: 'Ã°Å¸· Procesar desde Pedidos',
    reemplazar: '📦 Procesar desde Pedidos'
  }
];

let cambiosRealizados = 0;

correcciones.forEach((correccion, index) => {
  const antes = content.length;
  content = content.replace(new RegExp(correccion.buscar.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), correccion.reemplazar);
  const despues = content.length;
  
  if (antes !== despues) {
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
