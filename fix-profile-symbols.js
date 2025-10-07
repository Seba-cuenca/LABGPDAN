const fs = require('fs');
const path = require('path');

// Función para corregir símbolos raros en archivos
function fixSymbolsInFile(filePath) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Corregir símbolos raros específicos
    const replacements = [
      // Botón Perfil
      ['Ã¢Å¡â„¢Ã¯¸ Perfil', '⚙️ Perfil'],
      ['Ã¢Å¡â„¢Ã¯¸ ConfiguraciÃƒ³n de Perfil', '⚙️ Configuración de Perfil'],
      
      // Otros símbolos comunes
      ['Ã¢Å¡â„¢Ã¯¸', '⚙️'],
      ['Ã¢Å¡â„¢Ã', '⚙️'],
      ['Ã¢Å¡â„¢', '⚙️'],
      
      // Mensajes de éxito
      ['Ã¢Å"... Perfil actualizado', '✅ Perfil actualizado'],
      ['Ã¢Å"...', '✅'],
      
      // Otros símbolos
      ['Ã¢Å¡â„¢Ã¯¸', '⚙️'],
      ['Ã¢Å¡â„¢Ã¯', '⚙️'],
      ['Ã¢Å¡â„¢', '⚙️'],
    ];
    
    let changes = 0;
    replacements.forEach(([old, newStr]) => {
      const regex = new RegExp(old.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
      const newContent = content.replace(regex, newStr);
      if (newContent !== content) {
        changes++;
        content = newContent;
      }
    });
    
    if (changes > 0) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`✅ Corregidos ${changes} símbolos raros en ${path.basename(filePath)}`);
    } else {
      console.log(`ℹ️ No se encontraron símbolos raros en ${path.basename(filePath)}`);
    }
    
  } catch (error) {
    console.error(`❌ Error procesando ${filePath}:`, error.message);
  }
}

// Archivos a procesar
const files = [
  'client/src/components/LaboratorioDashboard.js',
  'client/src/components/ClienteDashboard.js',
  'client/src/components/ComercialDashboard.js'
];

console.log('🔧 Corrigiendo símbolos raros en botones de perfil y mensajes...\n');

files.forEach(file => {
  if (fs.existsSync(file)) {
    fixSymbolsInFile(file);
  } else {
    console.log(`⚠️ Archivo no encontrado: ${file}`);
  }
});

console.log('\n✅ Proceso completado!');
