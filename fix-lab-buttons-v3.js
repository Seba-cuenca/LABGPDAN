// Script para corregir botones línea por línea
const fs = require('fs');

const filePath = 'client/src/components/LaboratorioDashboard.js';

console.log('🔧 Corrigiendo botones línea por línea...');

// Leer el archivo línea por línea
const lines = fs.readFileSync(filePath, 'utf8').split('\n');

let cambios = 0;

// Procesar cada línea
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  
  // Corrección 1: Botón Editar (línea 2394)
  if (i === 2393 && line.includes('Editar')) { // Línea 2394 (índice 2393)
    lines[i] = '                            ✏️ Editar';
    cambios++;
    console.log(`✅ Línea ${i + 1}: Corregido botón Editar`);
  }
  
  // Corrección 2: Botón Nuevo Animal (línea 3858)
  if (i === 3857 && line.includes('Nuevo Animal')) { // Línea 3858 (índice 3857)
    lines[i] = "                  {showAnimalForm ? '❌ Cancelar' : '➕ Nuevo Animal'}";
    cambios++;
    console.log(`✅ Línea ${i + 1}: Corregido botón Nuevo Animal`);
  }
  
  // Corrección 3: Botón Procesar desde Pedidos (línea 3879)
  if (i === 3878 && line.includes('Procesar desde Pedidos')) { // Línea 3879 (índice 3878)
    lines[i] = '                  📦 Procesar desde Pedidos';
    cambios++;
    console.log(`✅ Línea ${i + 1}: Corregido botón Procesar desde Pedidos`);
  }
}

// Escribir el archivo corregido
fs.writeFileSync(filePath, lines.join('\n'), 'utf8');

console.log(`\n🎯 Total de correcciones realizadas: ${cambios}`);
console.log('✅ Archivo actualizado correctamente');
