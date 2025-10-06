// Script para arreglar configuración del usuario porkal
// Ejecutar desde Firebase Console o como función temporal

const fixPorkalUser = async () => {
  const db = firebase.firestore();
  
  try {
    // Buscar usuario porkal
    const usersRef = db.collection('users');
    const snapshot = await usersRef.where('username', '==', 'porkal').get();
    
    if (snapshot.empty) {
      console.log('Usuario porkal no encontrado');
      return;
    }
    
    snapshot.forEach(async (doc) => {
      console.log('Usuario porkal encontrado:', doc.id);
      const userData = doc.data();
      
      // Configuración segura por defecto
      const configPedidoSegura = {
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
      };
      
      // Actualizar usuario con configuración segura
      await doc.ref.update({
        configPedido: configPedidoSegura,
        diasPedido: ['martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'],
        diasLlegada: ['martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'],
        activo: true
      });
      
      console.log('✅ Usuario porkal actualizado correctamente');
    });
    
  } catch (error) {
    console.error('Error al arreglar usuario porkal:', error);
  }
};

// Ejecutar
fixPorkalUser();
