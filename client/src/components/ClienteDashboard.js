import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { pedidoService, notificationService, userService } from '../services/firebaseService';
// Solo Firebase en producciÃƒÂ³n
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

  // Estados para confirmaciÃƒÂ³n de recepciÃƒÂ³n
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

  // Filtrar razas segÃƒÂºn configuraciÃƒÂ³n del cliente
  // Filtrar razas segÃºn configuraciÃ³n del cliente (PROTEGIDO)
  const getRazasPermitidasSafe = () => {
    try {
      const userData = localStorage.getItem('user');
      if (!userData) return ['yorkshire', 'duroc', 'landrace'];
      const u = JSON.parse(userData);
      return u?.configPedido?.razasPermitidas || ['yorkshire', 'duroc', 'landrace'];
    } catch (error) {
      console.warn('Error obteniendo razas permitidas:', error);
      return ['yorkshire', 'duroc', 'landrace'];
    }
  };
  const razasPermitidas = getRazasPermitidasSafe();
  const razas = todasLasRazas.filter(r => razasPermitidas.includes(r.id));

  // Auto-repeticiÃƒÂ³n de pedidos (configurable por cliente)
  const [autoRepetir, setAutoRepetir] = useState(() => {
    try {
      return !!getUserConfig().autoRepetir;
    } catch {
      return false;
    }
  });

  const [recordatorioTipo, setRecordatorioTipo] = useState('');

  const toggleAutoRepetir = async () => {
    try {
      const u = JSON.parse(localStorage.getItem('user')) || {};
      const cfg = getUserConfig();
      const nuevo = !autoRepetir;
      const nuevoCfg = { ...cfg, autoRepetir: nuevo };
      await userService.updateUser(u.id, { configPedido: nuevoCfg });
      const actualizado = { ...u, configPedido: nuevoCfg };
      localStorage.setItem('user', JSON.stringify(actualizado));
      setAutoRepetir(nuevo);
      setMessage(nuevo ? 'Ã°Å¸â€Â Auto-repeticiÃƒÂ³n habilitada' : 'Ã°Å¸â€Â Auto-repeticiÃƒÂ³n deshabilitada');
      setTimeout(() => setMessage(''), 2500);
    } catch (e) {
      setMessage('Error actualizando auto-repeticiÃƒÂ³n: ' + (e.message || ''));
    }
  };

  // Stubs de recordatorios/notificaciones para compilar
  const initializeNotifications = () => {
    // InicializaciÃƒÂ³n ya cubierta por setupNotifications/notificationServicePush
    return true;
  };

  const verificarRecordatorio = () => {
    // LÃƒÂ³gica mÃƒÂ­nima: por defecto no mostrar recordatorio automÃƒÂ¡tico
    return { mostrar: false, tipo: 'morning' };
  };

  const getMensajeRecordatorio = (tipo) => {
    // Mensaje placeholder segÃƒÂºn tipo
    const map = {
      morning: 'Recordatorio de pedido (maÃƒÂ±ana) disponible.',
      afternoon: 'Recordatorio de pedido (tarde) disponible.',
      evening: 'Recordatorio de pedido (noche) disponible.'
    };
    return map[tipo] || 'Recordatorio de pedido disponible.';
  };

  const cerrarRecordatorio = () => {
    setShowRecordatorio(false);
    const ts = new Date().toISOString();
    setUltimaRecordatorio(ts);
    try { localStorage.setItem('ultimoRecordatorio', ts); } catch {}
  };

  // ValidaciÃƒÂ³n de horarios segÃƒÂºn configuraciÃƒÂ³n del cliente
  const getUserConfig = () => {
    try {
      const userData = localStorage.getItem('user');
      if (!userData) return getDefaultConfig();
      const u = JSON.parse(userData);
      if (!u || typeof u !== 'object') return getDefaultConfig();
      return u.configPedido || getDefaultConfig();
    } catch (error) {
      console.error('Error obteniendo configuraciÃ³n de usuario:', error);
      return getDefaultConfig();
    }
  };

  const getDefaultConfig = () => {
    return {
      autoRepetir: false,
      frecuencia: 'semanal',
      produceTodosLosDias: true,
      anticipacionHoras: 24,
      diasLlegadaActivos: ['martes','miercoles','jueves','viernes','sabado','domingo'],
      razasPermitidas: ['yorkshire', 'duroc', 'landrace'],
      limites: {
        lunes:    { hasta: '23:00', cortes: [{ llegada: 'martes', hasta: '12:00' }] },
        martes:   { hasta: '12:00', cortes: [{ llegada: 'miercoles', hasta: '12:00' }] },
        miercoles:{ hasta: '23:00', cortes: [{ llegada: 'jueves', hasta: '23:00' }] },
        jueves:   { hasta: '23:00', cortes: [{ llegada: 'viernes', hasta: '23:00' }] },
        viernes:  { hasta: '20:00', cortes: [{ llegada: 'sabado', hasta: '20:00' }] },
        sabado:   { hasta: '00:00', cortes: [] },
        domingo:  { hasta: '23:00', cortes: [{ llegada: 'lunes', hasta: '23:00' }] }
      }
    };
  };

  const getDayKey = (dateObj) => {
    const dias = ['domingo','lunes','martes','miercoles','jueves','viernes','sabado'];
    return dias[dateObj.getDay()];
  };

  const compareHHMM = (a, b) => {
    const [ah, am] = a.split(':').map(Number);
    const [bh, bm] = b.split(':').map(Number);
    if (ah !== bh) return ah - bh;
    return am - bm;
  };

  const puedeRealizarPedidos = () => {
    const cfg = getUserConfig();
    const ahora = new Date();
    const hoy = getDayKey(ahora);
    const hh = String(ahora.getHours()).padStart(2, '0');
    const mm = String(ahora.getMinutes()).padStart(2, '0');
    const horaActual = hh + ':' + mm;

    const reglaHoy = cfg.limites?.[hoy];
    if (!reglaHoy) return { puede: true, razon: '' };

    // Regla de horario informativa (no bloquea) 
  if (compareHHMM(horaActual, reglaHoy.hasta) > 0) { 
    return { puede: true, razon: '' }; 
  }). LÃƒÂ­mite ${reglaHoy.hasta} hs.` };
    }

    // Validar anticipaciÃƒÂ³n y dÃƒÂ­as de llegada con fecha seleccionada (si existe)
    if (newPedido?.fechaLlegadaDeseada) {
      const llegada = new Date(newPedido.fechaLlegadaDeseada);
      const diffHoras = (llegada.getTime() - ahora.getTime()) / (1000 * 60 * 60);
      if (diffHoras < cfg.anticipacionHoras) {
        return { puede: false, razon: `Se requieren ${cfg.anticipacionHoras} hs de anticipaciÃƒÂ³n.` };
      }
      const diaLlegada = getDayKey(llegada);
      if (Array.isArray(cfg.diasLlegadaActivos) && !cfg.diasLlegadaActivos.includes(diaLlegada)) {
        return { puede: false, razon: `El dÃƒÂ­a de llegada (${diaLlegada}) no estÃƒÂ¡ habilitado para este cliente.` };
      }
    }

    return { puede: true, razon: '' };
  };
  // Validar fecha de llegada segun configuracion del cliente
  const validarFechaLlegada = (fechaStr) => {
    try {
      const cfg = getUserConfig();
      if (!fechaStr) return { ok: false, razon: 'Seleccione una fecha de llegada' };
      const ahora = new Date();
      const llegada = new Date(fechaStr);
      const diffHoras = (llegada.getTime() - ahora.getTime()) / (1000 * 60 * 60);
      if (diffHoras < cfg.anticipacionHoras) {
        return { ok: false, razon: 'Se requieren ' + cfg.anticipacionHoras + ' hs de anticipacion' };
      }
      const diaLlegada = getDayKey(llegada);
      if (Array.isArray(cfg.diasLlegadaActivos) && !cfg.diasLlegadaActivos.includes(diaLlegada)) {
        return { ok: false, razon: 'El dia ' + diaLlegada + ' no esta habilitado' };
      }
      return { ok: true, razon: '' };
    } catch (e) {
      return { ok: true, razon: '' };
    }
  };

  const getDiasProduccion = () => {
    return 'Laboratorio produce todos los dÃƒÂ­as con 24hs de anticipaciÃƒÂ³n (configurable por cliente).';
  };

  // Configurar notificaciones
  const setupNotifications = async () => {
    try {
      const success = await notificationServicePush.initialize();
      setNotificationsEnabled(success);
      setShowNotificationSetup(false);
      
      if (success) {
        setMessage('Ã¢Å“â€¦ Notificaciones habilitadas correctamente');
        // Mostrar notificaciÃƒÂ³n de prueba
        notificationServicePush.showTestNotification();
      } else {
        setMessage('Ã¢ÂÅ’ No se pudieron habilitar las notificaciones');
      }
    } catch (error) {
      setMessage('Error configurando notificaciones: ' + error.message);
    }
  };

  // Enviar notificaciÃƒÂ³n de prueba
  const sendTestNotification = () => {
    if (notificationsEnabled) {
      notificationServicePush.showOrderReminder('morning');
      setMessage('Ã°Å¸â€œÂ± NotificaciÃƒÂ³n de prueba enviada');
    } else {
      setMessage('Ã¢ÂÅ’ Las notificaciones no estÃƒÂ¡n habilitadas');
    }
  };

  useEffect(() => {
    // Usar Firebase siempre en producciÃƒÂ³n
    setUseFirebase(true);
    
    // Usar Firebase siempre
    setupFirebaseListeners();

    // Verificar recordatorios al cargar
    const recordatorioGuardado = localStorage.getItem('ultimoRecordatorio');
    if (recordatorioGuardado) {
      setUltimaRecordatorio(recordatorioGuardado);
    }

    // Inicializar notificaciones push
    initializeNotifications();

    // Verificar si debe mostrar recordatorio
    const verificacion = verificarRecordatorio();
    if (verificacion.mostrar) {
      setRecordatorioTipo(verificacion.tipo);
      setShowRecordatorio(true);
    }

    // Configurar verificaciÃƒÂ³n periÃƒÂ³dica cada 30 minutos
    const intervaloRecordatorio = setInterval(() => {
      const verificacion = verificarRecordatorio();
      if (verificacion.mostrar) {
        setRecordatorioTipo(verificacion.tipo);
        setShowRecordatorio(true);
      }
    }, 30 * 60 * 1000); // 30 minutos

    // Listeners para sincronizaciÃƒÂ³n offline
    const handleSyncSuccess = (event) => {
      const { action } = event.detail;
      console.log('Ã°Å¸â€â€ž SincronizaciÃƒÂ³n exitosa, actualizando datos...', action.type);
      
      // Refrescar pedidos si se sincronizÃƒÂ³ una acciÃƒÂ³n relacionada
      if (['CREATE_PEDIDO', 'UPDATE_PEDIDO', 'CHANGE_ESTADO'].includes(action.type)) {
        fetchPedidos();
      }
    };

    const handleSyncComplete = (event) => {
      const { successful, failed } = event.detail;
      if (successful > 0) {
        setMessage(`Ã¢Å“â€¦ ${successful} acciones sincronizadas exitosamente`);
        setTimeout(() => setMessage(''), 3000);
      }
    };

    window.addEventListener('gpdan-sync-success', handleSyncSuccess);
    window.addEventListener('gpdan-sync-complete', handleSyncComplete);
    
    // Cleanup al desmontar
    return () => {
      if (unsubscribePedidos) {
        unsubscribePedidos();
      }
      if (intervaloRecordatorio) {
        clearInterval(intervaloRecordatorio);
      }
      window.removeEventListener('gpdan-sync-success', handleSyncSuccess);
      window.removeEventListener('gpdan-sync-complete', handleSyncComplete);
    };
  }, []);

  const setupFirebaseListeners = () => {
    const user = JSON.parse(localStorage.getItem('user'));
    if (!user || !user.id) {
      console.error('Usuario no vÃƒÂ¡lido:', user);
      return;
    }

    try {
      // Escuchar cambios en pedidos en tiempo real
      const unsubscribe = pedidoService.onPedidosChange(
        (pedidosActualizados) => {
          setPedidos(Array.isArray(pedidosActualizados) ? pedidosActualizados : []);
          setMessage(''); // Limpiar mensajes de error
        },
        user.id,
        user.role
      );
      
      setUnsubscribePedidos(() => unsubscribe);
    } catch (error) {
      console.error('Error configurando listeners Firebase:', error);
      // Fallback a fetch manual si falla el listener
      fetchPedidos();
    }
  };

  const fetchPedidos = async () => {
    try {
      const user = JSON.parse(localStorage.getItem('user'));
      if (!user || !user.id) {
        console.error('Usuario no vÃƒÂ¡lido para fetch:', user);
        setPedidos([]);
        return;
      }
      
      // Usar Firebase siempre
      const pedidosData = await pedidoService.getPedidos(user.id, user.role);
      
      // Asegurar que sea un array
      setPedidos(Array.isArray(pedidosData) ? pedidosData : []);
    } catch (error) {
      setMessage('Error al cargar pedidos');
      console.error('Error:', error);
      setPedidos([]); // Fallback a array vacÃƒÂ­o
    }
  };

  const validateForm = () => {
    const errors = [];
    
    if (!newPedido.fechaLlegadaDeseada) errors.push('Debe seleccionar una fecha de llegada');
    if (newPedido.items.length === 0) errors.push('Debe agregar al menos un item al pedido');
    
    return errors;
  };

  const validateCurrentItem = () => {
    const errors = [];
    
    if (!currentItem.raza) errors.push('Debe seleccionar una raza');
    if (!currentItem.cantidad || currentItem.cantidad <= 0) errors.push('Debe especificar una cantidad vÃƒÂ¡lida');
    if (!currentItem.tipoDosis) errors.push('Debe seleccionar el tipo de dosis');
    
    return errors;
  };

  const agregarItem = () => {
    const errors = validateCurrentItem();
    if (errors.length > 0) {
      setMessage(`Complete los siguientes campos: ${errors.join(', ')}`);
      return;
    }

    const nuevoItem = {
      id: Date.now(),
      raza: currentItem.raza,
      cantidad: parseInt(currentItem.cantidad),
      tipoDosis: currentItem.tipoDosis
    };

    setNewPedido(prev => ({
      ...prev,
      items: [...prev.items, nuevoItem]
    }));

    setCurrentItem({
      raza: '',
      cantidad: '',
      tipoDosis: ''
    });

    setMessage('Item agregado al pedido');
    setTimeout(() => setMessage(''), 2000);
  };

  const eliminarItem = (itemId) => {
    setNewPedido(prev => ({
      ...prev,
      items: prev.items.filter(item => item.id !== itemId)
    }));
  };

  // FunciÃƒÂ³n para limpiar datos y evitar campos undefined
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
          if (typeof value === 'object') {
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

  const handleSubmit = async () => {
    setLoading(true);
    setMessage('');

  // Validar fecha seleccionada antes de continuar
  const vf = validarFechaLlegada(newPedido.fechaLlegadaDeseada);
  if (!vf.ok) {
    setMessage('Fecha no permitida: ' + vf.razon);
    setLoading(false);
    return;
  }

  // Si no hay items, intentamos agregar el actual si esta completo
  if ((newPedido.items || []).length === 0) {
    const errs = validateCurrentItem();
    if (errs.length === 0 && currentItem && currentItem.raza && currentItem.cantidad && currentItem.tipoDosis) {
      agregarItem();
    } else {
      setMessage('Agregue al menos un item: seleccione raza, cantidad y tipo de dosis, y presione Agregar Item');
      setLoading(false);
      return;
    }
  }  // Verificar si se pueden realizar pedidos
    const verificacion = puedeRealizarPedidos();
    if (!verificacion.puede) {
      setMessage(`Ã¢ÂÅ’ ${verificacion.razon} ${getDiasProduccion()}`);
      setLoading(false);
      return;
    }

    // Validar formulario
    const errors = validateForm();
    if (errors.length > 0) {
      setMessage(`Por favor complete los siguientes campos: ${errors.join(', ')}`);
      setLoading(false);
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const user = JSON.parse(localStorage.getItem('user'));
      
      if (!user || !user.id) {
        throw new Error('Usuario no vÃƒÂ¡lido');
      }

      // Calcular fecha de procesamiento (dÃƒÂ­a siguiente)
      const fechaActual = new Date();
      const fechaProcesamiento = new Date(fechaActual);
      fechaProcesamiento.setDate(fechaActual.getDate() + 1);
      fechaProcesamiento.setHours(0, 0, 0, 0); // Inicio del dÃƒÂ­a siguiente

      // Preparar datos del pedido asegurando que no haya campos undefined
      const pedidoData = {
        fechaLlegadaDeseada: newPedido.fechaLlegadaDeseada || '',
        observaciones: newPedido.observaciones || '',
        items: newPedido.items || [],
        clienteId: user.id || '',
        fechaProcesamiento: fechaProcesamiento, // Nueva fecha para visibilidad en laboratorio
        visibleEnLaboratorio: false, // Se harÃƒÂ¡ visible al dÃƒÂ­a siguiente
        clienteInfo: {
          username: user.username || '',
          empresa: user.razonSocial || user.nombreFantasia || user.username || 'Cliente',
          email: user.email || '',
          telefono: user.telefono || ''
        }
      };

      // Limpiar datos para evitar campos undefined
      const cleanedData = cleanData(pedidoData);
      
      console.log('Datos del pedido a enviar:', cleanedData);
      
      // Usar Firebase siempre
      const created = await pedidoService.createPedido(cleanedData);
      // Cambiar estado inicial a 'en_proceso' como solicitado
      if (created && created.id) {
        try {
          await pedidoService.cambiarEstado(created.id, 'en_proceso', 'Pedido creado por cliente: pasa a en_proceso', user.id);
          setMessage('Pedido creado exitosamente (estado: en_proceso)');
        } catch (e) {
          console.warn('No se pudo cambiar el estado a en_proceso inmediatamente:', e?.message);
          setMessage('Pedido creado exitosamente (estado: pendiente)');
        }
        // Si auto-repeticiÃƒÂ³n estÃƒÂ¡ habilitada, guardar plantilla en el usuario
        try {
          if (autoRepetir) {
            const cfg = getUserConfig();
            const nuevaCfg = {
              ...cfg,
              autoRepetir: true,
              plantilla: {
                items: newPedido.items || [],
                observaciones: newPedido.observaciones || '',
                fechaLlegadaDeseada: newPedido.fechaLlegadaDeseada || '',
                diaLlegada: newPedido.fechaLlegadaDeseada ? getDayKey(new Date(newPedido.fechaLlegadaDeseada)) : null
              },
              // Marcar ÃƒÂºltima generaciÃƒÂ³n para referencia
              ultimaAutoRepeticion: new Date().toISOString()
            };
            await userService.updateUser(user.id, { configPedido: nuevaCfg });
            const uLocal = JSON.parse(localStorage.getItem('user')) || {};
            localStorage.setItem('user', JSON.stringify({ ...uLocal, configPedido: nuevaCfg }));
          }
        } catch (e2) {
          console.warn('No se pudo guardar plantilla de auto-repeticiÃƒÂ³n:', e2?.message);
        }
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
      
      // Solo refrescar si no estamos usando Firebase (que se actualiza automÃƒÂ¡ticamente)
      if (!useFirebase) {
        fetchPedidos();
      }
    } catch (error) {
      console.error('Error al crear pedido:', error);
      setMessage('Error al crear pedido: ' + (error.message || 'Error desconocido'));
    } finally {
      setLoading(false);
    }
  };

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
      // Actualizar el pedido con la confirmaciÃƒÂ³n de recepciÃƒÂ³n
      const updates = {
        estado: 'recibido',
        fechaRecepcion: new Date(),
        observacionesRecepcion: observacionesRecepcion.trim(),
        tieneQuejas: tieneQuejas,
        pedidoCerrado: true
      };

      await pedidoService.updatePedido(pedidoAConfirmar.id, updates);
      
      setMessage('RecepciÃƒÂ³n confirmada exitosamente. Ã‚Â¡Gracias por su feedback!');
      setShowConfirmacionModal(false);
      setPedidoAConfirmar(null);
      setObservacionesRecepcion('');
      setTieneQuejas(false);
      
    } catch (error) {
      console.error('Error al confirmar recepciÃƒÂ³n:', error);
      setMessage('Error al confirmar recepciÃƒÂ³n: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const eliminarPedido = async (pedido) => {
    // Solo permitir eliminar pedidos registrados (no ingresados al laboratorio)
    if (!['registrado', 'pendiente'].includes(pedido.estado)) {
      setMessage('Ã¢ÂÅ’ Solo se pueden eliminar pedidos registrados. Una vez ingresados al laboratorio, solo el admin puede eliminarlos.');
      return;
    }

    const confirmacion = window.confirm(
      `Ã‚Â¿EstÃƒÂ¡ seguro que desea eliminar el pedido ${pedido.numeroPedido}?\n\nEsta acciÃƒÂ³n no se puede deshacer.`
    );

    if (!confirmacion) return;

    setLoading(true);
    try {
      await pedidoService.deletePedido(pedido.id || pedido._id);
      setMessage('Ã¢Å“â€¦ Pedido eliminado exitosamente');
      
      // Refrescar la lista si no estamos usando Firebase (que se actualiza automÃƒÂ¡ticamente)
      if (!useFirebase) {
        fetchPedidos();
      }
    } catch (error) {
      console.error('Error al eliminar pedido:', error);
      setMessage('Ã¢ÂÅ’ Error al eliminar pedido: ' + error.message);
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
      // 3 estados especÃƒÂ­ficos para cliente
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

  // FunciÃƒÂ³n mejorada para formatear fechas
  const formatDate = (date) => {
    if (!date) return '';
    
    try {
      // Si es un Timestamp de Firestore
      if (date && typeof date.toDate === 'function') {
        return date.toDate().toLocaleDateString('es-AR');
      }
      
      // Si es un objeto con seconds (Firestore Timestamp serializado)
      if (date && typeof date === 'object' && date.seconds) {
        return new Date(date.seconds * 1000).toLocaleDateString('es-AR');
      }
      
      // Si es una fecha normal o string
      const dateObj = new Date(date);
      if (isNaN(dateObj.getTime())) {
        return '';
      }
      
      return dateObj.toLocaleDateString('es-AR');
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
          <button onClick={onLogout} className="logout-btn">Cerrar SesiÃ³n</button>
        </div>
      </div>

      <div className="dashboard-content">
        <div className="sidebar">
          <h3>Acciones</h3>
          <button 
            className="btn btn-primary" 
            onClick={() => setShowForm(!showForm)}
            style={{marginBottom: '1rem'}}
          >
            {showForm ? 'Cancelar' : 'Nuevo Pedido'}
          </button>
          <button
            className="btn btn-secondary"
            onClick={toggleAutoRepetir}
            style={{ marginBottom: '1rem' }}
          >
            {autoRepetir ? 'Auto-repeticiÃ³n ON' : 'Auto-repeticiÃ³n OFF'}
          </button>
          
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-number">
                {pedidos.filter(p => ['registrado', 'pendiente'].includes(p.estado)).length}
              </div>
              <div className="stat-label">Pedidos Registrados</div>
              <div className="stat-description">Creados pero aÃƒÂºn no ingresados al laboratorio</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">
                {pedidos.filter(p => ['en_proceso', 'listo', 'ingresado_laboratorio'].includes(p.estado)).length}
              </div>
              <div className="stat-label">Ingresados a Laboratorio</div>
              <div className="stat-description">Recibidos y procesÃƒÂ¡ndose en laboratorio</div>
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
                    RecibirÃ¡s recordatorios automÃ¡ticos todos los dÃ­as.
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
              
              {/* InformaciÃƒÂ³n general del pedido */}
              <div className="form-group">
                <label>Fecha de Llegada Deseada:</label>
                <input
                  type="date"
                  value={newPedido.fechaLlegadaDeseada}
                  onChange={(e) => {
                    const v = e.target.value;
                    const val = validarFechaLlegada(v);
                    setNewPedido({ ...newPedido, fechaLlegadaDeseada: v });
                    if (!val.ok) {
                      setMessage(`Fecha no permitida: ${val.razon}`);
                    } else {
                      setMessage('');
                    }
                  }}
                  required
                  min={new Date().toISOString().split('T')[0]}
                />
                <small style={{ color: '#666' }}>
                  DÃ­as habilitados: {(getUserConfig().diasLlegadaActivos || []).join(', ')}. AnticipaciÃ³n mÃ­nima: {getUserConfig().anticipacionHoras} hs.
                </small>
              </div>

              <div className="form-group full-width">
                <label>Observaciones:</label>
                <textarea
                  value={newPedido.observaciones}
                  onChange={(e) => setNewPedido({...newPedido, observaciones: e.target.value})}
                  rows="3"
                  placeholder="Observaciones adicionales..."
                />
              </div>

              {/* SecciÃƒÂ³n para agregar items */}
              <div className="items-section">
                <h4>Agregar Items al Pedido</h4>
                
                <div className="form-group full-width">
                  <label>Seleccionar Raza:</label>
                  <div className="raza-selector">
                    {razas.map(raza => (
                      <div 
                        key={raza.id}
                        className={`raza-option ${currentItem.raza === raza.id ? 'selected' : ''}`}
                        onClick={() => setCurrentItem({...currentItem, raza: raza.id})}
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
                    onChange={(e) => setCurrentItem({...currentItem, cantidad: e.target.value})}
                    min="1"
                    placeholder="Ej: 10"
                  />
                </div>

                <div className="form-group">
                  <label>Tipo de Dosis:</label>
                  <select
                    value={currentItem.tipoDosis}
                    onChange={(e) => setCurrentItem({...currentItem, tipoDosis: e.target.value})}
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
                    âž• Agregar Item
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
                  const disabled = loading;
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
                  // Filtrar segÃƒÂºn vista actual
                  const estaCerrado = pedido.pedidoCerrado === true || pedido.estado === 'recibido';
                  return mostrarHistorial ? estaCerrado : !estaCerrado;
                })
                .sort((a, b) => (a.fechaPedido > b.fechaPedido ? 1 : -1))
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
                      <span className="detail-label">Fecha Pedido:</span> {formatDate(pedido.fechaPedido)}
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Llegada Deseada:</span> {formatDate(pedido.fechaLlegadaDeseada)}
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
                  
                  {/* Mostrar recordatorios de confirmaciÃƒÂ³n */}
                  {pedido.requiereConfirmacion && !pedido.pedidoCerrado && (
                    <div className="detail-item full-width recordatorio-confirmacion">
                      <div className="alerta-confirmacion">
                        <span className="icono-alerta">Ã¢Å¡Â Ã¯Â¸Â</span>
                        <div className="mensaje-alerta">
                          <strong>ConfirmaciÃƒÂ³n Pendiente</strong>
                          <p>Por favor confirme si ya recibiÃƒÂ³ este pedido. 
                             {pedido.recordatoriosEnviados?.length > 0 && 
                              ` (${pedido.recordatoriosEnviados.length} recordatorio${pedido.recordatoriosEnviados.length > 1 ? 's' : ''} enviado${pedido.recordatoriosEnviados.length > 1 ? 's' : ''})`}
                          </p>
                          {pedido.recordatoriosEnviados?.includes('5dias') && (
                            <p style={{ color: '#d32f2f', fontWeight: 'bold' }}>
                              Ã¢ÂÂ° Este pedido se cerrarÃƒÂ¡ automÃƒÂ¡ticamente en 2 dÃƒÂ­as si no se confirma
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
                      Ã°Å¸â€œÂ Ver Seguimiento
                    </button>
                    
                    {(pedido.estado === 'entregado' || pedido.estado === 'en_viaje') && !pedido.pedidoCerrado && (
                      <button 
                        className={`btn btn-success btn-sm ${pedido.requiereConfirmacion ? 'btn-pulsante' : ''}`}
                        onClick={() => abrirModalConfirmacion(pedido)}
                      >
                        Ã¢Å“â€¦ Confirmar RecepciÃƒÂ³n
                        {pedido.requiereConfirmacion && <span className="badge-urgente">!</span>}
                      </button>
                    )}
                    
                    {['registrado', 'pendiente'].includes(pedido.estado) && (
                      <button 
                        className="btn btn-danger btn-sm"
                        onClick={() => eliminarPedido(pedido)}
                        title="Eliminar pedido (solo disponible antes del procesamiento)"
                      >
                        Ã°Å¸â€”â€˜Ã¯Â¸Â Eliminar
                      </button>
                    )}
                    
                    {pedido.pedidoCerrado && (
                      <div className="recepcion-confirmada">
                        <span className="badge badge-success">
                          Ã¢Å“â€¦ Pedido Recibido {pedido.tieneQuejas ? '(con observaciones)' : ''}
                        </span>
                        {pedido.fechaRecepcion && (
                          <small style={{ display: 'block', color: '#666', marginTop: '0.25rem' }}>
                            Confirmado el {formatDate(pedido.fechaRecepcion)}
                          </small>
                        )}
                        {pedido.fechaCierreAutomatico && (
                          <small style={{ display: 'block', color: '#ff9800', marginTop: '0.25rem' }}>
                            (Cerrado automÃƒÂ¡ticamente)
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
                Ãƒâ€”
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
                <h5>Ã°Å¸â€œâ€¹ Historial del Pedido</h5>
                <div className="timeline">
                  {timelinePedido.timeline && timelinePedido.timeline.map((evento, index) => (
                    <div key={index} className={`timeline-item ${evento.estado}`}>
                      <div className="timeline-marker">
                        <span className="timeline-icon">
                          {evento.estado === 'creado' ? 'Ã°Å¸â€œÂ' :
                           evento.estado === 'en_proceso' ? 'Ã°Å¸â€Â¬' :
                           evento.estado === 'listo' ? 'Ã¢Å“â€¦' :
                           evento.estado === 'enviado' ? 'ðŸššÅ¡' :
                           evento.estado === 'entregado' ? 'Ã°Å¸â€œÂ¦' :
                           evento.estado === 'recibido' ? 'Ã°Å¸Å½â€°' : 'Ã°Å¸â€œÂ'}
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
                  <h5>Ã°Å¸â€œÂ§ Comunicaciones del Laboratorio</h5>
                  <div className="notificaciones-list">
                    {timelinePedido.notificaciones.map((notif, index) => (
                      <div key={index} className="notificacion-item">
                        <div className="notif-header">
                          <span className="notif-tipo">{notif.tipo === 'cambio_estado' ? 'Ã°Å¸â€œÂ¢' : 'Ã°Å¸â€™Â¬'}</span>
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

      {/* Modal de ConfirmaciÃƒÂ³n de RecepciÃƒÂ³n */}
      {showConfirmacionModal && pedidoAConfirmar && (
        <div className="modal-overlay">
          <div className="modal-content confirmacion-modal">
            <div className="modal-header">
              <h4>Confirmar RecepciÃƒÂ³n del Pedido</h4>
              <button 
                className="modal-close"
                onClick={() => {
                  setShowConfirmacionModal(false);
                  setPedidoAConfirmar(null);
                  setObservacionesRecepcion('');
                  setTieneQuejas(false);
                }}
              >
                Ãƒâ€”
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
                  <label>Observaciones sobre la recepciÃƒÂ³n:</label>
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
                      Sus observaciones nos ayudan a mejorar nuestro servicio. Por favor sea especÃƒÂ­fico.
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
                  {loading ? 'Confirmando...' : 'Ã¢Å“â€¦ Confirmar RecepciÃƒÂ³n'}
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
                  <strong>Importante:</strong> Una vez confirmada la recepciÃƒÂ³n, el pedido se cerrarÃƒÂ¡ definitivamente.
                  Si no confirma la recepciÃƒÂ³n en 7 dÃƒÂ­as, el pedido se cerrarÃƒÂ¡ automÃƒÂ¡ticamente.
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
                  <strong>Ã°Å¸â€œâ€¦ Pedidos:</strong> Puedes realizarlos cualquier dÃƒÂ­a
                </div>
                <div className="info-item">
                  <strong>Ã¢ÂÂ° Procesamiento:</strong> Al dÃƒÂ­a siguiente de ser realizado
                </div>
                <div className="info-item">
                  <strong>Ã°Å¸ÂÂ­ Cronograma:</strong> SegÃƒÂºn programaciÃƒÂ³n del laboratorio
                </div>
              </div>

              {pedidos.length > 0 && (
                <div className="recordatorio-stats">
                  <h4>Ã°Å¸â€œÅ  Tus estadÃƒÂ­sticas:</h4>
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
                Ã°Å¸â€ºâ€™ Hacer Pedido Ahora
              </button>
              <button
                className="btn btn-info btn-recordatorio"
                onClick={() => {
                  cerrarRecordatorio();
                  // Programar recordatorio en 2 horas
                  setTimeout(() => {
                    const verificacion = verificarRecordatorio();
                    if (verificacion.mostrar) {
                      setRecordatorioTipo(verificacion.tipo);
                      setShowRecordatorio(true);
                    }
                  }, 2 * 60 * 60 * 1000);
                }}
              >
                Ã¢ÂÂ° Recordar en 2 horas
              </button>
              <button
                className="btn btn-secondary btn-recordatorio"
                onClick={cerrarRecordatorio}
              >
                Ã¢ÂÅ’ No mostrar hoy
              </button>
            </div>

            <div className="recordatorio-footer">
              <small>
                Ã°Å¸â€™Â¡ <strong>Tip:</strong> Planifica tus pedidos con anticipaciÃƒÂ³n para asegurar la disponibilidad
              </small>
            </div>
          </div>
        </div>
      )}

      {/* Modal de ConfiguraciÃƒÂ³n de Notificaciones */}
      {showNotificationSetup && (
        <div className="modal-overlay">
          <div className="modal-content notification-setup-modal">
            <div className="modal-header">
              <h4>Ã°Å¸â€œÂ± Configurar Notificaciones</h4>
              <button 
                className="modal-close"
                onClick={() => setShowNotificationSetup(false)}
              >
                Ãƒâ€”
              </button>
            </div>
            
            <div className="notification-setup-content">
              <div className="setup-intro">
                <div className="setup-icon">Ã°Å¸â€œÂ±</div>
                <h3>Ã‚Â¡Nunca mÃƒÂ¡s olvides hacer tus pedidos!</h3>
                <p>Habilita las notificaciones para recibir recordatorios automÃƒÂ¡ticos en tu celular los dÃƒÂ­as de pedido.</p>
              </div>

              <div className="setup-benefits">
                <h4>Ã¢Å“Â¨ Beneficios:</h4>
                <ul>
                  <li>Ã°Å¸â€œâ€¦ Recordatorios automÃƒÂ¡ticos los dÃƒÂ­as Lunes, Martes y SÃƒÂ¡bado</li>
                  <li>Ã¢ÂÂ° Notificaciones en diferentes horarios del dÃƒÂ­a</li>
                  <li>Ã°Å¸â€œÂ± Funciona incluso cuando no tienes la pÃƒÂ¡gina abierta</li>
                  <li>Ã°Å¸â€â€ Sonido y vibraciÃƒÂ³n para que no las pierdas</li>
                  <li>Ã°Å¸â€ºâ€™ Acceso directo al formulario de pedidos</li>
                </ul>
              </div>

              <div className="setup-instructions">
                <h4>Ã°Å¸â€œâ€¹ Instrucciones:</h4>
                <ol>
                  <li>Haz clic en "Habilitar Notificaciones"</li>
                  <li>Tu navegador te pedirÃƒÂ¡ permiso - selecciona "Permitir"</li>
                  <li>Ã‚Â¡Listo! RecibirÃƒÂ¡s recordatorios automÃƒÂ¡ticamente</li>
                </ol>
              </div>

              <div className="setup-compatibility">
                <h4>Ã°Å¸â€œÂ± Compatibilidad:</h4>
                <p>Funciona en:</p>
                <div className="compatibility-list">
                  <span className="compat-item">Ã¢Å“â€¦ Chrome (Android/iOS)</span>
                  <span className="compat-item">Ã¢Å“â€¦ Firefox (Android)</span>
                  <span className="compat-item">Ã¢Å“â€¦ Safari (iOS 16.4+)</span>
                  <span className="compat-item">Ã¢Å“â€¦ Edge (Android)</span>
                </div>
              </div>

              <div className="setup-actions">
                <button
                  className="btn btn-success btn-large"
                  onClick={setupNotifications}
                  disabled={loading}
                >
                  {loading ? 'Configurando...' : 'Ã°Å¸â€â€ Habilitar Notificaciones'}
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
                  Ã°Å¸â€â€™ <strong>Privacidad:</strong> Solo enviamos recordatorios de pedidos. 
                  Puedes deshabilitarlas en cualquier momento desde la configuraciÃƒÂ³n de tu navegador.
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





