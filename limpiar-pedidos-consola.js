/**
 * Script para limpiar pedidos huérfanos
 * 
 * INSTRUCCIONES:
 * 1. Abre la aplicación en el navegador
 * 2. Inicia sesión como admin o laboratorio
 * 3. Abre la consola del navegador (F12)
 * 4. Copia y pega todo este código
 * 5. Presiona Enter
 * 
 * El script eliminará automáticamente todos los pedidos de usuarios
 * que ya no existen en el sistema (como "cliente" y "granja2")
 */

(async function limpiarPedidosHuerfanos() {
    console.log('🧹 Iniciando limpieza de pedidos huérfanos...\n');

    try {
        // Importar Firebase
        const { getFirestore, collection, getDocs, doc, deleteDoc } = window.firebase.firestore;
        const db = getFirestore();

        // Obtener todos los usuarios
        console.log('📥 Cargando usuarios...');
        const usuariosSnapshot = await getDocs(collection(db, 'users'));
        const usuariosActivos = new Set();

        usuariosSnapshot.forEach(doc => {
            const usuario = doc.data();
            if (!usuario.eliminado) {
                usuariosActivos.add(doc.id);
            }
        });

        console.log(`✅ Usuarios activos: ${usuariosActivos.size}\n`);

        // Obtener todos los pedidos
        console.log('📥 Cargando pedidos...');
        const pedidosSnapshot = await getDocs(collection(db, 'pedidos'));
        console.log(`📦 Total de pedidos: ${pedidosSnapshot.size}\n`);

        let eliminados = 0;
        const usuariosHuerfanos = new Map();

        // Revisar cada pedido
        for (const pedidoDoc of pedidosSnapshot.docs) {
            const pedido = pedidoDoc.data();
            const clienteId = pedido.clienteId;

            // Si el cliente no existe o está eliminado
            if (clienteId && !usuariosActivos.has(clienteId)) {
                if (!usuariosHuerfanos.has(clienteId)) {
                    usuariosHuerfanos.set(clienteId, []);
                }
                usuariosHuerfanos.get(clienteId).push(pedido.numeroPedido || pedidoDoc.id);

                console.log(`❌ Eliminando pedido huérfano:`);
                console.log(`   - Número: ${pedido.numeroPedido || 'N/A'}`);
                console.log(`   - Cliente ID: ${clienteId}`);
                console.log(`   - Estado: ${pedido.estado || 'N/A'}`);

                // Eliminar el pedido
                await deleteDoc(doc(db, 'pedidos', pedidoDoc.id));
                eliminados++;
                console.log(`   ✅ Eliminado\n`);
            }
        }

        console.log('\n📊 ===== RESUMEN =====');
        console.log(`✅ Pedidos eliminados: ${eliminados}`);
        console.log(`👻 Usuarios huérfanos detectados: ${usuariosHuerfanos.size}\n`);

        if (usuariosHuerfanos.size > 0) {
            console.log('Detalle de usuarios eliminados:');
            usuariosHuerfanos.forEach((pedidos, userId) => {
                console.log(`\n  👤 ${userId}:`);
                console.log(`     - Pedidos eliminados: ${pedidos.length}`);
                console.log(`     - Números: ${pedidos.join(', ')}`);
            });
        }

        console.log('\n✅ Limpieza completada exitosamente');
        console.log('🔄 Recarga la página para ver los cambios (F5)');

    } catch (error) {
        console.error('❌ Error durante la limpieza:', error);
        console.error('Detalles:', error.message);
    }
})();
