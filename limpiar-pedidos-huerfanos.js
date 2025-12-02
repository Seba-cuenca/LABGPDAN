const admin = require('firebase-admin');
const serviceAccount = require('./gpdan-firebase-key.json');

// Inicializar Firebase Admin
if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
}

const db = admin.firestore();

async function limpiarPedidosHuerfanos() {
    try {
        console.log('🔍 Buscando pedidos de usuarios eliminados...\n');

        // Obtener todos los usuarios activos
        const usuariosSnapshot = await db.collection('users').get();
        const usuariosActivos = new Set();

        usuariosSnapshot.forEach(doc => {
            usuariosActivos.add(doc.id);
        });

        console.log(`✅ Usuarios activos en el sistema: ${usuariosActivos.size}`);

        // Obtener todos los pedidos
        const pedidosSnapshot = await db.collection('pedidos').get();
        console.log(`📦 Total de pedidos en el sistema: ${pedidosSnapshot.size}\n`);

        let pedidosEliminados = 0;
        const usuariosHuerfanos = new Set();

        // Revisar cada pedido
        for (const doc of pedidosSnapshot.docs) {
            const pedido = doc.data();
            const clienteId = pedido.clienteId;

            // Si el cliente del pedido no existe en usuarios activos
            if (clienteId && !usuariosActivos.has(clienteId)) {
                usuariosHuerfanos.add(clienteId);

                console.log(`❌ Eliminando pedido huérfano:`);
                console.log(`   - ID Pedido: ${doc.id}`);
                console.log(`   - Número: ${pedido.numeroPedido || 'N/A'}`);
                console.log(`   - Cliente ID: ${clienteId}`);
                console.log(`   - Estado: ${pedido.estado || 'N/A'}`);

                // Eliminar el pedido
                await db.collection('pedidos').doc(doc.id).delete();
                pedidosEliminados++;
                console.log(`   ✅ Eliminado\n`);
            }
        }

        console.log('\n📊 RESUMEN:');
        console.log(`   - Pedidos eliminados: ${pedidosEliminados}`);
        console.log(`   - Usuarios huérfanos detectados: ${usuariosHuerfanos.size}`);

        if (usuariosHuerfanos.size > 0) {
            console.log('\n👻 Usuarios sin cuenta que tenían pedidos:');
            usuariosHuerfanos.forEach(id => {
                console.log(`   - ${id}`);
            });
        }

        console.log('\n✅ Limpieza completada exitosamente');

    } catch (error) {
        console.error('❌ Error durante la limpieza:', error);
    } finally {
        process.exit(0);
    }
}

// Ejecutar
limpiarPedidosHuerfanos();
