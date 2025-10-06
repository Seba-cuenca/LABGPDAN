// Script para verificar y crear usuarios del sistema en Firebase
// Ejecutar en Firebase Console o agregar temporalmente en Login.js

const crearUsuariosSistema = async () => {
  const db = firebase.firestore();
  const usersRef = db.collection('users');
  
  console.log('🔍 Verificando usuarios del sistema...');
  
  // Usuarios del sistema
  const usuariosSistema = [
    {
      username: 'admin',
      password: 'admin123',
      role: 'admin',
      nombre: 'Administrador',
      email: 'admin@gpdan.com.ar',
      activo: true
    },
    {
      username: 'laboratorio',
      password: 'lab123',
      role: 'laboratorio',
      nombre: 'Laboratorio Principal',
      email: 'lab@gpdan.com.ar',
      activo: true
    },
    {
      username: 'comercial',
      password: 'comercial123',
      role: 'comercial',
      nombre: 'Comercial Principal',
      email: 'comercial@gpdan.com.ar',
      activo: true
    },
    {
      username: 'porkal',
      password: 'gpdan2025',
      role: 'cliente',
      razonSocial: 'EL PORKAL',
      nombreFantasia: 'EL PORKAL',
      cuit: '123213143',
      email: 'clienteopera@gmailcom',
      telefono: '01151759683',
      direccion: 'GENERAL VILLEGAS',
      ciudad: 'CORDOBA',
      provincia: 'CORDOBA',
      contactoNombre: 'juan',
      contactoTelefono: '235252',
      activo: true,
      diasPedido: ['martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'],
      diasLlegada: ['martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'],
      configPedido: {
        autoRepetir: false,
        frecuencia: 'semanal',
        produceTodosLosDias: true,
        anticipacionHoras: 24,
        diasLlegadaActivos: ['martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'],
        razasPermitidas: ['yorkshire', 'duroc', 'landrace'],
        limites: {
          lunes: { hasta: '23:00', cortes: [{ llegada: 'martes', hasta: '12:00' }] },
          martes: { hasta: '12:00', cortes: [{ llegada: 'miercoles', hasta: '12:00' }] },
          miercoles: { hasta: '23:00', cortes: [{ llegada: 'jueves', hasta: '23:00' }] },
          jueves: { hasta: '23:00', cortes: [{ llegada: 'viernes', hasta: '23:00' }] },
          viernes: { hasta: '20:00', cortes: [{ llegada: 'sabado', hasta: '20:00' }] },
          sabado: { hasta: '00:00', cortes: [] },
          domingo: { hasta: '23:00', cortes: [{ llegada: 'lunes', hasta: '23:00' }] }
        }
      }
    }
  ];
  
  for (const usuario of usuariosSistema) {
    try {
      // Verificar si existe
      const snapshot = await usersRef.where('username', '==', usuario.username).get();
      
      if (snapshot.empty) {
        // Crear usuario
        await usersRef.add({
          ...usuario,
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        console.log(`✅ Usuario creado: ${usuario.username} / ${usuario.password}`);
      } else {
        // Actualizar usuario existente
        const doc = snapshot.docs[0];
        await doc.ref.update({
          ...usuario,
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        console.log(`🔄 Usuario actualizado: ${usuario.username} / ${usuario.password}`);
      }
    } catch (error) {
      console.error(`❌ Error con usuario ${usuario.username}:`, error);
    }
  }
  
  console.log('\n📋 CREDENCIALES DEL SISTEMA:');
  console.log('═══════════════════════════════════════');
  console.log('Admin:     admin / admin123');
  console.log('Lab:       laboratorio / lab123');
  console.log('Comercial: comercial / comercial123');
  console.log('Cliente:   porkal / gpdan2025');
  console.log('═══════════════════════════════════════');
};

// Ejecutar
crearUsuariosSistema().then(() => {
  console.log('\n✅ Proceso completado');
}).catch((error) => {
  console.error('\n❌ Error:', error);
});
