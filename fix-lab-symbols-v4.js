// Script para corregir símbolos raros línea por línea
const fs = require('fs');

const filePath = 'client/src/components/LaboratorioDashboard.js';

console.log('🔧 Corrigiendo símbolos raros línea por línea...');

// Leer el archivo línea por línea
const lines = fs.readFileSync(filePath, 'utf8').split('\n');

let cambios = 0;

// Procesar cada línea
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  
  // Corrección 1: Botón Editar (línea 2354)
  if (line.includes('Editar') && line.includes('Ã¢')) {
    lines[i] = line.replace(/Ã¢Å"Ã¯¸ Editar/g, '✏️ Editar');
    cambios++;
    console.log(`✅ Línea ${i + 1}: Corregido botón Editar`);
  }
  
  // Corrección 2: Botón Nuevo Animal (línea 3818)
  if (line.includes('Nuevo Animal') && line.includes('Ã¢')) {
    lines[i] = line.replace(/Ã¢' Cancelar' : 'Ã¢Å¾-  Nuevo Animal'/g, "❌ Cancelar' : '➕ Nuevo Animal'");
    cambios++;
    console.log(`✅ Línea ${i + 1}: Corregido botón Nuevo Animal`);
  }
  
  // Corrección 3: Botón Procesar desde Pedidos (línea 3839)
  if (line.includes('Procesar desde Pedidos') && line.includes('Ã°')) {
    lines[i] = line.replace(/Ã°Å¸· Procesar desde Pedidos/g, '📦 Procesar desde Pedidos');
    cambios++;
    console.log(`✅ Línea ${i + 1}: Corregido botón Procesar desde Pedidos`);
  }
}

// Escribir el archivo corregido
fs.writeFileSync(filePath, lines.join('\n'), 'utf8');

console.log(`\n🎯 Total de correcciones realizadas: ${cambios}`);
console.log('✅ Archivo actualizado correctamente');
