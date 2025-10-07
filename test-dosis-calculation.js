// Script para probar la corrección del cálculo de dosis
console.log('=== PRUEBA DE CÁLCULO DE DOSIS CORREGIDO ===\n');

// Simular pedidos de un cliente
const pedidosCliente = [
  {
    id: 'pedido1',
    clienteId: 'granja2',
    estado: 'registrado',
    cantidad: 10,
    items: [{ cantidad: 5 }, { cantidad: 5 }]
  },
  {
    id: 'pedido2', 
    clienteId: 'granja2',
    estado: 'en_proceso',
    cantidad: 15,
    items: [{ cantidad: 10 }, { cantidad: 5 }]
  },
  {
    id: 'pedido3',
    clienteId: 'granja2', 
    estado: 'entregado',
    cantidad: 20,
    items: [{ cantidad: 15 }, { cantidad: 5 }]
  },
  {
    id: 'pedido4',
    clienteId: 'granja2',
    estado: 'recibido', // Este pedido ya fue confirmado por el cliente
    cantidad: 25,
    items: [{ cantidad: 20 }, { cantidad: 5 }]
  },
  {
    id: 'pedido5',
    clienteId: 'granja2',
    estado: 'recibido', // Este pedido también ya fue confirmado
    cantidad: 30,
    items: [{ cantidad: 25 }, { cantidad: 5 }]
  }
];

console.log('📦 PEDIDOS DEL CLIENTE:');
pedidosCliente.forEach((pedido, index) => {
  const totalDosis = pedido.items ? 
    pedido.items.reduce((sum, item) => sum + parseInt(item.cantidad), 0) : 
    parseInt(pedido.cantidad);
  console.log(`${index + 1}. Pedido ${pedido.id}: ${totalDosis} dosis - Estado: ${pedido.estado}`);
});

// Función ANTIGUA (incorrecta)
function getEstadisticasClienteAntigua(clienteId) {
  const pedidosCliente = pedidosCliente.filter(p => p.clienteId === clienteId);
  const totalPedidos = pedidosCliente.length;
  
  // ❌ PROBLEMA: Contaba TODAS las dosis, incluso las ya recibidas
  const totalDosis = pedidosCliente.reduce((sum, p) => {
    if (p.items && p.items.length > 0) {
      return sum + p.items.reduce((itemSum, item) => itemSum + (parseInt(item.cantidad) || 0), 0);
    }
    return sum + (parseInt(p.cantidad) || 0);
  }, 0);
  
  return { totalPedidos, totalDosis };
}

// Función NUEVA (corregida)
function getEstadisticasClienteNueva(clienteId) {
  const pedidosCliente = pedidosCliente.filter(p => p.clienteId === clienteId);
  const totalPedidos = pedidosCliente.length;
  
  // ✅ SOLUCIÓN: Solo contar dosis de pedidos NO recibidos
  const pedidosNoRecibidos = pedidosCliente.filter(p => p.estado !== 'recibido');
  const totalDosis = pedidosNoRecibidos.reduce((sum, p) => {
    if (p.items && p.items.length > 0) {
      return sum + p.items.reduce((itemSum, item) => itemSum + (parseInt(item.cantidad) || 0), 0);
    }
    return sum + (parseInt(p.cantidad) || 0);
  }, 0);
  
  return { totalPedidos, totalDosis };
}

console.log('\n📊 RESULTADOS:');

// Simular con los datos de prueba
const clienteId = 'granja2';
const pedidosFiltrados = pedidosCliente.filter(p => p.clienteId === clienteId);

// Cálculo ANTIGUO (incorrecto)
const totalDosisAntigua = pedidosFiltrados.reduce((sum, p) => {
  if (p.items && p.items.length > 0) {
    return sum + p.items.reduce((itemSum, item) => itemSum + (parseInt(item.cantidad) || 0), 0);
  }
  return sum + (parseInt(p.cantidad) || 0);
}, 0);

// Cálculo NUEVO (correcto)
const pedidosNoRecibidos = pedidosFiltrados.filter(p => p.estado !== 'recibido');
const totalDosisNueva = pedidosNoRecibidos.reduce((sum, p) => {
  if (p.items && p.items.length > 0) {
    return sum + p.items.reduce((itemSum, item) => itemSum + (parseInt(item.cantidad) || 0), 0);
  }
  return sum + (parseInt(p.cantidad) || 0);
}, 0);

console.log(`❌ ANTES (incorrecto): ${totalDosisAntigua} dosis`);
console.log(`✅ DESPUÉS (correcto): ${totalDosisNueva} dosis`);
console.log(`📉 Diferencia: ${totalDosisAntigua - totalDosisNueva} dosis menos`);

console.log('\n🔍 ANÁLISIS:');
console.log(`- Total pedidos: ${pedidosFiltrados.length}`);
console.log(`- Pedidos recibidos: ${pedidosFiltrados.filter(p => p.estado === 'recibido').length}`);
console.log(`- Pedidos pendientes: ${pedidosNoRecibidos.length}`);

const pedidosRecibidos = pedidosFiltrados.filter(p => p.estado === 'recibido');
const dosisRecibidas = pedidosRecibidos.reduce((sum, p) => {
  if (p.items && p.items.length > 0) {
    return sum + p.items.reduce((itemSum, item) => itemSum + (parseInt(item.cantidad) || 0), 0);
  }
  return sum + (parseInt(p.cantidad) || 0);
}, 0);

console.log(`- Dosis ya recibidas: ${dosisRecibidas}`);
console.log(`- Dosis pendientes: ${totalDosisNueva}`);

console.log('\n✅ VERIFICACIÓN:');
console.log(`Dosis recibidas + Dosis pendientes = ${dosisRecibidas + totalDosisNueva}`);
console.log(`Total dosis (todas): ${totalDosisAntigua}`);
console.log(`¿Coinciden? ${(dosisRecibidas + totalDosisNueva) === totalDosisAntigua ? '✅ SÍ' : '❌ NO'}`);

console.log('\n🎯 RESULTADO ESPERADO:');
console.log('El dashboard comercial ahora debería mostrar solo las dosis pendientes,');
console.log('no las dosis de pedidos que ya fueron confirmados por el cliente.');
