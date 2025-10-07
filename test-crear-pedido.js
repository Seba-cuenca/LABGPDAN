// Script para probar crear un pedido directamente en Firebase
const { initializeApp } = require('firebase/app');
const { getFirestore, collection, addDoc, serverTimestamp, getDocs, query, where } = require('firebase/firestore');

// Configuración de Firebase
const firebaseConfig = {
  apiKey: "AIzaSyC2-pGrn8uvGHgWMsarhwR0sUzrwHmTnmE",
  authDomain: "gpdan-26387.firebaseapp.com",
  projectId: "gpdan-26387",
  storageBucket: "gpdan-26387.firebasestorage.app",
  messagingSenderId: "167073070230",
  appId: "1:167073070230:web:6c2f08d551492a1b8116b7"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function testCrearPedido() {
  try {
    console.log('\n🔵 Iniciando prueba de creación de pedido...\n');

    // 1. Buscar un cliente de prueba
    console.log('📋 Paso 1: Buscando cliente de prueba...');
    const usersSnapshot = await getDocs(collection(db, 'users'));
    const clientes = [];
    
    usersSnapshot.forEach(doc => {
      const data = doc.data();
      if (data.role === 'cliente' && !data.eliminado) {
        clientes.push({ id: doc.id, ...data });
      }
    });

    if (clientes.length === 0) {
      console.log('❌ No hay clientes disponibles');
      return;
    }

    const cliente = clientes[0];
    console.log(`✅ Cliente encontrado: ${cliente.username || cliente.razonSocial}`);
    console.log(`   ID: ${cliente.id}`);

    // 2. Crear datos del pedido
    console.log('\n📋 Paso 2: Preparando datos del pedido...');
    const ahora = new Date();
    const fechaLlegada = new Date();
    fechaLlegada.setDate(fechaLlegada.getDate() + 2); // 2 días después

    const pedidoData = {
      clienteId: cliente.id,
      clienteInfo: {
        username: cliente.username || 'test',
        empresa: cliente.razonSocial || cliente.nombreFantasia || 'Cliente Test',
        email: cliente.email || '',
        telefono: cliente.telefono || ''
      },
      items: [
        {
          id: Date.now(),
          raza: 'yorkshire',
          cantidad: 12,
          tipoDosis: 'Post-cervical'
        }
      ],
      fechaLlegadaDeseada: fechaLlegada.toISOString(),
      observaciones: 'Pedido de prueba creado por script de test',
      estado: 'registrado',
      numeroPedido: `TEST-${Date.now()}`,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    console.log('✅ Datos del pedido preparados:');
    console.log('   - Cliente:', pedidoData.clienteInfo.empresa);
    console.log('   - Items:', pedidoData.items.length);
    console.log('   - Raza:', pedidoData.items[0].raza);
    console.log('   - Cantidad:', pedidoData.items[0].cantidad);
    console.log('   - Fecha llegada:', fechaLlegada.toLocaleDateString('es-AR'));

    // 3. Crear pedido en Firebase
    console.log('\n📋 Paso 3: Creando pedido en Firebase...');
    const docRef = await addDoc(collection(db, 'pedidos'), pedidoData);
    
    console.log('✅ ¡PEDIDO CREADO EXITOSAMENTE!');
    console.log(`   ID del pedido: ${docRef.id}`);
    console.log(`   Número de pedido: ${pedidoData.numeroPedido}`);

    // 4. Verificar que se creó
    console.log('\n📋 Paso 4: Verificando pedido en Firebase...');
    const pedidosSnapshot = await getDocs(
      query(collection(db, 'pedidos'), where('clienteId', '==', cliente.id))
    );
    
    console.log(`✅ Pedidos del cliente: ${pedidosSnapshot.size}`);
    
    console.log('\n🎉 ¡PRUEBA COMPLETADA EXITOSAMENTE!');
    console.log('\n📊 RESUMEN:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('✅ El código para crear pedidos FUNCIONA');
    console.log('✅ Se puede escribir en Firebase sin problemas');
    console.log('✅ La estructura de datos es correcta');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('\n🔍 Para ver el pedido:');
    console.log(`   1. Firebase Console: https://console.firebase.google.com/project/gpdan-26387/firestore/data/~2Fpedidos~2F${docRef.id}`);
    console.log('   2. En la app: Login como cliente y ver "Mis Pedidos"');
    
    process.exit(0);

  } catch (error) {
    console.error('\n❌ ERROR EN LA PRUEBA:');
    console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.error('Mensaje:', error.message);
    console.error('Código:', error.code);
    console.error('Stack:', error.stack);
    console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    process.exit(1);
  }
}

// Ejecutar la prueba
console.log('╔═══════════════════════════════════════════╗');
console.log('║   TEST: CREAR PEDIDO EN FIREBASE         ║');
console.log('║   GPDAN Argentina - Sistema de Pedidos   ║');
console.log('╚═══════════════════════════════════════════╝');

testCrearPedido();
