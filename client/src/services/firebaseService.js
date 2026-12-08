import { 
  collection, 
  doc, 
  getDocs, 
  getDoc,
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  onSnapshot,
  serverTimestamp,
  writeBatch
} from 'firebase/firestore';
import { db } from '../firebase';

// Colecciones
const COLLECTIONS = {
  USERS: 'users',
  PEDIDOS: 'pedidos',
  NOTIFICACIONES: 'notificaciones',
  ANIMALES: 'animales',
  EXTRACCIONES: 'extracciones',
  DATALOGGER: 'datalogger_registros'
};

// Función helper para limpiar datos
const cleanData = (obj) => {
  if (obj === null || obj === undefined) return null;
  
  if (Array.isArray(obj)) {
    return obj.map(item => cleanData(item)).filter(item => item !== null && item !== undefined);
  }
  
  if (typeof obj === 'object') {
    const cleaned = {};
    Object.keys(obj).forEach(key => {
      const value = obj[key];
      if (value !== undefined && value !== null) {
        // Si es Date, Timestamp de Firebase, o serverTimestamp, dejarlo tal cual
        if (value instanceof Date || value.toDate || value.seconds || value._methodName === 'serverTimestamp') {
          cleaned[key] = value;
        } else if (typeof value === 'object') {
          // Solo limpiar objetos que NO son fechas
          const cleanedValue = cleanData(value);
          if (cleanedValue !== null && cleanedValue !== undefined) {
            cleaned[key] = cleanedValue;
          }
        } else {
          cleaned[key] = value;
        }
      }
    });
    return Object.keys(cleaned).length > 0 ? cleaned : null;
  }
  
  return obj;
};

// Servicio de Usuarios
export const userService = {
  // Obtener todos los usuarios (excluye eliminados por defecto)
  async getUsers(incluirEliminados = false) {
    try {
      const querySnapshot = await getDocs(collection(db, COLLECTIONS.USERS));
      const usuarios = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      // Filtrar usuarios eliminados a menos que se solicite incluirlos
      if (!incluirEliminados) {
        return usuarios.filter(u => !u.eliminado);
      }
      
      return usuarios;
    } catch (error) {
      console.error('Error obteniendo usuarios:', error);
      return [];
    }
  },

  // Obtener usuario por ID
  async getUserById(userId) {
    try {
      const docRef = doc(db, COLLECTIONS.USERS, userId);
      const docSnap = await getDoc(docRef);
      return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } : null;
    } catch (error) {
      console.error('Error obteniendo usuario:', error);
      return null;
    }
  },

  // Crear usuario
  async createUser(userData) {
    try {
      console.log('🔵 Creando usuario en Firebase:', userData);
      
      const cleanedData = cleanData(userData);
      
      // Asegurar que el usuario esté marcado como NO eliminado y activo
      const finalData = {
        ...cleanedData,
        activo: cleanedData.activo !== undefined ? cleanedData.activo : true,
        eliminado: false, // Siempre crear como NO eliminado
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      
      console.log('🔵 Datos finales a guardar:', finalData);
      
      const docRef = await addDoc(collection(db, COLLECTIONS.USERS), finalData);
      
      console.log('✅ Usuario creado exitosamente con ID:', docRef.id);
      
      return docRef.id;
    } catch (error) {
      console.error('❌ Error creando usuario:', error);
      throw error;
    }
  },

  // Actualizar usuario
  async updateUser(userId, updates) {
    try {
      const cleanedUpdates = cleanData(updates);
      const docRef = doc(db, COLLECTIONS.USERS, userId);
      await updateDoc(docRef, {
        ...cleanedUpdates,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error('Error actualizando usuario:', error);
      throw error;
    }
  },

  // Autenticación simple (para demo)
  async authenticate(username, password) {
    try {
      console.log('Intentando autenticar usuario:', username);
      const users = await this.getUsers(false); // NO incluir eliminados
      console.log('Usuarios activos encontrados:', users.length);
      
      // Filtrar: debe estar activo Y NO eliminado
      const user = users.find(u => u.username === username && u.activo === true && !u.eliminado);
      
      if (!user) {
        console.error('Usuario no encontrado, inactivo o eliminado:', username);
        throw new Error('Usuario no encontrado o cuenta inactiva');
      }
      
      // Verificación adicional de seguridad
      if (user.eliminado === true) {
        console.error('Intento de login con usuario eliminado:', username);
        throw new Error('Esta cuenta ha sido eliminada');
      }

      // Validación simple para demo - expandir según necesidades
      const validPasswords = {
        'laboratorio1': 'lab123',
        'laboratorio2': 'lab123',
        'laboratorio3': 'lab123',
        'laboratorio4': 'lab123',
        'admin': 'admin123',
        'comercial': 'comercial123',
        'cliente1': 'cliente123',
        'herman': 'herman123'
      };

      console.log('Validando contraseña para usuario:', username, 'Role:', user.role);

      // Permitir contraseñas predefinidas, contraseñas generadas para clientes, y password directo
      const isValidPassword = password === validPasswords[username] || 
                             (user.role === 'cliente' && user.credencialesGeneradas && password === user.credencialesGeneradas.password) ||
                             (user.password && password === user.password);

      if (!isValidPassword) {
        console.error('Contraseña incorrecta para usuario:', username);
        throw new Error('Credenciales incorrectas');
      }

      console.log('Autenticación exitosa para:', username);
      return user;
    } catch (error) {
      console.error('Error en autenticación:', error);
      throw error;
    }
  }
};

// Servicio de Pedidos
export const pedidoService = {
  // Obtener todos los pedidos
  async getPedidos(userId = null, role = null) {
    try {
      let q = collection(db, COLLECTIONS.PEDIDOS);
      
      if (role === 'cliente' && userId) {
        q = query(q, where('clienteId', '==', userId));
      }
      
      // NO usar orderBy para evitar necesidad de índice compuesto en Firebase
      // El orderBy con where requiere índice compuesto que puede no existir
      console.log('🔥 Consultando pedidos SIN orderBy para evitar error de índice');
      
      const querySnapshot = await getDocs(q);
      const ahora = new Date();
      
      const pedidos = querySnapshot.docs.map(doc => {
        const data = doc.data();
        
        // Convertir fechas de Firebase
        const fechaProcesamiento = data.fechaProcesamiento?.toDate ? data.fechaProcesamiento.toDate() : data.fechaProcesamiento;
        
        // Determinar si el pedido debe ser visible según el rol
        let esVisible = true;
        
        if (role === 'laboratorio' || role === 'admin') {
          // Para laboratorio/admin: solo mostrar pedidos cuya fecha de procesamiento ya llegó
          if (fechaProcesamiento && fechaProcesamiento > ahora) {
            esVisible = false;
          }
        }
        // Para clientes: siempre mostrar sus propios pedidos
        
        // Función helper para convertir fechas de Firebase
        function convertirFechaFirebase(fecha) {
          if (!fecha) return null;
          
          // Si es un timestamp de Firebase
          if (fecha.toDate && typeof fecha.toDate === 'function') {
            return fecha.toDate();
          }
          
          // Si es un serverTimestamp
          if (fecha._methodName === 'serverTimestamp') {
            return new Date();
          }
          
          // Si ya es una fecha
          if (fecha instanceof Date) {
            return fecha;
          }
          
          // Si es string, intentar convertir
          if (typeof fecha === 'string') {
            const fechaConvertida = new Date(fecha);
            return isNaN(fechaConvertida.getTime()) ? null : fechaConvertida;
          }
          
          return null;
        }
        
        return {
          id: doc.id,
          _id: doc.id, // Compatibilidad
          numeroPedido: data.numeroPedido || `PED-${doc.id.slice(-6)}`,
          ...data,
          esVisible,
          // Convertir timestamps de Firebase a fechas - MEJORADO
          createdAt: convertirFechaFirebase(data.createdAt),
          updatedAt: convertirFechaFirebase(data.updatedAt),
          fechaPedido: convertirFechaFirebase(data.fechaPedido),
          fechaLlegadaDeseada: data.fechaLlegadaDeseada, // Mantener como string YYYY-MM-DD
          fechaProcesamiento: convertirFechaFirebase(data.fechaProcesamiento)
        };
      });

      // Filtrar pedidos no visibles para laboratorio/admin
      const pedidosFiltrados = pedidos.filter(pedido => pedido.esVisible);

      // Ordenar por numeroPedido (último creado primero)
      pedidosFiltrados.sort((a, b) => {
        const numA = parseInt((a.numeroPedido || '0').replace(/\D/g, '')) || 0;
        const numB = parseInt((b.numeroPedido || '0').replace(/\D/g, '')) || 0;
        return numB - numA;
      });

      console.log(`📦 Pedidos obtenidos: ${pedidosFiltrados.length} (${pedidos.length - pedidosFiltrados.length} ocultos)`);
      return pedidosFiltrados;
    } catch (error) {
      console.error('Error obteniendo pedidos:', error);
      return [];
    }
  },

  // Escuchar cambios en tiempo real
  onPedidosChange(callback, userId = null, role = null) {
    try {
      let q = collection(db, COLLECTIONS.PEDIDOS);
      
      if (role === 'cliente' && userId) {
        q = query(q, where('clienteId', '==', userId));
      }
      
      // NO usar orderBy para evitar necesidad de índice en Firebase
      let useOrderBy = false;
      console.log('🔥 Listener SIN orderBy (evita error de índice)');
      
      console.log('🔥 Configurando listener Firebase para:', { userId, role, useOrderBy });
      
      return onSnapshot(q, 
        (querySnapshot) => {
          const pedidos = [];
          
          querySnapshot.forEach((doc) => {
            const data = doc.data();
            
            // Limpiar y estructurar datos
            const pedido = {
              id: doc.id,
              _id: doc.id, // Compatibilidad con código existente
              numeroPedido: data.numeroPedido || `PED-${doc.id.slice(-6)}`,
              clienteId: data.clienteId || '',
              clienteInfo: data.clienteInfo || {},
              items: data.items || [],
              observaciones: data.observaciones || '',
              estado: data.estado || 'registrado',
              pedidoCerrado: data.pedidoCerrado === true,
              fechaPedido: data.fechaPedido?.toDate ? data.fechaPedido.toDate() : data.fechaPedido,
              fechaLlegadaDeseada: data.fechaLlegadaDeseada, // Mantener como string YYYY-MM-DD
              createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : data.createdAt,
              updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : data.updatedAt,
              // Compatibilidad con pedidos antiguos
              raza: data.raza || (data.items && data.items[0] ? data.items[0].raza : ''),
              cantidad: data.cantidad || (data.items ? data.items.reduce((sum, item) => sum + item.cantidad, 0) : 0),
              tipoDosis: data.tipoDosis || (data.items && data.items[0] ? data.items[0].tipoDosis : ''),
              // Información adicional
              animalId: data.animalId || null,
              animalNombre: data.animalNombre || null,
              animalRaza: data.animalRaza || null,
              animalEdad: data.animalEdad || null,
              animalPeso: data.animalPeso || null,
              propietario: data.propietario || null,
              prioridad: data.prioridad || 'normal',
              tiempoSalidaLab: data.tiempoSalidaLab?.toDate ? data.tiempoSalidaLab.toDate() : data.tiempoSalidaLab,
              tiempoLlegadaDestino: data.tiempoLlegadaDestino?.toDate ? data.tiempoLlegadaDestino.toDate() : data.tiempoLlegadaDestino
            };
            
            pedidos.push(pedido);
          });

          // Ordenar por numeroPedido (último creado primero)
          if (!useOrderBy) {
            pedidos.sort((a, b) => {
              const numA = parseInt((a.numeroPedido || '0').replace(/\D/g, '')) || 0;
              const numB = parseInt((b.numeroPedido || '0').replace(/\D/g, '')) || 0;
              return numB - numA;
            });
          }

          console.log('📦 Pedidos procesados desde Firebase:', pedidos.length);
          callback(pedidos);
        },
        (error) => {
          console.error('❌ Error en listener de pedidos:', error);
          
          // Si es error de índice, intentar consulta más simple
          if (error.code === 'failed-precondition' && error.message.includes('index')) {
            console.log('🔄 Reintentando con consulta simplificada...');
            return this.onPedidosChangeSimple(callback, userId, role);
          }
          
          // En caso de error, devolver array vacío para evitar crashes
          callback([]);
        }
      );
    } catch (error) {
      console.error('❌ Error configurando listener Firebase:', error);
      // Devolver función de cleanup vacía
      return () => {
        console.log('🧹 Cleanup listener (error)');
      };
    }
  },

  // Función alternativa sin orderBy para evitar problemas de índice
  onPedidosChangeSimple(callback, userId = null, role = null) {
    try {
      let q = collection(db, COLLECTIONS.PEDIDOS);
      
      if (role === 'cliente' && userId) {
        q = query(q, where('clienteId', '==', userId));
      }
      
      // Sin orderBy para evitar problemas de índice
      console.log('🔥 Configurando listener Firebase SIMPLE para:', { userId, role });

      return onSnapshot(q, 
        (querySnapshot) => {
          const pedidos = [];
          
          querySnapshot.forEach((doc) => {
            const data = doc.data();
            
            const pedido = {
              id: doc.id,
              _id: doc.id,
              numeroPedido: data.numeroPedido || `PED-${doc.id.slice(-6)}`,
              clienteId: data.clienteId || '',
              clienteInfo: data.clienteInfo || {},
              raza: data.raza || '',
              cantidad: data.cantidad || 0,
              tipoDosis: data.tipoDosis || '',
              observaciones: data.observaciones || '',
              estado: data.estado || 'pendiente',
              fechaPedido: data.fechaPedido?.toDate ? data.fechaPedido.toDate() : data.fechaPedido,
              fechaLlegadaDeseada: data.fechaLlegadaDeseada, // Mantener como string YYYY-MM-DD
              createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : data.createdAt,
              updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : data.updatedAt,
              animalId: data.animalId || null,
              animalNombre: data.animalNombre || null,
              prioridad: data.prioridad || 'normal'
            };
            
            pedidos.push(pedido);
          });

          // Ordenar por numeroPedido (último creado primero)
          pedidos.sort((a, b) => {
            const numA = parseInt((a.numeroPedido || '0').replace(/\D/g, '')) || 0;
            const numB = parseInt((b.numeroPedido || '0').replace(/\D/g, '')) || 0;
            return numB - numA;
          });

          console.log('📦 Pedidos (consulta simple):', pedidos.length);
          callback(pedidos);
        },
        (error) => {
          console.error('❌ Error en listener simple:', error);
          callback([]);
        }
      );
    } catch (error) {
      console.error('❌ Error configurando listener simple:', error);
      return () => {};
    }
  },

  // Listener en tiempo real para pedidos
  listenToPedidos(userId, role, callback) {
    try {
      let q = collection(db, COLLECTIONS.PEDIDOS);
      
      if (role === 'cliente' && userId) {
        q = query(q, where('clienteId', '==', userId));
      }
      
      return onSnapshot(q, (querySnapshot) => {
        const pedidos = [];
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          
          // Función helper para convertir fechas de Firebase
          function convertirFechaFirebase(fecha) {
            if (!fecha) return null;
            
            // Si es un timestamp de Firebase
            if (fecha.toDate && typeof fecha.toDate === 'function') {
              return fecha.toDate();
            }
            
            // Si es un serverTimestamp
            if (fecha._methodName === 'serverTimestamp') {
              return new Date();
            }
            
            // Si ya es una fecha
            if (fecha instanceof Date) {
              return fecha;
            }
            
            // Si es string, intentar convertir
            if (typeof fecha === 'string') {
              const fechaConvertida = new Date(fecha);
              return isNaN(fechaConvertida.getTime()) ? null : fechaConvertida;
            }
            
            return null;
          }
          
          const pedido = {
            id: doc.id,
            ...data,
            // Convertir timestamps de Firebase a fechas - MEJORADO
            createdAt: convertirFechaFirebase(data.createdAt),
            fechaPedido: convertirFechaFirebase(data.fechaPedido),
            fechaLlegadaDeseada: data.fechaLlegadaDeseada, // Mantener como string YYYY-MM-DD
            fechaProcesamiento: convertirFechaFirebase(data.fechaProcesamiento)
          };
          pedidos.push(pedido);
        });
        
        // Ordenar por fechaPedido (más reciente primero)
        console.log('🔄 Ordenando pedidos antes del sort:');
        pedidos.forEach(p => {
          console.log(`  - ${p.numeroPedido}: fechaPedido=${p.fechaPedido}, createdAt=${p.createdAt}`);
        });
        
        // Ordenar SIEMPRE por numeroPedido (descendente - último creado primero)
        pedidos.sort((a, b) => {
          const numA = parseInt((a.numeroPedido || '0').replace(/\D/g, '')) || 0;
          const numB = parseInt((b.numeroPedido || '0').replace(/\D/g, '')) || 0;
          return numB - numA; // Mayor número primero (último pedido creado)
        });
        
        console.log('✅ Pedidos DESPUÉS del sort:');
        pedidos.forEach((p, i) => {
          console.log(`  ${i+1}. ${p.numeroPedido}: createdAt=${p.createdAt?.toLocaleString?.()}`);
        });
        
        callback(pedidos);
      });
    } catch (error) {
      console.error('Error en listener de pedidos:', error);
      return () => {};
    }
  },

  // Crear pedido
  async createPedido(pedidoData) {
    try {
      // Generar número de pedido único
      const timestamp = Date.now();
      const numeroPedido = `GP${timestamp.toString().slice(-8)}`;

      // Preparar datos limpios
      const baseData = {
        ...pedidoData,
        numeroPedido,
        estado: 'registrado', // Cambiar estado inicial
        prioridad: pedidoData.prioridad || 'normal',
        fechaPedido: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        // Asegurar que los campos requeridos existan
        clienteId: pedidoData.clienteId || '',
        clienteInfo: pedidoData.clienteInfo || {},
        items: pedidoData.items || [],
        observaciones: pedidoData.observaciones || '',
        // Mantener compatibilidad con pedidos antiguos
        raza: pedidoData.raza || (pedidoData.items && pedidoData.items[0] ? pedidoData.items[0].raza : ''),
        cantidad: parseInt(pedidoData.cantidad) || (pedidoData.items ? pedidoData.items.reduce((sum, item) => sum + item.cantidad, 0) : 0),
        tipoDosis: pedidoData.tipoDosis || (pedidoData.items && pedidoData.items[0] ? pedidoData.items[0].tipoDosis : '')
      };

      // Agregar fechaLlegadaDeseada solo si existe - guardar como string para evitar problemas de zona horaria
      if (pedidoData.fechaLlegadaDeseada) {
        baseData.fechaLlegadaDeseada = pedidoData.fechaLlegadaDeseada;
      }

      const cleanedData = cleanData(baseData);

      console.log('📤 Creando pedido con datos limpios:', cleanedData);

      // Crear documento en Firestore
      const docRef = await addDoc(collection(db, COLLECTIONS.PEDIDOS), cleanedData);
      
      console.log('✅ Pedido creado exitosamente con ID:', docRef.id);
      
      return {
        id: docRef.id,
        numeroPedido,
        ...cleanedData
      };
    } catch (error) {
      console.error('❌ Error creando pedido:', error);
      
      // Proporcionar mensaje de error más específico
      if (error.code === 'permission-denied') {
        throw new Error('No tiene permisos para crear pedidos');
      } else if (error.code === 'invalid-argument') {
        throw new Error('Datos del pedido inválidos');
      } else {
        throw new Error('Error al crear pedido: ' + error.message);
      }
    }
  },

  // Actualizar pedido
  async updatePedido(pedidoId, updates) {
    try {
      const cleanedUpdates = cleanData(updates);
      const docRef = doc(db, COLLECTIONS.PEDIDOS, pedidoId);
      await updateDoc(docRef, {
        ...cleanedUpdates,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error('Error actualizando pedido:', error);
      throw error;
    }
  },

  // Cambiar estado con notificación
  async cambiarEstado(pedidoId, nuevoEstado, mensaje = '', userId = '') {
    try {
      const batch = writeBatch(db);
      
      // Actualizar pedido
      const pedidoRef = doc(db, COLLECTIONS.PEDIDOS, pedidoId);
      batch.update(pedidoRef, {
        estado: nuevoEstado,
        updatedAt: serverTimestamp()
      });
      
      // Agregar notificación
      if (mensaje) {
        const notifRef = doc(collection(db, COLLECTIONS.NOTIFICACIONES));
        batch.set(notifRef, {
          pedidoId,
          tipo: 'cambio_estado',
          estado: nuevoEstado,
          mensaje,
          enviadoPor: userId,
          createdAt: serverTimestamp()
        });
      }
      
      await batch.commit();
    } catch (error) {
      console.error('Error cambiando estado:', error);
      throw error;
    }
  },

  // Eliminar pedido
  async deletePedido(pedidoId) {
    try {
      const docRef = doc(db, COLLECTIONS.PEDIDOS, pedidoId);
      await deleteDoc(docRef);
      console.log('Pedido eliminado exitosamente:', pedidoId);
    } catch (error) {
      console.error('Error eliminando pedido:', error);
      throw error;
    }
  },

  // Obtener pedido por ID
  async getPedidoById(pedidoId) {
    try {
      const docRef = doc(db, COLLECTIONS.PEDIDOS, pedidoId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          ...data,
          createdAt: data.createdAt?.toDate(),
          updatedAt: data.updatedAt?.toDate(),
          fechaPedido: data.fechaPedido?.toDate(),
          fechaLlegadaDeseada: data.fechaLlegadaDeseada, // Mantener como string YYYY-MM-DD
          fechaRecepcion: data.fechaRecepcion?.toDate()
        };
      }
      return null;
    } catch (error) {
      console.error('Error obteniendo pedido:', error);
      return null;
    }
  },

  // Función para cerrar pedidos automáticamente después de 7 días
  async cerrarPedidosVencidos() {
    try {
      const ahora = new Date();
      const hace7Dias = new Date(ahora.getTime() - (7 * 24 * 60 * 60 * 1000));
      
      // Buscar pedidos en estado 'en_viaje' o 'entregado' que no estén cerrados
      const q = query(
        collection(db, COLLECTIONS.PEDIDOS),
        where('pedidoCerrado', '!=', true)
      );
      
      const querySnapshot = await getDocs(q);
      const batch = writeBatch(db);
      let pedidosCerrados = 0;
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        const fechaCreacion = data.createdAt?.toDate() || new Date(data.fechaPedido);
        
        // Si el pedido tiene más de 7 días y está en estado de entrega
        if (fechaCreacion < hace7Dias && 
            ['en_viaje', 'entregado', 'enviado'].includes(data.estado)) {
          
          batch.update(doc.ref, {
            pedidoCerrado: true,
            fechaCierreAutomatico: serverTimestamp(),
            observacionesRecepcion: 'Pedido cerrado automáticamente después de 7 días sin confirmación',
            tieneQuejas: false,
            estado: 'recibido'
          });
          
          pedidosCerrados++;
        }
      });
      
      if (pedidosCerrados > 0) {
        await batch.commit();
        console.log(`✅ ${pedidosCerrados} pedidos cerrados automáticamente`);
      }
      
      return pedidosCerrados;
    } catch (error) {
      console.error('Error cerrando pedidos vencidos:', error);
      return 0;
    }
  },

    // Función para verificar y enviar recordatorios de confirmación
  async verificarRecordatoriosConfirmacion() {
    try {
      const ahora = new Date();
      const hace1Dia = new Date(ahora.getTime() - (24 * 60 * 60 * 1000));
      const hace3Dias = new Date(ahora.getTime() - (3 * 24 * 60 * 60 * 1000));
      const hace5Dias = new Date(ahora.getTime() - (5 * 24 * 60 * 60 * 1000));

      // Consulta simple: pedidos no cerrados; filtramos estado en memoria para evitar índice compuesto
      const q = query(
        collection(db, COLLECTIONS.PEDIDOS),
        where('pedidoCerrado', '==', false)
      );
      const querySnapshot = await getDocs(q);
      const batch = writeBatch(db);
      let enviados = 0;

      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (!['en_viaje', 'entregado', 'enviado'].includes(data.estado)) return;

        const fechaSalida = data.tiempoSalidaLab?.toDate?.() || data.updatedAt?.toDate?.() || data.createdAt?.toDate?.();
        if (!fechaSalida) return;

        const enviadosArr = data.recordatoriosEnviados || [];

        if (fechaSalida < hace1Dia && !enviadosArr.includes('1dia')) {
          batch.update(docSnap.ref, {
            recordatoriosEnviados: [...enviadosArr, '1dia'],
            ultimoRecordatorio: serverTimestamp(),
            requiereConfirmacion: true
          });
          enviados++;

          const notifRef = doc(collection(db, COLLECTIONS.NOTIFICACIONES));
          batch.set(notifRef, {
            pedidoId: docSnap.id,
            tipo: 'recordatorio_confirmacion',
            mensaje: 'Recordatorio: Por favor confirme la recepción de su pedido',
            diasTranscurridos: 1,
            createdAt: serverTimestamp()
          });
        }

        if (fechaSalida < hace3Dias && !enviadosArr.includes('3dias')) {
          batch.update(docSnap.ref, {
            recordatoriosEnviados: [...enviadosArr, '3dias'],
            ultimoRecordatorio: serverTimestamp(),
            requiereConfirmacion: true
          });
          enviados++;

          const notifRef = doc(collection(db, COLLECTIONS.NOTIFICACIONES));
          batch.set(notifRef, {
            pedidoId: docSnap.id,
            tipo: 'recordatorio_confirmacion',
            mensaje: 'Segundo recordatorio: Es importante confirmar la recepción de su pedido',
            diasTranscurridos: 3,
            createdAt: serverTimestamp()
          });
        }

        if (fechaSalida < hace5Dias && !enviadosArr.includes('5dias')) {
          batch.update(docSnap.ref, {
            recordatoriosEnviados: [...enviadosArr, '5dias'],
            ultimoRecordatorio: serverTimestamp(),
            requiereConfirmacion: true
          });
          enviados++;

          const notifRef = doc(collection(db, COLLECTIONS.NOTIFICACIONES));
          batch.set(notifRef, {
            pedidoId: docSnap.id,
            tipo: 'recordatorio_confirmacion_urgente',
            mensaje: 'URGENTE: Su pedido será cerrado automáticamente en 2 días si no confirma la recepción',
            diasTranscurridos: 5,
            createdAt: serverTimestamp()
          });
        }
      });

      if (enviados > 0) {
        await batch.commit();
        console.log(`📧 ${enviados} recordatorios de confirmación enviados`);
      }
      return enviados;
    } catch (error) {
      console.error('Error enviando recordatorios:', error);
      return 0;
    }
  },

  // Función para obtener estadísticas de quejas
  async getEstadisticasQuejas() {
    try {
      const q = query(
        collection(db, COLLECTIONS.PEDIDOS),
        where('pedidoCerrado', '==', true)
      );
      
      const querySnapshot = await getDocs(q);
      const estadisticas = {
        totalPedidosCerrados: 0,
        pedidosConQuejas: 0,
        pedidosSinQuejas: 0,
        cierresAutomaticos: 0,
        cierresManuales: 0,
        quejasPorMes: {},
        quejasPorCliente: {},
        observacionesRecientes: []
      };
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        estadisticas.totalPedidosCerrados++;
        
        if (data.tieneQuejas) {
          estadisticas.pedidosConQuejas++;
        } else {
          estadisticas.pedidosSinQuejas++;
        }
        
        if (data.fechaCierreAutomatico) {
          estadisticas.cierresAutomaticos++;
        } else {
          estadisticas.cierresManuales++;
        }
        
        // Estadísticas por mes
        const fecha = data.fechaRecepcion?.toDate() || data.fechaCierreAutomatico?.toDate();
        if (fecha) {
          const mesAno = `${fecha.getMonth() + 1}/${fecha.getFullYear()}`;
          if (!estadisticas.quejasPorMes[mesAno]) {
            estadisticas.quejasPorMes[mesAno] = { total: 0, conQuejas: 0 };
          }
          estadisticas.quejasPorMes[mesAno].total++;
          if (data.tieneQuejas) {
            estadisticas.quejasPorMes[mesAno].conQuejas++;
          }
        }
        
        // Estadísticas por cliente
        const clienteId = data.clienteId;
        if (clienteId) {
          if (!estadisticas.quejasPorCliente[clienteId]) {
            estadisticas.quejasPorCliente[clienteId] = {
              empresa: data.clienteInfo?.empresa || 'Cliente',
              total: 0,
              conQuejas: 0
            };
          }
          estadisticas.quejasPorCliente[clienteId].total++;
          if (data.tieneQuejas) {
            estadisticas.quejasPorCliente[clienteId].conQuejas++;
          }
        }
        
        // Observaciones recientes con quejas
        if (data.tieneQuejas && data.observacionesRecepcion) {
          estadisticas.observacionesRecientes.push({
            pedido: data.numeroPedido,
            cliente: data.clienteInfo?.empresa || 'Cliente',
            fecha: fecha,
            observaciones: data.observacionesRecepcion
          });
        }
      });
      
      // Ordenar observaciones por fecha (más recientes primero)
      estadisticas.observacionesRecientes.sort((a, b) => 
        new Date(b.fecha) - new Date(a.fecha)
      );
      
      // Limitar a las 20 más recientes
      estadisticas.observacionesRecientes = estadisticas.observacionesRecientes.slice(0, 20);
      
      return estadisticas;
    } catch (error) {
      console.error('Error obteniendo estadísticas de quejas:', error);
      return null;
    }
  }
};

// Servicio de Notificaciones
export const notificationService = {
  // Obtener notificaciones de un pedido
  async getNotificacionesPedido(pedidoId) {
    try {
      const q = query(
        collection(db, COLLECTIONS.NOTIFICACIONES),
        where('pedidoId', '==', pedidoId),
        orderBy('createdAt', 'desc')
      );
      
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate()
      }));
    } catch (error) {
      console.error('Error obteniendo notificaciones:', error);
      return [];
    }
  },

  // Escuchar notificaciones en tiempo real
  onNotificacionesChange(pedidoId, callback) {
    try {
      const q = query(
        collection(db, COLLECTIONS.NOTIFICACIONES),
        where('pedidoId', '==', pedidoId),
        orderBy('createdAt', 'desc')
      );
      
      return onSnapshot(q, (querySnapshot) => {
        const notificaciones = querySnapshot.docs.map(doc => ({ 
          id: doc.id, 
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate()
        }));
        callback(notificaciones);
      });
    } catch (error) {
      console.error('Error configurando listener de notificaciones:', error);
      return () => {};
    }
  },

  // Crear notificación
  async createNotificacion(notificacionData) {
    try {
      const cleanedData = cleanData(notificacionData);
      const docRef = await addDoc(collection(db, COLLECTIONS.NOTIFICACIONES), {
        ...cleanedData,
        createdAt: serverTimestamp()
      });
      return docRef.id;
    } catch (error) {
      console.error('Error creando notificación:', error);
      throw error;
    }
  }
};

// Servicio de Animales
export const animalService = {
  // Obtener todos los animales
  async getAnimales() {
    try {
      const querySnapshot = await getDocs(collection(db, 'animales'));
      return querySnapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data(),
        fechaNacimiento: doc.data().fechaNacimiento?.toDate(),
        fechaUltimaActualizacion: doc.data().fechaUltimaActualizacion?.toDate(),
        createdAt: doc.data().createdAt?.toDate()
      }));
    } catch (error) {
      console.error('Error obteniendo animales:', error);
      return [];
    }
  },

  // Crear animal nuevo (manual)
  async createAnimal(animalData) {
    try {
      const cleanedData = cleanData(animalData);
      
      // Verificar que no exista ya un animal con ese ID
      const q = query(
        collection(db, 'animales'),
        where('animalId', '==', animalData.animalId)
      );
      
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        throw new Error(`Ya existe un animal con ID/Caravana: ${animalData.animalId}`);
      }
      
      // Crear nuevo animal
      const docRef = await addDoc(collection(db, 'animales'), {
        ...cleanedData,
        createdAt: serverTimestamp(),
        fechaUltimaActualizacion: serverTimestamp()
      });
      
      console.log('✅ Animal creado con ID:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('Error creando animal:', error);
      throw error;
    }
  },

  // Crear o actualizar animal
  async createOrUpdateAnimal(animalData) {
    try {
      const cleanedData = cleanData(animalData);
      
      // Buscar si ya existe el animal por ID/Caravana
      const q = query(
        collection(db, 'animales'),
        where('animalId', '==', animalData.animalId)
      );
      
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        // Crear nuevo animal
        const docRef = await addDoc(collection(db, 'animales'), {
          ...cleanedData,
          createdAt: serverTimestamp(),
          fechaUltimaActualizacion: serverTimestamp()
        });
        return docRef.id;
      } else {
        // Actualizar animal existente
        const docRef = querySnapshot.docs[0].ref;
        await updateDoc(docRef, {
          ...cleanedData,
          fechaUltimaActualizacion: serverTimestamp()
        });
        return querySnapshot.docs[0].id;
      }
    } catch (error) {
      console.error('Error creando/actualizando animal:', error);
      throw error;
    }
  },

  // Actualizar datos diarios de animales
  async actualizarDatosDiarios() {
    try {
      const animales = await this.getAnimales();
      const batch = writeBatch(db);
      let animalesActualizados = 0;

      for (const animal of animales) {
        const ahora = new Date();
        const fechaNacimiento = animal.fechaNacimiento;
        
        if (!fechaNacimiento) continue;

        // Calcular nueva edad en días y meses
        const edadEnDias = Math.floor((ahora - fechaNacimiento) / (1000 * 60 * 60 * 24));
        const edadEnMeses = Math.floor(edadEnDias / 30.44); // Promedio de días por mes

        // Calcular nuevo peso estimado basado en curva de crecimiento
        const pesoEstimado = this.calcularPesoEstimado(animal.raza, edadEnDias, animal.pesoInicial || 1.5);

        // Actualizar solo si han pasado más de 12 horas desde la última actualización
        const ultimaActualizacion = animal.fechaUltimaActualizacion || new Date(0);
        const horasDesdeActualizacion = (ahora - ultimaActualizacion) / (1000 * 60 * 60);

        if (horasDesdeActualizacion >= 12) {
          const docRef = doc(db, 'animales', animal.id);
          batch.update(docRef, {
            edadDias: edadEnDias,
            edadMeses: edadEnMeses,
            pesoEstimado: Math.round(pesoEstimado * 10) / 10, // Redondear a 1 decimal
            fechaUltimaActualizacion: serverTimestamp(),
            estadoDesarrollo: this.determinarEstadoDesarrollo(edadEnDias),
            proximaActualizacion: new Date(ahora.getTime() + (24 * 60 * 60 * 1000)) // 24 horas
          });
          animalesActualizados++;
        }
      }

      if (animalesActualizados > 0) {
        await batch.commit();
        console.log(`✅ ${animalesActualizados} animales actualizados automáticamente`);
      }

      return animalesActualizados;
    } catch (error) {
      console.error('Error actualizando datos diarios de animales:', error);
      return 0;
    }
  },

  // Calcular peso estimado basado en raza y edad
  calcularPesoEstimado(raza, edadEnDias, pesoInicial = 1.5) {
    // Curvas de crecimiento aproximadas por raza (en kg)
    const curvasCrecimiento = {
      yorkshire: {
        pesoAdulto: 250, // kg
        diasMadurez: 180 * 30.44, // ~6 meses en días
        factorCrecimiento: 0.85
      },
      duroc: {
        pesoAdulto: 280,
        diasMadurez: 200 * 30.44,
        factorCrecimiento: 0.88
      },
      landrace: {
        pesoAdulto: 270,
        diasMadurez: 190 * 30.44,
        factorCrecimiento: 0.87
      }
    };

    const curva = curvasCrecimiento[raza] || curvasCrecimiento.yorkshire;
    
    // Función logística de crecimiento
    const progreso = Math.min(edadEnDias / curva.diasMadurez, 1);
    const factorLogistico = 1 / (1 + Math.exp(-10 * (progreso - 0.5)));
    
    return pesoInicial + (curva.pesoAdulto - pesoInicial) * factorLogistico * curva.factorCrecimiento;
  },

  // Determinar estado de desarrollo
  determinarEstadoDesarrollo(edadEnDias) {
    if (edadEnDias < 30) return 'lechón';
    if (edadEnDias < 90) return 'destete';
    if (edadEnDias < 180) return 'crecimiento';
    if (edadEnDias < 365) return 'engorde';
    return 'adulto';
  },

  // Obtener estadísticas de crecimiento
  async getEstadisticasCrecimiento(animalId) {
    try {
      // Buscar historial de pedidos del animal
      const q = query(
        collection(db, COLLECTIONS.PEDIDOS),
        where('animalId', '==', animalId),
        orderBy('createdAt', 'desc')
      );
      
      const querySnapshot = await getDocs(q);
      const historial = [];
      
      querySnapshot.forEach(doc => {
        const data = doc.data();
        historial.push({
          fecha: data.createdAt?.toDate(),
          peso: data.animalPeso,
          edad: data.animalEdad,
          estado: data.estado
        });
      });

      return {
        totalExtracciones: historial.length,
        historialPeso: historial.filter(h => h.peso).map(h => ({ fecha: h.fecha, peso: h.peso })),
        ultimaExtraccion: historial[0]?.fecha,
        tendenciaCrecimiento: this.calcularTendenciaCrecimiento(historial)
      };
    } catch (error) {
      console.error('Error obteniendo estadísticas de crecimiento:', error);
      return null;
    }
  },

  // Calcular tendencia de crecimiento
  calcularTendenciaCrecimiento(historial) {
    if (historial.length < 2) return 'insuficientes_datos';
    
    const pesosValidos = historial.filter(h => h.peso && h.fecha).sort((a, b) => a.fecha - b.fecha);
    if (pesosValidos.length < 2) return 'insuficientes_datos';
    
    const primerPeso = pesosValidos[0].peso;
    const ultimoPeso = pesosValidos[pesosValidos.length - 1].peso;
    const diferenciaTiempo = (pesosValidos[pesosValidos.length - 1].fecha - pesosValidos[0].fecha) / (1000 * 60 * 60 * 24);
    
    if (diferenciaTiempo < 30) return 'periodo_corto';
    
    const tasaCrecimiento = (ultimoPeso - primerPeso) / diferenciaTiempo; // kg por día
    
    if (tasaCrecimiento > 0.8) return 'crecimiento_rapido';
    if (tasaCrecimiento > 0.5) return 'crecimiento_normal';
    if (tasaCrecimiento > 0.2) return 'crecimiento_lento';
    return 'sin_crecimiento';
  }
};

// Servicio de registros del datalogger (transportista)
export const dataloggerService = {
  async createRegistro(registroData) {
    try {
      const cleanedData = cleanData(registroData);
      const docRef = await addDoc(collection(db, COLLECTIONS.DATALOGGER), {
        ...cleanedData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      return docRef.id;
    } catch (error) {
      console.error('Error guardando registro de datalogger:', error);
      throw error;
    }
  },

  async getRegistros({ clienteId = null, limitCount = 50 } = {}) {
    try {
      let q = query(
        collection(db, COLLECTIONS.DATALOGGER),
        orderBy('createdAt', 'desc')
      );

      if (clienteId) {
        q = query(
          collection(db, COLLECTIONS.DATALOGGER),
          where('clienteId', '==', clienteId),
          orderBy('createdAt', 'desc')
        );
      }

      const querySnapshot = await getDocs(q);
      const registros = querySnapshot.docs.map(docSnap => ({
        id: docSnap.id,
        ...docSnap.data()
      }));

      return typeof limitCount === 'number' ? registros.slice(0, limitCount) : registros;
    } catch (error) {
      console.error('Error obteniendo registros de datalogger:', error);
      // Fallback sin orderBy por si falta el índice compuesto
      try {
        const snapshot = await getDocs(collection(db, COLLECTIONS.DATALOGGER));
        let registros = snapshot.docs.map(docSnap => ({
          id: docSnap.id,
          ...docSnap.data()
        }));
        if (clienteId) {
          registros = registros.filter(r => r.clienteId === clienteId);
        }
        registros.sort((a, b) => {
          const ta = a.createdAt?.seconds || a.createdAt?.toMillis?.() || 0;
          const tb = b.createdAt?.seconds || b.createdAt?.toMillis?.() || 0;
          return tb - ta;
        });
        return typeof limitCount === 'number' ? registros.slice(0, limitCount) : registros;
      } catch (fallbackError) {
        console.error('Error en fallback de datalogger:', fallbackError);
        return [];
      }
    }
  },

  async getRegistroById(registroId) {
    try {
      const docRef = doc(db, COLLECTIONS.DATALOGGER, registroId);
      const docSnap = await getDoc(docRef);
      return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } : null;
    } catch (error) {
      console.error('Error obteniendo registro de datalogger:', error);
      return null;
    }
  }
};

// Inicializar datos de demo
export const initializeDemoData = async () => {
  try {
    // Verificar si ya existen datos
    const users = await userService.getUsers();
    if (users.length > 0) {
      console.log('Datos de demo ya existen');
      return;
    }

    console.log('Inicializando datos de demo...');

    // Crear usuarios de demo
    const usuariosDemo = [
      // Operarios de laboratorio
      {
        username: 'laboratorio1',
        role: 'laboratorio',
        empresa: 'GPDAN Argentina',
        email: 'lab1@gpdan.com',
        activo: true,
        operadorId: 'op1',
        operadorNombre: 'Operador 1',
        turno: 'mañana'
      },
      {
        username: 'laboratorio2',
        role: 'laboratorio',
        empresa: 'GPDAN Argentina',
        email: 'lab2@gpdan.com',
        activo: true,
        operadorId: 'op2',
        operadorNombre: 'Operador 2',
        turno: 'tarde'
      },
      {
        username: 'laboratorio3',
        role: 'laboratorio',
        empresa: 'GPDAN Argentina',
        email: 'lab3@gpdan.com',
        activo: true,
        operadorId: 'op3',
        operadorNombre: 'Operador 3',
        turno: 'noche'
      },
      {
        username: 'laboratorio4',
        role: 'laboratorio',
        empresa: 'GPDAN Argentina',
        email: 'lab4@gpdan.com',
        activo: true,
        operadorId: 'op4',
        operadorNombre: 'Operador 4',
        turno: 'extra'
      },
      {
        username: 'admin',
        role: 'admin',
        empresa: 'GPDAN Argentina',
        email: 'admin@gpdan.com',
        activo: true
      },
      {
        username: 'comercial',
        role: 'comercial',
        empresa: 'GPDAN Argentina',
        email: 'comercial@gpdan.com',
        activo: true,
        nombreCompleto: 'María González',
        telefono: '011-5555-0001',
        zona: 'Buenos Aires'
      },
      {
        username: 'cliente1',
        role: 'cliente',
        cuit: '20-12345678-9',
        razonSocial: 'Granja San Martin S.A.',
        nombreFantasia: 'Granja San Martin',
        empresa: 'Granja San Martin',
        email: 'cliente@granjasanmartin.com',
        telefono: '011-4567-8900',
        direccion: 'Ruta 9 Km 45',
        ciudad: 'San Antonio de Areco',
        provincia: 'Buenos Aires',
        codigoPostal: '2760',
        contactoNombre: 'Juan Carlos Martínez',
        contactoTelefono: '011-1234-5678',
        contactoEmail: 'jmartinez@granjasanmartin.com',
        observaciones: 'Cliente desde 2020, excelente historial de pagos',
        activo: true,
        // Datos comerciales
        tipoCliente: 'activo',
        estadoNegociacion: 'cerrado',
        prioridadComercial: 'alta',
        vendedorAsignado: 'comercial',
        fechaProspeccion: '2020-03-15',
        valorEstimado: 75000,
        latitud: -34.2581,
        longitud: -59.4656,
        notas: 'Cliente muy satisfecho, potencial para crecimiento'
      }
    ];

    // Crear usuarios
    for (const usuario of usuariosDemo) {
      await userService.createUser(usuario);
    }

    console.log('Datos de demo inicializados correctamente');
  } catch (error) {
    console.error('Error al inicializar datos de demo:', error);
  }
};