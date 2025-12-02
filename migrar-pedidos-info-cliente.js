/**
 * Script para migrar pedidos existentes y agregar información completa del cliente
 * 
 * INSTRUCCIONES:
 * 1. Abre la aplicación en el navegador
 * 2. Inicia sesión como admin o laboratorio
 * 3. Abre la consola del navegador (F12)
 * 4. Copia y pega todo este código
 * 5. Presiona Enter
 * 
 * Este script actualizará todos los pedidos existentes agregando la información
 * completa del cliente (provincia, ciudad, etc.) desde los datos del usuario.
 */

(async function migrarPedidosConInfoCliente() {
    console.log('🔄 Iniciando migración de pedidos con información de cliente...\\n');

    try {
        // Importar Firebase
        const { getFirestore, collection, getDocs, doc, updateDoc, getDoc } = window.firebase.firestore;
        const db = getFirestore();

        // Obtener todos los usuarios
        console.log('📥 Cargando usuarios...');
        const usuariosSnapshot = await getDocs(collection(db, 'users'));
        const usuarios = new Map();

        usuariosSnapshot.forEach(docSnap => {
            const usuario = { id: docSnap.id, ...docSnap.data() };
            usuarios.set(docSnap.id, usuario);
        });

        console.log(`✅ ${usuarios.size} usuarios cargados\\n`);

        // Obtener todos los pedidos
        console.log('📥 Cargando pedidos...');
        const pedidosSnapshot = await getDocs(collection(db, 'pedidos'));
        console.log(`📦 Total de pedidos: ${pedidosSnapshot.size}\\n`);

        let actualizados = 0;
        let sinCambios = 0;
        let errores = 0;
        let sinCliente = 0;

        // Procesar cada pedido
        for (const pedidoDoc of pedidosSnapshot.docs) {
            const pedido = pedidoDoc.data();
            const pedidoId = pedidoDoc.id;

            try {
                // Verificar si el pedido ya tiene provincia
                if (pedido.clienteInfo?.provincia && pedido.clienteInfo.provincia !== 'N/A') {
                    console.log(`⏭️  Pedido ${pedido.numeroPedido} ya tiene provincia: ${pedido.clienteInfo.provincia}`);
                    sinCambios++;
                    continue;
                }

                // Obtener el cliente del pedido
                const clienteId = pedido.clienteId;
                if (!clienteId) {
                    console.warn(`⚠️  Pedido ${pedido.numeroPedido} no tiene clienteId`);
                    sinCliente++;
                    continue;
                }

                const cliente = usuarios.get(clienteId);
                if (!cliente) {
                    console.warn(`⚠️  Cliente ${clienteId} no encontrado para pedido ${pedido.numeroPedido}`);
                    sinCliente++;
                    continue;
                }

                // Construir clienteInfo completo
                const clienteInfoActualizado = {
                    ...pedido.clienteInfo,
                    empresa: cliente.empresa || cliente.razonSocial || cliente.nombreFantasia || cliente.username,
                    contacto: cliente.username,
                    provincia: cliente.provincia || 'N/A',
                    ciudad: cliente.ciudad || 'N/A',
                    direccion: cliente.direccion || '',
                    email: cliente.email || '',
                    telefono: cliente.telefono || '',
                    cuit: cliente.cuit || '',
                    username: cliente.username
                };

                // Actualizar el pedido
                await updateDoc(doc(db, 'pedidos', pedidoId), {
                    clienteInfo: clienteInfoActualizado
                });

                console.log(`✅ Actualizado pedido ${pedido.numeroPedido}:`);
                console.log(`   Cliente: ${clienteInfoActualizado.empresa}`);
                console.log(`   Provincia: ${clienteInfoActualizado.provincia}`);
                console.log(`   Ciudad: ${clienteInfoActualizado.ciudad}\\n`);

                actualizados++;

            } catch (error) {
                console.error(`❌ Error actualizando pedido ${pedido.numeroPedido}:`, error);
                errores++;
            }
        }

        console.log('\\n📊 ===== RESUMEN DE MIGRACIÓN =====');
        console.log(`✅ Pedidos actualizados: ${actualizados}`);
        console.log(`⏭️  Pedidos sin cambios: ${sinCambios}`);
        console.log(`⚠️  Pedidos sin cliente: ${sinCliente}`);
        console.log(`❌ Errores: ${errores}`);
        console.log(`\\n✅ Migración completada exitosamente`);
        console.log('🔄 Recarga la página para ver los cambios (F5)');

    } catch (error) {
        console.error('❌ Error durante la migración:', error);
        console.error('Detalles:', error.message);
    }
})();
