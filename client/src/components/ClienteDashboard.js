import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { pedidoService, notificationService, userService } from '../services/firebaseService';
// Solo Firebase en producción
import { offlineService } from '../services/offlineService';
import notificationServicePush from '../services/notificationService';
import ConnectivityStatus from './ConnectivityStatus';
import SyncNotification from './SyncNotification';
import ManualUsuario from './ManualUsuario';

const ClienteDashboard = ({ user, onLogout }) => {
  const [pedidos, setPedidos] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [pedidoSeleccionado, setPedidoSeleccionado] = useState(null);
  const [timelinePedido, setTimelinePedido] = useState(null);
  const [useFirebase, setUseFirebase] = useState(false);
  const [unsubscribePedidos, setUnsubscribePedidos] = useState(null);
  const [newPedido, setNewPedido] = useState({
    fechaLlegadaDeseada: '',
    observaciones: '',
    items: []
  });

  const [currentItem, setCurrentItem] = useState({
    raza: '',
    cantidad: '',
    tipoDosis: ''
  });

  // Estados para confirmación de recepción
  const [showConfirmacionModal, setShowConfirmacionModal] = useState(false);
  const [pedidoAConfirmar, setPedidoAConfirmar] = useState(null);
  const [observacionesRecepcion, setObservacionesRecepcion] = useState('');
  const [tieneQuejas, setTieneQuejas] = useState(false);

  // Estados para recordatorios
  const [showRecordatorio, setShowRecordatorio] = useState(false);
  const [ultimoRecordatorio, setUltimaRecordatorio] = useState(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [showNotificationSetup, setShowNotificationSetup] = useState(false);
  const [mostrarHistorial, setMostrarHistorial] = useState(false);

  const todasLasRazas = [
    { id: 'yorkshire', name: 'Yorkshire', image: '/yorkshire.webp' },
    { id: 'duroc', name: 'Duroc', image: '/duroc.webp' },
    { id: 'landrace', name: 'Landrace', image: '/landrace.webp' }
  ];

  // Estados adicionales necesarios
  const [autoRepetir, setAutoRepetir] = useState(false);
  const [autoRepetirHabilitado, setAutoRepetirHabilitado] = useState(true); // Si comercial permite auto-repetir
  const [recordatorioTipo, setRecordatorioTipo] = useState('');



  // Funciones auxiliares
  const getUserConfig = async () => {
    try {
      console.log('🔍 getUserConfig: Obteniendo configuración para usuario:', user?.id);

      // Primero intentar obtener la configuración del servidor
      if (user?.id) {
        console.log('📡 Llamando a userService.getUserById...');
        const userData = await userService.getUserById(user.id);
        console.log('📡 Respuesta del servidor:', userData);

        if (userData?.configPedido) {
          console.log('✅ Configuración encontrada en servidor:', userData.configPedido);

          // Actualizar localStorage con la configuración del servidor
          const uLocal = JSON.parse(localStorage.getItem('user')) || {};
          localStorage.setItem('user', JSON.stringify({ ...uLocal, configPedido: userData.configPedido }));
          console.log('💾 localStorage actualizado');

          return userData.configPedido;
        } else {
          console.log('⚠️ No se encontró configPedido en el servidor');
        }
      }

      // Fallback a localStorage si no se puede obtener del servidor
      console.log('🔄 Usando fallback a localStorage');
      const userData = JSON.parse(localStorage.getItem('user')) || {};
      const config = userData.configPedido || {
        diasLlegadaActivos: ['lunes', 'martes', 'sabado'],
        anticipacionHoras: 24
      };
      console.log('📱 Configuración desde localStorage:', config);
      return config;
    } catch (error) {
      console.error('❌ Error en getUserConfig:', error);
      // Fallback a localStorage en caso de error
      const userData = JSON.parse(localStorage.getItem('user')) || {};
      return userData.configPedido || {
        diasLlegadaActivos: ['lunes', 'martes', 'sabado'],
        anticipacionHoras: 24
      };
    }
  };

  // Versión síncrona para casos donde no se puede usar async
  const getUserConfigSync = () => {
    const userData = JSON.parse(localStorage.getItem('user')) || {};
    // Default seguro: Lunes a Viernes si no hay configuración
    return userData.configPedido || {
      diasLlegadaActivos: ['lunes', 'martes', 'miercoles', 'jueves', 'viernes'],
      anticipacionHoras: 24
    };
  };

  // Filtrar razas según configuración del cliente
  const config = getUserConfigSync();
  const razasPermitidas = config.razasPermitidas || ['yorkshire', 'duroc', 'landrace'];
  const razas = todasLasRazas.filter(r => razasPermitidas.includes(r.id));

  const getDayKey = (date) => {
    const days = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
    return days[date.getDay()];
  };

  const validarFechaLlegada = (fecha) => {
    if (!fecha) return { ok: false, razon: 'Fecha requerida' };

    // Crear fecha de manera segura para evitar problemas de zona horaria
    let fechaObj;
    if (typeof fecha === 'string') {
      // Si es string, verificar si ya tiene hora, si no agregar hora local
      if (fecha.includes('T')) {
        fechaObj = new Date(fecha);
      } else {
        fechaObj = new Date(fecha + 'T00:00:00');
      }
    } else {
      fechaObj = new Date(fecha);
    }

    const hoy = new Date();
    const config = getUserConfigSync();

    // Obtener el día de la semana de la fecha de llegada
    const diaLlegadaKey = getDayKey(fechaObj);

    // Verificar anticipación mínima - puede ser diferente por día
    let horasAnticipacion = 24; // Por defecto 24 horas

    // Si hay configuración de anticipación por día
    if (config.anticipacionPorDia && config.anticipacionPorDia[diaLlegadaKey]) {
      horasAnticipacion = config.anticipacionPorDia[diaLlegadaKey];
    } else if (config.anticipacionHoras) {
      horasAnticipacion = config.anticipacionHoras;
    }

    // Sin reglas especiales - usar la configuración del comercial

    const fechaMinima = new Date(hoy.getTime() + (horasAnticipacion * 60 * 60 * 1000));

    if (fechaObj < fechaMinima) {
      return { ok: false, razon: `Mínimo ${horasAnticipacion} horas de anticipación` };
    }

    // Verificar día permitido
    const diaKey = getDayKey(fechaObj);
    // Default seguro: Lunes a Viernes si no hay configuración explícita
    const diasPermitidos = config.diasLlegadaActivos || ['lunes', 'martes', 'miercoles', 'jueves', 'viernes'];

    console.log(`Validando fecha: ${fecha} (${diaKey})`, {
      diasPermitidos,
      horasAnticipacion,
      fechaMinima: fechaMinima.toISOString()
    });

    if (!diasPermitidos.includes(diaKey)) {
      return { ok: false, razon: `Día ${diaKey} no permitido` };
    }

    return { ok: true };
  };

  const agregarItem = () => {
    if (!currentItem.raza || !currentItem.cantidad || !currentItem.tipoDosis) {
      setMessage('Por favor complete todos los campos del item');
      return;
    }

    const nuevoItem = {
      id: Date.now(),
      raza: currentItem.raza,
      cantidad: parseInt(currentItem.cantidad),
      tipoDosis: currentItem.tipoDosis
    };

    setNewPedido({
      ...newPedido,
      items: [...newPedido.items, nuevoItem]
    });

    setCurrentItem({
      raza: '',
      cantidad: '',
      tipoDosis: ''
    });
  };

  const eliminarItem = (itemId) => {
    setNewPedido({
      ...newPedido,
      items: newPedido.items.filter(item => item.id !== itemId)
    });
  };

  // Validar horarios límite configurados por comercial
  const validarHorarioLimite = (fechaLlegada) => {
    try {
      const config = getUserConfigSync();
      const limites = config?.limites;

      if (!limites) {
        return { ok: true }; // Sin configuración, permitir
      }

      const ahora = new Date();
      const diaActual = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'][ahora.getDay()];
      const horaActual = ahora.getHours();
      const minutosActuales = ahora.getMinutes();
      const horaActualStr = `${horaActual.toString().padStart(2, '0')}:${minutosActuales.toString().padStart(2, '0')}`;

      const limiteHoy = limites[diaActual];
      if (!limiteHoy) {
        return { ok: true }; // Sin límite para hoy, permitir
      }

      // Obtener día de llegada
      const fechaLlegadaObj = new Date(fechaLlegada + 'T00:00:00');
      const diaLlegada = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'][fechaLlegadaObj.getDay()];

      // Buscar si hay un corte específico para este día de llegada
      let horarioLimite = limiteHoy.hasta;
      if (limiteHoy.cortes && limiteHoy.cortes.length > 0) {
        const corteEspecifico = limiteHoy.cortes.find(c => c.llegada === diaLlegada);
        if (corteEspecifico) {
          horarioLimite = corteEspecifico.hasta;
        }
      }

      // Comparar hora actual con límite
      if (horaActualStr > horarioLimite) {
        return {
          ok: false,
          razon: `Fuera de horario. Para pedidos con llegada el ${diaLlegada}, el límite es hasta las ${horarioLimite} hs del ${diaActual}.`
        };
      }

      return { ok: true };
    } catch (error) {
      console.error('Error validando horario límite:', error);
      return { ok: true }; // En caso de error, permitir
    }
  };

  const handleSubmit = async () => {
    if (newPedido.items.length === 0) {
      setMessage('Debe agregar al menos un item al pedido');
      return;
    }

    // Actualizar configuración antes de validar para asegurar que usamos las reglas más recientes
    await getUserConfig();

    if (!user || !user.id) {
      setMessage('Error: Usuario no válido. Por favor, inicie sesión nuevamente.');
      return;
    }

    const validacionFecha = validarFechaLlegada(newPedido.fechaLlegadaDeseada);
    if (!validacionFecha.ok) {
      setMessage(`Error en fecha: ${validacionFecha.razon}`);
      return;
    }

    // Validar horario límite
    const validacionHorario = validarHorarioLimite(newPedido.fechaLlegadaDeseada);
    if (!validacionHorario.ok) {
      setMessage(`⏰ ${validacionHorario.razon}`);
      return;
    }

    setLoading(true);
    try {
      console.log('📋 Estado newPedido antes de crear:', newPedido);
      console.log('📅 fechaLlegadaDeseada específicamente:', newPedido.fechaLlegadaDeseada);

      const pedidoData = {
        ...newPedido,
        clienteId: user.id,
        clienteInfo: {
          empresa: user.empresa || user.razonSocial || user.nombreFantasia || user.username,
          contacto: user.username,
          provincia: user.provincia || 'N/A',
          ciudad: user.ciudad || 'N/A',
          direccion: user.direccion || '',
          email: user.email || '',
          telefono: user.telefono || '',
          cuit: user.cuit || ''
        },
        fechaPedido: new Date(),
        estado: 'registrado',
        numeroPedido: `PED-${Date.now()}`,
        // Asegurar que fechaLlegadaDeseada se guarde como string YYYY-MM-DD
        fechaLlegadaDeseada: newPedido.fechaLlegadaDeseada
      };

      console.log('✅ Creando pedido con datos completos:', pedidoData);
      console.log('✅ fechaLlegadaDeseada en pedidoData:', pedidoData.fechaLlegadaDeseada);
      await pedidoService.createPedido(pedidoData);
      setMessage('✅ Pedido creado exitosamente');

      // Recargar pedidos inmediatamente
      await fetchPedidos();

      // Si auto-repeticiÃƒ³n estÃƒ¡ habilitada, guardar plantilla en el usuario
      try {
        if (autoRepetir) {
          const cfg = getUserConfigSync();
          const nuevaCfg = {
            ...cfg,
            autoRepetir: true,
            plantilla: {
              items: newPedido.items || [],
              observaciones: newPedido.observaciones || '',
              fechaLlegadaDeseada: newPedido.fechaLlegadaDeseada || '',
              diaLlegada: newPedido.fechaLlegadaDeseada ? getDayKey(new Date(newPedido.fechaLlegadaDeseada)) : null
            },
            // Marcar Ãƒºltima generaciÃƒ³n para referencia
            ultimaAutoRepeticion: new Date().toISOString()
          };
          await userService.updateUser(user.id, { configPedido: nuevaCfg });
          const uLocal = JSON.parse(localStorage.getItem('user')) || {};
          localStorage.setItem('user', JSON.stringify({ ...uLocal, configPedido: nuevaCfg }));
        }
      } catch (e2) {
        console.warn('No se pudo guardar plantilla de auto-repeticiÃƒ³n:', e2?.message);
      }

      // Reiniciar formulario de pedido
      setNewPedido({
        fechaLlegadaDeseada: '',
        observaciones: '',
        items: []
      });
      setCurrentItem({
        raza: '',
        cantidad: '',
        tipoDosis: ''
      });
      setShowForm(false);
    } catch (error) {
      console.error('Error al crear pedido:', error);
      setMessage('Error al crear pedido: ' + (error.message || 'Error desconocido'));
    } finally {
      setLoading(false);
    }
  };

  const toggleAutoRepetir = async () => {
    // Verificar si está habilitado por comercial
    if (!autoRepetirHabilitado) {
      setMessage('❌ La auto-repetición está deshabilitada por el área comercial');
      return;
    }

    const nuevoEstado = !autoRepetir;
    setAutoRepetir(nuevoEstado);

    // Guardar preferencia en el servidor
    try {
      const cfg = await getUserConfig();
      const nuevaCfg = {
        ...cfg,
        autoRepetir: nuevoEstado
      };
      await userService.updateUser(user.id, { configPedido: nuevaCfg });
      const uLocal = JSON.parse(localStorage.getItem('user')) || {};
      localStorage.setItem('user', JSON.stringify({ ...uLocal, configPedido: nuevaCfg }));
    } catch (error) {
      console.error('Error guardando preferencia de auto-repetición:', error);
    }
  };

  const fetchPedidos = async () => {
    try {
      if (!user || !user.id) {
        console.warn('No se puede cargar pedidos: usuario no válido');
        setMessage('Error: Usuario no válido');
        return;
      }

      console.log('Cargando pedidos para usuario:', user.id, 'rol:', user.role);
      const pedidosData = await pedidoService.getPedidos(user.id, 'cliente');
      console.log('Pedidos cargados:', pedidosData);

      if (Array.isArray(pedidosData)) {
        // Los pedidos ya vienen ordenados desde Firebase (por createdAt y numeroPedido)
        setPedidos(pedidosData);
        console.log(`Se cargaron ${pedidosData.length} pedidos para ${user.username}`);
      } else {
        console.warn('Los pedidos no son un array:', pedidosData);
        setPedidos([]);
      }
    } catch (error) {
      console.error('Error al cargar pedidos:', error);
      setMessage('Error al cargar pedidos: ' + (error.message || 'Error desconocido'));
      setPedidos([]); // Establecer array vacío en caso de error
    }
  };

  const getMensajeRecordatorio = (tipo) => {
    const mensajes = {
      'bienvenida': {
        emoji: '👋',
        titulo: '¡Bienvenido!',
        mensaje: 'Recuerda que puedes hacer pedidos los días Lunes, Martes y Sábado.'
      },
      'recordatorio': {
        emoji: '⏰',
        titulo: 'Recordatorio de Pedido',
        mensaje: 'Hoy es un día de pedidos. ¿Ya realizaste tu pedido?'
      }
    };
    return mensajes[tipo] || mensajes['recordatorio'];
  };

  const cerrarRecordatorio = () => {
    setShowRecordatorio(false);
    setUltimaRecordatorio(new Date().toISOString());
  };

  const verificarRecordatorio = () => {
    const hoy = new Date();
    const diaKey = getDayKey(hoy);
    const diasPedido = ['lunes', 'martes', 'sabado'];

    if (diasPedido.includes(diaKey)) {
      return { mostrar: true, tipo: 'recordatorio' };
    }
    return { mostrar: false };
  };

  const setupNotifications = async () => {
    setLoading(true);
    try {
      await notificationServicePush.requestPermission();
      setNotificationsEnabled(true);
      setShowNotificationSetup(false);
      setMessage('Notificaciones habilitadas exitosamente');
    } catch (error) {
      console.error('Error al configurar notificaciones:', error);
      setMessage('Error al configurar notificaciones');
    } finally {
      setLoading(false);
    }
  };

  // Función para confirmar todos los pedidos del día de una vez
  const confirmarTodosPedidosDia = async () => {
    try {
      setLoading(true);

      // Filtrar pedidos que están en viaje y requieren confirmación
      const pedidosPendientes = pedidos.filter(p =>
        (p.estado === 'en_viaje' || p.estado === 'entregado') &&
        !p.pedidoCerrado &&
        p.requiereConfirmacion
      );

      if (pedidosPendientes.length === 0) {
        setMessage('No hay pedidos pendientes de confirmación');
        return;
      }

      // Confirmar acción
      const confirmar = window.confirm(
        `¿Está seguro de que desea confirmar la recepción de ${pedidosPendientes.length} pedidos del día?`
      );

      if (!confirmar) return;

      // Confirmar cada pedido
      let confirmados = 0;
      let errores = 0;

      for (const pedido of pedidosPendientes) {
        try {
          // Actualizar el pedido con la confirmación de recepción
          const updates = {
            estado: 'recibido',
            fechaRecepcion: new Date(),
            observacionesRecepcion: 'Confirmación masiva del día',
            tieneQuejas: false,
            pedidoCerrado: true
          };

          await pedidoService.updatePedido(pedido.id, updates);

          // Notificar al laboratorio
          await notificationService.enviarNotificacion(
            'laboratorio',
            'Pedido Confirmado',
            `El cliente ${user.username} ha confirmado la recepción del pedido ${pedido.numeroPedido}.`,
            'pedido_confirmado'
          );

          confirmados++;
        } catch (error) {
          console.error(`Error confirmando pedido ${pedido.numeroPedido}:`, error);
          errores++;
        }
      }

      // Actualizar lista de pedidos
      await fetchPedidos();

      setMessage(
        `Confirmación completada: ${confirmados} pedidos confirmados${errores > 0 ? `, ${errores} errores` : ''}`
      );

    } catch (error) {
      setMessage('Error al confirmar pedidos: ' + error.message);
      console.error('Error confirmando pedidos:', error);
    } finally {
      setLoading(false);
    }
  };

  // useEffect para cargar configuración actualizada del servidor
  useEffect(() => {
    const cargarConfiguracion = async () => {
      try {
        console.log('🔄 Cargando configuración del servidor para usuario:', user.id);
        const config = await getUserConfig();
        console.log('✅ Configuración cargada:', config);

        // Forzar re-render del componente para mostrar la configuración actualizada
        setMessage('Configuración actualizada desde el servidor');
        setTimeout(() => setMessage(''), 2000);
      } catch (error) {
        console.error('❌ Error cargando configuración:', error);
      }
    };

    if (user?.id) {
      cargarConfiguracion();
    }
  }, [user?.id]);

  // useEffect para cargar pedidos al montar el componente
  useEffect(() => {
    if (user?.id) {
      console.log('Iniciando carga de pedidos para usuario:', user.id);

      // Cargar pedidos inicialmente
      fetchPedidos();

      // Configurar listener en tiempo real para Firebase
      try {
        const unsubscribe = pedidoService.listenToPedidos(user.id, 'cliente', (pedidos) => {
          console.log('Listener activo - Pedidos actualizados en tiempo real:', pedidos);
          console.log('📊 Orden de pedidos recibidos:', Array.isArray(pedidos) ? pedidos.length + ' pedidos' : 'No es array');
          if (Array.isArray(pedidos)) {
            pedidos.forEach((p, i) => {
              console.log(`  ${i + 1}. ${p.numeroPedido} - Número: ${parseInt((p.numeroPedido || '0').replace(/\D/g, ''))}`);
            });
            // Los pedidos ya vienen ordenados desde Firebase (último pedido primero)
            setPedidos(pedidos);
            console.log(`✅ Se establecieron ${pedidos.length} pedidos desde el listener`);
          } else {
            console.warn('Listener recibió datos no válidos:', pedidos);
          }
        });

        return () => {
          console.log('Limpiando listener de pedidos');
          if (unsubscribe) {
            unsubscribe();
          }
        };
      } catch (error) {
        console.error('Error configurando listener:', error);
        // Fallback: refrescar cada 10 segundos si el listener falla
        const interval = setInterval(() => {
          console.log('Fallback: refrescando pedidos cada 10 segundos');
          fetchPedidos();
        }, 10000);

        return () => {
          console.log('Limpiando interval de fallback');
          clearInterval(interval);
        };
      }
    }
  }, [user?.id]);

  // useEffect para cargar estado de auto-repetición al iniciar
  useEffect(() => {
    if (user && user.id) {
      getUserConfig().then(cfg => {
        // Verificar si el cliente tiene habilitada la auto-repetición por comercial
        const habilitado = cfg.autoRepeticionHabilitada !== false; // Por defecto true
        setAutoRepetirHabilitado(habilitado);

        // Solo activar si está habilitado Y el usuario lo activó previamente
        if (cfg.autoRepetir && habilitado) {
          setAutoRepetir(true);
        } else {
          setAutoRepetir(false);
        }
      }).catch(error => {
        console.error('Error cargando configuración de auto-repetición:', error);
      });
    }
  }, [user]);

  const abrirModalConfirmacion = (pedido) => {
    setPedidoAConfirmar(pedido);
    setObservacionesRecepcion('');
    setTieneQuejas(false);
    setShowConfirmacionModal(true);
  };

  const confirmarRecepcion = async () => {
    if (!pedidoAConfirmar) return;

    setLoading(true);
    try {
      // Actualizar el pedido con la confirmaciÃƒ³n de recepciÃƒ³n
      const updates = {
        estado: 'recibido',
        fechaRecepcion: new Date(),
        observacionesRecepcion: observacionesRecepcion.trim(),
        tieneQuejas: tieneQuejas,
        pedidoCerrado: true
      };

      await pedidoService.updatePedido(pedidoAConfirmar.id, updates);

      setMessage('RecepciÃƒ³n confirmada exitosamente. ¡Gracias por su feedback!');
      setShowConfirmacionModal(false);
      setPedidoAConfirmar(null);
      setObservacionesRecepcion('');
      setTieneQuejas(false);

    } catch (error) {
      console.error('Error al confirmar recepciÃƒ³n:', error);
      setMessage('Error al confirmar recepciÃƒ³n: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const eliminarPedido = async (pedido) => {
    // Solo permitir eliminar pedidos registrados (no ingresados al laboratorio)
    if (!['registrado', 'pendiente'].includes(pedido.estado)) {
      setMessage('Ã¢Å’ Solo se pueden eliminar pedidos registrados. Una vez ingresados al laboratorio, solo el admin puede eliminarlos.');
      return;
    }

    const confirmacion = window.confirm(
      `¿EstÃƒ¡ seguro que desea eliminar el pedido ${pedido.numeroPedido}?\n\nEsta acciÃƒ³n no se puede deshacer.`
    );

    if (!confirmacion) return;

    setLoading(true);
    try {
      await pedidoService.deletePedido(pedido.id || pedido._id);
      setMessage('Ã¢Å“... Pedido eliminado exitosamente');

      // Refrescar la lista si no estamos usando Firebase (que se actualiza automÃƒ¡ticamente)
      if (!useFirebase) {
        fetchPedidos();
      }
    } catch (error) {
      console.error('Error al eliminar pedido:', error);
      setMessage('Ã¢Å’ Error al eliminar pedido: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const verSeguimiento = async (pedido) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`/api/pedidos/${pedido._id}/notificaciones`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setPedidoSeleccionado(pedido);
      setTimelinePedido(response.data);
    } catch (error) {
      setMessage('Error al cargar seguimiento');
    }
  };

  const getEstadoClass = (estado) => {
    return `estado-badge estado-${estado}`;
  };

  const getEstadoTexto = (estado) => {
    const estadosTexto = {
      // 3 estados especÃƒ­ficos para cliente
      'registrado': 'Pedido Registrado',
      'ingresado_laboratorio': 'Pedido Ingresado a Laboratorio',
      'en_viaje': 'Pedido en Viaje',
      // Compatibilidad con estados antiguos
      'pendiente': 'Pedido Registrado',
      'en_proceso': 'Pedido Ingresado a Laboratorio',
      'listo': 'Pedido Ingresado a Laboratorio',
      'enviado': 'Pedido en Viaje',
      'entregado': 'Pedido en Viaje'
    };
    return estadosTexto[estado] || estado;
  };

  // Función mejorada para formatear fechas
  const formatDate = (date) => {
    if (!date) return '';

    try {
      let dateObj;

      // Si es un Timestamp de Firestore
      if (date && typeof date.toDate === 'function') {
        dateObj = date.toDate();
      }
      // Si es un objeto con seconds (Firestore Timestamp serializado)
      else if (date && typeof date === 'object' && date.seconds) {
        dateObj = new Date(date.seconds * 1000);
      }
      // Si es un string de fecha YYYY-MM-DD sin hora
      else if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
        // Extraer directamente del string para evitar problemas de timezone
        const [year, month, day] = date.split('-');
        return `${parseInt(day)}/${parseInt(month)}/${year}`;
      }
      else {
        dateObj = new Date(date);
      }

      if (isNaN(dateObj.getTime())) {
        return '';
      }

      // Formatear manualmente para evitar problemas de timezone con toLocaleDateString
      const day = dateObj.getDate();
      const month = dateObj.getMonth() + 1;
      const year = dateObj.getFullYear();
      return `${day}/${month}/${year}`;
    } catch (error) {
      console.error('Error formateando fecha:', error, date);
      return '';
    }
  };

  return (
    <>
      <ConnectivityStatus />
      <SyncNotification />
      <div className="dashboard">
        <div className="dashboard-header">
          <div className="dashboard-title">
            <img src="/logo-web.jpg" alt="GPDAN" />
            <div>
              <h1>Panel Cliente</h1>
              <p>GPDAN Argentina - Sistema de Pedidos</p>
            </div>
          </div>
          <div className="user-info">
            <span>Bienvenido, {user?.username || 'Usuario'}</span>
            <button onClick={onLogout} className="logout-btn">Cerrar Sesion</button>
          </div>
        </div>

        <div className="dashboard-content">
          <div className="sidebar">
            <h3>Acciones</h3>
            <button
              className="btn btn-primary"
              onClick={() => {
                const newShowForm = !showForm;
                setShowForm(newShowForm);
                if (newShowForm) {
                  getUserConfig(); // Actualizar configuración al abrir el formulario
                }
              }}
              style={{ marginBottom: '1rem' }}
            >
              {showForm ? 'Cancelar' : 'Nuevo Pedido'}
            </button>
            <button
              className={autoRepetir ? 'btn btn-success' : 'btn btn-secondary'}
              onClick={toggleAutoRepetir}
              style={{
                marginBottom: '1rem',
                opacity: autoRepetirHabilitado ? 1 : 0.6,
                cursor: autoRepetirHabilitado ? 'pointer' : 'not-allowed'
              }}
              disabled={!autoRepetirHabilitado}
              title={!autoRepetirHabilitado ? 'Deshabilitado por el área comercial' : ''}
            >
              {autoRepetir ? '🟢 Auto-repetición ON' : '⚪ Auto-repetición OFF'}
              {!autoRepetirHabilitado && ' 🔒'}
            </button>
            <button
              className="btn btn-success"
              onClick={confirmarTodosPedidosDia}
              disabled={loading}
              style={{ marginBottom: '1rem', width: '100%' }}
            >
              ✅ Confirmar Recepción del Día (Todos los Pedidos)
            </button>

            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-number">
                  {pedidos.filter(p => ['registrado', 'pendiente'].includes(p.estado)).length}
                </div>
                <div className="stat-label">Pedidos Registrados</div>
                <div className="stat-description">Creados pero aún no ingresados al laboratorio</div>
              </div>
              <div className="stat-card">
                <div className="stat-number">
                  {pedidos.filter(p => ['en_proceso', 'listo', 'ingresado_laboratorio'].includes(p.estado)).length}
                </div>
                <div className="stat-label">Ingresados a Laboratorio</div>
                <div className="stat-description">Recibidos y procesándose en laboratorio</div>
              </div>
              <div className="stat-card">
                <div className="stat-number">
                  {pedidos.filter(p => ['en_viaje', 'enviado', 'entregado'].includes(p.estado)).length}
                </div>
                <div className="stat-label">Pedidos en Viaje</div>
                <div className="stat-description">Terminados y enviados hacia destino</div>
              </div>
            </div>

            <div style={{ marginTop: '2rem' }}>
              <h3>Notificaciones</h3>
              {notificationsEnabled ? (
                <div className="notification-status-enabled">
                  <div className="status-icon">OK</div>
                  <div className="status-text">
                    <strong>Notificaciones Habilitadas</strong>
                    <p style={{ fontSize: '0.8rem', color: '#28a745', margin: '0.5rem 0' }}>
                      Recibiras recordatorios automaticos todos los dias.
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <button
                    className="btn btn-warning"
                    onClick={() => setShowNotificationSetup(true)}
                    style={{ width: '100%', marginBottom: '0.5rem' }}
                  >
                    Habilitar Notificaciones
                  </button>
                  <p style={{ fontSize: '0.8rem', color: '#856404', margin: '0.5rem 0' }}>
                    Habilita notificaciones para recibir recordatorios en tu celular.
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="main-content">
            {message && (
              <div className={message.includes('Error') ? 'error-message' : 'success-message'}>
                {message}
              </div>
            )}

            {showForm && (
              <div className="pedido-form">
                <h3 className="full-width">Nuevo Pedido</h3>

                {/* InformaciÃƒ³n general del pedido */}
                <div className="form-group">
                  <label>Fecha de Entrega:</label>
                  <input
                    type="date"
                    value={newPedido.fechaLlegadaDeseada}
                    onChange={(e) => {
                      const v = e.target.value;
                      // Crear fecha de la misma manera que en validarFechaLlegada para consistencia
                      const fechaParaValidacion = v ? v + 'T00:00:00' : v;
                      const val = validarFechaLlegada(fechaParaValidacion);
                      setNewPedido({ ...newPedido, fechaLlegadaDeseada: v });
                      if (!val.ok) {
                        setMessage(`Fecha no permitida: ${val.razon}`);
                      } else {
                        // Validar también horario límite
                        const valHorario = validarHorarioLimite(v);
                        if (!valHorario.ok) {
                          setMessage(`⏰ ${valHorario.razon}`);
                        } else {
                          setMessage('');
                        }
                      }
                    }}
                    required
                    min={new Date().toISOString().split('T')[0]}
                  />
                  <small style={{ color: '#666' }}>
                    Dias habilitados: {(getUserConfigSync().diasLlegadaActivos || []).join(', ')}. Anticipacion minima: {getUserConfigSync().anticipacionHoras} hs.
                  </small>

                  {/* Mostrar horarios límite si están configurados */}
                  {(() => {
                    const config = getUserConfigSync();
                    const limites = config?.limites;
                    if (limites && newPedido.fechaLlegadaDeseada) {
                      const ahora = new Date();
                      const diaActual = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'][ahora.getDay()];
                      const fechaLlegadaObj = new Date(newPedido.fechaLlegadaDeseada + 'T00:00:00');
                      const diaLlegada = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'][fechaLlegadaObj.getDay()];
                      const limiteHoy = limites[diaActual];

                      if (limiteHoy) {
                        let horarioLimite = limiteHoy.hasta;
                        let esCorteEspecifico = false;

                        if (limiteHoy.cortes && limiteHoy.cortes.length > 0) {
                          const corteEspecifico = limiteHoy.cortes.find(c => c.llegada === diaLlegada);
                          if (corteEspecifico) {
                            horarioLimite = corteEspecifico.hasta;
                            esCorteEspecifico = true;
                          }
                        }

                        return (
                          <div style={{
                            marginTop: '0.5rem',
                            padding: '0.75rem',
                            backgroundColor: '#fff3cd',
                            border: '1px solid #ffc107',
                            borderRadius: '4px',
                            fontSize: '0.9rem'
                          }}>
                            <strong>⏰ Horario límite:</strong> Hoy {diaActual} hasta las <strong>{horarioLimite} hs</strong>
                            {esCorteEspecifico && (
                              <div style={{ marginTop: '0.3rem', fontSize: '0.85rem', color: '#856404' }}>
                                (Horario específico para llegada el {diaLlegada})
                              </div>
                            )}
                          </div>
                        );
                      }
                    }
                    return null;
                  })()}
                </div>

                <div className="form-group full-width">
                  <label>Observaciones:</label>
                  <textarea
                    value={newPedido.observaciones}
                    onChange={(e) => setNewPedido({ ...newPedido, observaciones: e.target.value })}
                    rows="3"
                    placeholder="Observaciones adicionales..."
                  />
                </div>

                {/* SecciÃƒ³n para agregar items */}
                <div className="items-section">
                  <h4>Agregar Items al Pedido</h4>

                  <div className="form-group full-width">
                    <label>Seleccionar Raza:</label>
                    <div className="raza-selector">
                      {razas.map(raza => (
                        <div
                          key={raza.id}
                          className={`raza-option ${currentItem.raza === raza.id ? 'selected' : ''}`}
                          onClick={() => setCurrentItem({ ...currentItem, raza: raza.id })}
                        >
                          <img src={raza.image} alt={raza.name} className="raza-image" />
                          <div>{raza.name}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Cantidad de Dosis:</label>
                    <input
                      type="number"
                      value={currentItem.cantidad}
                      onChange={(e) => setCurrentItem({ ...currentItem, cantidad: e.target.value })}
                      min="1"
                      placeholder="Ej: 10"
                    />
                  </div>

                  <div className="form-group">
                    <label>Tipo de Dosis:</label>
                    <select
                      value={currentItem.tipoDosis}
                      onChange={(e) => setCurrentItem({ ...currentItem, tipoDosis: e.target.value })}
                    >
                      <option value="">Seleccionar...</option>
                      <option value="postcervical">Post-cervical</option>
                      <option value="tradicional">Tradicional</option>
                    </select>
                  </div>

                  <div className="full-width">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={agregarItem}
                    >
                      ➕ Agregar Item
                    </button>
                  </div>
                </div>

                {/* Lista de items agregados */}
                {newPedido.items.length > 0 && (
                  <div className="items-list">
                    <h4>Items en el Pedido ({newPedido.items.length})</h4>
                    {newPedido.items.map(item => (
                      <div key={item.id} className="item-card">
                        <div className="item-info">
                          <span className="item-raza">{item.raza}</span>
                          <span className="item-cantidad">{item.cantidad} dosis</span>
                          <span className="item-tipo">{item.tipoDosis}</span>
                        </div>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => eliminarItem(item.id)}
                        >
                          X
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="full-width pedido-actions">
                  {(() => {
                    const vf = validarFechaLlegada(newPedido.fechaLlegadaDeseada);
                    const motivo = !vf.ok ? vf.razon : (newPedido.items.length === 0 ? 'Agregue al menos un item' : '');
                    const disabled = loading || !vf.ok || newPedido.items.length === 0;
                    return (
                      <>
                        <button
                          type="button"
                          className="btn btn-success btn-xs"
                          disabled={disabled}
                          onClick={handleSubmit}
                          title={disabled ? `Bloqueado: ${motivo}` : ''}
                          style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
                        >
                          {loading ? 'Creando...' : 'Crear Pedido'}
                        </button>
                      </>
                    );
                  })()}

                  <button
                    type="button"
                    className="btn btn-secondary btn-xs"
                    onClick={() => {
                      setShowForm(false);
                      setNewPedido({
                        fechaLlegadaDeseada: '',
                        observaciones: '',
                        items: []
                      });
                      setCurrentItem({
                        raza: '',
                        cantidad: '',
                        tipoDosis: ''
                      });
                    }}
                    style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}

            <div className="pedidos-list">
              <h3>
                Mis Pedidos
                <button
                  onClick={() => setMostrarHistorial(!mostrarHistorial)}
                  className="btn btn-secondary btn-sm"
                  style={{ marginLeft: '1rem', fontSize: '0.8rem' }}
                >
                  {mostrarHistorial ? 'Ver Activos' : 'Ver Historial'}
                </button>
              </h3>
              {pedidos.length === 0 ? (
                <p>No tienes pedidos registrados.</p>
              ) : (
                pedidos
                  .filter(pedido => {
                    // Filtrar segÃƒºn vista actual
                    const estaCerrado = pedido.pedidoCerrado === true || pedido.estado === 'recibido';
                    return mostrarHistorial ? estaCerrado : !estaCerrado;
                  })
                  // Ya están ordenados por fecha descendente en fetchPedidos
                  .map(pedido => (
                    <div key={pedido._id || pedido.id} className="pedido-card">
                      <div className="pedido-header">
                        <span className="pedido-numero">{pedido.numeroPedido || 'N/A'}</span>
                        <span className={getEstadoClass(pedido.estado || 'registrado')}>
                          {getEstadoTexto(pedido.estado || 'registrado')}
                        </span>
                      </div>

                      <div className="pedido-details">
                        <div className="detail-item">
                          <span className="detail-label">Fecha Pedido:</span> {formatDate(pedido.fechaPedido) || 'N/A'}
                        </div>
                        <div className="detail-item">
                          <span className="detail-label">Fecha de Entrega:</span> {(() => {
                            console.log(`📅 Pedido ${pedido.numeroPedido}:`, {
                              fechaLlegadaDeseada: pedido.fechaLlegadaDeseada,
                              fechaLlegada: pedido.fechaLlegada,
                              fechaEntrega: pedido.fechaEntrega,
                              todasLasPropiedades: Object.keys(pedido)
                            });
                            return formatDate(pedido.fechaLlegadaDeseada) || 'No especificada';
                          })()}
                        </div>

                        {/* Mostrar items del pedido */}
                        <div className="detail-item full-width">
                          <span className="detail-label">Items del Pedido:</span>
                          {pedido.items && pedido.items.length > 0 ? (
                            <div className="pedido-items">
                              {pedido.items.map((item, index) => (
                                <div key={index} className="pedido-item">
                                  <span className="item-raza">{item.raza}</span>
                                  <span className="item-cantidad">{item.cantidad} dosis</span>
                                  <span className="item-tipo">({item.tipoDosis})</span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            // Compatibilidad con pedidos antiguos
                            <div className="pedido-items">
                              <div className="pedido-item">
                                <span className="item-raza">{pedido.raza || 'N/A'}</span>
                                <span className="item-cantidad">{pedido.cantidad || 0} dosis</span>
                                <span className="item-tipo">({pedido.tipoDosis || 'N/A'})</span>
                              </div>
                            </div>
                          )}
                        </div>

                        {pedido.observaciones && (
                          <div className="detail-item full-width">
                            <span className="detail-label">Observaciones:</span> {pedido.observaciones}
                          </div>
                        )}
                      </div>

                      {/* Mostrar recordatorios de confirmaciÃƒ³n */}
                      {pedido.requiereConfirmacion && !pedido.pedidoCerrado && (
                        <div className="detail-item full-width recordatorio-confirmacion">
                          <div className="alerta-confirmacion">
                            <span className="icono-alerta">Ã¢Å¡ Ã¯¸</span>
                            <div className="mensaje-alerta">
                              <strong>⚠️ Confirmación Pendiente</strong>
                              <p>Por favor confirme si ya recibiÃƒ³ este pedido.
                                {pedido.recordatoriosEnviados?.length > 0 &&
                                  ` (${pedido.recordatoriosEnviados.length} recordatorio${pedido.recordatoriosEnviados.length > 1 ? 's' : ''} enviado${pedido.recordatoriosEnviados.length > 1 ? 's' : ''})`}
                              </p>
                              {pedido.recordatoriosEnviados?.includes('5dias') && (
                                <p style={{ color: '#d32f2f', fontWeight: 'bold' }}>
                                  Ã¢° Este pedido se cerrarÃƒ¡ automÃƒ¡ticamente en 2 dÃƒ­as si no se confirma
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="pedido-actions">
                        <button
                          className="btn btn-info btn-sm"
                          onClick={() => verSeguimiento(pedido)}
                        >
                          🔍 Ver seguimiento
                        </button>

                        {(pedido.estado === 'entregado' || pedido.estado === 'en_viaje') && !pedido.pedidoCerrado && (
                          <button
                            className={`btn btn-success btn-sm ${pedido.requiereConfirmacion ? 'btn-pulsante' : ''}`}
                            onClick={() => abrirModalConfirmacion(pedido)}
                          >
                            ✅ Confirmar Recepción
                            {pedido.requiereConfirmacion && <span className="badge-urgente">!</span>}
                          </button>
                        )}

                        {['registrado', 'pendiente'].includes(pedido.estado) && (
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => eliminarPedido(pedido)}
                            title="Eliminar pedido (solo disponible antes del procesamiento)"
                          >
                            🗑️ Eliminar
                          </button>
                        )}

                        {pedido.pedidoCerrado && (
                          <div className="recepcion-confirmada">
                            <span className="badge badge-success">
                              Ã¢Å“... Pedido Recibido {pedido.tieneQuejas ? '(con observaciones)' : ''}
                            </span>
                            {pedido.fechaRecepcion && (
                              <small style={{ display: 'block', color: '#666', marginTop: '0.25rem' }}>
                                Confirmado el {formatDate(pedido.fechaRecepcion)}
                              </small>
                            )}
                            {pedido.fechaCierreAutomatico && (
                              <small style={{ display: 'block', color: '#ff9800', marginTop: '0.25rem' }}>
                                (Cerrado automÃƒ¡ticamente)
                              </small>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>

        {/* Modal de Seguimiento */}
        {pedidoSeleccionado && timelinePedido && (
          <div className="modal-overlay">
            <div className="modal-content seguimiento-modal">
              <div className="modal-header">
                <h4>Seguimiento de Pedido {pedidoSeleccionado.numeroPedido}</h4>
                <button
                  className="modal-close"
                  onClick={() => {
                    setPedidoSeleccionado(null);
                    setTimelinePedido(null);
                  }}
                >
                  Ãƒ-
                </button>
              </div>

              <div className="seguimiento-content">
                <div className="pedido-summary">
                  <div className="summary-item">
                    <strong>Pedido:</strong> {pedidoSeleccionado.numeroPedido}
                  </div>
                  <div className="summary-item">
                    <strong>Raza:</strong> {pedidoSeleccionado.raza}
                  </div>
                  <div className="summary-item">
                    <strong>Cantidad:</strong> {pedidoSeleccionado.cantidad} dosis
                  </div>
                  <div className="summary-item">
                    <strong>Tipo:</strong> {pedidoSeleccionado.tipoDosis}
                  </div>
                  <div className="summary-item">
                    <strong>Estado Actual:</strong>
                    <span className={getEstadoClass(pedidoSeleccionado.estado)}>
                      {getEstadoTexto(pedidoSeleccionado.estado)}
                    </span>
                  </div>
                </div>

                <div className="timeline-section">
                  <h5>Ã°Å¸"â€¹ Historial del Pedido</h5>
                  <div className="timeline">
                    {timelinePedido.timeline && timelinePedido.timeline.map((evento, index) => (
                      <div key={index} className={`timeline-item ${evento.estado}`}>
                        <div className="timeline-marker">
                          <span className="timeline-icon">
                            {evento.estado === 'creado' ? 'Ã°Å¸"' :
                              evento.estado === 'en_proceso' ? 'Ã°Å¸"¬' :
                                evento.estado === 'listo' ? 'Ã¢Å“...' :
                                  evento.estado === 'enviado' ? 'ðŸššÅ¡' :
                                    evento.estado === 'entregado' ? 'Ã°Å¸"¦' :
                                      evento.estado === 'recibido' ? 'Ã°Å¸Å½â€°' : 'Ã°Å¸"'}
                          </span>
                        </div>
                        <div className="timeline-content">
                          <div className="timeline-title">{evento.mensaje}</div>
                          <div className="timeline-date">
                            {formatDate(evento.fecha)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {timelinePedido.notificaciones && timelinePedido.notificaciones.length > 0 && (
                  <div className="notificaciones-section">
                    <h5>Ã°Å¸"§ Comunicaciones del Laboratorio</h5>
                    <div className="notificaciones-list">
                      {timelinePedido.notificaciones.map((notif, index) => (
                        <div key={index} className="notificacion-item">
                          <div className="notif-header">
                            <span className="notif-tipo">{notif.tipo === 'cambio_estado' ? '📊' : '📝'}</span>
                            <span className="notif-fecha">
                              {formatDate(notif.fecha)}
                            </span>
                          </div>
                          <div className="notif-mensaje">{notif.mensaje}</div>
                          <div className="notif-footer">
                            Enviado por: {notif.enviadoPor}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="modal-actions">
                  <button
                    className="btn btn-secondary"
                    onClick={() => {
                      setPedidoSeleccionado(null);
                      setTimelinePedido(null);
                    }}
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal de ConfirmaciÃƒ³n de RecepciÃƒ³n */}
        {showConfirmacionModal && pedidoAConfirmar && (
          <div className="modal-overlay">
            <div className="modal-content confirmacion-modal">
              <div className="modal-header">
                <h4>Confirmar Recepción del Pedido</h4>
                <button
                  className="modal-close"
                  onClick={() => {
                    setShowConfirmacionModal(false);
                    setPedidoAConfirmar(null);
                    setObservacionesRecepcion('');
                    setTieneQuejas(false);
                  }}
                >
                  Ãƒ-
                </button>
              </div>

              <div className="confirmacion-content">
                <div className="pedido-info">
                  <h5>Pedido: {pedidoAConfirmar.numeroPedido}</h5>
                  <p><strong>Cliente:</strong> {pedidoAConfirmar.clienteInfo?.empresa || 'Cliente'}</p>

                  {/* Mostrar items del pedido */}
                  <div className="items-recibidos">
                    <strong>Items recibidos:</strong>
                    {pedidoAConfirmar.items && pedidoAConfirmar.items.length > 0 ? (
                      <ul>
                        {pedidoAConfirmar.items.map((item, index) => (
                          <li key={index}>
                            {item.raza} - {item.cantidad} dosis ({item.tipoDosis})
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <ul>
                        <li>{pedidoAConfirmar.raza} - {pedidoAConfirmar.cantidad} dosis ({pedidoAConfirmar.tipoDosis})</li>
                      </ul>
                    )}
                  </div>
                </div>

                <div className="feedback-section">
                  <div className="form-group">
                    <label>
                      <input
                        type="checkbox"
                        checked={tieneQuejas}
                        onChange={(e) => setTieneQuejas(e.target.checked)}
                      />
                      <span style={{ marginLeft: '8px' }}>Tengo observaciones o quejas sobre este pedido</span>
                    </label>
                  </div>

                  <div className="form-group">
                    <label>Observaciones sobre la recepciÃƒ³n:</label>
                    <textarea
                      value={observacionesRecepcion}
                      onChange={(e) => setObservacionesRecepcion(e.target.value)}
                      rows="4"
                      placeholder={tieneQuejas ?
                        "Por favor, describa detalladamente cualquier problema encontrado con el pedido..." :
                        "Opcional: Comentarios adicionales sobre el pedido recibido..."
                      }
                      className={tieneQuejas ? 'required-field' : ''}
                    />
                    {tieneQuejas && (
                      <small className="help-text">
                        Sus observaciones nos ayudan a mejorar nuestro servicio. Por favor sea especÃƒ­fico.
                      </small>
                    )}
                  </div>
                </div>

                <div className="modal-actions">
                  <button
                    className="btn btn-success"
                    onClick={confirmarRecepcion}
                    disabled={loading || (tieneQuejas && !observacionesRecepcion.trim())}
                  >
                    {loading ? 'Confirmando...' : '✅ Confirmar Recepción'}
                  </button>
                  <button
                    className="btn btn-secondary"
                    onClick={() => {
                      setShowConfirmacionModal(false);
                      setPedidoAConfirmar(null);
                      setObservacionesRecepcion('');
                      setTieneQuejas(false);
                    }}
                  >
                    Cancelar
                  </button>
                </div>

                <div className="info-footer">
                  <small>
                    <strong>Importante:</strong> Una vez confirmada la recepciÃƒ³n, el pedido se cerrarÃƒ¡ definitivamente.
                    Si no confirma la recepciÃƒ³n en 7 dÃƒ­as, el pedido se cerrarÃƒ¡ automÃƒ¡ticamente.
                  </small>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal de Recordatorio */}
        {showRecordatorio && (
          <div className="modal-overlay recordatorio-overlay">
            <div className="modal-content recordatorio-modal">
              <div className="recordatorio-header">
                <div className="recordatorio-emoji">
                  {getMensajeRecordatorio(recordatorioTipo).emoji}
                </div>
                <h3>{getMensajeRecordatorio(recordatorioTipo).titulo}</h3>
              </div>

              <div className="recordatorio-content">
                <p className="recordatorio-mensaje">
                  {getMensajeRecordatorio(recordatorioTipo).mensaje}
                </p>

                <div className="recordatorio-info">
                  <div className="info-item">
                    <strong>Ã°Å¸"... Pedidos:</strong> Puedes realizarlos cualquier dÃƒ­a
                  </div>
                  <div className="info-item">
                    <strong>Ã¢° Procesamiento:</strong> Al dÃƒ­a siguiente de ser realizado
                  </div>
                  <div className="info-item">
                    <strong>Ã°Å¸­ Cronograma:</strong> SegÃƒºn programaciÃƒ³n del laboratorio
                  </div>
                </div>

                {pedidos.length > 0 && (
                  <div className="recordatorio-stats">
                    <h4>Ã°Å¸"Å  Tus estadÃƒ­sticas:</h4>
                    <div className="stats-recordatorio">
                      <div className="stat-recordatorio">
                        <span className="stat-number">{pedidos.length}</span>
                        <span className="stat-label">Total Pedidos</span>
                      </div>
                      <div className="stat-recordatorio">
                        <span className="stat-number">
                          {pedidos.filter(p => p.estado === 'registrado').length}
                        </span>
                        <span className="stat-label">Registrados</span>
                      </div>
                      <div className="stat-recordatorio">
                        <span className="stat-number">
                          {pedidos.filter(p => p.estado === 'en_viaje').length}
                        </span>
                        <span className="stat-label">En Viaje</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="recordatorio-actions">
                <button
                  className="btn btn-success btn-recordatorio"
                  onClick={() => {
                    cerrarRecordatorio();
                    setShowForm(true);
                  }}
                >
                  Ã°Å¸â€º' Hacer Pedido Ahora
                </button>
                <button
                  className={`btn ${autoRepetirHabilitado ? 'btn-info' : 'btn-secondary'} btn-recordatorio`}
                  onClick={() => {
                    cerrarRecordatorio();
                    // Programar recordatorio en 2 horas
                    setTimeout(() => {
                      setShowRecordatorio(true);
                      setRecordatorioTipo('recordatorio');
                    }, 2 * 60 * 60 * 1000); // 2 horas
                  }}
                >
                  ⏰ Recordar en 2 horas
                </button>
                <button
                  className="btn btn-secondary btn-recordatorio"
                  onClick={cerrarRecordatorio}
                >
                  ⏺ No mostrar hoy
                </button>
              </div>

              <div className="recordatorio-footer">
                <small>
                  Ã°Å¸'¡ <strong>Tip:</strong> Planifica tus pedidos con anticipaciÃƒ³n para asegurar la disponibilidad
                </small>
              </div>
            </div>
          </div>
        )}

        {/* Modal de ConfiguraciÃƒ³n de Notificaciones */}
        {showNotificationSetup && (
          <div className="modal-overlay">
            <div className="modal-content notification-setup-modal">
              <div className="modal-header">
                <h4>Ã°Å¸"± Configurar Notificaciones</h4>
                <button
                  className="modal-close"
                  onClick={() => setShowNotificationSetup(false)}
                >
                  Ãƒ-
                </button>
              </div>

              <div className="notification-setup-content">
                <div className="setup-intro">
                  <div className="setup-icon">Ã°Å¸"±</div>
                  <h3>¡Nunca mÃƒ¡s olvides hacer tus pedidos!</h3>
                  <p>Habilita las notificaciones para recibir recordatorios automÃƒ¡ticos en tu celular los dÃƒ­as de pedido.</p>
                </div>

                <div className="setup-benefits">
                  <h4>Ã¢Å“¨ Beneficios:</h4>
                  <ul>
                    <li>Ã°Å¸"... Recordatorios automÃƒ¡ticos los dÃƒ­as Lunes, Martes y SÃƒ¡bado</li>
                    <li>Ã¢° Notificaciones en diferentes horarios del dÃƒ­a</li>
                    <li>Ã°Å¸"± Funciona incluso cuando no tienes la pÃƒ¡gina abierta</li>
                    <li>Ã°Å¸"" Sonido y vibraciÃƒ³n para que no las pierdas</li>
                    <li>Ã°Å¸â€º' Acceso directo al formulario de pedidos</li>
                  </ul>
                </div>

                <div className="setup-instructions">
                  <h4>Ã°Å¸"â€¹ Instrucciones:</h4>
                  <ol>
                    <li>Haz clic en "Habilitar Notificaciones"</li>
                    <li>Tu navegador te pedirÃƒ¡ permiso - selecciona "Permitir"</li>
                    <li>¡Listo! RecibirÃƒ¡s recordatorios automÃƒ¡ticamente</li>
                  </ol>
                </div>

                <div className="setup-compatibility">
                  <h4>Ã°Å¸"± Compatibilidad:</h4>
                  <p>Funciona en:</p>
                  <div className="compatibility-list">
                    <span className="compat-item">Ã¢Å“... Chrome (Android/iOS)</span>
                    <span className="compat-item">Ã¢Å“... Firefox (Android)</span>
                    <span className="compat-item">Ã¢Å“... Safari (iOS 16.4+)</span>
                    <span className="compat-item">Ã¢Å“... Edge (Android)</span>
                  </div>
                </div>

                <div className="setup-actions">
                  <button
                    className="btn btn-success btn-large"
                    onClick={setupNotifications}
                    disabled={loading}
                  >
                    {loading ? 'Configurando...' : 'Ã°Å¸"" Habilitar Notificaciones'}
                  </button>
                  <button
                    className="btn btn-secondary"
                    onClick={() => setShowNotificationSetup(false)}
                  >
                    Ahora No
                  </button>
                </div>

                <div className="setup-privacy">
                  <small>
                    Ã°Å¸"' <strong>Privacidad:</strong> Solo enviamos recordatorios de pedidos.
                    Puedes deshabilitarlas en cualquier momento desde la configuraciÃƒ³n de tu navegador.
                  </small>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer con Copyright */}
        <footer className="dashboard-footer">
          <div className="footer-content">
            <p>&copy; 2025 Copyright by <strong>Autolink Solutions SRL</strong> - Todos los derechos reservados</p>
          </div>
        </footer>

        {/* Manual de usuario */}
        <ManualUsuario rol="cliente" />
      </div>
    </>
  );
};

export default ClienteDashboard;







