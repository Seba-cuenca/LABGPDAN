// Script para crear usuario comercial en Firebase

const admin = require('firebase-admin');

// Configuración de Firebase Admin (usar las credenciales de tu proyecto)
const serviceAccount = {
  // Aquí deberías poner las credenciales de tu proyecto Firebase
  // Por seguridad, no las incluyo en el código
};

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://tu-proyecto.firebaseio.com"
});

const db = admin.firestore();

async function crearUsuarioComercial() {
  try {
    console.log('🔧 Creando usuario comercial...');
    
    const usuarioComercial = {
      username: 'comercial',
      password: 'comercial123', // Cambiar por una contraseña segura
      email: 'comercial@gpdan.com',
      role: 'comercial',
      nombre: 'Usuario Comercial',
      apellido: 'GPDAN',
      telefono: '+54 9 11 1234-5678',
      activo: true,
      fechaCreacion: admin.firestore.FieldValue.serverTimestamp(),
      permisos: {
        verClientes: true,
        crearClientes: true,
        editarClientes: true,
        verPedidos: true,
        gestionarPedidos: false,
        verReportes: true,
        exportarDatos: true
      }
    };
    
    // Crear el usuario en Firestore
    const docRef = await db.collection('users').add(usuarioComercial);
    
    console.log('✅ Usuario comercial creado exitosamente');
    console.log('📋 Datos del usuario:');
    console.log(`   - ID: ${docRef.id}`);
    console.log(`   - Username: ${usuarioComercial.username}`);
    console.log(`   - Password: ${usuarioComercial.password}`);
    console.log(`   - Email: ${usuarioComercial.email}`);
    console.log(`   - Role: ${usuarioComercial.role}`);
    
    console.log('\n🔐 CREDENCIALES DE ACCESO:');
    console.log(`   Usuario: ${usuarioComercial.username}`);
    console.log(`   Contraseña: ${usuarioComercial.password}`);
    
    console.log('\n📱 FUNCIONALIDADES DEL USUARIO COMERCIAL:');
    console.log('   • Ver y gestionar clientes');
    console.log('   • Crear nuevos clientes');
    console.log('   • Ver pedidos de todos los clientes');
    console.log('   • Generar reportes comerciales');
    console.log('   • Exportar datos');
    
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Error creando usuario comercial:', error);
    process.exit(1);
  }
}

// Ejecutar solo si se llama directamente
if (require.main === module) {
  crearUsuarioComercial();
}

module.exports = { crearUsuarioComercial };