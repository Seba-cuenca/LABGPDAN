/**
 * Script para sincronizar fechas de llegada de pedidos existentes
 * con la configuración actual de anticipación de cada cliente
 */

const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json');

// Inicializar Firebase Admin
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

// Función para obtener el día de la semana en español
function getDayKey(fecha) {
  const dias = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
  return dias[fecha.getDay()];
}

// Función para calcular la fecha de llegada correcta
function calcularFechaLlegadaCorrecta(fechaPedido, configCliente) {
  const fechaPedidoObj = fechaPedido.toDate ? fechaPedido.toDate() : new Date(fechaPedido);
  
  // Obtener anticipación configurada (por defecto 24 horas)
  let horasAnticipacion = configCliente?.anticipacionHoras || 24;
  
  // Calcular fecha mínima de llegada
  const fechaMinimaLlegada = new Date(fechaPedidoObj.getTime() + (horasAnticipacion * 60 * 60 * 1000));
  
  // Buscar el próximo día permitido
  const diasPermitidos = configCliente?.diasLlegadaActivos || ['miercoles', 'domingo'];
  let fechaLlegada = new Date(fechaMinimaLlegada);
  
  // Buscar el próximo día permitido (máximo 14 días adelante)
  let intentos = 0;
  while (intentos < 14) {
    const diaKey = getDayKey(fechaLlegada);
    
    if (diasPermitidos.includes(diaKey)) {
      // Verificar si cumple con la anticipación específica del día
      if (configCliente?.anticipacionPorDia && configCliente.anticipacionPorDia[diaKey]) {
        const horasEspecificas = configCliente.anticipacionPorDia[diaKey];
        const fechaMinimaEspecifica = new Date(fechaPedidoObj.getTime() + (horasEspecificas * 60 * 60 * 1000));
        
        if (fechaLlegada >= fechaMinimaEspecifica) {
          return fechaLlegada.toISOString().split('T')[0]; // Formato YYYY-MM-DD
        }
      } else {
        return fechaLlegada.toISOString().split('T')[0];
      }
    }
    
    // Avanzar un día
    fechaLlegada.setDate(fechaLlegada.getDate() + 1);
    intentos++;
  }
  
  // Si no encuentra día permitido, usar la fecha mínima + 1 día
  fechaMinimaLlegada.setDate(fechaMinimaLlegada.getDate() + 1);
  return fechaMinimaLlegada.toISOString().split('T')[0];
}

async function sincronizarFechasPedidos() {
  console.log('🔄 Iniciando sincronización de fechas de pedidos...\n');
  
  try {
    // 1. Obtener todos los usuarios (clientes)
    console.log('📋 Obteniendo usuarios...');
    const usersSnapshot = await db.collection('users').where('role', '==', 'cliente').get();
    const usuarios = {};
    
    usersSnapshot.forEach(doc => {
      usuarios[doc.id] = {
        id: doc.id,
        username: doc.data().username,
        configPedido: doc.data().configPedido || {}
      };
    });
    
    console.log(`✅ ${Object.keys(usuarios).length} clientes encontrados\n`);
    
    // 2. Obtener todos los pedidos
    console.log('📋 Obteniendo pedidos...');
    const pedidosSnapshot = await db.collection('pedidos').get();
    
    console.log(`✅ ${pedidosSnapshot.size} pedidos encontrados\n`);
    
    let actualizados = 0;
    let sinCambios = 0;
    let errores = 0;
    
    // 3. Procesar cada pedido
    for (const pedidoDoc of pedidosSnapshot.docs) {
      const pedido = pedidoDoc.data();
      const pedidoId = pedidoDoc.id;
      
      try {
        // Obtener cliente del pedido
        const clienteId = pedido.clienteId;
        const cliente = usuarios[clienteId];
        
        if (!cliente) {
          console.log(`⚠️  Pedido ${pedido.numeroPedido}: Cliente no encontrado (${clienteId})`);
          errores++;
          continue;
        }
        
        // Verificar que tenga fechaPedido
        if (!pedido.fechaPedido) {
          console.log(`⚠️  Pedido ${pedido.numeroPedido}: Sin fechaPedido`);
          errores++;
          continue;
        }
        
        // Calcular fecha de llegada correcta
        const fechaLlegadaCorrecta = calcularFechaLlegadaCorrecta(pedido.fechaPedido, cliente.configPedido);
        const fechaLlegadaActual = pedido.fechaLlegadaDeseada;
        
        // Comparar fechas
        if (fechaLlegadaActual === fechaLlegadaCorrecta) {
          console.log(`✓ Pedido ${pedido.numeroPedido} (${cliente.username}): Ya tiene fecha correcta (${fechaLlegadaCorrecta})`);
          sinCambios++;
        } else {
          // Actualizar pedido
          await db.collection('pedidos').doc(pedidoId).update({
            fechaLlegadaDeseada: fechaLlegadaCorrecta,
            fechaLlegadaDeseadaOriginal: fechaLlegadaActual, // Guardar la original por si acaso
            fechaSincronizada: new Date(),
            sincronizadoPor: 'script-automatico'
          });
          
          console.log(`✅ Pedido ${pedido.numeroPedido} (${cliente.username}): ${fechaLlegadaActual} → ${fechaLlegadaCorrecta}`);
          actualizados++;
        }
        
      } catch (error) {
        console.error(`❌ Error procesando pedido ${pedido.numeroPedido}:`, error.message);
        errores++;
      }
    }
    
    // 4. Resumen
    console.log('\n' + '='.repeat(60));
    console.log('📊 RESUMEN DE SINCRONIZACIÓN');
    console.log('='.repeat(60));
    console.log(`✅ Pedidos actualizados: ${actualizados}`);
    console.log(`✓  Pedidos sin cambios: ${sinCambios}`);
    console.log(`❌ Errores: ${errores}`);
    console.log(`📋 Total procesados: ${pedidosSnapshot.size}`);
    console.log('='.repeat(60));
    
  } catch (error) {
    console.error('❌ Error general:', error);
  } finally {
    process.exit(0);
  }
}

// Ejecutar
sincronizarFechasPedidos();
