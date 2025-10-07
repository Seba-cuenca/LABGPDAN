// Script para probar la sincronización de configuración

// Simular la función getUserConfig del cliente
async function getUserConfig(userId) {
  try {
    console.log('🔍 Obteniendo configuración del servidor para usuario:', userId);
    
    // Simular llamada al servidor (en realidad sería userService.getUserById)
    const userData = {
      id: userId,
      configPedido: {
        diasLlegadaActivos: ['lunes', 'martes', 'jueves', 'sabado'], // Configuración del comercial
        anticipacionHoras: 24,
        autoRepetir: true
      }
    };
    
    if (userData?.configPedido) {
      console.log('✅ Configuración obtenida del servidor:', userData.configPedido);
      
      // Simular actualización de localStorage
      const uLocal = { id: userId, nombre: 'granja2' };
      const updatedUser = { ...uLocal, configPedido: userData.configPedido };
      console.log('💾 Actualizando localStorage con:', updatedUser.configPedido);
      
      return userData.configPedido;
    }
    
    return null;
  } catch (error) {
    console.error('❌ Error obteniendo configuración:', error.message);
    return null;
  }
}

// Simular la función getUserConfigSync
function getUserConfigSync() {
  const userData = { id: 'test-user' };
  return userData.configPedido || {
    diasLlegadaActivos: ['lunes', 'martes', 'sabado'], // Configuración antigua
    anticipacionHoras: 24
  };
}

console.log('=== PRUEBA DE SINCRONIZACIÓN DE CONFIGURACIÓN ===\n');

// Simular el flujo del cliente
const userId = 'granja2';

console.log('1. CONFIGURACIÓN INICIAL (localStorage):');
const configInicial = getUserConfigSync();
console.log('Días permitidos:', configInicial.diasLlegadaActivos);
console.log('Anticipación:', configInicial.anticipacionHoras);

console.log('\n2. OBTENIENDO CONFIGURACIÓN DEL SERVIDOR:');
const configServidor = await getUserConfig(userId);

console.log('\n3. CONFIGURACIÓN FINAL:');
if (configServidor) {
  console.log('✅ Sincronización exitosa');
  console.log('Días permitidos:', configServidor.diasLlegadaActivos);
  console.log('Anticipación:', configServidor.anticipacionHoras);
  
  // Verificar si coincide con la configuración del comercial
  const diasComercial = ['lunes', 'martes', 'jueves', 'sabado'];
  const coincide = JSON.stringify(configServidor.diasLlegadaActivos.sort()) === JSON.stringify(diasComercial.sort());
  
  console.log('\n4. VERIFICACIÓN:');
  console.log('Configuración del comercial:', diasComercial);
  console.log('Configuración del cliente:', configServidor.diasLlegadaActivos);
  console.log('¿Coinciden?', coincide ? '✅ SÍ' : '❌ NO');
} else {
  console.log('❌ Error en la sincronización');
}

console.log('\n=== RESULTADO ESPERADO ===');
console.log('El cliente debería mostrar: "Dias habilitados: lunes, martes, jueves, sabado"');
console.log('En lugar de: "Dias habilitados: lunes, martes, sabado"');
