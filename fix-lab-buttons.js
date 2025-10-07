const fs = require('fs');

// Función para corregir símbolos raros específicos en botones
function fixButtonSymbols() {
  try {
    const filePath = 'client/src/components/LaboratorioDashboard.js';
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Correcciones específicas para los botones
    const replacements = [
      // Botón Nuevo Animal
      ["{showAnimalForm ? 'Ã¢Å' Cancelar' : 'Ã¢Å¾-  Nuevo Animal'}", "{showAnimalForm ? '❌ Cancelar' : '🐄 Nuevo Animal'}"],
      
      // Botón Actualizar Lista
      ["Ã°Å¸\"â€ž Actualizar Lista", "🔄 Actualizar Lista"],
      
      // Botón Actualizar Datos Diarios
      ["Ã°Å¸\"Å  Actualizar Datos Diarios", "📊 Actualizar Datos Diarios"],
      
      // Botón Procesar desde Pedidos
      ["Ã°Å¸ Procesar desde Pedidos", "⚙️ Procesar desde Pedidos"],
      
      // Título del formulario
      ["<h4>Ã¢Å¾-  Crear Nuevo Animal</h4>", "<h4>🐄 Crear Nuevo Animal</h4>"]
    ];
    
    let changes = 0;
    replacements.forEach(([old, newStr]) => {
      if (content.includes(old)) {
        content = content.replace(old, newStr);
        changes++;
        console.log(`✅ Corregido: ${old.substring(0, 20)}...`);
      }
    });
    
    if (changes > 0) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`\n🎉 Se corrigieron ${changes} botones con símbolos raros`);
    } else {
      console.log('ℹ️ No se encontraron los símbolos raros esperados');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

console.log('🔧 Corrigiendo símbolos raros en botones del laboratorio...\n');
fixButtonSymbols();
console.log('\n✅ Proceso completado!');
