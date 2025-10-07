// Script para corregir todos los botones con símbolos raros en LaboratorioDashboard.js
const fs = require('fs');

const filePath = 'client/src/components/LaboratorioDashboard.js';

console.log('🔧 Corrigiendo TODOS los botones con símbolos raros en LaboratorioDashboard.js...');

// Leer el archivo línea por línea
const lines = fs.readFileSync(filePath, 'utf8').split('\n');

let cambios = 0;

// Procesar cada línea
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  
  // Corrección 1: Botón Editar
  if (line.includes('Ã¢Å"Ã¯¸ Editar')) {
    lines[i] = line.replace('Ã¢Å"Ã¯¸ Editar', '✏️ Editar');
    cambios++;
    console.log(`✅ Línea ${i + 1}: Corregido botón Editar`);
  }
  
  // Corrección 2: Botón Nuevo Animal
  if (line.includes("Ã¢' Cancelar' : 'Ã¢Å¾-  Nuevo Animal'")) {
    lines[i] = line.replace("Ã¢' Cancelar' : 'Ã¢Å¾-  Nuevo Animal'", "❌ Cancelar' : '➕ Nuevo Animal'");
    cambios++;
    console.log(`✅ Línea ${i + 1}: Corregido botón Nuevo Animal`);
  }
  
  // Corrección 3: Botón Procesar desde Pedidos
  if (line.includes('Ã°Å¸· Procesar desde Pedidos')) {
    lines[i] = line.replace('Ã°Å¸· Procesar desde Pedidos', '📦 Procesar desde Pedidos');
    cambios++;
    console.log(`✅ Línea ${i + 1}: Corregido botón Procesar desde Pedidos`);
  }
}

// Escribir el archivo corregido
fs.writeFileSync(filePath, lines.join('\n'), 'utf8');

console.log(`\n🎯 Total de correcciones realizadas: ${cambios}`);
console.log('✅ Archivo actualizado correctamente');
