// Script para corregir símbolos raros usando replaceAll
const fs = require('fs');

const filePath = 'client/src/components/LaboratorioDashboard.js';

console.log('🔧 Corrigiendo símbolos raros con replaceAll...');

// Leer el archivo
let content = fs.readFileSync(filePath, 'utf8');

console.log('📄 Contenido original leído, tamaño:', content.length);

// Usar replaceAll para cada corrección
let cambios = 0;

// Corrección 1: Botón Editar
const antes1 = content.length;
content = content.replaceAll('Ã¢Å"Ã¯¸ Editar', '✏️ Editar');
const despues1 = content.length;
if (antes1 !== despues1) {
  cambios++;
  console.log('✅ Corregido: Botón Editar');
}

// Corrección 2: Botón Nuevo Animal
const antes2 = content.length;
content = content.replaceAll("Ã¢' Cancelar' : 'Ã¢Å¾-  Nuevo Animal'", "❌ Cancelar' : '➕ Nuevo Animal'");
const despues2 = content.length;
if (antes2 !== despues2) {
  cambios++;
  console.log('✅ Corregido: Botón Nuevo Animal');
}

// Corrección 3: Botón Procesar desde Pedidos
const antes3 = content.length;
content = content.replaceAll('Ã°Å¸· Procesar desde Pedidos', '📦 Procesar desde Pedidos');
const despues3 = content.length;
if (antes3 !== despues3) {
  cambios++;
  console.log('✅ Corregido: Botón Procesar desde Pedidos');
}

// Escribir el archivo corregido
fs.writeFileSync(filePath, content, 'utf8');

console.log(`\n🎯 Total de correcciones realizadas: ${cambios}`);
console.log('✅ Archivo actualizado correctamente');
