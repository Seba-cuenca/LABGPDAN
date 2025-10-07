const fs = require('fs');

// Función para corregir símbolos raros más importantes en la interfaz
function fixImportantSymbols() {
  try {
    const filePath = 'client/src/components/LaboratorioDashboard.js';
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Correcciones específicas para elementos visibles en la interfaz
    const replacements = [
      // Botones principales que faltaron
      ["{showAnimalForm ? 'Ã¢Å' Cancelar' : 'Ã¢Å¾-  Nuevo Animal'}", "{showAnimalForm ? '❌ Cancelar' : '🐄 Nuevo Animal'}"],
      ["Ã°Å¸\"Å  Actualizar Datos Diarios", "📊 Actualizar Datos Diarios"],
      ["Ã°Å¸ Procesar desde Pedidos", "⚙️ Procesar desde Pedidos"],
      
      // Mensajes de éxito importantes
      ["Ã¢Å\"... Animal agregado exitosamente", "✅ Animal agregado exitosamente"],
      ["Ã¢Å\"... Agregar Animal", "✅ Agregar Animal"],
      ["Ã¢Å\"... Animal creado exitosamente", "✅ Animal creado exitosamente"],
      ["Ã¢Å\"... Datos de", "✅ Datos de"],
      ["Ã¢Å\"... Procesados", "✅ Procesados"],
      ["Ã¢Å\"... Cliente eliminado", "✅ Cliente eliminado"],
      ["Ã¢Å\"... Exportados", "✅ Exportados"],
      ["Ã¢Å\"... SesiÃƒ³n iniciada", "✅ Sesión iniciada"],
      
      // Mensajes de error importantes
      ["Ã¢Å' Error al agregar animal", "❌ Error al agregar animal"],
      ["Ã¢Å' Error al actualizar perfil", "❌ Error al actualizar perfil"],
      ["Ã¢Å' Debe especificar un motivo", "❌ Debe especificar un motivo"],
      ["Ã¢Å' Debe especificar un motivo de eliminaciÃƒ³n", "❌ Debe especificar un motivo de eliminación"],
      
      // Botones de acción
      ["Ã¢Å\"Ã¯¸ Editar", "✏️ Editar"],
      ["Ã°Å¸\"â€ž Actualizar Datos", "🔄 Actualizar Datos"],
      ["Ã°Å¸\"Å  Generar GrÃƒ¡fico", "📊 Generar Gráfico"],
      ["Ã°Å¸\"¥ Exportar CSV", "📈 Exportar CSV"],
      ["Ã°Å¸\"â€ž Generar Reporte PDF", "📄 Generar Reporte PDF"],
      ["Ã°Å¸\"§ Reenviar Credenciales", "📧 Reenviar Credenciales"],
      ["Ã¢Å\"â€°Ã¯¸ Enviar Email", "📧 Enviar Email"],
      ["Ã°Å¸-'Ã¯¸ Eliminar", "🗑️ Eliminar"],
      
      // Títulos y headers importantes
      ["<h4>Ã°Å¸'¤ Seleccionar Operador</h4>", "<h4>👤 Seleccionar Operador</h4>"],
      ["Ã°Å¸'¡ Esto permite medir", "💡 Esto permite medir"],
      
      // Opciones de estado
      ["<option value=\"baja\">Ã°Å¸\"µ Baja</option>", "<option value=\"baja\">📉 Baja</option>"],
      ["<option value=\"alta\">Ã°Å¸Å¸¡ Alta</option>", "<option value=\"alta\">📈 Alta</option>"],
      ["<option value=\"urgente\">Ã°Å¸\"´ Urgente</option>", "<option value=\"urgente\">🚨 Urgente</option>"],
      
      // Credenciales
      ["<strong>Ã°Å¸\"' Credenciales de Acceso:</strong>", "<strong>🔑 Credenciales de Acceso:</strong>"],
      
      // Mensajes de confirmación importantes
      ["Ã¢Å¡ Ã¯¸ ¿Eliminar PERMANENTEMENTE", "⚠️ ¿Eliminar PERMANENTEMENTE"],
      ["Ã¢Å¡ Ã¯¸ Animal creado exitosamente", "⚠️ Animal creado exitosamente"],
      
      // Mensajes de notificación
      ["Ã°Å¸Å¡Å¡ Su pedido", "🚚 Su pedido"],
      ["Ã°Å¸\"§ recordatorios", "📧 recordatorios"],
    ];
    
    let changes = 0;
    replacements.forEach(([old, newStr]) => {
      if (content.includes(old)) {
        content = content.replace(old, newStr);
        changes++;
        console.log(`✅ Corregido: ${old.substring(0, 30)}...`);
      }
    });
    
    if (changes > 0) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`\n🎉 Se corrigieron ${changes} elementos con símbolos raros`);
    } else {
      console.log('ℹ️ No se encontraron más símbolos raros importantes');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

console.log('🔧 Corrigiendo símbolos raros importantes en la interfaz...\n');
fixImportantSymbols();
console.log('\n✅ Proceso completado!');
