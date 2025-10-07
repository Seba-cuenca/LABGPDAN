// Script para agregar botón Herramientas del Sistema al admin
const fs = require('fs');

const filePath = 'client/src/components/LaboratorioDashboard.js';

console.log('🔧 Agregando botón Herramientas del Sistema al admin...');

// Leer el archivo línea por línea
const lines = fs.readFileSync(filePath, 'utf8').split('\n');

// Buscar la línea del botón Perfil y agregar el botón Herramientas después
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  
  // Buscar la línea que contiene el botón Perfil
  if (line.includes('⚙️ Perfil') && line.includes('</button>')) {
    // Insertar el botón Herramientas del Sistema después del botón Perfil
    const botonHerramientas = [
      '            {user.role === \'admin\' && (',
      '              <button ',
      '                onClick={() => setShowSystemTools(!showSystemTools)} ',
      '                className="btn btn-warning"',
      '                style={{ marginRight: \'0.5rem\', padding: \'0.3rem 0.6rem\', fontSize: \'0.8rem\' }}',
      '              >',
      '                🔧 Herramientas del Sistema',
      '              </button>',
      '            )}'
    ];
    
    // Insertar las líneas después de la línea actual
    lines.splice(i + 1, 0, ...botonHerramientas);
    console.log(`✅ Botón Herramientas del Sistema agregado en línea ${i + 2}`);
    break;
  }
}

// Escribir el archivo actualizado
fs.writeFileSync(filePath, lines.join('\n'), 'utf8');

console.log('✅ Archivo actualizado correctamente');
