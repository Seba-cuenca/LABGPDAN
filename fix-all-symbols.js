const fs = require('fs');
const path = require('path');

// Función para corregir símbolos raros en archivos
function fixSymbolsInFile(filePath) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Corregir símbolos raros específicos - Lista completa
    const replacements = [
      // Botones y elementos de interfaz
      ['Ã¢Å¡â„¢Ã¯¸ Perfil', '⚙️ Perfil'],
      ['Ã¢Å¡â„¢Ã¯¸ ConfiguraciÃƒ³n de Perfil', '⚙️ Configuración de Perfil'],
      ['Ã¢Å¡â„¢Ã¯¸', '⚙️'],
      ['Ã¢Å¡â„¢Ã', '⚙️'],
      ['Ã¢Å¡â„¢', '⚙️'],
      
      // Mensajes de éxito y confirmación
      ['Ã¢Å"... Perfil actualizado', '✅ Perfil actualizado'],
      ['Ã¢Å"... Cliente', '✅ Cliente'],
      ['Ã¢Å"... Animal', '✅ Animal'],
      ['Ã¢Å"... Exportados', '✅ Exportados'],
      ['Ã¢Å"... SesiÃƒ³n iniciada', '✅ Sesión iniciada'],
      ['Ã¢Å"... Datos de', '✅ Datos de'],
      ['Ã¢Å"... Animal creado', '✅ Animal creado'],
      ['Ã¢Å"... Procesados', '✅ Procesados'],
      ['Ã¢Å"... Cliente eliminado', '✅ Cliente eliminado'],
      ['Ã¢Å"... Animal agregado', '✅ Animal agregado'],
      ['Ã¢Å"... Agregar Animal', '✅ Agregar Animal'],
      ['Ã¢Å"...', '✅'],
      
      // Mensajes de error y advertencia
      ['Ã¢Å¡ Ã¯¸ ¿Eliminar PERMANENTEMENTE', '⚠️ ¿Eliminar PERMANENTEMENTE'],
      ['Ã¢Å¡ Ã¯¸ Animal creado exitosamente', '⚠️ Animal creado exitosamente'],
      ['Ã¢Å¡ Ã¯¸', '⚠️'],
      ['Ã¢Å¡', '⚠️'],
      
      // Emojis y símbolos específicos
      ['Ã°Å¸"Å Generar GrÃƒ¡fico', '📊 Generar Gráfico'],
      ['Ã°Å¸"Å Tus estadÃƒ­sticas', '📊 Tus estadísticas'],
      ['Ã°Å¸"Å', '📊'],
      ['Ã°Å¸"Å¡Å¡ Su pedido', '🚚 Su pedido'],
      ['Ã°Å¸"Å¡Å¡', '🚚'],
      ['Ã°Å¸"§', '📧'],
      ['Ã°Å¸-'Ã¯¸ Eliminar', '🗑️ Eliminar'],
      ['Ã°Å¸-'Ã¯¸', '🗑️'],
      ['Ã°Å¸"Å', '📊'],
      ['Ã°Å¸"', '📊'],
      
      // Botones de acción
      ['Ã¢Å"â€°Ã¯¸ Enviar Email', '📧 Enviar Email'],
      ['Ã¢Å"â€°Ã¯¸', '📧'],
      ['Ã¢Å"Ã¯¸ Editar', '✏️ Editar'],
      ['Ã¢Å"Ã¯¸', '✏️'],
      
      // Caracteres de texto corrompidos más comunes
      ['automÃƒ¡ticos', 'automáticos'],
      ['dÃƒ­a', 'día'],
      ['duplicaciÃƒ³n', 'duplicación'],
      ['anticipaciÃƒ³n', 'anticipación'],
      ['auto-repeticiÃƒ³n', 'auto-repetición'],
      ['automÃƒ¡ticamente', 'automáticamente'],
      ['Ãƒºltima', 'última'],
      ['estadÃƒ­sticas', 'estadísticas'],
      ['bÃƒ¡sicas', 'básicas'],
      ['informaciÃƒ³n', 'información'],
      ['estÃƒ¡', 'está'],
      ['vacÃƒ­os', 'vacíos'],
      ['anÃƒ¡lisis', 'análisis'],
      ['eliminarÃƒ¡n', 'eliminarán'],
      ['acciÃƒ³n', 'acción'],
      ['borrarÃƒ¡n', 'borrarán'],
      ['ActualizaciÃƒ³n', 'Actualización'],
      ['ComunicaciÃƒ³n', 'Comunicación'],
      ['InformaciÃƒ³n', 'Información'],
      ['TelÃƒ©fono', 'Teléfono'],
      ['AQUÃƒ', 'AQUÍ'],
      ['guÃƒ­a', 'guía'],
      ['NÃƒºmero', 'Número'],
      ['cerrados', 'cerrados'],
      ['recordatorios', 'recordatorios'],
      ['confirmaciÃƒ³n', 'confirmación'],
      ['enviados', 'enviados'],
      ['actualizarÃƒ¡n', 'actualizarán'],
      ['SesiÃƒ³n', 'Sesión'],
      ['iniciada', 'iniciada'],
      ['operador', 'operador'],
      ['nombre', 'nombre'],
      ['producciÃƒ³n', 'producción'],
      ['vendrÃƒ­a', 'vendría'],
      ['guardarÃƒ­a', 'guardaría'],
      ['grÃƒ¡fico', 'gráfico'],
      ['CategorÃƒ­a', 'Categoría'],
      ['Valor', 'Valor'],
      ['actualizados', 'actualizados'],
      ['creado', 'creado'],
      ['exitosamente', 'exitosamente'],
      ['cÃƒ³digo', 'código'],
      ['QR', 'QR'],
      ['PDF', 'PDF'],
      ['generado', 'generado'],
      ['perfil', 'perfil'],
      ['usuario', 'usuario'],
      ['actualizar', 'actualizar'],
      ['registrado', 'registrado'],
      ['Procesados', 'Procesados'],
      ['animales', 'animales'],
      ['pedidos', 'pedidos'],
      ['anulaciÃƒ³n', 'anulación'],
      ['motivo', 'motivo'],
      ['sincronizarÃƒ¡', 'sincronizará'],
      ['conexiÃƒ³n', 'conexión'],
      ['guardados', 'guardados'],
      ['sincronizar', 'sincronizar'],
      ['requiere', 'requiere'],
      ['cliente', 'cliente'],
      ['Mensaje', 'Mensaje'],
      ['predeterminado', 'predeterminado'],
      ['segÃƒºn', 'según'],
      ['estado', 'estado'],
      ['viaje', 'viaje'],
      ['laboratorio', 'laboratorio'],
      ['destino', 'destino'],
      ['confirme', 'confirme'],
      ['reciba', 'reciba'],
      ['directamente', 'directamente'],
      ['esperar', 'esperar'],
      ['modal', 'modal'],
      ['email', 'email'],
      ['notificaciÃƒ³n', 'notificación'],
      ['automÃƒ¡ticamente', 'automáticamente'],
      ['cerrar', 'cerrar'],
      ['agregado', 'agregado'],
      ['HÃƒ­brido', 'Híbrido'],
      ['Agregando', 'Agregando'],
      ['Agregar', 'Agregar'],
      ['Animal', 'Animal'],
      ['Editar', 'Editar'],
      ['Formulario', 'Formulario'],
      ['EdiciÃƒ³n', 'Edición'],
      ['Explique', 'Explique'],
      ['modificaciÃƒ³n', 'modificación'],
      ['ej', 'ej'],
      ['Cambio', 'Cambio'],
      ['fecha', 'fecha'],
      ['disponibilidad', 'disponibilidad'],
      ['Ajuste', 'Ajuste'],
      ['cantidad', 'cantidad'],
      ['stock', 'stock'],
      ['etc', 'etc'],
      ['Motivo', 'Motivo'],
      ['DÃƒ­as', 'Días'],
      ['Promedio', 'Promedio'],
      ['DistribuciÃƒ³n', 'Distribución'],
      ['Raza', 'Raza'],
      ['EstadÃƒ­sticas', 'Estadísticas'],
      ['Cliente', 'Cliente'],
      ['Cargando', 'Cargando'],
      ['datos', 'datos'],
      ['Filtros', 'Filtros'],
      ['AnÃƒ¡lisis', 'Análisis'],
      ['PerÃƒ­odo', 'Período'],
      ['DÃƒ­a', 'Día'],
      ['Semana', 'Semana'],
      ['Mes', 'Mes'],
      ['Pedidos', 'Pedidos'],
      ['Tiempo', 'Tiempo'],
      ['Procesamiento', 'Procesamiento'],
      ['dÃƒ­as', 'días'],
      ['GestiÃƒ³n', 'Gestión'],
      ['Clientes', 'Clientes'],
      ['RazÃƒ³n', 'Razón'],
      ['Social', 'Social'],
      ['Nombre', 'Nombre'],
      ['FantasÃƒ­a', 'Fantasía'],
      ['DirecciÃƒ³n', 'Dirección'],
      ['CÃƒ³digo', 'Código'],
      ['Postal', 'Postal'],
      ['Juan', 'Juan'],
      ['PÃƒ©rez', 'Pérez'],
      ['Contacto', 'Contacto'],
      ['ContraseÃƒ±a', 'Contraseña'],
      ['UbicaciÃƒ³n', 'Ubicación'],
      ['ciudad', 'ciudad'],
      ['provincia', 'provincia'],
      ['eliminaciÃƒ³n', 'eliminación'],
      ['Ingrese', 'Ingrese'],
      ['eliminado', 'eliminado'],
      ['Quejas', 'Quejas'],
      ['SatisfacciÃƒ³n', 'Satisfacción'],
      ['quejas', 'quejas'],
      ['Cerrados', 'Cerrados'],
      ['AutomÃƒ¡ticamente', 'Automáticamente'],
      ['satisfacciÃƒ³n', 'satisfacción'],
      ['GrÃƒ¡ficos', 'Gráficos'],
      ['Personalizados', 'Personalizados'],
      ['Generar', 'Generar'],
      ['Panel', 'Panel'],
      ['ConfiguraciÃƒ³n', 'Configuración'],
      ['LÃƒ­neas', 'Líneas'],
      ['Ãƒrea', 'Área'],
      ['MÃƒ¡ximo', 'Máximo'],
      ['MÃƒ­nimo', 'Mínimo'],
      ['Visual', 'Visual'],
      ['referencia', 'referencia'],
      ['LÃƒ­nea', 'Línea'],
      ['principal', 'principal'],
      ['bajo', 'bajo'],
      ['lÃƒ­nea', 'línea'],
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

console.log('🔧 Corrigiendo TODOS los símbolos raros en dashboards...\n');

files.forEach(file => {
  if (fs.existsSync(file)) {
    fixSymbolsInFile(file);
  } else {
    console.log(`⚠️ Archivo no encontrado: ${file}`);
  }
});

console.log('\n✅ Proceso completado!');
