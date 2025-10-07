const fs = require('fs');

// Función para corregir símbolos raros específicos restantes
function fixRemainingSymbols() {
  try {
    const filePath = 'client/src/components/LaboratorioDashboard.js';
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Correcciones específicas para símbolos que quedaron
    const replacements = [
      // Botón Procesar desde Pedidos
      ["Ã°Å¸ Procesar desde Pedidos", "⚙️ Procesar desde Pedidos"],
      ["Ã°Å¸ Procesar Animales desde Pedidos Existentes", "⚙️ Procesar Animales desde Pedidos Existentes"],
      
      // Buscar otros símbolos raros comunes
      ["Ã¢Å³¼-", "🐄"],
      ["ÃºÅ,\"Å", "📊"],
      ["Ã°Å¸\"Å", "📊"],
      ["Ã°Å¸\"â€ž", "🔄"],
    ];
    
    let changes = 0;
    replacements.forEach(([old, newStr]) => {
      if (content.includes(old)) {
        content = content.replace(new RegExp(old.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), newStr);
        changes++;
        console.log(`✅ Corregido: ${old.substring(0, 20)}...`);
      }
    });
    
    if (changes > 0) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`\n🎉 Se corrigieron ${changes} símbolos raros restantes`);
    } else {
      console.log('ℹ️ No se encontraron más símbolos raros específicos');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

console.log('🔧 Corrigiendo símbolos raros restantes en admin...\n');
fixRemainingSymbols();
console.log('\n✅ Proceso completado!');
