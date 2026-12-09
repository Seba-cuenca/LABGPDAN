import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { pedidoService, notificationService, userService, animalService, dataloggerService } from '../services/firebaseService';
import { generarPedidosAutoRepeticion } from '../services/autoRepeticionService';
// Solo Firebase en producción
import { generatePedidoPDF, generateReportesPDF, generateAnimalFichaPDF } from '../services/pdfService';
import { generateGuiaPedidosDia } from '../services/pdfServiceMejorado';
import { offlineService } from '../services/offlineService';
import { emailService } from '../services/emailService';
import ConnectivityStatus from './ConnectivityStatus';
import SyncNotification from './SyncNotification';
import ManualUsuario from './ManualUsuario';
import TransporteDataloggerChart from './TransporteDataloggerChart';

const getPedidoItems = (pedido) => {
  if (pedido?.items && pedido.items.length > 0) {
    return pedido.items.map(item => ({
      raza: String(item.raza || pedido.raza || 'N/A').toLowerCase(),
      cantidad: parseInt(item.cantidad, 10) || 0,
      tipoDosis: item.tipoDosis || pedido.tipoDosis || 'tradicional',
      agd: !!item.agd
    }));
  }
  return [{
    raza: String(pedido?.raza || 'N/A').toLowerCase(),
    cantidad: parseInt(pedido?.cantidad, 10) || 0,
    tipoDosis: pedido?.tipoDosis || 'tradicional',
    agd: !!pedido?.agd
  }];
};

const tipoDosisNorm = (tipo) =>
  String(tipo || '').toLowerCase().includes('pos') ? 'postcervical' : 'tradicional';

const fechaPedidoKey = (valor) => {
  if (!valor) return '';
  if (typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}/.test(valor)) {
    return valor.slice(0, 10);
  }
  let d = null;
  if (valor instanceof Date) d = valor;
  else if (typeof valor.toDate === 'function') d = valor.toDate();
  else if (typeof valor.seconds === 'number') d = new Date(valor.seconds * 1000);
  else d = new Date(valor);
  if (!d || Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Semanas de domingo a sábado (como trabaja GPDAN).
// Clave de la semana: "S" + fecha del domingo, ej. "S2026-11-15"; ordena bien como texto.
const sumarDias = (fechaKey, dias) => {
  const [y, m, d] = fechaKey.split('-').map(Number);
  const f = new Date(Date.UTC(y, m - 1, d + dias));
  return `${f.getUTCFullYear()}-${String(f.getUTCMonth() + 1).padStart(2, '0')}-${String(f.getUTCDate()).padStart(2, '0')}`;
};

// "2026-11-18" (miércoles) -> "S2026-11-15" (el domingo de esa semana)
const semanaDe = (fechaKey) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fechaKey || '');
  if (!m) return '';
  const dia = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).getUTCDay(); // 0 = domingo
  return `S${sumarDias(fechaKey, -dia)}`;
};

// "S2026-11-15" -> { desde: "2026-11-15" (domingo), hasta: "2026-11-21" (sábado) }
const rangoDeSemana = (semanaKey) => {
  const m = /^S(\d{4}-\d{2}-\d{2})$/.exec(semanaKey || '');
  if (!m) return null;
  return { desde: m[1], hasta: sumarDias(m[1], 6) };
};

// "2026-11-13" -> "13/11"
const fechaCorta = (fechaKey) => (fechaKey ? `${fechaKey.slice(8, 10)}/${fechaKey.slice(5, 7)}` : '');

// Fecha que usan los gráficos: llegada deseada (como la guía de pedidos) o fecha de carga
const fechaGraficoDe = (pedido, fechaBase) => (fechaBase === 'pedido'
  ? fechaPedidoKey(pedido.fechaPedido || pedido.createdAt)
  : fechaPedidoKey(pedido.fechaLlegadaDeseada));

const pedidoCuentaEnGraficos = (pedido) => !['anulado', 'cancelado'].includes(pedido.estado);

// Número de semana como lo cuenta GPDAN: la semana 1 es la que contiene el 1 de enero
// (en 2026, del domingo 28/12/2025 al sábado 3/1/2026). "S2026-11-15" -> 47
const numeroSemana = (semanaKey) => {
  const rango = rangoDeSemana(semanaKey);
  if (!rango) return null;
  const [y, m, d] = rango.desde.split('-').map(Number);
  const domingo = Date.UTC(y, m - 1, d);
  const anio = Number(rango.hasta.slice(0, 4)); // la semana es del año en que termina
  const primeroDeEnero = new Date(Date.UTC(anio, 0, 1));
  const domingoSemana1 = Date.UTC(anio, 0, 1 - primeroDeEnero.getUTCDay());
  return Math.round((domingo - domingoSemana1) / (7 * 24 * 3600 * 1000)) + 1;
};

// "S2026-11-15" -> "Dom 15/11 al Sáb 21/11"
const fechasSemana = (semanaKey) => {
  const rango = rangoDeSemana(semanaKey);
  if (!rango) return semanaKey;
  return `Dom ${fechaCorta(rango.desde)} al Sáb ${fechaCorta(rango.hasta)}`;
};

// "S2026-11-15" -> "Sem 46 · Dom 15/11 al Sáb 21/11"
const etiquetaSemana = (semanaKey) => {
  const numero = numeroSemana(semanaKey);
  return numero ? `Sem ${numero} · ${fechasSemana(semanaKey)}` : fechasSemana(semanaKey);
};

// Días de la semana para el filtro de gráficos (índice = getDay(): 0 domingo ... 6 sábado)
const DIAS_GRAFICO = [
  { corto: 'Dom', plural: 'domingos' },
  { corto: 'Lun', plural: 'lunes' },
  { corto: 'Mar', plural: 'martes' },
  { corto: 'Mié', plural: 'miércoles' },
  { corto: 'Jue', plural: 'jueves' },
  { corto: 'Vie', plural: 'viernes' },
  { corto: 'Sáb', plural: 'sábados' }
];

// "2026-11-26" -> 4 (jueves)
const diaSemanaDeFecha = (fechaKey) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fechaKey || '');
  if (!m) return null;
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).getUTCDay();
};

// Colores fijos para las razas en el resumen por semana (mismo orden = mismo color)
// Colores de la granja: Duroc (DD) bordó, Landrace (LL) celeste, Yorkshire (YY) naranja
const COLORES_POR_RAZA = { duroc: '#7a1430', landrace: '#4fb3e8', yorkshire: '#f08a1c', hybrid: '#3f8f4a' };
const COLORES_RAZA = ['#6b4c9a', '#c0504d', '#5a6b7b', '#b5651d'];
const colorRaza = (raza, indice = 0) =>
  COLORES_POR_RAZA[String(raza || '').toLowerCase()] || COLORES_RAZA[indice % COLORES_RAZA.length];

const ESTADOS_GRAFICO = {
  registrado: 'Registrado',
  en_viaje: 'En viaje',
  recibido: 'Recibido'
};

const grupoEstadoGrafico = (pedido) => {
  if (pedido.estado === 'recibido' || pedido.pedidoCerrado === true) return 'recibido';
  if (['en_viaje', 'enviado', 'entregado'].includes(pedido.estado)) return 'en_viaje';
  return 'registrado';
};

// Título y unidad de cada gráfico
const GRAFICOS_DISPONIBLES = {
  'dosis-por-cliente': { titulo: 'Dosis por cliente', unidad: 'dosis', grupo: 'cliente' },
  'dosis-por-raza': { titulo: 'Dosis por raza', unidad: 'dosis', grupo: 'raza' },
  'dosis-por-semana': { titulo: 'Dosis por semana', unidad: 'dosis', grupo: 'semana' },
  'dosis-por-mes': { titulo: 'Dosis por mes', unidad: 'dosis', grupo: 'mes' },
  'dosis-por-laboratorio': { titulo: 'Dosis GPDAN vs AGD', unidad: 'dosis', grupo: 'laboratorio' },
  'raza-por-laboratorio': { titulo: 'Dosis por raza y laboratorio', unidad: 'dosis', grupo: 'raza y laboratorio' },
  'pedidos-por-cliente': { titulo: 'Pedidos por cliente', unidad: 'pedidos', grupo: 'cliente' },
  'pedidos-por-raza': { titulo: 'Pedidos por raza', unidad: 'pedidos', grupo: 'raza' },
  'pedidos-por-estado': { titulo: 'Pedidos por estado', unidad: 'pedidos', grupo: 'estado' },
  'pedidos-por-mes': { titulo: 'Pedidos por mes', unidad: 'pedidos', grupo: 'mes' },
  'pedidos-por-laboratorio': { titulo: 'Pedidos GPDAN vs AGD', unidad: 'pedidos', grupo: 'laboratorio' },
  'satisfaccion-por-cliente': { titulo: 'Satisfacción por cliente', unidad: '%', grupo: 'cliente' }
};

const crearResumenLab = () => ({
  pedidos: 0,
  dosis: 0,
  razas: { yorkshire: 0, duroc: 0, landrace: 0, hybrid: 0 },
  tipos: { postcervical: 0, tradicional: 0 }
});

const acumularItemsEnResumen = (resumen, items) => {
  if (!items.length) return;
  resumen.pedidos += 1;
  items.forEach(item => {
    resumen.dosis += item.cantidad;
    if (resumen.razas[item.raza] === undefined) resumen.razas[item.raza] = 0;
    resumen.razas[item.raza] += item.cantidad;
    resumen.tipos[tipoDosisNorm(item.tipoDosis)] += item.cantidad;
  });
};

const resumirPorLaboratorio = (pedidos) => {
  const gpdan = crearResumenLab();
  const agd = crearResumenLab();
  (pedidos || []).forEach(pedido => {
    const items = getPedidoItems(pedido);
    acumularItemsEnResumen(gpdan, items.filter(item => !item.agd));
    acumularItemsEnResumen(agd, items.filter(item => item.agd));
  });
  return { gpdan, agd };
};

const etiquetaLabPedido = (pedido) => {
  const items = getPedidoItems(pedido);
  const hasAgd = items.some(item => item.agd);
  const hasGpdan = items.some(item => !item.agd);
  if (hasAgd && hasGpdan) return 'MIXTO';
  if (hasAgd) return 'AGD';
  return 'GPDAN';
};

const LaboratorioDashboard = ({ user, onLogout }) => {
  const [pedidos, setPedidos] = useState([]);
  // Todos los pedidos, incluidos los recibidos/cerrados: los gráficos necesitan el historial completo
  const [todosLosPedidos, setTodosLosPedidos] = useState([]);
  const pedidosGraficos = todosLosPedidos.length ? todosLosPedidos : pedidos;
  const [selectedPedido, setSelectedPedido] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [activeTab, setActiveTab] = useState('pedidos');
  const [reportes, setReportes] = useState(null);
  const [analisisData, setAnalisisData] = useState(null);
  const [showSystemTools, setShowSystemTools] = useState(false);
  const [filtrosAnalisis, setFiltrosAnalisis] = useState({
    fechaInicio: '',
    fechaFin: '',
    cliente: '',
    raza: '',
    estado: '',
    laboratorio: 'todos'
  });
  const [tipoGrafico, setTipoGrafico] = useState('cantidad-por-cliente');
  const [periodoGrafico, setPeriodoGrafico] = useState('mes');
  const [clientes, setClientes] = useState([]);
  const [clientesEliminados, setClientesEliminados] = useState([]);
  const [mostrarEliminados, setMostrarEliminados] = useState(false);
  const [busquedaCliente, setBusquedaCliente] = useState('');
  const [showClienteForm, setShowClienteForm] = useState(false);
  const [clienteEditando, setClienteEditando] = useState(null);
  const [nuevoCliente, setNuevoCliente] = useState({
    cuit: '',
    razonSocial: '',
    nombreFantasia: '',
    email: '',
    telefono: '',
    direccion: '',
    ciudad: '',
    provincia: '',
    codigoPostal: '',
    contactoNombre: '',
    contactoTelefono: '',
    contactoEmail: '',
    observaciones: ''
  });
  const [emailModal, setEmailModal] = useState({ show: false, cliente: null, pedido: null });
  const [emailContent, setEmailContent] = useState({
    asunto: '',
    mensaje: ''
  });

  const [editandoPedido, setEditandoPedido] = useState(null);
  const [pedidoEditado, setPedidoEditado] = useState({});
  const [motivoCambio, setMotivoCambio] = useState('');
  const [notificacionModal, setNotificacionModal] = useState({ show: false, pedido: null });
  const [mensajeNotificacion, setMensajeNotificacion] = useState('');
  const [useFirebase, setUseFirebase] = useState(false);
  const [unsubscribePedidos, setUnsubscribePedidos] = useState(null);
  const [estadisticasQuejas, setEstadisticasQuejas] = useState(null);
  const [registrosDatalogger, setRegistrosDatalogger] = useState([]);
  const [clienteTransporteId, setClienteTransporteId] = useState(null);
  const [registroTransporteDetalle, setRegistroTransporteDetalle] = useState(null);
  const [loadingDatalogger, setLoadingDatalogger] = useState(false);
  const [transporteSerie, setTransporteSerie] = useState('ambos'); // ambos | temperatura | humedad
  const [transporteFiltroDesde, setTransporteFiltroDesde] = useState('');
  const [transporteFiltroHasta, setTransporteFiltroHasta] = useState('');
  const [transporteVentanaMin, setTransporteVentanaMin] = useState(0); // 0 = todo el viaje

  // Estados para sistema de operadores
  const [operadores, setOperadores] = useState([]);
  const [operadorActivo, setOperadorActivo] = useState(null);
  const [showOperadorSelector, setShowOperadorSelector] = useState(false);
  const [estadisticasOperadores, setEstadisticasOperadores] = useState({});

  // Estados para gráficos personalizados
  const [graficoConfig, setGraficoConfig] = useState({
    tipo: 'barras',
    datos: 'dosis-por-cliente',
    fechaBase: 'llegada',
    periodo: 'mes',
    filtroSemanas: [],
    filtroFechaDesde: '',
    filtroFechaHasta: '',
    filtroCliente: [], // ids de clientes elegidos; vacío = todos
    filtroRaza: [], // razas elegidas; vacío = todas
    filtroDias: [], // días de la semana elegidos (0 = domingo ... 6 = sábado); vacío = todos
    soloRazaExclusiva: false,
    filtroEstado: '',
    filtroLaboratorio: ''
  });
  const [datosGrafico, setDatosGrafico] = useState(null);
  const [buscarClienteGrafico, setBuscarClienteGrafico] = useState('');
  // Filtros de varios valores de los gráficos (vacío = todos). Aceptan también el formato viejo de un solo valor.
  const comoLista = (v) => (Array.isArray(v) ? v : (v ? [v] : []));
  const clientesElegidos = comoLista(graficoConfig.filtroCliente);
  const razasElegidas = comoLista(graficoConfig.filtroRaza);
  const diasElegidos = comoLista(graficoConfig.filtroDias);
  const pasaClienteGrafico = (p) => !clientesElegidos.length || clientesElegidos.includes(p.clienteId);
  const pasaRazaGrafico = (raza) => !razasElegidas.length || razasElegidas.includes(raza);
  const pasaDiaGrafico = (fechaKey) => {
    if (!diasElegidos.length) return true;
    const dia = diaSemanaDeFecha(fechaKey);
    return dia !== null && diasElegidos.includes(dia);
  };
  const alternarEnFiltro = (campo, valor) => {
    const actual = comoLista(graficoConfig[campo]);
    const nuevo = actual.includes(valor) ? actual.filter(v => v !== valor) : [...actual, valor];
    setGraficoConfig({ ...graficoConfig, [campo]: nuevo });
  };
  const [animales, setAnimales] = useState([]);
  const [ultimaActualizacionAnimales, setUltimaActualizacionAnimales] = useState(null);
  const [showAnimalForm, setShowAnimalForm] = useState(false);
  const [nuevoAnimal, setNuevoAnimal] = useState({
    animalId: '',
    nombre: '',
    raza: '',
    fechaNacimiento: '',
    propietario: '',
    observaciones: ''
  });

  // Estados para modal de perfil
  const [showPerfilModal, setShowPerfilModal] = useState(false);
  const [perfilData, setPerfilData] = useState({
    nombre: user?.nombre || '',
    email: user?.email || '',
    telefono: user?.telefono || ''
  });

  // Estados para filtros de fecha en guía de pedidos
  const [filtroFechaGuia, setFiltroFechaGuia] = useState({
    tipo: 'dia', // 'dia', 'semana', 'mes'
    fechaEspecifica: new Date().toISOString().split('T')[0],
    semanaInicio: '',
    semanaFin: '',
    mes: new Date().toISOString().slice(0, 7) // YYYY-MM
  });

  useEffect(() => {
    // Usar Firebase siempre en producción
    setUseFirebase(true);

    // Setup listeners (ahora es async)
    setupFirebaseListeners().catch(err => {
      console.error('Error setting up Firebase listeners:', err);
    });

    if (user.role === 'admin') {
      fetchReportes();
      fetchAnalisis();
      fetchClientes();
      fetchEstadisticasQuejas();
      fetchRegistrosDatalogger();

      // Ejecutar cierre automático de pedidos vencidos
      cerrarPedidosVencidos();

      // Verificar y enviar recordatorios de confirmación
      verificarRecordatoriosConfirmacion();

      // Cargar y actualizar datos de animales
      fetchAnimales();
      actualizarDatosAnimalesDiarios();

      // Inicializar sistema de operadores
      inicializarOperadores();
    } else {
      // Para usuarios de laboratorio, verificar si ya tienen operador asignado
      if (user.operadorId) {
        // Usuario ya es un operario específico
        const operador = {
          id: user.operadorId,
          nombre: user.operadorNombre,
          turno: user.turno
        };
        setOperadorActivo(operador);
        localStorage.setItem('operadorActivo', JSON.stringify(operador));
      } else if (user.username && user.username.startsWith('laboratorio')) {
        // Asignar operador automáticamente basado en el username
        const operadorMap = {
          'laboratorio1': { id: 'op1', nombre: 'Operador 1', turno: 'mañana' },
          'laboratorio2': { id: 'op2', nombre: 'Operador 2', turno: 'tarde' },
          'laboratorio3': { id: 'op3', nombre: 'Operador 3', turno: 'noche' },
          'laboratorio4': { id: 'op4', nombre: 'Operador 4', turno: 'extra' }
        };

        const operador = operadorMap[user.username];
        if (operador) {
          setOperadorActivo(operador);
          localStorage.setItem('operadorActivo', JSON.stringify(operador));
        } else {
          setShowOperadorSelector(true);
        }
      } else {
        // Mostrar selector de operador para usuarios genéricos
        setShowOperadorSelector(true);
      }
      inicializarOperadores();
    }

    // Listeners para sincronización offline
    const handleSyncSuccess = (event) => {
      const { action } = event.detail;
      console.log('🔄 Sincronización exitosa, actualizando datos...', action.type);

      // Refrescar datos según el tipo de acción
      if (['CREATE_PEDIDO', 'UPDATE_PEDIDO', 'CHANGE_ESTADO'].includes(action.type)) {
        fetchPedidos();
      }
      if (action.type === 'CREATE_CLIENTE') {
        fetchClientes();
      }
      if (user.role === 'admin') {
        fetchReportes();
        fetchAnalisis();
      }
    };

    const handleSyncComplete = (event) => {
      const { successful, failed } = event.detail;
      if (successful > 0) {
        setMessage(`✅ ${successful} acciones sincronizadas exitosamente`);
        setTimeout(() => setMessage(''), 3000);
      }
    };

    window.addEventListener('gpdan-sync-success', handleSyncSuccess);
    window.addEventListener('gpdan-sync-complete', handleSyncComplete);

    // Configurar actualización automática cada 12 horas
    const intervaloActualizacion = setInterval(() => {
      if (user.role === 'admin') {
        console.log('🤖 Ejecutando actualización automática de animales...');
        actualizarDatosAnimalesDiarios();
      }
    }, 12 * 60 * 60 * 1000); // 12 horas en milisegundos

    // Cleanup al desmontar
    return () => {
      if (unsubscribePedidos) {
        unsubscribePedidos();
      }
      if (intervaloActualizacion) {
        clearInterval(intervaloActualizacion);
      }
      window.removeEventListener('gpdan-sync-success', handleSyncSuccess);
      window.removeEventListener('gpdan-sync-complete', handleSyncComplete);
    };
  }, []);

  useEffect(() => {
    generarPedidosAutoRepeticion();
    const intervaloAuto = setInterval(() => {
      generarPedidosAutoRepeticion();
    }, 3 * 60 * 60 * 1000);
    return () => clearInterval(intervaloAuto);
  }, []);

  // Restaurar listeners de Firebase (admin/lab ve todos los pedidos)
  const setupFirebaseListeners = async () => {
    // Cargar usuarios para filtrar por clientes activos
    const usuarios = await userService.getUsers();
    const clientesActivos = usuarios.filter(u => u.role === 'cliente' && !u.eliminado && u.activo !== false).map(u => u.id);

    // Escuchar cambios en pedidos en tiempo real
    const unsubscribe = pedidoService.onPedidosChange(
      (pedidosActualizados) => {
        // Filtrar: NO mostrar pedidos recibidos ni de clientes eliminados/inactivos
        const pedidosFiltrados = pedidosActualizados.filter(p =>
          p.estado !== 'recibido' && p.pedidoCerrado !== true
        );

        setPedidos(pedidosFiltrados);
        setTodosLosPedidos(pedidosActualizados);
        setMessage(''); // Limpiar mensajes de error
      },
      null, // No filtrar por usuario (admin/lab ve todos)
      user.role
    );

    setUnsubscribePedidos(() => unsubscribe);
  };

  useEffect(() => {
    if (user.role === 'admin' && activeTab === 'analisis') {
      fetchAnalisis();
    }
  }, [filtrosAnalisis]);

  // Generar gráficos automáticamente cuando cambien los datos
  useEffect(() => {
    if (activeTab === 'graficos' && pedidosGraficos.length > 0) {
      generarDatosGrafico();
    }
  }, [activeTab, pedidos, todosLosPedidos, graficoConfig]);

  // Guard: evitar errores si user aun no esta disponible
  if (!user || !user.role) {
    return (
      <div style={{ padding: '1rem' }}>Cargando...</div>
    );
  }

  // La auto-repetición corre al abrir laboratorio/admin: copia los ítems
  // marcados para repetir, en cada día habilitado por Comercial, sin duplicar.

  const fetchReportes = async () => {
    try {
      // Generar reportes desde los datos de Firebase
      const pedidosData = await pedidoService.getPedidos();
      const usersData = await userService.getUsers();

      // Asegurar que sean arrays
      const pedidos = Array.isArray(pedidosData) ? pedidosData : [];
      const usuarios = Array.isArray(usersData) ? usersData : [];

      // Generar estadÃƒ­sticas bÃƒ¡sicas
      const porLaboratorio = resumirPorLaboratorio(pedidos);
      const estadisticasCliente = {};
      pedidos.forEach(pedido => {
        const clienteId = pedido.clienteId || pedido.clienteInfo?.username || 'sin-cliente';
        const nombre = pedido.clienteInfo?.empresa || pedido.cliente?.empresa || pedido.clienteInfo?.username || 'Cliente';
        if (!estadisticasCliente[clienteId]) {
          estadisticasCliente[clienteId] = {
            nombre,
            totalPedidos: 0,
            totalDosis: 0,
            dosisGpdan: 0,
            dosisAgd: 0,
            pedidosPendientes: 0,
            pedidosCompletados: 0
          };
        }
        const items = getPedidoItems(pedido);
        const dosis = items.reduce((sum, item) => sum + item.cantidad, 0);
        estadisticasCliente[clienteId].totalPedidos += 1;
        estadisticasCliente[clienteId].totalDosis += dosis;
        items.forEach(item => {
          if (item.agd) estadisticasCliente[clienteId].dosisAgd += item.cantidad;
          else estadisticasCliente[clienteId].dosisGpdan += item.cantidad;
        });
        if (['registrado', 'pendiente', 'en_proceso', 'listo'].includes(pedido.estado)) {
          estadisticasCliente[clienteId].pedidosPendientes += 1;
        }
        if (['entregado', 'recibido', 'en_viaje', 'enviado'].includes(pedido.estado) || pedido.pedidoCerrado) {
          estadisticasCliente[clienteId].pedidosCompletados += 1;
        }
      });

      // Fecha de carga de cada pedido ("2026-11-16"), para "Este mes", "Pedidos por mes" y recientes
      const fechaCarga = (p) => fechaPedidoKey(p.fechaPedido || p.createdAt);
      const mesActual = fechaPedidoKey(new Date()).slice(0, 7);

      // Días entre la carga y la llegada pedida (promedio de los pedidos que tienen las dos fechas)
      const diasAnticipacion = pedidos
        .map(p => {
          const carga = fechaCarga(p);
          const llegada = fechaPedidoKey(p.fechaLlegadaDeseada);
          if (!carga || !llegada) return null;
          const dias = (Date.parse(`${llegada}T00:00:00Z`) - Date.parse(`${carga}T00:00:00Z`)) / 86400000;
          return dias >= 0 && dias < 120 ? dias : null;
        })
        .filter(d => d !== null);
      const promedioDias = diasAnticipacion.length
        ? Math.round((diasAnticipacion.reduce((a, b) => a + b, 0) / diasAnticipacion.length) * 10) / 10
        : 0;

      // Últimos 12 meses por fecha de carga
      const meses = [];
      const hoy = new Date();
      for (let i = 11; i >= 0; i--) {
        const d = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
        meses.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
      }
      const nombresMes = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
      const pedidosPorMesData = meses.map(mes => pedidos.filter(p => fechaCarga(p).startsWith(mes)).length);

      const estaCerrado = (p) => p.estado === 'recibido' || p.pedidoCerrado === true;

      const reportesData = {
        resumen: {
          totalPedidos: pedidos.length,
          pedidosEsteMes: pedidos.filter(p => fechaCarga(p).startsWith(mesActual)).length,
          totalDosis: porLaboratorio.gpdan.dosis + porLaboratorio.agd.dosis,
          tiempoPromedioEntrega: promedioDias
        },
        porLaboratorio,
        estadisticasEstado: {
          registrado: pedidos.filter(p => !estaCerrado(p) && ['registrado', 'pendiente', 'en_proceso', 'listo'].includes(p.estado)).length,
          en_viaje: pedidos.filter(p => !estaCerrado(p) && ['en_viaje', 'enviado', 'entregado'].includes(p.estado)).length,
          'recibido / cerrado': pedidos.filter(estaCerrado).length
        },
        estadisticasRaza: {
          yorkshire: porLaboratorio.gpdan.razas.yorkshire + porLaboratorio.agd.razas.yorkshire,
          duroc: porLaboratorio.gpdan.razas.duroc + porLaboratorio.agd.razas.duroc,
          landrace: porLaboratorio.gpdan.razas.landrace + porLaboratorio.agd.razas.landrace
        },
        estadisticasTipoDosis: {
          postcervical: porLaboratorio.gpdan.tipos.postcervical + porLaboratorio.agd.tipos.postcervical,
          tradicional: porLaboratorio.gpdan.tipos.tradicional + porLaboratorio.agd.tipos.tradicional
        },
        estadisticasCliente,
        pedidosPorMes: {
          labels: meses.map(mes => `${nombresMes[Number(mes.slice(5, 7)) - 1]} ${mes.slice(2, 4)}`),
          data: pedidosPorMesData
        },
        pedidosRecientes: [...pedidos]
          .sort((a, b) => fechaCarga(b).localeCompare(fechaCarga(a)) || String(b.numeroPedido || '').localeCompare(String(a.numeroPedido || '')))
          .slice(0, 10)
          .map(pedido => {
          if (!pedido.clienteInfo?.empresa && !pedido.cliente?.empresa && pedido.clienteId) {
            const cliente = usuarios.find(u => u.id === pedido.clienteId);
            if (cliente) {
              return {
                ...pedido,
                lab: etiquetaLabPedido(pedido),
                clienteInfo: {
                  ...pedido.clienteInfo,
                  empresa: cliente.razonSocial || cliente.nombreFantasia || cliente.username,
                  username: cliente.username,
                  email: cliente.email
                }
              };
            }
          }
          return { ...pedido, lab: etiquetaLabPedido(pedido) };
        })
      };

      setReportes(reportesData);
    } catch (error) {
      console.error('Error al cargar reportes:', error);
      // Establecer datos vacÃƒ­os para evitar errores
      setReportes({
        resumen: { totalPedidos: 0, pedidosEsteMes: 0, totalDosis: 0, tiempoPromedioEntrega: 0 },
        porLaboratorio: { gpdan: crearResumenLab(), agd: crearResumenLab() },
        estadisticasEstado: { registrado: 0, en_viaje: 0 },
        estadisticasRaza: { yorkshire: 0, duroc: 0, landrace: 0 },
        estadisticasTipoDosis: { postcervical: 0, tradicional: 0 },
        estadisticasCliente: {},
        pedidosPorMes: { labels: [], data: [] },
        pedidosRecientes: []
      });
    }
  };

  const fetchAnalisis = async () => {
    try {
      // Generar anÃƒ¡lisis desde los datos de Firebase
      const pedidosData = await pedidoService.getPedidos();
      const usersData = await userService.getUsers();

      // Asegurar que sean arrays
      const pedidos = Array.isArray(pedidosData) ? pedidosData : [];
      const usuarios = Array.isArray(usersData) ? usersData : [];

      const analisisData = {
        datos: pedidos.flatMap(p => {
          const clienteEmpresa = (() => {
            let empresa = p.clienteInfo?.empresa || p.cliente?.empresa;
            if (!empresa && p.clienteId) {
              const cliente = usuarios.find(u => u.id === p.clienteId);
              if (cliente) {
                empresa = cliente.razonSocial || cliente.nombreFantasia || cliente.username;
              }
            }
            return empresa || 'Cliente';
          })();
          return getPedidoItems(p).map(item => ({
            id: p.id || p._id,
            numeroPedido: p.numeroPedido || 'N/A',
            fecha: p.createdAt || p.fechaPedido,
            cliente: p.clienteId,
            clienteEmpresa,
            raza: item.raza,
            cantidad: item.cantidad,
            tipoDosis: item.tipoDosis,
            estado: p.estado || 'pendiente',
            laboratorio: item.agd ? 'AGD' : 'GPDAN',
            tiempoProceso: p.estado === 'entregado' || p.estado === 'recibido' ? 2 : null
          }));
        }),
        filtros: {
          clientes: usuarios.filter(u => u.role === 'cliente').map(u => ({
            id: u.id,
            username: u.username,
            empresa: u.empresa || u.razonSocial || u.nombreFantasia
          })),
          razas: ['yorkshire', 'duroc', 'landrace', 'hybrid'],
          estados: ['pendiente', 'en_proceso', 'listo', 'enviado', 'entregado', 'recibido', 'registrado', 'en_viaje'],
          laboratorios: ['todos', 'GPDAN', 'AGD']
        }
      };

      setAnalisisData(analisisData);
    } catch (error) {
      console.error('Error al cargar anÃƒ¡lisis:', error);
      // Establecer datos vacÃƒ­os para evitar errores
      setAnalisisData({
        datos: [],
        filtros: {
          clientes: [],
          razas: ['yorkshire', 'duroc', 'landrace', 'hybrid'],
          estados: ['pendiente', 'en_proceso', 'listo', 'enviado', 'entregado', 'recibido', 'registrado', 'en_viaje'],
          laboratorios: ['todos', 'GPDAN', 'AGD']
        }
      });
    }
  };

  // Funciones de herramientas del sistema
  const handleVerifyUsers = async () => {
    setLoading(true);
    setMessage('');

    try {
      const result = await userService.verifySystemUsers();

      if (result.allPresent) {
        setMessage(`✅ Todos los usuarios del sistema están presentes (${result.present.length})`);
      } else {
        setMessage(`⚠️ Faltan ${result.missing.length} usuarios. Presentes: ${result.present.length}`);
      }

    } catch (error) {
      console.error('Error verificando usuarios:', error);
      setMessage(`❌ Error verificando usuarios: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSystemUsers = async () => {
    setLoading(true);
    setMessage('');

    try {
      console.log('🔧 Iniciando creación de usuarios del sistema...');
      const result = await userService.createSystemUsers();

      if (result.created > 0) {
        setMessage(`✅ ${result.created} usuarios creados exitosamente. ${result.skipped} ya existían.`);
      } else {
        setMessage(`ℹ️ Todos los usuarios ya existían (${result.total} usuarios verificados).`);
      }

    } catch (error) {
      console.error('Error creando usuarios:', error);
      setMessage(`❌ Error creando usuarios: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const aplicarFiltros = () => {
    fetchAnalisis();
  };

  const limpiarFiltros = () => {
    setFiltrosAnalisis({
      fechaInicio: '',
      fechaFin: '',
      cliente: '',
      raza: '',
      estado: '',
      laboratorio: 'todos'
    });
    setTimeout(() => fetchAnalisis(), 100);
  };

  const fetchClientes = async () => {
    try {
      // Obtener TODOS los clientes (incluyendo eliminados) para el admin
      const usersData = await userService.getUsers(true); // true = incluir eliminados
      const clientesData = usersData.filter(u => u.role === 'cliente');

      // Separar activos y eliminados
      const activos = clientesData.filter(c => !c.eliminado);
      const eliminados = clientesData.filter(c => c.eliminado === true);

      console.log('ðŸ‘¥ Clientes cargados:', { activos: activos.length, eliminados: eliminados.length });

      setClientes(activos);
      setClientesEliminados(eliminados);
    } catch (error) {
      console.error('Error al cargar clientes:', error);
    }
  };

  const eliminarClientePermanentemente = async (cliente) => {
    if (!window.confirm(`¿Eliminar PERMANENTEMENTE a "${cliente.razonSocial}"?\n\nEsta acción NO se puede deshacer.`)) {
      return;
    }

    const motivo = prompt('Ingrese el motivo de la eliminación permanente:');
    if (!motivo) {
      setMessage('Debe especificar un motivo');
      return;
    }

    setLoading(true);
    try {
      await userService.deleteUserPermanently(cliente.id);
      setMessage(`Cliente "${cliente.razonSocial}" eliminado permanentemente del sistema`);
      fetchClientes();
    } catch (error) {
      console.error('Error al eliminar permanentemente:', error);
      setMessage(`Error: ${error.message}`);
    } finally {
      setLoading(false);
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const crearCliente = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Crear cliente en Firebase
      const password = Math.random().toString(36).slice(-8);
      const username = `cliente_${nuevoCliente.cuit.replace(/[^0-9]/g, '')}`;

      await userService.createUser({
        ...nuevoCliente,
        empresa: nuevoCliente.razonSocial?.trim() || nuevoCliente.nombreFantasia?.trim() || username,
        username: username,
        password: password,
        role: 'cliente',
        activo: true,
        bloqueado: false,
        credencialesGeneradas: {
          usuario: username,
          password: password
        },
        configPedido: {
          autoRepetir: false,
          autoRepeticionHabilitada: true,
          anticipacionHoras: 24,
          anticipacionPorDia: {
            lunes: 24, martes: 24, miercoles: 24, jueves: 24, viernes: 24, sabado: 24, domingo: 24
          },
          diasLlegadaActivos: ['martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'],
          razasPermitidas: ['yorkshire', 'duroc', 'landrace']
        }
      });

      setMessage(`Cliente creado exitosamente. Usuario: ${username} / Password: ${password}`);
      fetchClientes();

      setNuevoCliente({
        cuit: '',
        razonSocial: '',
        nombreFantasia: '',
        email: '',
        telefono: '',
        direccion: '',
        ciudad: '',
        provincia: '',
        codigoPostal: '',
        contactoNombre: '',
        contactoTelefono: '',
        contactoEmail: '',
        observaciones: ''
      });
      setShowClienteForm(false);
    } catch (error) {
      console.error('Error al crear cliente:', error);
      setMessage('Error al crear cliente: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleClienteActivo = async (clienteId, activo) => {
    try {
      await userService.updateUser(clienteId, { activo });
      setMessage(`Cliente ${activo ? 'activado' : 'desactivado'} exitosamente`);
      fetchClientes();
    } catch (error) {
      setMessage('Error al actualizar cliente: ' + (error.message || ''));
    }
  };

  const abrirEmailOutlook = (cliente, pedido = null) => {
    const user = JSON.parse(localStorage.getItem('user'));
    const remitente = user?.email || 'laboratorio@gpdan.com.ar';
    const destinatario = cliente?.email || '';

    const asunto = pedido ?
      `GPDAN - Actualización de Pedido ${pedido.numeroPedido}` :
      'GPDAN - Comunicación del Laboratorio';

    const cuerpo = pedido ?
      `Estimado/a cliente,

Le informamos sobre el estado de su pedido ${pedido.numeroPedido}:

Estado actual: ${pedido.estado.replace('_', ' ')}
Raza: ${pedido.raza}
Cantidad: ${pedido.cantidad} dosis
Tipo de dosis: ${pedido.tipoDosis}
Fecha de pedido: ${new Date(pedido.fechaPedido).toLocaleDateString('es-AR')}

${pedido.animalId ? `
Información del animal:
- ID/Caravana: ${pedido.animalId}
- Nombre: ${pedido.animalNombre}
- Propietario: ${pedido.propietario}
` : ''}

Saludos cordiales,
${user?.username || 'Equipo GPDAN'}
GPDAN Argentina
Teléfono: [COMPLETAR]
Email: ${remitente}` :
      `Estimado/a cliente,

Nos comunicamos desde GPDAN Argentina.

[ESCRIBA SU MENSAJE AQUÃƒ]

Saludos cordiales,
${user?.username || 'Equipo GPDAN'}
GPDAN Argentina
Teléfono: [COMPLETAR]
Email: ${remitente}`;

    // Crear enlace mailto para abrir Outlook
    const mailtoLink = `mailto:${destinatario}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;

    // Abrir Outlook
    window.location.href = mailtoLink;

    setMessage(`Abriendo Outlook para enviar email a ${cliente?.empresa || 'cliente'}...`);
  };

  const enviarEmail = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      await axios.post('/api/enviar-email', {
        clienteId: emailModal.cliente._id,
        pedidoId: emailModal.pedido?._id,
        asunto: emailContent.asunto,
        mensaje: emailContent.mensaje
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setMessage('Email enviado exitosamente');
      setEmailModal({ show: false, cliente: null, pedido: null });
      setEmailContent({ asunto: '', mensaje: '' });
    } catch (error) {
      setMessage('Error al enviar email');
    } finally {
      setLoading(false);
    }
  };

  const generarPDF = async (pedido) => {
    try {
      setLoading(true);

      // Obtener información del cliente
      const cliente = pedido.cliente || { empresa: 'Cliente', email: 'N/A' };

      // Generar PDF usando el servicio con todos los pedidos para estadÃƒ­sticas
      const pdf = await generatePedidoPDF(pedido, cliente, pedidos);

      // Descargar PDF
      pdf.save(`GPDAN_Pedido_${pedido.numeroPedido}.pdf`);

      setMessage('PDF generado y descargado exitosamente');
    } catch (error) {
      setMessage('Error al generar PDF: ' + error.message);
      console.error('Error generando PDF:', error);
    } finally {
      setLoading(false);
    }
  };

  const generarFichaAnimal = async (pedido) => {
    try {
      setLoading(true);

      // Verificar que el pedido tenga información del animal
      if (!pedido.animalId) {
        setMessage('Este pedido no tiene información del animal');
        return;
      }

      // Obtener información del cliente
      const cliente = pedido.cliente || { empresa: 'Cliente', email: 'N/A' };

      // Generar ficha del animal con estadÃƒ­sticas
      const pdf = await generateAnimalFichaPDF(pedido, cliente, pedidos);

      // Descargar PDF
      pdf.save(`GPDAN_Ficha_Animal_${pedido.animalId}_${pedido.animalNombre || 'Animal'}.pdf`);

      setMessage('Ficha del animal generada y descargada exitosamente');
    } catch (error) {
      setMessage('Error al generar ficha del animal: ' + error.message);
      console.error('Error generando ficha:', error);
    } finally {
      setLoading(false);
    }
  };

  const generarReportesPDF = async () => {
    try {
      setLoading(true);

      if (!reportes) {
        setMessage('No hay datos de reportes disponibles');
        return;
      }

      // Generar PDF de reportes
      const pdf = await generateReportesPDF(reportes);

      // Descargar PDF
      pdf.save(`GPDAN_Reportes_${new Date().toISOString().split('T')[0]}.pdf`);

      setMessage('Reporte PDF generado y descargado exitosamente');
    } catch (error) {
      setMessage('Error al generar reporte PDF: ' + error.message);
      console.error('Error generando reporte PDF:', error);
    } finally {
      setLoading(false);
    }
  };

  // Función para filtrar pedidos por fecha según el filtro seleccionado
  const filtrarPedidosPorFecha = (pedidos, filtro) => {
    console.log('🔍 Filtrando pedidos:', { totalPedidos: pedidos?.length, filtro });

    if (!pedidos || pedidos.length === 0) {
      console.log('❌ No hay pedidos para filtrar');
      return [];
    }

    // Si no hay filtro específico, devolver todos los pedidos registrados
    if (!filtro || !filtro.tipo) {
      console.log('⚠️ No hay filtro, devolviendo pedidos registrados');
      return pedidos.filter(p => ['registrado', 'pendiente', 'en_proceso', 'listo'].includes(p.estado));
    }

    const pedidosFiltrados = pedidos.filter(pedido => {
      let fechaLlegadaStr = '';
      let fecha = null;

      if (!pedido.fechaLlegadaDeseada) {
        console.log(`⚠️ Pedido ${pedido.numeroPedido} sin fechaLlegadaDeseada`);
        return false;
      }

      if (typeof pedido.fechaLlegadaDeseada === 'string') {
        // Si es string (ej: "2025-12-03"), usarlo directamente (cortando hora si la tiene)
        fechaLlegadaStr = pedido.fechaLlegadaDeseada.split('T')[0];
      } else {
        // Si es objeto Date o Timestamp
        if (pedido.fechaLlegadaDeseada.toDate) {
          fecha = pedido.fechaLlegadaDeseada.toDate(); // Firestore Timestamp
        } else if (pedido.fechaLlegadaDeseada instanceof Date) {
          fecha = pedido.fechaLlegadaDeseada;
        } else {
          fecha = new Date(pedido.fechaLlegadaDeseada);
        }

        if (!fecha || isNaN(fecha.getTime())) {
          console.log(`⚠️ Pedido ${pedido.numeroPedido} sin fecha válida`);
          return false;
        }

        // Usar fecha LOCAL para objetos Date/Timestamp
        const year = fecha.getFullYear();
        const month = String(fecha.getMonth() + 1).padStart(2, '0');
        const day = String(fecha.getDate()).padStart(2, '0');
        fechaLlegadaStr = `${year}-${month}-${day}`;
      }

      console.log(`📅 Pedido ${pedido.numeroPedido}: fechaLlegada=${fechaLlegadaStr} (Local), filtro=${filtro.fechaEspecifica}, estado=${pedido.estado}`);

      let cumpleFiltro = false;
      switch (filtro.tipo) {
        case 'dia':
          // Comparación EXACTA de fechas
          cumpleFiltro = fechaLlegadaStr === filtro.fechaEspecifica;
          break;

        case 'semana':
          if (!filtro.semanaInicio || !filtro.semanaFin) {
            cumpleFiltro = true;
          } else {
            cumpleFiltro = fechaLlegadaStr >= filtro.semanaInicio && fechaLlegadaStr <= filtro.semanaFin;
          }
          break;

        case 'mes':
          if (!filtro.mes) {
            cumpleFiltro = true;
          } else {
            cumpleFiltro = fechaLlegadaStr.startsWith(filtro.mes);
          }
          break;

        default:
          cumpleFiltro = true;
      }

      // Incluir todos los estados relevantes para la guía del día, incluso si ya fueron procesados
      const esEstadoProcesable = ['registrado', 'pendiente', 'en_proceso', 'listo', 'en_viaje', 'entregado', 'recibido'].includes(pedido.estado);
      const incluir = cumpleFiltro && esEstadoProcesable;

      return incluir;
    });

    console.log(`✅ Pedidos filtrados: ${pedidosFiltrados.length} de ${pedidos.length}`);
    return pedidosFiltrados;
  };

  const generarGuiaPedidosDia = async (laboratorio = 'GPDAN') => {
    try {
      console.log(`🚀 Iniciando generación de guía de pedidos ${laboratorio}...`);
      setLoading(true);

      console.log('📊 Estado actual:', {
        pedidos: pedidos?.length,
        filtroFechaGuia,
        laboratorio,
        generateGuiaPedidosDia: typeof generateGuiaPedidosDia
      });

      // La guía de un día ya cerrado también tiene que salir completa: usar todos los pedidos,
      // no solo los activos (filtrarPedidosPorFecha ya incluye los recibidos)
      if (!pedidosGraficos || pedidosGraficos.length === 0) {
        console.log('❌ No hay pedidos disponibles');
        setMessage('No hay pedidos disponibles para generar la guía');
        return;
      }

      // Filtrar pedidos según el filtro de fecha seleccionado
      console.log('🔄 Filtrando pedidos...');
      const pedidosFiltrados = filtrarPedidosPorFecha(pedidosGraficos, filtroFechaGuia);

      if (pedidosFiltrados.length === 0) {
        console.log('❌ No hay pedidos filtrados');
        setMessage('No hay pedidos en el rango de fechas seleccionado');
        return;
      }

      const quiereAgd = laboratorio === 'AGD';
      const pedidosDelLab = pedidosFiltrados.filter(pedido => {
        if (pedido.items && pedido.items.length > 0) {
          return pedido.items.some(item => !!item.agd === quiereAgd);
        }
        return !!pedido.agd === quiereAgd;
      });

      if (pedidosDelLab.length === 0) {
        setMessage(`No hay items de ${laboratorio} en el rango de fechas seleccionado`);
        return;
      }

      console.log(`✅ ${pedidosDelLab.length} pedidos de ${laboratorio}, generando PDF...`);

      // Determinar la fecha para el PDF según el tipo de filtro
      let fechaParaPDF = new Date();
      let sufijo = '';

      switch (filtroFechaGuia.tipo) {
        case 'dia':
          fechaParaPDF = new Date(filtroFechaGuia.fechaEspecifica);
          sufijo = filtroFechaGuia.fechaEspecifica;
          break;
        case 'semana':
          fechaParaPDF = new Date(filtroFechaGuia.semanaInicio);
          sufijo = `Semana_${filtroFechaGuia.semanaInicio}_${filtroFechaGuia.semanaFin}`;
          break;
        case 'mes':
          fechaParaPDF = new Date(filtroFechaGuia.mes + '-01');
          sufijo = `Mes_${filtroFechaGuia.mes}`;
          break;
        default:
          sufijo = new Date().toISOString().split('T')[0];
      }

      console.log('📄 Generando PDF con fecha:', fechaParaPDF);

      // Cargar usuarios para enriquecer pedidos con información del cliente
      let usuarios = [];
      try {
        const usersData = await userService.getUsers();
        usuarios = Array.isArray(usersData) ? usersData : [];
        console.log(`📋 ${usuarios.length} usuarios cargados para enriquecimiento`);
      } catch (e) {
        console.warn('⚠️ No se pudieron cargar usuarios para enriquecimiento:', e.message);
      }

      // Enriquecer pedidos con información del cliente si es necesario
      // Enriquecer pedidos con información del cliente si es necesario
      const pedidosEnriquecidos = pedidosDelLab.map(pedido => {
        let empresaActual = pedido.clienteInfo?.empresa || pedido.cliente?.empresa || '';
        let provinciaActual = pedido.clienteInfo?.provincia || pedido.cliente?.provincia || '';

        const tieneProvincia = provinciaActual && provinciaActual !== 'N/A';
        const pareceUsername = !empresaActual ||
          (empresaActual.length < 30 && !empresaActual.includes(' ') &&
            (empresaActual.includes('-') || empresaActual === empresaActual.toLowerCase()));

        // Si falta provincia O el nombre parece incorrecto, intentamos enriquecer
        if ((!tieneProvincia || pareceUsername) && pedido.clienteId && usuarios && usuarios.length > 0) {
          const cliente = usuarios.find(u => u.id === pedido.clienteId);
          if (cliente) {
            const nombreReal = cliente.empresa || cliente.razonSocial || cliente.nombreFantasia;
            const provinciaReal = cliente.provincia || provinciaActual || 'N/A';

            // Determinar qué nombre exar: el real si lo encontramos y el actual era malo, o mantenemos el actual
            const nombreFinal = (pareceUsername && nombreReal) ? nombreReal : empresaActual;

            console.log(`🔄 Enriqueciendo pedido ${pedido.numeroPedido}: Prov="${provinciaActual}"->"${provinciaReal}", Empresa="${empresaActual}"->"${nombreFinal}"`);

            return {
              ...pedido,
              clienteInfo: {
                ...pedido.clienteInfo,
                empresa: nombreFinal,
                provincia: provinciaReal
              }
            };
          }
        }
        return pedido;
      });

      const pdf = await generateGuiaPedidosDia(pedidosEnriquecidos, fechaParaPDF, laboratorio);

      console.log('💾 Descargando PDF...');
      pdf.save(`${laboratorio}_Guia_Pedidos_${sufijo}.pdf`);

      console.log('✅ PDF generado exitosamente');
      setMessage(`Guía ${laboratorio} (${filtroFechaGuia.tipo}) generada y descargada exitosamente`);
    } catch (error) {
      console.error('❌ Error completo:', error);
      console.error('Stack trace:', error.stack);
      setMessage('Error al generar guía de pedidos: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Función para procesar todos los pedidos del día de una vez
  const procesarTodosPedidosDia = async () => {
    try {
      setLoading(true);

      const estadosEnLab = ['registrado', 'pendiente', 'en_proceso', 'listo'];
      const estadosEnViaje = ['en_viaje', 'enviado', 'entregado'];
      const estadosACerrar = [...estadosEnLab, ...estadosEnViaje];

      const hoy = fechaPedidoKey(new Date());
      const fechaLimite = hoy;

      const pedidosAProcesar = pedidos.filter(p => {
        if (!estadosACerrar.includes(p.estado) || p.pedidoCerrado === true) return false;
        const llegada = fechaPedidoKey(p.fechaLlegadaDeseada);
        if (!llegada) return false;
        return llegada <= fechaLimite;
      });

      const omitidosFuturos = pedidos.filter(p => {
        if (!estadosACerrar.includes(p.estado) || p.pedidoCerrado === true) return false;
        const llegada = fechaPedidoKey(p.fechaLlegadaDeseada);
        return !llegada || llegada > fechaLimite;
      }).length;

      if (pedidosAProcesar.length === 0) {
        setMessage(
          omitidosFuturos > 0
            ? `No hay pedidos hasta ${fechaLimite}. Se dejaron ${omitidosFuturos} pedido(s) a futuro sin tocar.`
            : 'No hay pedidos pendientes de procesar ni en viaje para cerrar'
        );
        return;
      }

      const cantidadEnLab = pedidosAProcesar.filter(p => estadosEnLab.includes(p.estado)).length;
      const cantidadEnViaje = pedidosAProcesar.filter(p => estadosEnViaje.includes(p.estado)).length;

      const confirmar = window.confirm(
        `¿Cerrar ${pedidosAProcesar.length} pedidos hasta ${fechaLimite}?\n\n` +
        `• ${cantidadEnLab} en laboratorio (registrados)\n` +
        `• ${cantidadEnViaje} en viaje / ya salieron del laboratorio\n` +
        (omitidosFuturos > 0 ? `• ${omitidosFuturos} a futuro NO se tocan (ej. domingo)\n\n` : '\n') +
        `Se marcan como RECIBIDOS y CERRADOS. Los pedidos con llegada posterior (ej. domingo si hoy es jueves) no se tocan.`
      );

      if (!confirmar) return;

      let procesados = 0;
      let errores = 0;
      const CHUNK = 25;

      for (let i = 0; i < pedidosAProcesar.length; i += CHUNK) {
        const chunk = pedidosAProcesar.slice(i, i + CHUNK);
        const resultados = await Promise.allSettled(chunk.map(pedido => {
          const llegada = fechaPedidoKey(pedido.fechaLlegadaDeseada);
          if (!llegada || llegada > fechaLimite) return Promise.resolve();
          return pedidoService.updatePedido(pedido.id || pedido._id, {
            estado: 'recibido',
            fechaProcesamiento: pedido.fechaProcesamiento || new Date(),
            fechaEntrega: new Date(),
            tiempoSalidaLab: pedido.tiempoSalidaLab || new Date(),
            procesadoPor: user.username,
            procesadoEn: new Date(),
            pedidoCerrado: true,
            autoEntregado: true,
            requiereConfirmacion: false,
            observacionesRecepcion: 'Cerrado desde laboratorio. El cliente no confirma recepción.'
          });
        }));

        procesados += resultados.filter(r => r.status === 'fulfilled').length;
        errores += resultados.filter(r => r.status === 'rejected').length;
      }

      await fetchPedidos();

      setMessage(
        `Procesamiento completado: ${procesados} pedidos cerrados hasta ${fechaLimite}` +
        `${omitidosFuturos > 0 ? `. ${omitidosFuturos} a futuro sin tocar` : ''}` +
        `${errores > 0 ? `, ${errores} errores` : ''}`
      );

    } catch (error) {
      setMessage('Error al procesar pedidos: ' + error.message);
      console.error('Error procesando pedidos:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportarGuiaPedidosCSV = () => {
    try {
      setLoading(true);

      if (!pedidos || pedidos.length === 0) {
        setMessage('No hay pedidos disponibles para exportar');
        return;
      }

      // Filtrar pedidos registrados (pendientes de procesar)
      const pedidosRegistrados = pedidos.filter(p =>
        ['registrado', 'pendiente', 'en_proceso', 'listo'].includes(p.estado)
      );

      if (pedidosRegistrados.length === 0) {
        setMessage('No hay pedidos registrados para exportar');
        return;
      }

      // Preparar datos para CSV
      const csvData = [
        // Headers
        [
          'NÃƒºmero Pedido',
          'Cliente',
          'Empresa',
          'Email',
          'Teléfono',
          'Fecha Pedido',
          'Fecha Deseada',
          'Estado',
          'Items',
          'Total Dosis',
          'Observaciones',
          'Animal ID',
          'Animal Nombre',
          'Propietario'
        ]
      ];

      // Agregar datos de cada pedido
      pedidosRegistrados.forEach(pedido => {
        // Procesar items del pedido
        let itemsTexto = '';
        let totalDosis = 0;

        if (pedido.items && pedido.items.length > 0) {
          const itemsResumen = pedido.items.map(item =>
            `${item.raza}(${item.cantidad} ${item.tipoDosis})`
          );
          itemsTexto = itemsResumen.join('; ');
          totalDosis = pedido.items.reduce((sum, item) => sum + (parseInt(item.cantidad) || 0), 0);
        } else {
          // Compatibilidad con pedidos antiguos
          itemsTexto = `${pedido.raza}(${pedido.cantidad} ${pedido.tipoDosis})`;
          totalDosis = parseInt(pedido.cantidad) || 0;
        }

        csvData.push([
          pedido.numeroPedido || 'N/A',
          pedido.clienteInfo?.username || pedido.cliente?.username || 'N/A',
          pedido.clienteInfo?.empresa || pedido.cliente?.empresa || 'N/A',
          pedido.clienteInfo?.email || pedido.cliente?.email || 'N/A',
          pedido.clienteInfo?.telefono || pedido.cliente?.telefono || 'N/A',
          pedido.fechaPedido ? formatDate(pedido.fechaPedido) : 'N/A',
          pedido.fechaLlegadaDeseada ? formatDate(pedido.fechaLlegadaDeseada) : 'N/A',
          getEstadoTexto(pedido.estado),
          itemsTexto,
          totalDosis,
          pedido.observaciones || '',
          pedido.animalId || '',
          pedido.animalNombre || '',
          pedido.propietario || ''
        ]);
      });

      // Convertir a CSV
      const csvContent = csvData.map(row =>
        row.map(cell => {
          // Escapar comillas y comas en el contenido
          const cellStr = String(cell || '');
          if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('')) {
            return `"${cellStr.replace(/"/g, '""')}"`;
          }
          return cellStr;
        }).join(',')
      ).join('');

      // Agregar BOM para UTF-8 (para Excel)
      const csvWithBOM = '\uFEFF' + csvContent;

      // Descargar archivo
      const blob = new Blob([csvWithBOM], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const fechaHoy = new Date().toISOString().split('T')[0];
      a.download = `GPDAN_Pedidos_Dia_${fechaHoy}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);

      setMessage(`Ã¢Å“... Exportados ${pedidosRegistrados.length} pedidos a CSV exitosamente`);
    } catch (error) {
      setMessage('Error al exportar CSV: ' + error.message);
      console.error('Error exportando CSV:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchEstadisticasQuejas = async () => {
    try {
      const stats = await pedidoService.getEstadisticasQuejas();
      setEstadisticasQuejas(stats);
    } catch (error) {
      console.error('Error al cargar estadÃƒ­sticas de quejas:', error);
    }
  };

  const fetchRegistrosDatalogger = async () => {
    if (user?.role !== 'admin') return;
    setLoadingDatalogger(true);
    try {
      const regs = await dataloggerService.getRegistros({ limitCount: 100 });
      setRegistrosDatalogger(regs || []);
    } catch (error) {
      console.error('Error al cargar registros de datalogger:', error);
      setRegistrosDatalogger([]);
    } finally {
      setLoadingDatalogger(false);
    }
  };

  const registrosDeCliente = (clienteId) =>
    (registrosDatalogger || []).filter((r) => r.clienteId === clienteId);

  const rangoCompletoTransporte = (registro) => {
    const lecturas = Array.isArray(registro?.lecturas) ? registro.lecturas : [];
    if (!lecturas.length) return null;
    const tiempos = lecturas.map(timestampDeLectura).filter((t) => t != null);
    if (!tiempos.length) return null;
    return { minMs: Math.min(...tiempos), maxMs: Math.max(...tiempos) };
  };

  const resetFiltrosTransporte = (registro) => {
    const lecturas = Array.isArray(registro?.lecturas) ? registro.lecturas : [];
    setTransporteSerie('ambos');
    setTransporteVentanaMin(0);
    if (!lecturas.length) {
      setTransporteFiltroDesde('');
      setTransporteFiltroHasta('');
      return;
    }
    setTransporteFiltroDesde(lecturas[0].timestamp || '');
    setTransporteFiltroHasta(lecturas[lecturas.length - 1].timestamp || '');
  };

  const aplicarVentanaTransporte = (registro, minutos, anclaMs = null) => {
    const rango = rangoCompletoTransporte(registro);
    if (!rango) return;
    if (!minutos || minutos <= 0) {
      setTransporteVentanaMin(0);
      setTransporteFiltroDesde(new Date(rango.minMs).toISOString());
      setTransporteFiltroHasta(new Date(rango.maxMs).toISOString());
      return;
    }
    const duracion = minutos * 60 * 1000;
    const total = Math.max(1, rango.maxMs - rango.minMs);
    const ventana = Math.min(duracion, total);
    let desde = anclaMs != null ? anclaMs : (transporteFiltroDesde ? new Date(transporteFiltroDesde).getTime() : rango.minMs);
    if (Number.isNaN(desde)) desde = rango.minMs;
    desde = Math.max(rango.minMs, Math.min(desde, rango.maxMs - ventana));
    const hasta = desde + ventana;
    setTransporteVentanaMin(minutos);
    setTransporteFiltroDesde(new Date(desde).toISOString());
    setTransporteFiltroHasta(new Date(hasta).toISOString());
  };

  const desplazarVentanaTransporte = (registro, pct) => {
    const rango = rangoCompletoTransporte(registro);
    if (!rango) return;
    const total = Math.max(1, rango.maxMs - rango.minMs);
    const desdeActual = transporteFiltroDesde ? new Date(transporteFiltroDesde).getTime() : rango.minMs;
    const hastaActual = transporteFiltroHasta ? new Date(transporteFiltroHasta).getTime() : rango.maxMs;
    let ventana = Math.max(60 * 1000, hastaActual - desdeActual);
    if (transporteVentanaMin > 0) {
      ventana = Math.min(transporteVentanaMin * 60 * 1000, total);
    }
    const maxDesde = Math.max(rango.minMs, rango.maxMs - ventana);
    const desde = rango.minMs + (pct / 100) * (maxDesde - rango.minMs);
    setTransporteFiltroDesde(new Date(desde).toISOString());
    setTransporteFiltroHasta(new Date(Math.min(rango.maxMs, desde + ventana)).toISOString());
  };

  const pctVentanaTransporte = (registro) => {
    const rango = rangoCompletoTransporte(registro);
    if (!rango) return 0;
    const total = Math.max(1, rango.maxMs - rango.minMs);
    const desdeActual = transporteFiltroDesde ? new Date(transporteFiltroDesde).getTime() : rango.minMs;
    const hastaActual = transporteFiltroHasta ? new Date(transporteFiltroHasta).getTime() : rango.maxMs;
    const ventana = Math.max(60 * 1000, hastaActual - desdeActual);
    const maxDesde = Math.max(rango.minMs, rango.maxMs - ventana);
    if (maxDesde <= rango.minMs) return 0;
    return Math.round(((desdeActual - rango.minMs) / (maxDesde - rango.minMs)) * 100);
  };

  const pctRangoTransporte = (registro) => {
    const rango = rangoCompletoTransporte(registro);
    if (!rango) return { left: 0, width: 100 };
    const total = Math.max(1, rango.maxMs - rango.minMs);
    const desdeActual = transporteFiltroDesde ? new Date(transporteFiltroDesde).getTime() : rango.minMs;
    const hastaActual = transporteFiltroHasta ? new Date(transporteFiltroHasta).getTime() : rango.maxMs;
    const left = ((desdeActual - rango.minMs) / total) * 100;
    const width = ((hastaActual - desdeActual) / total) * 100;
    return {
      left: Math.max(0, Math.min(100, left)),
      width: Math.max(1, Math.min(100 - left, width))
    };
  };

  const abrirTransporteCliente = (clienteId, registroId = null) => {
    setClienteTransporteId(clienteId);
    const delCliente = registrosDeCliente(clienteId);
    if (!delCliente.length) {
      setRegistroTransporteDetalle(null);
      resetFiltrosTransporte(null);
      return;
    }
    const elegido = registroId
      ? delCliente.find((r) => r.id === registroId) || delCliente[0]
      : delCliente[0];
    setRegistroTransporteDetalle(elegido);
    resetFiltrosTransporte(elegido);
  };

  const etiquetaHoraTransporte = (lectura) => {
    if (!lectura) return '';
    if (lectura.fechaTexto && /\d{1,2}:\d{2}/.test(lectura.fechaTexto)) {
      const partes = String(lectura.fechaTexto).trim().split(/\s+/);
      const hora = partes[1] || partes[0];
      const fecha = partes[0].includes('/') ? partes[0].slice(0, 5) : '';
      return fecha ? `${fecha} ${hora.slice(0, 5)}` : hora.slice(0, 5);
    }
    if (lectura.timestamp) {
      const d = new Date(lectura.timestamp);
      if (!Number.isNaN(d.getTime())) {
        const dd = String(d.getDate()).padStart(2, '0');
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const hh = String(d.getHours()).padStart(2, '0');
        const mi = String(d.getMinutes()).padStart(2, '0');
        return `${dd}/${mm} ${hh}:${mi}`;
      }
    }
    return '';
  };

  const timestampDeLectura = (lectura) => {
    if (lectura?.timestamp) {
      const t = new Date(lectura.timestamp).getTime();
      if (!Number.isNaN(t)) return t;
    }
    if (lectura?.fechaTexto) {
      const m = String(lectura.fechaTexto).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})/);
      if (m) {
        return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), Number(m[4]), Number(m[5])).getTime();
      }
    }
    return null;
  };

  const lecturasTransporteFiltradas = (registro, maxPuntos = 120) => {
    let lecturas = Array.isArray(registro?.lecturas) ? [...registro.lecturas] : [];
    if (!lecturas.length) return [];

    const desdeMs = transporteFiltroDesde ? new Date(transporteFiltroDesde).getTime() : null;
    const hastaMs = transporteFiltroHasta ? new Date(transporteFiltroHasta).getTime() : null;

    if (desdeMs || hastaMs) {
      lecturas = lecturas.filter((l) => {
        const t = timestampDeLectura(l);
        if (t == null) return true;
        if (desdeMs && t < desdeMs) return false;
        if (hastaMs && t > hastaMs) return false;
        return true;
      });
    }

    if (lecturas.length <= maxPuntos) return lecturas;
    const step = Math.ceil(lecturas.length / maxPuntos);
    return lecturas.filter((_, i) => i % step === 0 || i === lecturas.length - 1);
  };

  const toInputDateTimeLocal = (isoOrEmpty) => {
    if (!isoOrEmpty) return '';
    const d = new Date(isoOrEmpty);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const fromInputDateTimeLocal = (valor) => {
    if (!valor) return '';
    const d = new Date(valor);
    return Number.isNaN(d.getTime()) ? '' : d.toISOString();
  };

  const cerrarPedidosVencidos = async () => {
    try {
      const pedidosCerrados = await pedidoService.cerrarPedidosVencidos();
      if (pedidosCerrados > 0) {
        console.log(`Ã¢Å“... ${pedidosCerrados} pedidos cerrados automáticamente`);
        // Refrescar datos
        if (!useFirebase) {
          fetchPedidos();
        }
        if (user.role === 'admin') {
          fetchEstadisticasQuejas();
        }
      }
    } catch (error) {
      console.error('Error en cierre automÃƒ¡tico:', error);
    }
  };

  const verificarRecordatoriosConfirmacion = async () => {
    try {
      const recordatoriosEnviados = await pedidoService.verificarRecordatoriosConfirmacion();
      if (recordatoriosEnviados > 0) {
        console.log(`📦"§ ${recordatoriosEnviados} recordatorios de confirmación enviados`);
        // Los datos se actualizarÃƒ¡n automáticamente por Firebase listeners
      }
    } catch (error) {
      console.error('Error enviando recordatorios:', error);
    }
  };

  // Funciones para sistema de operadores
  const inicializarOperadores = () => {
    const operadoresDefault = [
      { id: 'op1', nombre: 'Operador 1', turno: 'mañana', activo: true },
      { id: 'op2', nombre: 'Operador 2', turno: 'tarde', activo: true },
      { id: 'op3', nombre: 'Operador 3', turno: 'noche', activo: true },
      { id: 'op4', nombre: 'Operador 4', turno: 'extra', activo: true }
    ];

    setOperadores(operadoresDefault);

    // Cargar operador activo desde localStorage
    const operadorGuardado = localStorage.getItem('operadorActivo');
    if (operadorGuardado) {
      setOperadorActivo(JSON.parse(operadorGuardado));
    }

    // Cargar estadÃƒ­sticas de operadores
    cargarEstadisticasOperadores();
  };

  const seleccionarOperador = (operador) => {
    setOperadorActivo(operador);
    localStorage.setItem('operadorActivo', JSON.stringify(operador));
    setShowOperadorSelector(false);
    setMessage(`Ã¢Å“... Sesión iniciada como ${operador.nombre}`);
  };

  const cargarEstadisticasOperadores = () => {
    // Simular estadÃƒ­sticas de operadores (en producción vendrÃƒ­a de Firebase)
    const stats = {
      op1: { muestrasHoy: 23, muestrasTotal: 456, promedioTiempo: 12.5 },
      op2: { muestrasHoy: 50, muestrasTotal: 892, promedioTiempo: 8.3 },
      op3: { muestrasHoy: 12, muestrasTotal: 234, promedioTiempo: 15.2 },
      op4: { muestrasHoy: 31, muestrasTotal: 567, promedioTiempo: 10.8 }
    };
    setEstadisticasOperadores(stats);
  };

  const registrarMuestraOperador = async (pedidoId) => {
    if (!operadorActivo) return;

    try {
      // Registrar la muestra procesada por el operador
      const registro = {
        operadorId: operadorActivo.id,
        operadorNombre: operadorActivo.nombre,
        pedidoId: pedidoId,
        timestamp: new Date(),
        tiempoProceso: Math.random() * 20 + 5 // Simular tiempo de proceso
      };

      // En producción, esto se guardarÃƒ­a en Firebase
      console.log('Muestra registrada:', registro);

      // Actualizar estadÃƒ­sticas locales
      setEstadisticasOperadores(prev => ({
        ...prev,
        [operadorActivo.id]: {
          ...prev[operadorActivo.id],
          muestrasHoy: (prev[operadorActivo.id]?.muestrasHoy || 0) + 1,
          muestrasTotal: (prev[operadorActivo.id]?.muestrasTotal || 0) + 1
        }
      }));

    } catch (error) {
      console.error('Error registrando muestra:', error);
    }
  };

  const generarDatosGrafico = () => {
    if (!pedidosGraficos || pedidosGraficos.length === 0) {
      setDatosGrafico(null);
      return;
    }

    // Todo el historial (también recibidos y cerrados); los anulados/cancelados no cuentan
    let pedidosFiltrados = pedidosGraficos.filter(pedidoCuentaEnGraficos);

    const fechaDe = (p) => fechaGraficoDe(p, graficoConfig.fechaBase);

    // Varias semanas elegidas (pueden no ser seguidas); si no hay, manda Desde/Hasta
    const semanasElegidas = graficoConfig.filtroSemanas || [];
    let desde = semanasElegidas.length ? '' : graficoConfig.filtroFechaDesde;
    let hasta = semanasElegidas.length ? '' : graficoConfig.filtroFechaHasta;
    // Si Desde quedó después de Hasta, se toma el rango al revés en vez de no mostrar nada
    const rangoInvertido = !!(desde && hasta && desde > hasta);
    if (rangoInvertido) [desde, hasta] = [hasta, desde];
    // GPDAN trabaja por semanas: el rango se amplía a semanas completas (domingo a sábado),
    // así cada semana que se pinta cuenta entera
    if (desde) desde = rangoDeSemana(semanaDe(desde))?.desde || desde;
    if (hasta) hasta = rangoDeSemana(semanaDe(hasta))?.hasta || hasta;

    // Entre qué fechas hay pedidos (sin contar el filtro de fechas), para avisar cuando no hay datos
    const fechasDisponibles = pedidosFiltrados
      .filter(pasaClienteGrafico)
      .filter(p => pasaDiaGrafico(fechaDe(p)))
      .map(p => fechaDe(p))
      .filter(Boolean)
      .sort();
    const disponible = fechasDisponibles.length
      ? { desde: fechasDisponibles[0], hasta: fechasDisponibles[fechasDisponibles.length - 1], pedidos: fechasDisponibles.length }
      : null;
    if (semanasElegidas.length) {
      const set = new Set(semanasElegidas);
      pedidosFiltrados = pedidosFiltrados.filter(p => set.has(semanaDe(fechaDe(p))));
    } else if (desde || hasta) {
      pedidosFiltrados = pedidosFiltrados.filter(p => {
        const fecha = fechaDe(p);
        if (!fecha) return false;
        if (desde && fecha < desde) return false;
        if (hasta && fecha > hasta) return false;
        return true;
      });
    }

    pedidosFiltrados = pedidosFiltrados.filter(pasaClienteGrafico);

    // Días de la semana (ej. solo los jueves), según la fecha elegida en "Filtrar fechas por"
    pedidosFiltrados = pedidosFiltrados.filter(p => pasaDiaGrafico(fechaDe(p)));

    if (graficoConfig.filtroEstado) {
      pedidosFiltrados = pedidosFiltrados.filter(p =>
        grupoEstadoGrafico(p) === graficoConfig.filtroEstado
      );
    }

    // Raza y laboratorio filtran renglones: solo se cuentan las dosis que cumplen
    const itemsDePedido = (pedido) => getPedidoItems(pedido).filter(item => {
      if (!pasaRazaGrafico(item.raza)) return false;
      if (graficoConfig.filtroLaboratorio) {
        const quiereAgd = graficoConfig.filtroLaboratorio === 'AGD';
        if (!!item.agd !== quiereAgd) return false;
      }
      return true;
    });

    // "Solo clientes que compran únicamente esta raza": en el período y filtros elegidos,
    // quedan solo los clientes cuyos pedidos son todos de la raza elegida
    let clientesExclusivos = null;
    if (razasElegidas.length && graficoConfig.soloRazaExclusiva) {
      clientesExclusivos = clientesConRazaExclusiva(pedidosFiltrados);
      pedidosFiltrados = pedidosFiltrados.filter(p => clientesExclusivos.has(p.clienteId));
    }

    if (razasElegidas.length || graficoConfig.filtroLaboratorio) {
      pedidosFiltrados = pedidosFiltrados.filter(p => itemsDePedido(p).length > 0);
    }

    const dosisDe = (p) => itemsDePedido(p).reduce((sum, item) => sum + item.cantidad, 0);
    const clienteDe = (p) => p.clienteInfo?.empresa || p.cliente?.empresa || 'Cliente';
    const nombreRaza = (raza) => raza ? raza.charAt(0).toUpperCase() + raza.slice(1) : 'N/A';
    const mesDe = (p) => (fechaDe(p) || '').slice(0, 7); // YYYY-MM, ordena bien

    let datos = {};
    let ordenCronologico = false;

    switch (graficoConfig.datos) {
      case 'pedidos-por-cliente':
        pedidosFiltrados.forEach(p => {
          const cliente = clienteDe(p);
          datos[cliente] = (datos[cliente] || 0) + 1;
        });
        break;

      case 'dosis-por-cliente':
        pedidosFiltrados.forEach(p => {
          const cliente = clienteDe(p);
          datos[cliente] = (datos[cliente] || 0) + dosisDe(p);
        });
        break;

      case 'pedidos-por-raza':
        pedidosFiltrados.forEach(p => {
          new Set(itemsDePedido(p).map(item => nombreRaza(item.raza))).forEach(raza => {
            datos[raza] = (datos[raza] || 0) + 1;
          });
        });
        break;

      case 'dosis-por-raza':
        pedidosFiltrados.forEach(p => {
          itemsDePedido(p).forEach(item => {
            const raza = nombreRaza(item.raza);
            datos[raza] = (datos[raza] || 0) + item.cantidad;
          });
        });
        break;

      case 'pedidos-por-estado':
        pedidosFiltrados.forEach(p => {
          const estado = ESTADOS_GRAFICO[grupoEstadoGrafico(p)];
          datos[estado] = (datos[estado] || 0) + 1;
        });
        break;

      case 'pedidos-por-mes':
        ordenCronologico = true;
        pedidosFiltrados.forEach(p => {
          const mes = mesDe(p);
          if (mes) datos[mes] = (datos[mes] || 0) + 1;
        });
        break;

      case 'dosis-por-mes':
        ordenCronologico = true;
        pedidosFiltrados.forEach(p => {
          const mes = mesDe(p);
          if (mes) datos[mes] = (datos[mes] || 0) + dosisDe(p);
        });
        break;

      case 'dosis-por-semana':
        ordenCronologico = true;
        pedidosFiltrados.forEach(p => {
          const semana = semanaDe(fechaDe(p));
          if (semana) datos[semana] = (datos[semana] || 0) + dosisDe(p);
        });
        break;

      case 'dosis-por-laboratorio':
        pedidosFiltrados.forEach(p => {
          itemsDePedido(p).forEach(item => {
            const lab = item.agd ? 'AGD' : 'GPDAN';
            datos[lab] = (datos[lab] || 0) + item.cantidad;
          });
        });
        break;

      case 'pedidos-por-laboratorio':
        pedidosFiltrados.forEach(p => {
          const items = itemsDePedido(p);
          if (items.some(item => !item.agd)) datos.GPDAN = (datos.GPDAN || 0) + 1;
          if (items.some(item => item.agd)) datos.AGD = (datos.AGD || 0) + 1;
        });
        break;

      case 'raza-por-laboratorio':
        pedidosFiltrados.forEach(p => {
          itemsDePedido(p).forEach(item => {
            const key = `${nombreRaza(item.raza)} ${item.agd ? 'AGD' : 'GPDAN'}`;
            datos[key] = (datos[key] || 0) + item.cantidad;
          });
        });
        break;

      case 'satisfaccion-por-cliente':
        if (estadisticasQuejas && estadisticasQuejas.quejasPorCliente) {
          Object.entries(estadisticasQuejas.quejasPorCliente).forEach(([clienteId, stats]) => {
            const satisfaccion = Math.round(((stats.total - stats.conQuejas) / stats.total) * 100);
            datos[stats.empresa] = satisfaccion;
          });
        }
        break;

      default:
        datos = {};
    }

    // Períodos en orden de calendario; el resto, de mayor a menor
    const claves = Object.keys(datos);
    const ordenadas = ordenCronologico
      ? claves.sort()
      : claves.sort((a, b) => datos[b] - datos[a] || a.localeCompare(b));
    const values = ordenadas.map(clave => datos[clave]);
    const labels = ordenadas.map(clave => {
      if (/^\d{4}-\d{2}$/.test(clave)) return `${clave.slice(5)}/${clave.slice(0, 4)}`;
      if (rangoDeSemana(clave)) return etiquetaSemana(clave);
      return clave;
    });

    // Texto que explica qué se está mirando
    const info = GRAFICOS_DISPONIBLES[graficoConfig.datos] || { titulo: graficoConfig.datos, unidad: '', grupo: '' };
    const partes = [];
    if (graficoConfig.datos !== 'satisfaccion-por-cliente') {
      const queFecha = graficoConfig.fechaBase === 'pedido' ? 'Cargados' : 'Llegada';
      const fmt = (k) => `${fechaCorta(k)}/${k.slice(0, 4)}`;
      if (semanasElegidas.length) {
        const ordenadas = [...semanasElegidas].sort();
        const texto = ordenadas.length <= 2
          ? `la ${ordenadas.map(s => `semana ${numeroSemana(s)} (${fechasSemana(s)})`).join(' y la ')}`
          : `${ordenadas.length} semanas: ${ordenadas.map(numeroSemana).join(', ')}`;
        partes.push(`${queFecha} en ${texto}`);
      } else if (desde && hasta) {
        const nDesde = numeroSemana(semanaDe(desde));
        const nHasta = numeroSemana(semanaDe(hasta));
        const numeros = nDesde === nHasta ? `la semana ${nDesde}` : `las semanas ${nDesde} a ${nHasta}`;
        partes.push(`${queFecha} en ${numeros}, del Dom ${fmt(desde)} al Sáb ${fmt(hasta)}${rangoInvertido ? ' (Desde y Hasta estaban al revés)' : ''}`);
      }
      else if (desde) partes.push(`${queFecha} desde la semana ${numeroSemana(semanaDe(desde))} (Dom ${fmt(desde)})`);
      else if (hasta) partes.push(`${queFecha} hasta la semana ${numeroSemana(semanaDe(hasta))} (termina el Sáb ${fmt(hasta)})`);
      else partes.push('Todas las fechas');
      if (clientesElegidos.length) {
        partes.push(clientesElegidos.map(id => {
          const c = clientes.find(x => x.id === id);
          return c?.empresa || c?.razonSocial || c?.username || 'Cliente elegido';
        }).join(' + '));
      }
      if (diasElegidos.length) {
        partes.push(`Solo ${[...diasElegidos].sort().map(d => DIAS_GRAFICO[d].plural).join(', ')}`);
      }
      if (razasElegidas.length) {
        const nombres = razasElegidas.map(nombreRaza).join(' y ');
        partes.push(clientesExclusivos
          ? `Solo clientes que compran únicamente ${nombres}`
          : `Raza${razasElegidas.length === 1 ? '' : 's'} ${nombres}`);
      }
      if (graficoConfig.filtroLaboratorio) partes.push(`Solo ${graficoConfig.filtroLaboratorio}`);
      if (graficoConfig.filtroEstado) partes.push(ESTADOS_GRAFICO[graficoConfig.filtroEstado]);
      partes.push(`${pedidosFiltrados.length} pedido${pedidosFiltrados.length === 1 ? '' : 's'}`);
    } else {
      partes.push('Según quejas registradas; no usa los filtros');
    }

    // Resumen semana por semana (domingo a sábado): dosis de cada raza en cada semana
    const porSemana = {};
    if (graficoConfig.datos !== 'satisfaccion-por-cliente') {
      semanasElegidas.forEach(semana => {
        porSemana[semana] = { pedidos: 0, total: 0, razas: {} };
      });
      pedidosFiltrados.forEach(p => {
        const semana = semanaDe(fechaDe(p));
        if (!semana) return;
        if (!porSemana[semana]) porSemana[semana] = { pedidos: 0, total: 0, razas: {} };
        const fila = porSemana[semana];
        fila.pedidos += 1;
        itemsDePedido(p).forEach(item => {
          const raza = nombreRaza(item.raza);
          fila.razas[raza] = (fila.razas[raza] || 0) + item.cantidad;
          fila.total += item.cantidad;
        });
      });
    }
    // Dosis por cliente y raza (respeta todos los filtros) y detalle cliente × semana × raza para exportar
    const porCliente = {};
    const detalle = {};
    if (graficoConfig.datos !== 'satisfaccion-por-cliente') {
      pedidosFiltrados.forEach(p => {
        const cliente = clienteDe(p);
        const semana = semanaDe(fechaDe(p)) || '';
        if (!porCliente[cliente]) porCliente[cliente] = { cliente, pedidos: 0, total: 0, razas: {} };
        const fc = porCliente[cliente];
        fc.pedidos += 1;
        itemsDePedido(p).forEach(item => {
          const raza = nombreRaza(item.raza);
          fc.razas[raza] = (fc.razas[raza] || 0) + item.cantidad;
          fc.total += item.cantidad;
          const k = `${cliente}|${semana}|${raza}`;
          if (!detalle[k]) detalle[k] = { cliente, semana, raza, dosis: 0, pedidos: new Set() };
          detalle[k].dosis += item.cantidad;
          detalle[k].pedidos.add(p.id || p.numeroPedido || p);
        });
      });
    }
    const clientesResumen = Object.values(porCliente)
      .sort((a, b) => b.total - a.total || a.cliente.localeCompare(b.cliente));
    const detalleExport = Object.values(detalle)
      .map(d => ({ ...d, pedidos: d.pedidos.size, etiqueta: d.semana ? etiquetaSemana(d.semana) : '' }))
      .sort((a, b) => a.cliente.localeCompare(b.cliente) || a.semana.localeCompare(b.semana) || a.raza.localeCompare(b.raza));

    const totalPorRaza = {};
    Object.values(porSemana).forEach(fila => {
      Object.entries(fila.razas).forEach(([raza, cant]) => {
        totalPorRaza[raza] = (totalPorRaza[raza] || 0) + cant;
      });
    });
    const razasSemana = Object.keys(totalPorRaza)
      .sort((a, b) => totalPorRaza[b] - totalPorRaza[a] || a.localeCompare(b));
    const semanasResumen = Object.keys(porSemana).sort().map(semana => ({
      semana,
      etiqueta: etiquetaSemana(semana),
      parcial: false,
      ...porSemana[semana]
    }));

    const total = values.reduce((sum, val) => sum + val, 0);
    const fmtLargo = (k) => `${fechaCorta(k)}/${k.slice(0, 4)}`;
    const avisoSinDatos = !disponible
      ? (clientesElegidos.length === 1 ? 'Este cliente no tiene pedidos cargados.' : clientesElegidos.length ? 'Estos clientes no tienen pedidos cargados.' : 'No hay pedidos cargados.')
      : `${clientesElegidos.length === 1 ? 'Este cliente tiene' : clientesElegidos.length ? 'Estos clientes tienen' : 'Hay'} ${disponible.pedidos} pedido${disponible.pedidos === 1 ? '' : 's'} con ${graficoConfig.fechaBase === 'pedido' ? 'fecha de carga' : 'llegada'} ${disponible.desde === disponible.hasta ? `el ${fmtLargo(disponible.desde)}` : `entre el ${fmtLargo(disponible.desde)} y el ${fmtLargo(disponible.hasta)}`}. Elegí fechas dentro de ese período o sacá algún filtro.`;

    setDatosGrafico({
      avisoSinDatos,
      semanasResumen,
      razasSemana,
      totalPorRaza,
      clientesResumen,
      razasClientes: [...new Set(clientesResumen.flatMap(c => Object.keys(c.razas)))]
        .sort((a, b) => (totalPorRaza[b] || 0) - (totalPorRaza[a] || 0) || a.localeCompare(b)),
      detalleExport,
      maximoSemana: semanasResumen.length ? Math.max(...semanasResumen.map(s => s.total)) : 0,
      labels,
      values,
      titulo: info.titulo,
      unidad: info.unidad,
      grupo: info.grupo,
      descripcion: partes.join(' · '),
      // Un pedido con varias razas aparece en varias barras: el total real es la cantidad de pedidos
      totalMostrado: info.unidad === 'pedidos' ? pedidosFiltrados.length : total,
      total,
      promedio: values.length ? Math.round(total / values.length) : 0,
      maximo: values.length ? Math.max(...values) : 0,
      minimo: values.length ? Math.min(...values) : 0
    });
  };

  // Semanas y Desde/Hasta se acompañan:
  // - al marcar semanas, Desde/Hasta se completan solos (domingo de la primera a sábado de la última)
  //   y el filtro usa solo las semanas marcadas, aunque no sean seguidas;
  // - al elegir Desde/Hasta, se marcan solas las semanas que caen en ese rango y el filtro usa las fechas.
  const cambiarSemanas = (semanas) => {
    const ordenadas = [...new Set(semanas)].sort();
    const primera = ordenadas.length ? rangoDeSemana(ordenadas[0]) : null;
    const ultima = ordenadas.length ? rangoDeSemana(ordenadas[ordenadas.length - 1]) : null;
    setGraficoConfig(prev => ({
      ...prev,
      filtroSemanas: ordenadas,
      filtroFechaDesde: primera?.desde || '',
      filtroFechaHasta: ultima?.hasta || ''
    }));
  };

  const cambiarRangoFechas = (campo, valor) => {
    setGraficoConfig(prev => ({ ...prev, filtroSemanas: [], [campo]: valor }));
  };

  // Cómo queda marcada cada semana: elegida a mano, o pintada por el rango Desde/Hasta
  const estadoSemana = (semana) => {
    if (graficoConfig.filtroSemanas.length) {
      return { marcada: graficoConfig.filtroSemanas.includes(semana), parcial: false };
    }
    let desde = graficoConfig.filtroFechaDesde;
    let hasta = graficoConfig.filtroFechaHasta;
    if (!desde && !hasta) return { marcada: false, parcial: false };
    if (desde && hasta && desde > hasta) [desde, hasta] = [hasta, desde];
    const rango = rangoDeSemana(semana);
    if (!rango) return { marcada: false, parcial: false };
    const seToca = (!desde || rango.hasta >= desde) && (!hasta || rango.desde <= hasta);
    // Una semana que toca el rango cuenta entera
    return { marcada: seToca, parcial: false };
  };

  const alternarSemana = (semana) => {
    // Si venía de Desde/Hasta, se parte de las semanas que el rango tenía pintadas
    const actuales = semanasParaGrafico
      .map(s => s.semana)
      .filter(s => estadoSemana(s).marcada);
    cambiarSemanas(actuales.includes(semana)
      ? actuales.filter(s => s !== semana)
      : [...actuales, semana]);
  };

  // Semanas con pedidos según la fecha elegida, con cuántos pedidos y dosis tiene cada una
  // (respeta Cliente, Raza, Laboratorio y Estado, para que coincida con el gráfico)
  // Clientes que, entre los pedidos dados, solo compraron la raza elegida en "Filtrar por Raza"
  // (respeta el filtro de laboratorio: con "Solo AGD" mira únicamente las dosis de AGD)
  function clientesConRazaExclusiva(pedidosLista) {
    const razasPorCliente = {};
    pedidosLista.forEach(p => {
      getPedidoItems(p).forEach(item => {
        if (graficoConfig.filtroLaboratorio && !!item.agd !== (graficoConfig.filtroLaboratorio === 'AGD')) return;
        if (!item.cantidad) return;
        (razasPorCliente[p.clienteId] = razasPorCliente[p.clienteId] || new Set()).add(item.raza);
      });
    });
    // Con varias razas elegidas: clientes que no compran ninguna raza fuera de esas
    return new Set(Object.entries(razasPorCliente)
      .filter(([, razas]) => razas.size > 0 && [...razas].every(r => razasElegidas.includes(r)))
      .map(([clienteId]) => clienteId));
  }

  const semanasParaGrafico = (() => {
    const porSemana = {};
    const itemsQueCuentan = (p) => getPedidoItems(p).filter(item => {
      if (!pasaRazaGrafico(item.raza)) return false;
      if (graficoConfig.filtroLaboratorio && !!item.agd !== (graficoConfig.filtroLaboratorio === 'AGD')) return false;
      return true;
    });
    const base = (pedidosGraficos || []).filter(pedidoCuentaEnGraficos).filter(p =>
      pasaClienteGrafico(p) &&
      pasaDiaGrafico(fechaGraficoDe(p, graficoConfig.fechaBase)) &&
      (!graficoConfig.filtroEstado || grupoEstadoGrafico(p) === graficoConfig.filtroEstado));
    // En la lista de semanas, "únicamente esta raza" se mira sobre todo el historial
    const exclusivos = razasElegidas.length && graficoConfig.soloRazaExclusiva
      ? clientesConRazaExclusiva(base) : null;
    base.forEach(p => {
      if (exclusivos && !exclusivos.has(p.clienteId)) return;
      const items = itemsQueCuentan(p);
      if ((razasElegidas.length || graficoConfig.filtroLaboratorio) && !items.length) return;
      const semana = semanaDe(fechaGraficoDe(p, graficoConfig.fechaBase));
      if (!semana) return;
      if (!porSemana[semana]) porSemana[semana] = { pedidos: 0, dosis: 0 };
      porSemana[semana].pedidos += 1;
      porSemana[semana].dosis += items.reduce((s, item) => s + item.cantidad, 0);
    });
    (graficoConfig.filtroSemanas || []).forEach(semana => {
      if (!porSemana[semana]) porSemana[semana] = { pedidos: 0, dosis: 0 };
    });
    return Object.keys(porSemana).sort().map(semana => ({ semana, ...porSemana[semana] }));
  })();

  const exportarGrafico = () => {
    if (!datosGrafico) return;

    const celda = (v) => {
      const t = String(v ?? '');
      return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
    };
    const encabezado = datosGrafico.unidad === '%' ? 'Satisfaccion %' : (datosGrafico.unidad || 'Valor');
    // Separador ';' (y la línea sep=;) para que Excel en español lo abra en columnas
    const csvContent = 'sep=;\n' + [
      [datosGrafico.grupo || 'Categoria', encabezado],
      ...datosGrafico.labels.map((label, index) => [label, datosGrafico.values[index]])
    ].map(row => row.map(celda).join(';')).join('\n');

    const blob = new Blob(['﻿' + csvContent], { type: 'text/csv;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GPDAN_Grafico_${graficoConfig.datos}_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // Detalle de todos los clientes en un solo archivo: una fila por cliente, semana y raza
  // (respeta los filtros elegidos). Separador ';' para que Excel en español lo abra en columnas.
  const exportarDetalleClientes = () => {
    if (!datosGrafico?.detalleExport?.length) return;
    const celda = (v) => {
      const t = String(v ?? '');
      return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
    };
    const filas = [
      ['Cliente', 'Semana (domingo)', 'Semana', 'Raza', 'Dosis', 'Pedidos'],
      ...datosGrafico.detalleExport.map(d => [d.cliente, String(d.semana).replace(/^S/, ''), d.etiqueta, d.raza, d.dosis, d.pedidos])
    ];
    const csv = 'sep=;\n' + filas.map(r => r.map(celda).join(';')).join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GPDAN_Dosis_Cliente_Raza_Semana_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const fetchAnimales = async () => {
    try {
      const animalesData = await animalService.getAnimales();
      setAnimales(animalesData);
    } catch (error) {
      console.error('Error al cargar animales:', error);
    }
  };

  const actualizarDatosAnimalesDiarios = async () => {
    try {
      const animalesActualizados = await animalService.actualizarDatosDiarios();
      if (animalesActualizados > 0) {
        console.log(`Ã¢Å“... ${animalesActualizados} animales actualizados automáticamente`);
        setUltimaActualizacionAnimales(new Date());
        // Refrescar lista de animales
        fetchAnimales();
        setMessage(`Ã¢Å“... Datos de ${animalesActualizados} animales actualizados automáticamente`);
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (error) {
      console.error('Error en actualización automática de animales:', error);
    }
  };

  const crearAnimalManual = async () => {
    if (!nuevoAnimal.animalId || !nuevoAnimal.nombre || !nuevoAnimal.raza) {
      setMessage('Por favor complete los campos obligatorios: ID/Caravana, Nombre y Raza');
      return;
    }

    setLoading(true);
    try {
      const animalData = {
        animalId: nuevoAnimal.animalId,
        nombre: nuevoAnimal.nombre,
        raza: nuevoAnimal.raza,
        fechaNacimiento: nuevoAnimal.fechaNacimiento ? new Date(nuevoAnimal.fechaNacimiento) : null,
        propietario: nuevoAnimal.propietario || '',
        observaciones: nuevoAnimal.observaciones || '',
        creadoPor: user.username,
        fechaCreacion: new Date()
      };

      await animalService.createAnimal(animalData);

      setMessage('Ã¢Å“... Animal creado exitosamente');

      // Preguntar si quiere generar PDF con QR
      const generarPDF = window.confirm(
        `Animal "${animalData.nombre}" creado exitosamente.¿Desea generar el PDF con código QR ahora?`
      );

      if (generarPDF) {
        await generarPDFAnimalCreado(animalData);
      }

      setShowAnimalForm(false);
      setNuevoAnimal({
        animalId: '',
        nombre: '',
        raza: '',
        fechaNacimiento: '',
        propietario: '',
        observaciones: ''
      });

      // Refrescar lista de animales
      fetchAnimales();

    } catch (error) {
      console.error('Error creando animal:', error);
      setMessage('Error al crear animal: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Función para generar PDF del animal recién creado
  const generarPDFAnimalCreado = async (animalData) => {
    try {
      setLoading(true);

      // Crear un pedido simulado para el PDF
      const pedidoSimulado = {
        numeroPedido: `ANIMAL-${animalData.animalId}`,
        animalId: animalData.animalId,
        animalNombre: animalData.nombre,
        animalRaza: animalData.raza,
        propietario: animalData.propietario || 'No especificado',
        fechaPedido: animalData.fechaCreacion,
        observaciones: animalData.observaciones || 'Animal creado manualmente',
        estado: 'registrado',
        items: [{
          raza: animalData.raza,
          cantidad: 1,
          tipoDosis: 'N/A'
        }]
      };

      // Cliente simulado
      const clienteSimulado = {
        empresa: animalData.propietario || 'Laboratorio GPDAN',
        email: 'laboratorio@gpdan.com'
      };

      // Generar PDF usando el servicio existente
      const pdf = await generateAnimalFichaPDF(pedidoSimulado, clienteSimulado, [pedidoSimulado]);

      // Descargar PDF
      pdf.save(`GPDAN_Animal_${animalData.animalId}_${animalData.nombre.replace(/\s+/g, '_')}.pdf`);

      setMessage(`Ã¢Å“... Animal creado y PDF generado: ${animalData.nombre}`);

    } catch (error) {
      console.error('Error generando PDF del animal:', error);
      setMessage(`⚠️ Ã¯¸ Animal creado exitosamente, pero error al generar PDF: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Función para actualizar perfil del usuario
  const actualizarPerfil = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await userService.updateUser(user.id, {
        nombre: perfilData.nombre,
        email: perfilData.email,
        telefono: perfilData.telefono
      });

      // Actualizar usuario en localStorage
      const updatedUser = { ...user, ...perfilData };
      localStorage.setItem('user', JSON.stringify(updatedUser));

      setMessage('✅ Perfil actualizado exitosamente');
      setShowPerfilModal(false);

    } catch (error) {
      console.error('Error actualizando perfil:', error);
      setMessage('Ã¢Å’ Error al actualizar perfil: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const crearAnimalDesdePedido = async (pedido) => {
    if (!pedido.animalId) return;

    try {
      const animalData = {
        animalId: pedido.animalId,
        nombre: pedido.animalNombre || pedido.animalId,
        raza: pedido.animalRaza || pedido.raza,
        fechaNacimiento: pedido.animalFechaNacimiento ? new Date(pedido.animalFechaNacimiento) : null,
        pesoInicial: parseFloat(pedido.animalPeso) || 1.5,
        propietario: pedido.propietario || pedido.clienteInfo?.empresa,
        clienteId: pedido.clienteId,
        observaciones: `Animal registrado desde pedido ${pedido.numeroPedido}`,
        activo: true
      };

      await animalService.createOrUpdateAnimal(animalData);
      console.log(`Ã¢Å“... Animal ${pedido.animalId} registrado/actualizado`);
    } catch (error) {
      console.error('Error creando animal desde pedido:', error);
    }
  };

  const procesarAnimalesEnPedidos = async () => {
    try {
      const pedidosConAnimales = pedidos.filter(p => p.animalId);

      for (const pedido of pedidosConAnimales) {
        await crearAnimalDesdePedido(pedido);
      }

      // Refrescar datos
      fetchAnimales();
      setMessage(`Ã¢Å“... Procesados ${pedidosConAnimales.length} animales desde pedidos`);
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error procesando animales:', error);
      setMessage('Error procesando datos de animales');
    }
  };

  const abrirEmailModal = (cliente, pedido = null) => {
    setEmailModal({ show: true, cliente, pedido });
    setEmailContent({
      asunto: pedido ? `Actualización de Pedido ${pedido.numeroPedido}` : 'Comunicación GPDAN',
      mensaje: pedido ?
        `Estimado/a cliente,Le informamos sobre el estado de su pedido ${pedido.numeroPedido}.Saludos cordiales,Equipo GPDAN` :
        `Estimado/a cliente,Nos comunicamos desde GPDAN Argentina.Saludos cordiales,Equipo GPDAN`
    });
  };

  const iniciarEdicionPedido = (pedido) => {
    setEditandoPedido(pedido._id);
    // Obtener fecha YYYY-MM-DD segura
    let fechaStr = '';
    if (pedido.fechaLlegadaDeseada) {
      if (typeof pedido.fechaLlegadaDeseada === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(pedido.fechaLlegadaDeseada)) {
        fechaStr = pedido.fechaLlegadaDeseada;
      } else {
        try {
          // Si es timestamp o fecha, convertir a YYYY-MM-DD local
          const d = pedido.fechaLlegadaDeseada.toDate ? pedido.fechaLlegadaDeseada.toDate() : new Date(pedido.fechaLlegadaDeseada);
          const year = d.getFullYear();
          const month = String(d.getMonth() + 1).padStart(2, '0');
          const day = String(d.getDate()).padStart(2, '0');
          fechaStr = `${year}-${month}-${day}`;
        } catch (e) {
          try {
            fechaStr = new Date(pedido.fechaLlegadaDeseada).toISOString().split('T')[0];
          } catch (e2) { }
        }
      }
    }

    setPedidoEditado({
      fechaLlegadaDeseada: fechaStr,
      cantidad: pedido.cantidad,
      estado: pedido.estado,
      observaciones: pedido.observaciones || '',
      prioridad: pedido.prioridad || 'normal'
    });
    setMotivoCambio('');
  };

  const cancelarEdicion = () => {
    setEditandoPedido(null);
    setPedidoEditado({});
    setMotivoCambio('');
  };

  const guardarCambiosPedido = async () => {
    if (!motivoCambio.trim()) {
      setMessage('Debe especificar el motivo del cambio');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.put(`/api/pedidos/${editandoPedido}/modificar`, {
        ...pedidoEditado,
        motivoCambio,
        notificarCliente: true
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setMessage('Pedido modificado exitosamente. Cliente notificado por email.');
      setEditandoPedido(null);
      setPedidoEditado({});
      setMotivoCambio('');
      fetchPedidos();
    } catch (error) {
      setMessage('Error al modificar pedido: ' + (error.response?.data?.message || 'Error desconocido'));
    } finally {
      setLoading(false);
    }
  };

  const anularPedido = async (pedidoId, motivo) => {
    if (!motivo.trim()) {
      setMessage('Debe especificar el motivo de anulación');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      await axios.put(`/api/pedidos/${pedidoId}/anular`, {
        motivo,
        notificarCliente: true
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setMessage('Pedido anulado exitosamente. Cliente notificado por email.');
      fetchPedidos();
    } catch (error) {
      setMessage('Error al anular pedido: ' + (error.response?.data?.message || 'Error desconocido'));
    } finally {
      setLoading(false);
    }
  };

  const cambiarPrioridad = async (pedidoId, nuevaPrioridad) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      await axios.put(`/api/pedidos/${pedidoId}/prioridad`, {
        prioridad: nuevaPrioridad,
        notificarCliente: true
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setMessage(`Prioridad cambiada a ${nuevaPrioridad}. Cliente notificado.`);
      fetchPedidos();
    } catch (error) {
      setMessage('Error al cambiar prioridad');
    } finally {
      setLoading(false);
    }
  };

  const reenviarCredenciales = async (cliente) => {
    try {
      const credenciales = cliente.credencialesGeneradas || {
        usuario: cliente.username,
        password: cliente.password || '(solicitar al administrador)'
      };
      if (!cliente.email) {
        setMessage('El cliente no tiene email cargado');
        return;
      }
      emailService.enviarCredenciales(cliente, credenciales);
      setMessage(`Se abrió el email para reenviar credenciales a ${cliente.email}`);
    } catch (error) {
      setMessage('Error al reenviar credenciales: ' + (error.message || ''));
    }
  };

  const fetchPedidos = async () => {
    try {
      // Usar Firebase directamente
      const pedidosData = await pedidoService.getPedidos(user.id, user.role);
      const lista = Array.isArray(pedidosData) ? pedidosData : [];
      const activos = lista.filter(p =>
        p.estado !== 'recibido' && p.pedidoCerrado !== true
      );
      setPedidos(activos);
      setTodosLosPedidos(lista);
    } catch (error) {
      console.error('Error al cargar pedidos:', error);
      setMessage('Error al cargar pedidos');
      setPedidos([]); // Fallback a array vacío
    }
  };

  const updatePedido = async (pedidoId, updates) => {
    setLoading(true);

    try {
      // Usar Firebase directamente para actualizar
      await pedidoService.updatePedido(pedidoId, updates);

      // Actualizar localmente después de la actualización exitosa
      setPedidos(prevPedidos =>
        prevPedidos.map(p =>
          p._id === pedidoId ? { ...p, ...updates } : p
        )
      );

      setMessage('Pedido actualizado exitosamente');
      setSelectedPedido(null);
    } catch (error) {
      console.error('Error actualizando pedido:', error);
      setMessage('Error al actualizar pedido: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleAgd = async (pedido, itemIndex) => {
    try {
      let updatedItems = [];
      let updates = {};

      if (pedido.items && pedido.items.length > 0) {
        updatedItems = pedido.items.map((item, index) => 
          index === itemIndex ? { ...item, agd: !item.agd } : item
        );
        updates.items = updatedItems;
      } else {
        // Compatibilidad con pedidos antiguos
        updates.agd = !pedido.agd;
      }

      // Usar Firebase directamente para actualizar
      await pedidoService.updatePedido(pedido._id || pedido.id, updates);

      // Actualizar localmente
      setPedidos(prevPedidos =>
        prevPedidos.map(p =>
          (p._id === pedido._id || p.id === pedido.id) ? { ...p, ...updates } : p
        )
      );

      setMessage('Laboratorio de fabricación actualizado');
      setTimeout(() => setMessage(''), 2000);
    } catch (error) {
      console.error('Error actualizando AGD:', error);
      setMessage('Error al actualizar laboratorio: ' + error.message);
    }
  };

  const cambiarEstado = (pedido, nuevoEstado) => {
    const updates = { estado: nuevoEstado };

    // Marcar tiempo de salida del laboratorio cuando el pedido sale
    if (['en_viaje', 'enviado', 'entregado'].includes(nuevoEstado) && !pedido.tiempoSalidaLab) {
      updates.tiempoSalidaLab = new Date();
      updates.requiereConfirmacion = true; // Marcar que requiere confirmación del cliente
    }

    // Abrir modal de notificación para cambios de estado
    if (['en_viaje'].includes(nuevoEstado)) {
      setNotificacionModal({ show: true, pedido: { ...pedido, estado: nuevoEstado } });

      // Mensaje predeterminado segÃƒºn el estado
      const mensajesPredeterminados = {
        'en_viaje': `🚚 Su pedido ${pedido.numeroPedido} estÃƒ¡ en viaje! Ha salido de nuestro laboratorio y se dirige hacia su destino. Por favor confirme cuando lo reciba.`
      };

      setMensajeNotificacion(mensajesPredeterminados[nuevoEstado] || '');
      return; // No actualizar directamente, esperar confirmación del modal
    }

    updatePedido(pedido._id, updates);
  };

  const confirmarCambioEstado = async () => {
    const pedido = notificacionModal.pedido;
    const updates = { estado: pedido.estado };

    // Marcar tiempo de salida del laboratorio cuando el pedido sale
    if (['en_viaje', 'enviado', 'entregado'].includes(pedido.estado) && !pedido.tiempoSalidaLab) {
      updates.tiempoSalidaLab = new Date();
      updates.requiereConfirmacion = true; // Marcar que requiere confirmación del cliente
    }

    setLoading(true);

    // Actualizar localmente primero
    setPedidos(prevPedidos =>
      prevPedidos.map(p =>
        p._id === pedido._id ? { ...p, ...updates } : p
      )
    );

    try {
      const actionData = {
        ...updates,
        mensajeCliente: mensajeNotificacion,
        notificarCliente: true
      };

      // Usar Firebase directamente
      await pedidoService.updatePedido(pedido._id || pedido.id, actionData);

      // Enviar email de notificación al cliente
      const clienteEmail = pedido.clienteInfo?.email || pedido.cliente?.email;
      if (clienteEmail && mensajeNotificacion) {
        emailService.notificarCambioEstado(pedido, pedido.estado, mensajeNotificacion, clienteEmail);
      }

      setMessage(`Estado actualizado a "${getEstadoTexto(pedido.estado)}". Cliente notificado por email.`);

      // Cerrar modal automáticamente
      setNotificacionModal({ show: false, pedido: null });
      setMensajeNotificacion('');
    } catch (error) {
      // Revertir cambio local si falla
      setPedidos(prevPedidos =>
        prevPedidos.map(p =>
          p._id === pedido._id ? { ...p, estado: pedido.estado } : p
        )
      );

      setMessage('Error al actualizar estado: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const marcarEntregado = (pedido) => {
    updatePedido(pedido._id, {
      estado: 'entregado',
      tiempoLlegadaDestino: new Date()
    });
  };

  const getEstadoClass = (estado) => {
    return `estado-badge estado-${estado}`;
  };

  const getEstadoTexto = (estado) => {
    const estadosTexto = {
      'registrado': 'Pedido Registrado',
      'en_viaje': 'Pedido en Viaje',
      // Compatibilidad con estados antiguos
      'pendiente': 'Pedido Registrado',
      'en_proceso': 'Pedido Registrado',
      'listo': 'Pedido Registrado',
      'enviado': 'Pedido en Viaje',
      'entregado': 'Pedido en Viaje'
    };
    return estadosTexto[estado] || estado;
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';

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
        // Parsear manualmente para evitar problemas de timezone
        const [year, month, day] = date.split('-').map(Number);
        dateObj = new Date(year, month - 1, day);
      }
      else {
        dateObj = new Date(date);
      }

      if (isNaN(dateObj.getTime())) {
        return 'N/A';
      }

      // Formatear manualmente para evitar problemas de timezone con toLocaleDateString
      const day = dateObj.getDate();
      const month = dateObj.getMonth() + 1;
      const year = dateObj.getFullYear();
      return `${day}/${month}/${year}`;
    } catch (error) {
      console.error('Error formateando fecha:', error, date);
      return 'N/A';
    }
  };

  const formatDateTime = (date) => {
    if (!date) return 'N/A';

    // Si es Timestamp de Firebase
    if (date.toDate && typeof date.toDate === 'function') {
      return date.toDate().toLocaleString('es-AR');
    }

    return new Date(date).toLocaleString('es-AR');
  };

  const pedidosFiltrados = pedidos.filter(pedido => {
    if (filtroEstado === 'todos') return true;

    // Mapear estados antiguos a nuevos
    if (filtroEstado === 'registrado') {
      return ['registrado', 'pendiente', 'en_proceso', 'listo'].includes(pedido.estado);
    }

    if (filtroEstado === 'en_viaje') {
      return ['en_viaje', 'enviado', 'entregado'].includes(pedido.estado) && pedido.pedidoCerrado !== true;
    }

    return pedido.estado === filtroEstado;
  });

  const getDatosAnalisisFiltrados = () => {
    if (!analisisData?.datos) return [];
    return analisisData.datos.filter(item => {
      if (filtrosAnalisis.laboratorio && filtrosAnalisis.laboratorio !== 'todos' && item.laboratorio !== filtrosAnalisis.laboratorio) {
        return false;
      }
      if (filtrosAnalisis.cliente && String(item.cliente) !== String(filtrosAnalisis.cliente)) return false;
      if (filtrosAnalisis.raza && item.raza !== filtrosAnalisis.raza) return false;
      if (filtrosAnalisis.estado && item.estado !== filtrosAnalisis.estado) return false;
      if (filtrosAnalisis.fechaInicio) {
        const fecha = item.fecha ? new Date(item.fecha) : null;
        if (!fecha || fecha < new Date(`${filtrosAnalisis.fechaInicio}T00:00:00`)) return false;
      }
      if (filtrosAnalisis.fechaFin) {
        const fecha = item.fecha ? new Date(item.fecha) : null;
        if (!fecha || fecha > new Date(`${filtrosAnalisis.fechaFin}T23:59:59`)) return false;
      }
      return true;
    });
  };

  const estadisticas = {
    total: pedidos.length,
    registrados: pedidos.filter(p => p.estado === 'registrado' || p.estado === 'pendiente' || p.estado === 'en_proceso' || p.estado === 'listo').length,
    enViaje: pedidos.filter(p =>
      (p.estado === 'en_viaje' || p.estado === 'enviado' || p.estado === 'entregado') &&
      p.pedidoCerrado !== true
    ).length
  };

  const textoBusquedaCliente = busquedaCliente.trim().toLowerCase();
  const clientesFiltradosAdmin = (mostrarEliminados ? clientesEliminados : clientes)
    .filter(c => {
      if (!textoBusquedaCliente) return true;
      return [c.nombreFantasia, c.razonSocial, c.cuit, c.email, c.username, c.ciudad, c.provincia]
        .join(' ')
        .toLowerCase()
        .includes(textoBusquedaCliente);
    })
    .sort((a, b) =>
      (a.nombreFantasia || a.razonSocial || '').localeCompare(b.nombreFantasia || b.razonSocial || '', 'es')
    );

  return (
    <>
      <ConnectivityStatus />
      <SyncNotification />
      <div className="dashboard">
        <div className="dashboard-header">
          <div className="dashboard-title">
            <img src="/logo-web.jpg" alt="GPDAN" />
            <div>
              <h1>{user.role === 'admin' ? 'Panel de Administrador' : 'Panel Laboratorio'}</h1>
              <p>GPDAN Argentina - {user.role === 'admin' ? 'Gestión Completa del Sistema' : 'Gestión de Producción'}</p>
            </div>
          </div>
          <div className="user-info">
            <span>Bienvenido, {user.username}</span>
            <button
              onClick={() => setShowPerfilModal(true)}
              className="btn btn-secondary"
              style={{ marginRight: '0.5rem', padding: '0.3rem 0.6rem', fontSize: '0.8rem' }}
            >
              ⚙️ Perfil
            </button>
            <button onClick={onLogout} className="logout-btn">Cerrar Sesión</button>
          </div>
        </div>

        {/* Selector de Operador */}
        {showOperadorSelector && (
          <div className="modal-overlay">
            <div className="modal-content operador-selector">
              <div className="modal-header">
                <h4>👤 Seleccionar Operador</h4>
                <p>Selecciona tu operador para registrar las muestras procesadas</p>
              </div>

              <div className="operadores-grid">
                {operadores.map(operador => (
                  <div
                    key={operador.id}
                    className="operador-card"
                    onClick={() => seleccionarOperador(operador)}
                  >
                    <div className="operador-header">
                      <h5>{operador.nombre}</h5>
                      <span className="operador-turno">{operador.turno}</span>
                    </div>
                    <div className="operador-stats">
                      <div className="stat-item">
                        <span className="stat-value">
                          {estadisticasOperadores[operador.id]?.muestrasHoy || 0}
                        </span>
                        <span className="stat-label">Muestras Hoy</span>
                      </div>
                      <div className="stat-item">
                        <span className="stat-value">
                          {estadisticasOperadores[operador.id]?.muestrasTotal || 0}
                        </span>
                        <span className="stat-label">Total</span>
                      </div>
                      <div className="stat-item">
                        <span className="stat-value">
                          {estadisticasOperadores[operador.id]?.promedioTiempo || 0}min
                        </span>
                        <span className="stat-label">Promedio</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="modal-footer">
                <p style={{ fontSize: '0.9rem', color: '#666', textAlign: 'center' }}>
                  💡 Esto permite medir el rendimiento individual de cada operador
                </p>
              </div>
            </div>
          </div>
        )}

        {user.role === 'admin' && (
          <div className="tabs">
            <button
              className={`tab ${activeTab === 'pedidos' ? 'active' : ''}`}
              onClick={() => setActiveTab('pedidos')}
            >
              Gestión de Pedidos
            </button>
            <button
              className={`tab ${activeTab === 'reportes' ? 'active' : ''}`}
              onClick={() => setActiveTab('reportes')}
            >
              Reportes y Métricas
            </button>
            <button
              className={`tab ${activeTab === 'analisis' ? 'active' : ''}`}
              onClick={() => setActiveTab('analisis')}
            >
              Análisis Avanzado
            </button>
            <button
              className={`tab ${activeTab === 'clientes' ? 'active' : ''}`}
              onClick={() => setActiveTab('clientes')}
            >
              Gestión de Clientes
            </button>
            <button
              className={`tab ${activeTab === 'quejas' ? 'active' : ''}`}
              onClick={() => setActiveTab('quejas')}
            >
              Análisis de Quejas
            </button>
            <button
              className={`tab ${activeTab === 'graficos' ? 'active' : ''}`}
              onClick={() => setActiveTab('graficos')}
            >
              Gráficos Personalizados
            </button>

          </div>
        )}

        {activeTab === 'pedidos' && (
          <>
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-number">{estadisticas.total}</div>
                <div className="stat-label">Total Pedidos</div>
                <div className="stat-description">Todos los pedidos del sistema</div>
              </div>
              <div className="stat-card">
                <div className="stat-number">{estadisticas.registrados}</div>
                <div className="stat-label">Pedidos Registrados</div>
                <div className="stat-description">Pendientes de procesar</div>
              </div>
              <div className="stat-card">
                <div className="stat-number">{estadisticas.enViaje}</div>
                <div className="stat-label">Pedidos en Viaje</div>
                <div className="stat-description">Enviados a destino</div>
              </div>
            </div>

            <div className="dashboard-content">
              <div className="sidebar">
                <h3>Filtros</h3>
                <div className="form-group">
                  <label>Estado:</label>
                  <select
                    value={filtroEstado}
                    onChange={(e) => setFiltroEstado(e.target.value)}
                  >
                    <option value="todos">Todos</option>
                    <option value="registrado">Pedidos Registrados</option>
                    <option value="en_viaje">Pedidos en Viaje</option>
                  </select>
                </div>

                <div style={{ marginTop: '2rem' }}>
                  <h3>Reportes</h3>

                  {/* Controles de filtro de fecha para guía de pedidos */}
                  <div style={{ marginBottom: '1rem', padding: '1rem', backgroundColor: '#f8f9fa', borderRadius: '5px' }}>
                    <h4 style={{ fontSize: '0.9rem', marginBottom: '0.5rem' }}>Filtros para Guía de Pedidos:</h4>

                    <div style={{ marginBottom: '0.5rem' }}>
                      <label style={{ fontSize: '0.8rem', fontWeight: 'bold' }}>Tipo de Filtro:</label>
                      <select
                        value={filtroFechaGuia.tipo}
                        onChange={(e) => setFiltroFechaGuia({ ...filtroFechaGuia, tipo: e.target.value })}
                        style={{ width: '100%', padding: '0.3rem', fontSize: '0.8rem' }}
                      >
                        <option value="dia">Por Día</option>
                        <option value="semana">Por Semana</option>
                        <option value="mes">Por Mes</option>
                      </select>
                    </div>

                    {filtroFechaGuia.tipo === 'dia' && (
                      <div style={{ marginBottom: '0.5rem' }}>
                        <label style={{ fontSize: '0.8rem', fontWeight: 'bold' }}>Fecha:</label>
                        <input
                          type="date"
                          value={filtroFechaGuia.fechaEspecifica}
                          onChange={(e) => setFiltroFechaGuia({ ...filtroFechaGuia, fechaEspecifica: e.target.value })}
                          style={{ width: '100%', padding: '0.3rem', fontSize: '0.8rem' }}
                        />
                      </div>
                    )}

                    {filtroFechaGuia.tipo === 'semana' && (
                      <>
                        <div style={{ marginBottom: '0.5rem' }}>
                          <label style={{ fontSize: '0.8rem', fontWeight: 'bold' }}>Desde:</label>
                          <input
                            type="date"
                            value={filtroFechaGuia.semanaInicio}
                            onChange={(e) => setFiltroFechaGuia({ ...filtroFechaGuia, semanaInicio: e.target.value })}
                            style={{ width: '100%', padding: '0.3rem', fontSize: '0.8rem' }}
                          />
                        </div>
                        <div style={{ marginBottom: '0.5rem' }}>
                          <label style={{ fontSize: '0.8rem', fontWeight: 'bold' }}>Hasta:</label>
                          <input
                            type="date"
                            value={filtroFechaGuia.semanaFin}
                            onChange={(e) => setFiltroFechaGuia({ ...filtroFechaGuia, semanaFin: e.target.value })}
                            style={{ width: '100%', padding: '0.3rem', fontSize: '0.8rem' }}
                          />
                        </div>
                      </>
                    )}

                    {filtroFechaGuia.tipo === 'mes' && (
                      <div style={{ marginBottom: '0.5rem' }}>
                        <label style={{ fontSize: '0.8rem', fontWeight: 'bold' }}>Mes:</label>
                        <input
                          type="month"
                          value={filtroFechaGuia.mes}
                          onChange={(e) => setFiltroFechaGuia({ ...filtroFechaGuia, mes: e.target.value })}
                          style={{ width: '100%', padding: '0.3rem', fontSize: '0.8rem' }}
                        />
                      </div>
                    )}
                  </div>

                  <button
                    className="btn btn-primary"
                    onClick={() => generarGuiaPedidosDia('GPDAN')}
                    disabled={loading}
                    style={{ width: '100%', marginBottom: '0.5rem' }}
                  >
                    📋 Generar Guía GPDAN (PDF)
                  </button>
                  <button
                    className="btn btn-primary"
                    onClick={() => generarGuiaPedidosDia('AGD')}
                    disabled={loading}
                    style={{
                      width: '100%',
                      marginBottom: '0.5rem',
                      background: '#1b4f72',
                      borderColor: '#1b4f72'
                    }}
                  >
                    📋 Generar Guía AGD (PDF)
                  </button>
                  <button
                    className="btn btn-success"
                    onClick={procesarTodosPedidosDia}
                    disabled={loading}
                    style={{ width: '100%', marginBottom: '0.5rem' }}
                  >
                    ✅ Procesado y Enviado (Registrados y En Viaje)
                  </button>
                  <p style={{ fontSize: '0.8rem', color: '#666', margin: '0 0 0.5rem' }}>
                    Cierra solo pedidos con llegada hasta hoy. Domingo y fechas futuras no se tocan.
                  </p>
                  <button
                    className="btn btn-success"
                    onClick={exportarGuiaPedidosCSV}
                    disabled={loading}
                    style={{ width: '100%', marginBottom: '0.5rem' }}
                  >
                    Exportar Pedidos del Dia (CSV)
                  </button>
                  <p style={{ fontSize: '0.8rem', color: '#666', margin: '0.5rem 0' }}>
                    Genera un PDF separado por laboratorio (GPDAN o AGD) según la tilde de cada item.
                  </p>
                </div>

                <div style={{ marginTop: '2rem' }}>
                  <h3>Animales</h3>
                  <button
                    className="btn btn-info"
                    onClick={() => setShowAnimalForm(!showAnimalForm)}
                    disabled={loading}
                    style={{ width: '100%', marginBottom: '0.5rem' }}
                  >
                    {showAnimalForm ? 'Cancelar' : 'Agregar Animal'}
                  </button>
                  <button
                    className="btn btn-warning"
                    onClick={actualizarDatosAnimalesDiarios}
                    disabled={loading}
                    style={{ width: '100%', marginBottom: '0.5rem' }}
                  >
                    Actualizar Datos
                  </button>
                  <button
                    className="btn btn-info"
                    onClick={() => window.open('/qr-scanner', '_blank')}
                    style={{ width: '100%', marginBottom: '0.5rem' }}
                  >
                    Scanner QR Extracciones
                  </button>
                  <p style={{ fontSize: '0.8rem', color: '#666', margin: '0.5rem 0' }}>
                    Gestiona animales, genera PDFs con QR y registra extracciones.
                  </p>
                </div>

                {operadorActivo && (
                  <div style={{ marginTop: '2rem' }}>
                    <h3>Operador Activo</h3>
                    <div className="operador-info-card" style={{
                      padding: '1rem',
                      backgroundColor: '#e8f5e8',
                      borderRadius: '8px',
                      marginBottom: '1rem'
                    }}>
                      <div><strong>{operadorActivo.nombre}</strong></div>
                      <div>Turno: {operadorActivo.turno}</div>
                      <div>Muestras hoy: {estadisticasOperadores[operadorActivo.id]?.muestrasHoy || 0}</div>
                    </div>
                    <button
                      className="btn btn-secondary"
                      onClick={() => setShowOperadorSelector(true)}
                      style={{ width: '100%', marginBottom: '0.5rem' }}
                    >
                      Cambiar Operador
                    </button>
                  </div>
                )}
              </div>

              <div className="main-content">
                {message && (
                  <div className={message.includes('Error') ? 'error-message' : 'success-message'}>
                    {message}
                  </div>
                )}

                <h3>Gestión de Pedidos ({pedidosFiltrados.length})</h3>

                {/* Formulario para agregar animal */}
                {showAnimalForm && (
                  <div className="animal-form-container" style={{ marginBottom: '2rem', padding: '1rem', border: '1px solid #ddd', borderRadius: '8px', backgroundColor: '#f9f9f9' }}>
                    <h4>Agregar Nuevo Animal</h4>
                    <form onSubmit={async (e) => {
                      e.preventDefault();
                      setLoading(true);
                      try {
                        const animalData = {
                          ...nuevoAnimal,
                          fechaRegistro: new Date(),
                          fechaUltimaActualizacion: new Date(),
                          registradoPor: user.username
                        };

                        await animalService.createAnimal(animalData);
                        setMessage('Ã¢Å“... Animal agregado exitosamente');
                        setNuevoAnimal({
                          animalId: '',
                          nombre: '',
                          raza: '',
                          fechaNacimiento: '',
                          propietario: '',
                          observaciones: ''
                        });
                        setShowAnimalForm(false);
                        fetchAnimales();
                      } catch (error) {
                        setMessage('Ã¢Å’ Error al agregar animal: ' + error.message);
                      } finally {
                        setLoading(false);
                      }
                    }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div className="form-group">
                          <label>ID/Caravana del Animal:</label>
                          <input
                            type="text"
                            value={nuevoAnimal.animalId}
                            onChange={(e) => setNuevoAnimal({ ...nuevoAnimal, animalId: e.target.value })}
                            required
                            placeholder="Ej: A001, CAR123"
                          />
                        </div>
                        <div className="form-group">
                          <label>Nombre del Animal:</label>
                          <input
                            type="text"
                            value={nuevoAnimal.nombre}
                            onChange={(e) => setNuevoAnimal({ ...nuevoAnimal, nombre: e.target.value })}
                            placeholder="Ej: Pepito, Lola"
                          />
                        </div>
                        <div className="form-group">
                          <label>Raza:</label>
                          <select
                            value={nuevoAnimal.raza}
                            onChange={(e) => setNuevoAnimal({ ...nuevoAnimal, raza: e.target.value })}
                            required
                          >
                            <option value="">Seleccionar raza...</option>
                            <option value="yorkshire">Yorkshire</option>
                            <option value="duroc">Duroc</option>
                            <option value="landrace">Landrace</option>
                            <option value="hybrid">HÃƒ­brido</option>
                          </select>
                        </div>
                        <div className="form-group">
                          <label>Fecha de Nacimiento:</label>
                          <input
                            type="date"
                            value={nuevoAnimal.fechaNacimiento}
                            onChange={(e) => setNuevoAnimal({ ...nuevoAnimal, fechaNacimiento: e.target.value })}
                            max={new Date().toISOString().split('T')[0]}
                          />
                        </div>
                        <div className="form-group">
                          <label>Propietario:</label>
                          <input
                            type="text"
                            value={nuevoAnimal.propietario}
                            onChange={(e) => setNuevoAnimal({ ...nuevoAnimal, propietario: e.target.value })}
                            placeholder="Nombre del propietario"
                          />
                        </div>
                      </div>
                      <div className="form-group">
                        <label>Observaciones:</label>
                        <textarea
                          value={nuevoAnimal.observaciones}
                          onChange={(e) => setNuevoAnimal({ ...nuevoAnimal, observaciones: e.target.value })}
                          rows="3"
                          placeholder="Observaciones adicionales sobre el animal..."
                        />
                      </div>
                      <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem', flexWrap: 'wrap' }}>
                        <button type="submit" className="btn btn-success" disabled={loading}>
                          {loading ? 'Agregando...' : 'Ã¢Å“... Agregar Animal'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-info"
                          onClick={async () => {
                            // Validar campos antes de crear y generar PDF
                            if (!nuevoAnimal.animalId || !nuevoAnimal.nombre || !nuevoAnimal.raza) {
                              setMessage('Por favor complete los campos obligatorios: ID/Caravana, Nombre y Raza');
                              return;
                            }

                            setLoading(true);
                            try {
                              const animalData = {
                                animalId: nuevoAnimal.animalId,
                                nombre: nuevoAnimal.nombre,
                                raza: nuevoAnimal.raza,
                                fechaNacimiento: nuevoAnimal.fechaNacimiento ? new Date(nuevoAnimal.fechaNacimiento) : null,
                                propietario: nuevoAnimal.propietario || '',
                                observaciones: nuevoAnimal.observaciones || '',
                                creadoPor: user.username,
                                fechaCreacion: new Date()
                              };

                              await animalService.createAnimal(animalData);
                              await generarPDFAnimalCreado(animalData);

                              setShowAnimalForm(false);
                              setNuevoAnimal({
                                animalId: '',
                                nombre: '',
                                raza: '',
                                fechaNacimiento: '',
                                propietario: '',
                                observaciones: ''
                              });

                              fetchAnimales();

                            } catch (error) {
                              console.error('Error:', error);
                              setMessage('Error al crear animal: ' + error.message);
                            } finally {
                              setLoading(false);
                            }
                          }}
                          disabled={loading}
                        >
                          {loading ? 'Procesando...' : 'Crear + PDF'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => setShowAnimalForm(false)}
                        >
                          Cancelar
                        </button>
                      </div>
                    </form>
                  </div>
                )}


                {pedidosFiltrados.length === 0 ? (
                  <p>No hay pedidos con el filtro seleccionado.</p>
                ) : (
                  pedidosFiltrados.map(pedido => (
                    <div
                      key={pedido._id}
                      className="pedido-card"
                      data-prioridad={pedido.prioridad || 'normal'}
                    >
                      <div className="pedido-header">
                        <span className="pedido-numero">{pedido.numeroPedido}</span>
                        <div className="pedido-badges">
                          <span className={getEstadoClass(pedido.estado)}>
                            {getEstadoTexto(pedido.estado)}
                          </span>
                          {pedido.prioridad && pedido.prioridad !== 'normal' && (
                            <span className={`prioridad-badge ${pedido.prioridad}`}>
                              {pedido.prioridad === 'urgente' ? 'Urgente' :
                                pedido.prioridad === 'alta' ? 'Alta' :
                                  pedido.prioridad === 'baja' ? 'Baja' : 'Normal'}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="pedido-details">
                        <div className="detail-item">
                          <span className="detail-label">Cliente:</span> {pedido.clienteInfo?.empresa || pedido.cliente?.empresa || pedido.cliente?.username || 'Cliente'}
                        </div>

                        {/* Mostrar items del pedido */}
                        <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                          <span className="detail-label">Items del Pedido:</span>
                          {pedido.items && pedido.items.length > 0 ? (
                            <div className="pedido-items-lab">
                              {pedido.items.map((item, index) => (
                                <div key={index} className="pedido-item-lab" style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '5px' }}>
                                  <span className="item-raza" style={{ minWidth: '80px' }}>{item.raza}</span>
                                  <span className="item-cantidad" style={{ minWidth: '70px' }}>{item.cantidad} dosis</span>
                                  <span className="item-tipo">({item.tipoDosis})</span>
                                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', marginLeft: 'auto', fontSize: '0.85rem', cursor: 'pointer', backgroundColor: item.agd ? '#8b1538' : '#f0f0f0', color: item.agd ? 'white' : '#333', padding: '2px 8px', borderRadius: '4px', border: '1px solid #8b1538', fontWeight: 'bold', transition: 'all 0.2s' }}>
                                    <input 
                                      type="checkbox" 
                                      checked={item.agd || false} 
                                      onChange={() => toggleAgd(pedido, index)}
                                      style={{ cursor: 'pointer' }}
                                    />
                                    AGD
                                  </label>
                                </div>
                              ))}
                              <div className="total-dosis">
                                <strong>Total: {pedido.items.reduce((sum, item) => sum + item.cantidad, 0)} dosis</strong>
                              </div>
                            </div>
                          ) : (
                            // Compatibilidad con pedidos antiguos
                            <div className="pedido-items-lab">
                              <div className="pedido-item-lab" style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                                <span className="item-raza" style={{ minWidth: '80px' }}>{pedido.raza || 'N/A'}</span>
                                <span className="item-cantidad" style={{ minWidth: '70px' }}>{pedido.cantidad || 0} dosis</span>
                                <span className="item-tipo">({pedido.tipoDosis || 'N/A'})</span>
                                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', marginLeft: 'auto', fontSize: '0.85rem', cursor: 'pointer', backgroundColor: pedido.agd ? '#8b1538' : '#f0f0f0', color: pedido.agd ? 'white' : '#333', padding: '2px 8px', borderRadius: '4px', border: '1px solid #8b1538', fontWeight: 'bold', transition: 'all 0.2s' }}>
                                  <input 
                                    type="checkbox" 
                                    checked={pedido.agd || false} 
                                    onChange={() => toggleAgd(pedido, -1)}
                                    style={{ cursor: 'pointer' }}
                                  />
                                  AGD
                                </label>
                              </div>
                            </div>
                          )}
                        </div>
                        <div className="detail-item">
                          <span className="detail-label">Fecha Pedido:</span> {formatDate(pedido.fechaPedido)}
                        </div>
                        <div className="detail-item">
                          <span className="detail-label">Llegada Deseada:</span> {formatDate(pedido.fechaLlegadaDeseada)}
                        </div>

                        {pedido.tiempoSalidaLab && (
                          <div className="detail-item">
                            <span className="detail-label">Salida Lab:</span> {formatDateTime(pedido.tiempoSalidaLab)}
                          </div>
                        )}

                        {pedido.tiempoLlegadaDestino && (
                          <div className="detail-item">
                            <span className="detail-label">Llegada Destino:</span> {formatDateTime(pedido.tiempoLlegadaDestino)}
                          </div>
                        )}

                        {/* Información del Animal */}
                        {pedido.animalId && (
                          <>
                            <div className="detail-section-title" style={{ gridColumn: '1 / -1' }}>
                              Informacion del Animal
                            </div>
                            <div className="detail-item">
                              <span className="detail-label">ID/Caravana:</span> {pedido.animalId}
                            </div>
                            <div className="detail-item">
                              <span className="detail-label">Nombre:</span> {pedido.animalNombre}
                            </div>
                            {pedido.animalRaza && (
                              <div className="detail-item">
                                <span className="detail-label">Raza Animal:</span> {pedido.animalRaza}
                              </div>
                            )}
                            {pedido.animalEdad && (
                              <div className="detail-item">
                                <span className="detail-label">Edad:</span> {pedido.animalEdad} meses
                              </div>
                            )}
                            {pedido.animalPeso && (
                              <div className="detail-item">
                                <span className="detail-label">Peso:</span> {pedido.animalPeso} kg
                              </div>
                            )}
                            {pedido.propietario && (
                              <div className="detail-item">
                                <span className="detail-label">Propietario:</span> {pedido.propietario}
                              </div>
                            )}
                          </>
                        )}

                        {pedido.observaciones && (
                          <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                            <span className="detail-label">Observaciones:</span> {pedido.observaciones}
                          </div>
                        )}
                      </div>

                      <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        {(pedido.estado === 'registrado' || pedido.estado === 'pendiente' || pedido.estado === 'en_proceso' || pedido.estado === 'listo') && (
                          <button
                            className="btn btn-warning"
                            onClick={() => {
                              // Registrar muestra del operador
                              if (operadorActivo) {
                                registrarMuestraOperador(pedido._id || pedido.id);
                              }
                              cambiarEstado(pedido, 'en_viaje');
                            }}
                            disabled={loading}
                          >
                            Procesar y Enviar
                          </button>
                        )}

                        <div className="pedido-extra-actions">
                          <button
                            className="btn btn-info btn-sm"
                            onClick={() => abrirEmailModal(
                              pedido.cliente || { _id: pedido.cliente, empresa: 'Cliente' },
                              pedido
                            )}
                            title="Enviar Email"
                          >
                            Email
                          </button>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => generarPDF(pedido)}
                            title="Generate PDF with QR"
                          >
                            Generate PDF
                          </button>
                          {pedido.animalId && (
                            <button
                              className="btn btn-info btn-sm"
                              onClick={() => generarFichaAnimal(pedido)}
                              title="Generar Ficha para Corral"
                            >
                              Ficha
                            </button>
                          )}
                          <button
                            className="btn btn-warning btn-sm"
                            onClick={() => iniciarEdicionPedido(pedido)}
                            title="Modificar Pedido"
                          >
                            ✏️ Editar
                          </button>

                          {/* Selector de Prioridad */}
                          <select
                            className="priority-select"
                            value={pedido.prioridad || 'normal'}
                            onChange={(e) => cambiarPrioridad(pedido._id, e.target.value)}
                            title="Cambiar Prioridad"
                          >
                            <option value="baja">📉 Baja</option>
                            <option value="normal">⚪ Normal</option>
                            <option value="alta">📈 Alta</option>
                            <option value="urgente">🚨 Urgente</option>
                          </select>
                        </div>

                        {/* Formulario de Edición */}
                        {editandoPedido === pedido._id && (
                          <div className="edicion-pedido">
                            <h5>Modificar Pedido {pedido.numeroPedido}</h5>

                            <div className="edicion-form">
                              <div className="form-row">
                                <div className="form-group">
                                  <label>Nueva Fecha de Llegada:</label>
                                  <input
                                    type="date"
                                    value={pedidoEditado.fechaLlegadaDeseada}
                                    onChange={(e) => setPedidoEditado({ ...pedidoEditado, fechaLlegadaDeseada: e.target.value })}
                                    min={new Date().toISOString().split('T')[0]}
                                  />
                                </div>
                                <div className="form-group">
                                  <label>Cantidad de Dosis:</label>
                                  <input
                                    type="number"
                                    value={pedidoEditado.cantidad}
                                    onChange={(e) => setPedidoEditado({ ...pedidoEditado, cantidad: e.target.value })}
                                    min="1"
                                  />
                                </div>
                                <div className="form-group">
                                  <label>Estado:</label>
                                  <select
                                    value={pedidoEditado.estado}
                                    onChange={(e) => setPedidoEditado({ ...pedidoEditado, estado: e.target.value })}
                                  >
                                    <option value="pendiente">Pendiente</option>
                                    <option value="en_proceso">En Proceso</option>
                                    <option value="listo">Listo</option>
                                    <option value="enviado">Enviado</option>
                                    <option value="entregado">Entregado</option>
                                    <option value="anulado">Anulado</option>
                                  </select>
                                </div>
                              </div>

                              <div className="form-group">
                                <label>Motivo del Cambio (obligatorio):</label>
                                <textarea
                                  value={motivoCambio}
                                  onChange={(e) => setMotivoCambio(e.target.value)}
                                  placeholder="Explique el motivo de la modificación (ej: Cambio de fecha por disponibilidad de laboratorio, Ajuste de cantidad por stock, etc.)"
                                  rows="3"
                                  required
                                />
                              </div>

                              <div className="form-group">
                                <label>Observaciones Adicionales:</label>
                                <textarea
                                  value={pedidoEditado.observaciones}
                                  onChange={(e) => setPedidoEditado({ ...pedidoEditado, observaciones: e.target.value })}
                                  rows="2"
                                />
                              </div>

                              <div className="edicion-actions">
                                <button
                                  className="btn btn-success btn-sm"
                                  onClick={guardarCambiosPedido}
                                  disabled={loading || !motivoCambio.trim()}
                                >
                                  {loading ? 'Guardando...' : 'Guardar Cambios'}
                                </button>
                                <button
                                  className="btn btn-secondary btn-sm"
                                  onClick={cancelarEdicion}
                                >
                                  Cancelar
                                </button>
                                <button
                                  className="btn btn-danger btn-sm"
                                  onClick={() => {
                                    const motivo = prompt('Motivo de anulación:');
                                    if (motivo) anularPedido(pedido._id, motivo);
                                  }}
                                >
                                  Anular Pedido
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}

        {activeTab === 'reportes' && user.role === 'admin' && (
          <div className="reportes-section">
            {!reportes ? (
              <div className="loading-message">
                <p>Cargando reportes...</p>
              </div>
            ) : (
              <>
                {reportes.porLaboratorio && (
                  <div className="lab-comparacion">
                    {[
                      { key: 'gpdan', titulo: 'GPDAN', data: reportes.porLaboratorio.gpdan, clase: 'gpdan' },
                      { key: 'agd', titulo: 'AGD (empresa socia)', data: reportes.porLaboratorio.agd, clase: 'agd' }
                    ].map(lab => (
                      <div key={lab.key} className={`lab-card ${lab.clase}`}>
                        <h3>{lab.titulo}</h3>
                        <div className="lab-metricas">
                          <div>
                            <div className="stat-number">{lab.data.pedidos}</div>
                            <div className="stat-label">Pedidos</div>
                          </div>
                          <div>
                            <div className="stat-number">{lab.data.dosis}</div>
                            <div className="stat-label">Dosis</div>
                          </div>
                        </div>
                        <h4>Por raza (dosis)</h4>
                        {Object.entries(lab.data.razas).filter(([, n]) => n > 0).map(([raza, n]) => (
                          <div key={raza} className="lab-raza-row">
                            <span>{raza}</span>
                            <strong>{n}</strong>
                          </div>
                        ))}
                        <h4>Tipo de dosis</h4>
                        <div className="lab-raza-row">
                          <span>Postcervical</span>
                          <strong>{lab.data.tipos.postcervical}</strong>
                        </div>
                        <div className="lab-raza-row">
                          <span>Tradicional</span>
                          <strong>{lab.data.tipos.tradicional}</strong>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="reportes-grid">
                  <div className="reporte-card">
                    <h3>Resumen General</h3>
                    <div className="stats-mini-grid">
                      <div className="stat-mini">
                        <div className="stat-number">{reportes.resumen.totalPedidos}</div>
                        <div className="stat-label">Total Pedidos</div>
                      </div>
                      <div className="stat-mini">
                        <div className="stat-number">{reportes.resumen.pedidosEsteMes}</div>
                        <div className="stat-label">Este Mes</div>
                      </div>
                      <div className="stat-mini">
                        <div className="stat-number">{reportes.resumen.totalDosis}</div>
                        <div className="stat-label">Total Dosis</div>
                      </div>
                      <div className="stat-mini">
                        <div className="stat-number">{reportes.resumen.tiempoPromedioEntrega}</div>
                        <div className="stat-label">Días entre carga y llegada</div>
                      </div>
                    </div>
                  </div>

                  <div className="reporte-card">
                    <h3>Estados de Pedidos</h3>
                    <div className="chart-container">
                      {Object.entries(reportes.estadisticasEstado).map(([estado, cantidad]) => (
                        <div key={estado} className="chart-bar">
                          <div className="chart-label">{estado.replace('_', ' ')}</div>
                          <div className="chart-value">{cantidad}</div>
                          <div
                            className="chart-fill"
                            style={{ width: `${(cantidad / reportes.resumen.totalPedidos) * 100}%` }}
                          ></div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="reporte-card">
                    <h3>Distribución por Raza</h3>
                    <div className="chart-container">
                      {Object.entries(reportes.estadisticasRaza).map(([raza, cantidad]) => (
                        <div key={raza} className="chart-bar">
                          <div className="chart-label">{raza}</div>
                          <div className="chart-value">{cantidad} dosis</div>
                          <div
                            className="chart-fill"
                            style={{ width: `${(cantidad / (reportes.resumen.totalDosis || 1)) * 100}%` }}
                          ></div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="reporte-card">
                    <h3>Tipos de Dosis</h3>
                    <div className="chart-container">
                      {Object.entries(reportes.estadisticasTipoDosis).map(([tipo, cantidad]) => (
                        <div key={tipo} className="chart-bar">
                          <div className="chart-label">{tipo}</div>
                          <div className="chart-value">{cantidad} dosis</div>
                          <div
                            className="chart-fill"
                            style={{ width: `${(cantidad / (reportes.resumen.totalDosis || 1)) * 100}%` }}
                          ></div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="reporte-card">
                    <h3>Pedidos por Mes (fecha de carga)</h3>
                    <div className="line-chart">
                      {reportes.pedidosPorMes.labels.map((mes, index) => (
                        <div key={mes} className="line-chart-bar">
                          <div
                            className="line-bar"
                            style={{
                              height: `${Math.max(10, (reportes.pedidosPorMes.data[index] / Math.max(1, ...reportes.pedidosPorMes.data)) * 100)}%`
                            }}
                          ></div>
                          <div className="line-label">{mes}</div>
                          <div className="line-value">{reportes.pedidosPorMes.data[index]}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="reportes-actions">
                  <button
                    className="btn btn-primary"
                    onClick={generarReportesPDF}
                    disabled={loading}
                  >
                    📄 Generar Reporte PDF
                  </button>
                </div>

                <div className="clientes-stats">
                  <h3>Estadísticas por Cliente</h3>
                  <div className="clientes-grid">
                    {Object.entries(reportes.estadisticasCliente)
                      .sort(([, a], [, b]) => (a.nombre || '').localeCompare(b.nombre || '', 'es', { sensitivity: 'base' }))
                      .map(([clienteId, stats]) => (
                      <div key={clienteId} className="cliente-card">
                        <div className="cliente-header">
                          <h4 title={stats.nombre}>{stats.nombre}</h4>
                        </div>
                        <div className="cliente-stats">
                          <div className="cliente-stat">
                            <div className="stat-number">{stats.totalPedidos}</div>
                            <div className="stat-label">Pedidos</div>
                          </div>
                          <div className="cliente-stat">
                            <div className="stat-number">{stats.totalDosis}</div>
                            <div className="stat-label">Dosis</div>
                          </div>
                          <div className="cliente-stat">
                            <div className="stat-number">{stats.dosisGpdan || 0}</div>
                            <div className="stat-label">GPDAN</div>
                          </div>
                          <div className="cliente-stat">
                            <div className="stat-number">{stats.pedidosCompletados}</div>
                            <div className="stat-label">Completados</div>
                          </div>
                          <div className={`cliente-stat ${stats.pedidosPendientes > 0 ? 'cliente-stat-pendientes' : ''}`}>
                            <div className="stat-number">{stats.pedidosPendientes}</div>
                            <div className="stat-label">Pendientes</div>
                          </div>
                          <div className="cliente-stat">
                            <div className="stat-number">{stats.dosisAgd || 0}</div>
                            <div className="stat-label">AGD</div>
                          </div>
                        </div>
                        <div className="cliente-progress">
                          <div className="progress-bar">
                            <div
                              className="progress-fill"
                              style={{
                                width: `${stats.totalPedidos > 0 ? (stats.pedidosCompletados / stats.totalPedidos) * 100 : 0}%`
                              }}
                            ></div>
                          </div>
                          <span className="progress-text">
                            {stats.totalPedidos > 0 ? Math.round((stats.pedidosCompletados / stats.totalPedidos) * 100) : 0}% eficiencia
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pedidos-recientes">
                  <h3>Pedidos Recientes</h3>
                  <div className="table-container">
                    <table className="reportes-table">
                      <thead>
                        <tr>
                          <th>Número</th>
                          <th>Cliente</th>
                          <th>Raza</th>
                          <th>Cantidad</th>
                          <th>LAB</th>
                          <th>Estado</th>
                          <th>Fecha</th>
                        </tr>
                      </thead>
                      <tbody>
                        {reportes.pedidosRecientes.map(pedido => (
                          <tr key={pedido.id || pedido._id || pedido.numeroPedido}>
                            <td>{pedido.numeroPedido}</td>
                            <td>{pedido.clienteInfo?.empresa || pedido.cliente?.empresa || pedido.clienteInfo?.username || 'N/A'}</td>
                            <td>
                              {pedido.items && pedido.items.length > 0
                                ? pedido.items.map(item => item.raza).join(', ')
                                : pedido.raza || 'N/A'
                              }
                            </td>
                            <td>
                              {pedido.items && pedido.items.length > 0
                                ? pedido.items.reduce((sum, item) => sum + (parseInt(item.cantidad) || 0), 0)
                                : pedido.cantidad || 0
                              }
                            </td>
                            <td>
                              <span className={`lab-badge lab-${(pedido.lab || etiquetaLabPedido(pedido)).toLowerCase()}`}>
                                {pedido.lab || etiquetaLabPedido(pedido)}
                              </span>
                            </td>
                            <td>
                              <span className={getEstadoClass(pedido.estado)}>
                                {pedido.estado.replace('_', ' ')}
                              </span>
                            </td>
                            <td>{formatDate(pedido.fechaPedido)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'analisis' && user.role === 'admin' && (
          <div className="analisis-section">
            {!analisisData ? (
              <div className="loading-message">
                <p>Cargando datos de análisis...</p>
              </div>
            ) : (
              <>
                <div className="filtros-panel">
                  <h3>Filtros de Análisis</h3>
                  <div className="filtros-grid">
                    <div className="filtro-group">
                      <label>Fecha Inicio:</label>
                      <input
                        type="date"
                        value={filtrosAnalisis.fechaInicio}
                        onChange={(e) => setFiltrosAnalisis({ ...filtrosAnalisis, fechaInicio: e.target.value })}
                      />
                    </div>
                    <div className="filtro-group">
                      <label>Fecha Fin:</label>
                      <input
                        type="date"
                        value={filtrosAnalisis.fechaFin}
                        onChange={(e) => setFiltrosAnalisis({ ...filtrosAnalisis, fechaFin: e.target.value })}
                      />
                    </div>
                    <div className="filtro-group">
                      <label>Cliente:</label>
                      <select
                        value={filtrosAnalisis.cliente}
                        onChange={(e) => setFiltrosAnalisis({ ...filtrosAnalisis, cliente: e.target.value })}
                      >
                        <option value="">Todos los clientes</option>
                        {analisisData.filtros.clientes.map(cliente => (
                          <option key={cliente.id} value={cliente.id}>
                            {cliente.empresa || cliente.username}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="filtro-group">
                      <label>Raza:</label>
                      <select
                        value={filtrosAnalisis.raza}
                        onChange={(e) => setFiltrosAnalisis({ ...filtrosAnalisis, raza: e.target.value })}
                      >
                        <option value="">Todas las razas</option>
                        {analisisData.filtros.razas.map(raza => (
                          <option key={raza} value={raza}>{raza}</option>
                        ))}
                      </select>
                    </div>
                    <div className="filtro-group">
                      <label>Laboratorio:</label>
                      <select
                        value={filtrosAnalisis.laboratorio}
                        onChange={(e) => setFiltrosAnalisis({ ...filtrosAnalisis, laboratorio: e.target.value })}
                      >
                        <option value="todos">GPDAN y AGD</option>
                        <option value="GPDAN">Solo GPDAN</option>
                        <option value="AGD">Solo AGD</option>
                      </select>
                    </div>
                    <div className="filtro-group">
                      <label>Estado:</label>
                      <select
                        value={filtrosAnalisis.estado}
                        onChange={(e) => setFiltrosAnalisis({ ...filtrosAnalisis, estado: e.target.value })}
                      >
                        <option value="">Todos los estados</option>
                        {analisisData.filtros.estados.map(estado => (
                          <option key={estado} value={estado}>{estado.replace('_', ' ')}</option>
                        ))}
                      </select>
                    </div>
                    <div className="filtro-actions">
                      <button className="btn btn-primary" onClick={aplicarFiltros}>
                        Aplicar Filtros
                      </button>
                      <button className="btn btn-secondary" onClick={limpiarFiltros}>
                        Limpiar
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grafico-panel">
                  <div className="grafico-controles">
                    <div className="control-group">
                      <label>Tipo de Gráfico:</label>
                      <select
                        value={tipoGrafico}
                        onChange={(e) => setTipoGrafico(e.target.value)}
                      >
                        <option value="cantidad-por-cliente">Cantidad por Cliente</option>
                        <option value="dosis-por-raza">Dosis por Raza</option>
                        <option value="dosis-por-laboratorio">Dosis GPDAN vs AGD</option>
                        <option value="raza-por-laboratorio">Raza por Laboratorio</option>
                        <option value="pedidos-por-tiempo">Pedidos por Tiempo</option>
                        <option value="estado-por-cliente">Estado por Cliente</option>
                        <option value="tiempo-procesamiento">Tiempo de Procesamiento</option>
                      </select>
                    </div>
                    <div className="control-group">
                      <label>Período:</label>
                      <select
                        value={periodoGrafico}
                        onChange={(e) => setPeriodoGrafico(e.target.value)}
                      >
                        <option value="dia">Por Día</option>
                        <option value="semana">Por Semana</option>
                        <option value="mes">Por Mes</option>
                      </select>
                    </div>
                  </div>

                  <div className="grafico-container">
                    {tipoGrafico === 'cantidad-por-cliente' && (
                      <div className="grafico-barras">
                        <h4>Cantidad de Pedidos por Cliente {filtrosAnalisis.laboratorio !== 'todos' ? `(${filtrosAnalisis.laboratorio})` : ''}</h4>
                        {(() => {
                          const datos = getDatosAnalisisFiltrados();
                          const vistos = new Set();
                          const clienteStats = {};
                          datos.forEach(item => {
                            if (vistos.has(item.id)) return;
                            vistos.add(item.id);
                            const key = item.clienteEmpresa;
                            clienteStats[key] = (clienteStats[key] || 0) + 1;
                          });
                          const maxValue = Math.max(1, ...Object.values(clienteStats));

                          return Object.entries(clienteStats).map(([cliente, cantidad]) => (
                            <div key={cliente} className="barra-item">
                              <div className="barra-label">{cliente}</div>
                              <div className="barra-visual">
                                <div
                                  className="barra-fill"
                                  style={{ width: `${(cantidad / maxValue) * 100}%` }}
                                ></div>
                                <span className="barra-valor">{cantidad}</span>
                              </div>
                            </div>
                          ));
                        })()}
                      </div>
                    )}

                    {tipoGrafico === 'dosis-por-raza' && (
                      <div className="grafico-barras">
                        <h4>Total de Dosis por Raza {filtrosAnalisis.laboratorio !== 'todos' ? `(${filtrosAnalisis.laboratorio})` : ''}</h4>
                        {(() => {
                          const razaStats = {};
                          getDatosAnalisisFiltrados().forEach(item => {
                            razaStats[item.raza] = (razaStats[item.raza] || 0) + item.cantidad;
                          });
                          const maxValue = Math.max(1, ...Object.values(razaStats));

                          return Object.entries(razaStats).map(([raza, dosis]) => (
                            <div key={raza} className="barra-item">
                              <div className="barra-label">{raza}</div>
                              <div className="barra-visual">
                                <div
                                  className="barra-fill"
                                  style={{ width: `${(dosis / maxValue) * 100}%` }}
                                ></div>
                                <span className="barra-valor">{dosis}</span>
                              </div>
                            </div>
                          ));
                        })()}
                      </div>
                    )}

                    {tipoGrafico === 'dosis-por-laboratorio' && (
                      <div className="grafico-barras">
                        <h4>Dosis GPDAN vs AGD</h4>
                        {(() => {
                          const stats = { GPDAN: 0, AGD: 0 };
                          getDatosAnalisisFiltrados().forEach(item => {
                            stats[item.laboratorio] = (stats[item.laboratorio] || 0) + item.cantidad;
                          });
                          const maxValue = Math.max(1, ...Object.values(stats));
                          return Object.entries(stats).map(([lab, dosis]) => (
                            <div key={lab} className="barra-item">
                              <div className="barra-label">{lab}</div>
                              <div className="barra-visual">
                                <div
                                  className="barra-fill"
                                  style={{
                                    width: `${(dosis / maxValue) * 100}%`,
                                    background: lab === 'AGD' ? 'linear-gradient(90deg, #1b4f72, #2e86ab)' : undefined
                                  }}
                                ></div>
                                <span className="barra-valor">{dosis}</span>
                              </div>
                            </div>
                          ));
                        })()}
                      </div>
                    )}

                    {tipoGrafico === 'raza-por-laboratorio' && (
                      <div className="grafico-barras">
                        <h4>Dosis por Raza y Laboratorio</h4>
                        {(() => {
                          const stats = {};
                          getDatosAnalisisFiltrados().forEach(item => {
                            const key = `${item.raza} ${item.laboratorio}`;
                            stats[key] = (stats[key] || 0) + item.cantidad;
                          });
                          const maxValue = Math.max(1, ...Object.values(stats));
                          return Object.entries(stats).sort().map(([label, dosis]) => (
                            <div key={label} className="barra-item">
                              <div className="barra-label">{label}</div>
                              <div className="barra-visual">
                                <div
                                  className="barra-fill"
                                  style={{
                                    width: `${(dosis / maxValue) * 100}%`,
                                    background: label.includes('AGD') ? 'linear-gradient(90deg, #1b4f72, #2e86ab)' : undefined
                                  }}
                                ></div>
                                <span className="barra-valor">{dosis}</span>
                              </div>
                            </div>
                          ));
                        })()}
                      </div>
                    )}

                    {tipoGrafico === 'pedidos-por-tiempo' && (
                      <div className="grafico-lineas">
                        <h4>Pedidos por {periodoGrafico === 'dia' ? 'Día' : periodoGrafico === 'semana' ? 'Semana' : 'Mes'}</h4>
                        {(() => {
                          const timeStats = {};
                          const vistos = new Set();
                          getDatosAnalisisFiltrados().forEach(item => {
                            if (vistos.has(item.id)) return;
                            vistos.add(item.id);
                            const fecha = new Date(item.fecha);
                            let key;

                            if (periodoGrafico === 'dia') {
                              key = fecha.toLocaleDateString('es-AR');
                            } else if (periodoGrafico === 'semana') {
                              const startOfWeek = new Date(fecha);
                              startOfWeek.setDate(fecha.getDate() - fecha.getDay());
                              key = `Semana ${startOfWeek.toLocaleDateString('es-AR')}`;
                            } else {
                              key = fecha.toLocaleDateString('es-AR', { month: 'short', year: 'numeric' });
                            }

                            timeStats[key] = (timeStats[key] || 0) + 1;
                          });

                          const maxValue = Math.max(...Object.values(timeStats));

                          return (
                            <div className="lineas-chart">
                              {Object.entries(timeStats).map(([periodo, cantidad]) => (
                                <div key={periodo} className="linea-punto">
                                  <div
                                    className="punto"
                                    style={{ height: `${Math.max(10, (cantidad / maxValue) * 100)}%` }}
                                  ></div>
                                  <div className="punto-label">{periodo}</div>
                                  <div className="punto-valor">{cantidad}</div>
                                </div>
                              ))}
                            </div>
                          );
                        })()}
                      </div>
                    )}

                    {tipoGrafico === 'tiempo-procesamiento' && (
                      <div className="grafico-barras">
                        <h4>Tiempo Promedio de Procesamiento por Cliente (días)</h4>
                        {(() => {
                          const tiempoStats = {};
                          const conteoStats = {};

                          getDatosAnalisisFiltrados().forEach(item => {
                            if (item.tiempoProceso !== null) {
                              const key = item.clienteEmpresa;
                              tiempoStats[key] = (tiempoStats[key] || 0) + item.tiempoProceso;
                              conteoStats[key] = (conteoStats[key] || 0) + 1;
                            }
                          });

                          const promedios = {};
                          Object.keys(tiempoStats).forEach(key => {
                            promedios[key] = Math.round((tiempoStats[key] / conteoStats[key]) * 10) / 10;
                          });

                          const maxValue = Math.max(...Object.values(promedios));

                          return Object.entries(promedios).map(([cliente, promedio]) => (
                            <div key={cliente} className="barra-item">
                              <div className="barra-label">{cliente}</div>
                              <div className="barra-visual">
                                <div
                                  className="barra-fill tiempo-fill"
                                  style={{ width: `${(promedio / maxValue) * 100}%` }}
                                ></div>
                                <span className="barra-valor">{promedio} días</span>
                              </div>
                            </div>
                          ));
                        })()}
                      </div>
                    )}
                  </div>

                  <div className="datos-resumen">
                    <h4>Resumen de Datos Filtrados {filtrosAnalisis.laboratorio !== 'todos' ? `(${filtrosAnalisis.laboratorio})` : ''}</h4>
                    <div className="resumen-stats">
                      {(() => {
                        const datos = getDatosAnalisisFiltrados();
                        const pedidosUnicos = new Set(datos.map(item => item.id)).size;
                        const dosis = datos.reduce((acc, item) => acc + (parseInt(item.cantidad) || 0), 0);
                        const dosisGpdan = datos.filter(i => i.laboratorio === 'GPDAN').reduce((acc, item) => acc + item.cantidad, 0);
                        const dosisAgd = datos.filter(i => i.laboratorio === 'AGD').reduce((acc, item) => acc + item.cantidad, 0);
                        return (
                          <>
                            <div className="resumen-item">
                              <span className="resumen-numero">{pedidosUnicos}</span>
                              <span className="resumen-label">Pedidos</span>
                            </div>
                            <div className="resumen-item">
                              <span className="resumen-numero">{dosis}</span>
                              <span className="resumen-label">Total Dosis</span>
                            </div>
                            <div className="resumen-item">
                              <span className="resumen-numero">{dosisGpdan}</span>
                              <span className="resumen-label">Dosis GPDAN</span>
                            </div>
                            <div className="resumen-item">
                              <span className="resumen-numero">{dosisAgd}</span>
                              <span className="resumen-label">Dosis AGD</span>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'clientes' && user.role === 'admin' && (
          <div className="clientes-section">
            <div className="clientes-header">
              <div>
                <h3>Gestión de Clientes</h3>
                <p className="clientes-subtitle">
                  {mostrarEliminados
                    ? `${clientesEliminados.length} clientes eliminados`
                    : `${clientes.length} clientes registrados`}
                </p>
              </div>
              <div className="clientes-header-actions">
                <button
                  className="btn btn-primary"
                  onClick={() => setShowClienteForm(!showClienteForm)}
                >
                  {showClienteForm ? 'Cancelar' : '+ Nuevo Cliente'}
                </button>
                <button
                  className={`btn ${mostrarEliminados ? 'btn-secondary' : 'btn-warning'}`}
                  onClick={() => {
                    setMostrarEliminados(!mostrarEliminados);
                    setBusquedaCliente('');
                  }}
                >
                  {mostrarEliminados ? 'Ver Activos' : `Ver Eliminados (${clientesEliminados.length})`}
                </button>
              </div>
            </div>

            <div className="clientes-toolbar">
              <input
                type="search"
                className="clientes-busqueda"
                placeholder="Buscar por nombre, CUIT, email, usuario o ciudad..."
                value={busquedaCliente}
                onChange={(e) => setBusquedaCliente(e.target.value)}
              />
            </div>

            {showClienteForm && (
              <div className="cliente-form-container">
                <form onSubmit={crearCliente} className="cliente-form">
                  <h4>Datos del Cliente</h4>

                  <div className="form-row">
                    <div className="form-group">
                      <label>CUIT *</label>
                      <input
                        type="text"
                        value={nuevoCliente.cuit}
                        onChange={(e) => setNuevoCliente({ ...nuevoCliente, cuit: e.target.value })}
                        placeholder="20-12345678-9"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Razón Social *</label>
                      <input
                        type="text"
                        value={nuevoCliente.razonSocial}
                        onChange={(e) => setNuevoCliente({ ...nuevoCliente, razonSocial: e.target.value })}
                        placeholder="Empresa S.A."
                        required
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>Nombre Fantasía</label>
                      <input
                        type="text"
                        value={nuevoCliente.nombreFantasia}
                        onChange={(e) => setNuevoCliente({ ...nuevoCliente, nombreFantasia: e.target.value })}
                        placeholder="Granja Los Pinos"
                      />
                    </div>
                    <div className="form-group">
                      <label>Email *</label>
                      <input
                        type="email"
                        value={nuevoCliente.email}
                        onChange={(e) => setNuevoCliente({ ...nuevoCliente, email: e.target.value })}
                        placeholder="cliente@empresa.com"
                        required
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>Teléfono</label>
                      <input
                        type="tel"
                        value={nuevoCliente.telefono}
                        onChange={(e) => setNuevoCliente({ ...nuevoCliente, telefono: e.target.value })}
                        placeholder="011-4567-8900"
                      />
                    </div>
                    <div className="form-group">
                      <label>Dirección</label>
                      <input
                        type="text"
                        value={nuevoCliente.direccion}
                        onChange={(e) => setNuevoCliente({ ...nuevoCliente, direccion: e.target.value })}
                        placeholder="Av. Principal 123"
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>Ciudad</label>
                      <input
                        type="text"
                        value={nuevoCliente.ciudad}
                        onChange={(e) => setNuevoCliente({ ...nuevoCliente, ciudad: e.target.value })}
                        placeholder="Buenos Aires"
                      />
                    </div>
                    <div className="form-group">
                      <label>Provincia</label>
                      <input
                        type="text"
                        value={nuevoCliente.provincia}
                        onChange={(e) => setNuevoCliente({ ...nuevoCliente, provincia: e.target.value })}
                        placeholder="Buenos Aires"
                      />
                    </div>
                    <div className="form-group">
                      <label>Código Postal</label>
                      <input
                        type="text"
                        value={nuevoCliente.codigoPostal}
                        onChange={(e) => setNuevoCliente({ ...nuevoCliente, codigoPostal: e.target.value })}
                        placeholder="1000"
                      />
                    </div>
                  </div>

                  <h4>Datos de Contacto</h4>

                  <div className="form-row">
                    <div className="form-group">
                      <label>Nombre del Contacto</label>
                      <input
                        type="text"
                        value={nuevoCliente.contactoNombre}
                        onChange={(e) => setNuevoCliente({ ...nuevoCliente, contactoNombre: e.target.value })}
                        placeholder="Juan Pérez"
                      />
                    </div>
                    <div className="form-group">
                      <label>Teléfono del Contacto</label>
                      <input
                        type="tel"
                        value={nuevoCliente.contactoTelefono}
                        onChange={(e) => setNuevoCliente({ ...nuevoCliente, contactoTelefono: e.target.value })}
                        placeholder="011-1234-5678"
                      />
                    </div>
                    <div className="form-group">
                      <label>Email del Contacto</label>
                      <input
                        type="email"
                        value={nuevoCliente.contactoEmail}
                        onChange={(e) => setNuevoCliente({ ...nuevoCliente, contactoEmail: e.target.value })}
                        placeholder="contacto@empresa.com"
                      />
                    </div>
                  </div>

                  <div className="form-group full-width">
                    <label>Observaciones</label>
                    <textarea
                      value={nuevoCliente.observaciones}
                      onChange={(e) => setNuevoCliente({ ...nuevoCliente, observaciones: e.target.value })}
                      rows="3"
                      placeholder="Observaciones adicionales..."
                    />
                  </div>

                  <div className="form-actions">
                    <button type="submit" className="btn btn-success" disabled={loading}>
                      {loading ? 'Creando...' : 'Crear Cliente'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setShowClienteForm(false)}
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              </div>
            )}

            <div className="clientes-lista">
              <h4>
                {mostrarEliminados
                  ? `Clientes eliminados (${clientesFiltradosAdmin.length})`
                  : `Clientes registrados (${clientesFiltradosAdmin.length})`}
              </h4>

              {clientesFiltradosAdmin.length === 0 && (
                <p className="clientes-vacio">
                  {textoBusquedaCliente
                    ? 'No hay resultados para esa búsqueda.'
                    : (mostrarEliminados ? 'No hay clientes eliminados.' : 'No hay clientes registrados.')}
                </p>
              )}

              {clientesFiltradosAdmin.length > 0 && (
                <div className="clientes-grid">
                  {clientesFiltradosAdmin.map(cliente => {
                    const clienteId = cliente.id || cliente._id;
                    const fechaEliminacion = cliente.fechaEliminacion
                      ? new Date(cliente.fechaEliminacion.seconds ? cliente.fechaEliminacion.seconds * 1000 : cliente.fechaEliminacion).toLocaleDateString('es-AR')
                      : 'N/A';

                    return (
                    <div key={clienteId} className={`cliente-card-admin ${mostrarEliminados ? 'eliminado' : ''}`}>
                      <div className="cliente-card-header">
                        <div className="cliente-info">
                          <h5>{cliente.nombreFantasia || cliente.razonSocial}</h5>
                          <span className="cliente-cuit">CUIT: {cliente.cuit || 'Sin CUIT'}</span>
                        </div>
                        <div className="cliente-status">
                          <span className={`status-badge ${mostrarEliminados ? 'eliminado' : (cliente.activo ? 'activo' : 'inactivo')}`}>
                            {mostrarEliminados ? 'Eliminado' : (cliente.activo ? 'Activo' : 'Inactivo')}
                          </span>
                        </div>
                      </div>

                      <div className="cliente-detalles">
                        <div className="detalle-item">
                          <strong>Razón social</strong>
                          <span>{cliente.razonSocial || '—'}</span>
                        </div>
                        <div className="detalle-item">
                          <strong>Email</strong>
                          <span>{cliente.email || '—'}</span>
                        </div>
                        <div className="detalle-item">
                          <strong>Teléfono</strong>
                          <span>{cliente.telefono || 'No especificado'}</span>
                        </div>
                        <div className="detalle-item">
                          <strong>Usuario</strong>
                          <span>{cliente.username || '—'}</span>
                        </div>
                        {cliente.credencialesGeneradas && (
                          <div className="detalle-item credenciales-box">
                            <strong>Credenciales de acceso</strong>
                            <div className="credenciales-info">
                              <div>Usuario: <code>{cliente.credencialesGeneradas.usuario}</code></div>
                              <div>Contraseña: <code>{cliente.credencialesGeneradas.password}</code></div>
                            </div>
                          </div>
                        )}
                        <div className="detalle-item">
                          <strong>Ubicación</strong>
                          <span>{[cliente.ciudad, cliente.provincia].filter(Boolean).join(', ') || '—'}</span>
                        </div>
                        {cliente.contactoNombre && (
                          <div className="detalle-item">
                            <strong>Contacto</strong>
                            <span>{cliente.contactoNombre}{cliente.contactoTelefono ? ` (${cliente.contactoTelefono})` : ''}</span>
                          </div>
                        )}
                        {mostrarEliminados && (
                          <>
                            <div className="detalle-item eliminacion-info">
                              <strong>Fecha de eliminación</strong>
                              <span>{fechaEliminacion}</span>
                            </div>
                            <div className="detalle-item eliminacion-info">
                              <strong>Eliminado por</strong>
                              <span>{cliente.eliminadoPor || 'N/A'}</span>
                            </div>
                            <div className="detalle-item eliminacion-info">
                              <strong>Motivo</strong>
                              <span>{cliente.motivoEliminacion || 'No especificado'}</span>
                            </div>
                          </>
                        )}
                      </div>

                      <div className="cliente-acciones">
                        {mostrarEliminados ? (
                          <>
                            <button
                              className="btn btn-sm btn-success"
                              onClick={async () => {
                                if (!window.confirm(`¿Restaurar cliente "${cliente.razonSocial || cliente.nombreFantasia}"?`)) {
                                  return;
                                }
                                setLoading(true);
                                try {
                                  await userService.updateUser(clienteId, {
                                    eliminado: false,
                                    fechaRestauracion: new Date(),
                                    restauradoPor: user.username
                                  });
                                  setMessage(`Cliente restaurado: ${cliente.razonSocial || cliente.nombreFantasia}`);
                                  fetchClientes();
                                } catch (error) {
                                  console.error('Error al restaurar cliente:', error);
                                  setMessage(`Error: ${error.message}`);
                                } finally {
                                  setLoading(false);
                                  setTimeout(() => setMessage(''), 3000);
                                }
                              }}
                            >
                              Restaurar
                            </button>
                            <button
                              className="btn btn-sm btn-danger"
                              onClick={() => eliminarClientePermanentemente(cliente)}
                            >
                              Eliminar permanente
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              className={`btn btn-sm ${cliente.activo ? 'btn-warning' : 'btn-success'}`}
                              onClick={() => toggleClienteActivo(clienteId, !cliente.activo)}
                            >
                              {cliente.activo ? 'Desactivar' : 'Activar'}
                            </button>
                            <button
                              className="btn btn-sm btn-info"
                              onClick={() => reenviarCredenciales(cliente)}
                            >
                              Reenviar credenciales
                            </button>
                            <button
                              className="btn btn-sm btn-primary"
                              onClick={() => abrirEmailOutlook(cliente)}
                            >
                              Enviar email
                            </button>
                            <button
                              className="btn btn-sm btn-danger"
                              onClick={async () => {
                                const motivo = prompt('Ingrese el motivo de la eliminación:');
                                if (!motivo || motivo.trim().length === 0) {
                                  if (motivo !== null) {
                                    setMessage('Debe especificar un motivo de eliminación');
                                  }
                                  return;
                                }

                                if (!window.confirm(`¿Eliminar cliente "${cliente.razonSocial || cliente.nombreFantasia}"?\n\nMotivo: ${motivo}`)) {
                                  return;
                                }

                                setLoading(true);
                                try {
                                  await userService.updateUser(clienteId, {
                                    eliminado: true,
                                    fechaEliminacion: new Date(),
                                    motivoEliminacion: motivo,
                                    eliminadoPor: user.username
                                  });
                                  setMessage(`Cliente eliminado: ${cliente.razonSocial || cliente.nombreFantasia}`);
                                  fetchClientes();
                                } catch (error) {
                                  console.error('Error al eliminar cliente:', error);
                                  setMessage(`Error: ${error.message}`);
                                } finally {
                                  setLoading(false);
                                  setTimeout(() => setMessage(''), 3000);
                                }
                              }}
                            >
                              Eliminar
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab de Análisis de Quejas */}
        {activeTab === 'quejas' && user.role === 'admin' && (
          <div className="quejas-section">
            <div className="quejas-header">
              <h3>Análisis de Quejas y Satisfacción</h3>
              <button
                className="btn btn-primary"
                onClick={() => {
                  fetchEstadisticasQuejas();
                  fetchRegistrosDatalogger();
                }}
                disabled={loading || loadingDatalogger}
              >
                🔄 Actualizar Datos
              </button>
            </div>

            {!estadisticasQuejas ? (
              <div className="loading-message">Cargando estadísticas de quejas...</div>
            ) : (
              <div className="quejas-content">
                {/* Resumen General */}
                <div className="stats-grid">
                  <div className="stat-card">
                    <div className="stat-number">{estadisticasQuejas.totalPedidosCerrados}</div>
                    <div className="stat-label">Pedidos Cerrados</div>
                  </div>
                  <div className="stat-card success">
                    <div className="stat-number">{estadisticasQuejas.pedidosSinQuejas}</div>
                    <div className="stat-label">Sin Quejas</div>
                  </div>
                  <div className="stat-card warning">
                    <div className="stat-number">{estadisticasQuejas.pedidosConQuejas}</div>
                    <div className="stat-label">Con Quejas</div>
                  </div>
                  <div className="stat-card info">
                    <div className="stat-number">
                      {estadisticasQuejas.totalPedidosCerrados > 0 ?
                        Math.round((estadisticasQuejas.pedidosSinQuejas / estadisticasQuejas.totalPedidosCerrados) * 100) : 0}%
                    </div>
                    <div className="stat-label">Satisfacción</div>
                  </div>
                </div>

                {/* Tipos de Cierre */}
                <div className="cierre-stats">
                  <h4>Tipos de Cierre de Pedidos</h4>
                  <div className="cierre-grid">
                    <div className="cierre-item">
                      <span className="cierre-label">Confirmados por Cliente:</span>
                      <span className="cierre-value">{estadisticasQuejas.cierresManuales}</span>
                    </div>
                    <div className="cierre-item">
                      <span className="cierre-label">Cerrados automáticamente:</span>
                      <span className="cierre-value">{estadisticasQuejas.cierresAutomaticos}</span>
                    </div>
                  </div>
                </div>

                {/* Transporte / Datalogger */}
                <div className="transporte-section">
                  <h4>Transporte / Datalogger</h4>
                  <p className="transporte-help">
                    Cargas del chofer (Herman). Tocá un cliente abajo o una carga para ver temperatura y humedad del viaje.
                  </p>
                  {loadingDatalogger ? (
                    <p className="loading-message">Cargando registros de transporte...</p>
                  ) : registrosDatalogger.length === 0 ? (
                    <p className="no-quejas">Todavía no hay cargas de datalogger.</p>
                  ) : (
                    <div className="transporte-lista">
                      {registrosDatalogger.slice(0, 12).map((reg) => (
                        <button
                          type="button"
                          key={reg.id}
                          className={`transporte-item ${registroTransporteDetalle?.id === reg.id ? 'activa' : ''}`}
                          onClick={() => abrirTransporteCliente(reg.clienteId, reg.id)}
                        >
                          <strong>{reg.clienteNombre || 'Cliente'}</strong>
                          <span>{reg.fechaInicio} → {reg.fechaFin}</span>
                          <span>
                            {reg.tempMin}°C / {reg.tempMax}°C · {reg.cantidadLecturas} lecturas
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {clienteTransporteId && (
                    <div className="transporte-detalle">
                      <div className="transporte-detalle-header">
                        <h5>
                          Datos de transporte ·{' '}
                          {registroTransporteDetalle?.clienteNombre ||
                            estadisticasQuejas.quejasPorCliente?.[clienteTransporteId]?.empresa ||
                            'Cliente'}
                        </h5>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => {
                            setClienteTransporteId(null);
                            setRegistroTransporteDetalle(null);
                          }}
                        >
                          Cerrar
                        </button>
                      </div>

                      {registrosDeCliente(clienteTransporteId).length === 0 ? (
                        <p className="no-quejas">Este cliente todavía no tiene cargas de datalogger.</p>
                      ) : (
                        <>
                          {registrosDeCliente(clienteTransporteId).length > 1 && (
                            <div className="transporte-cargas-mini">
                              {registrosDeCliente(clienteTransporteId).map((reg) => (
                                <button
                                  type="button"
                                  key={reg.id}
                                  className={registroTransporteDetalle?.id === reg.id ? 'activa' : ''}
                                  onClick={() => {
                                    setRegistroTransporteDetalle(reg);
                                    resetFiltrosTransporte(reg);
                                  }}
                                >
                                  {reg.fechaInicio}
                                </button>
                              ))}
                            </div>
                          )}

                          {registroTransporteDetalle && (
                            <>
                              <div className="transporte-resumen-grid">
                                <div><span>Dispositivo</span><strong>{registroTransporteDetalle.dispositivo || 'ITH'}</strong></div>
                                <div><span>Archivo</span><strong>{registroTransporteDetalle.archivoNombre || '—'}</strong></div>
                                <div><span>Chofer</span><strong>{registroTransporteDetalle.transportistaNombre || registroTransporteDetalle.transportistaUsername || 'Herman'}</strong></div>
                                <div><span>Lecturas</span><strong>{registroTransporteDetalle.cantidadLecturas}</strong></div>
                                <div><span>Temp. mín</span><strong>{registroTransporteDetalle.tempMin}°C</strong></div>
                                <div><span>Temp. máx</span><strong>{registroTransporteDetalle.tempMax}°C</strong></div>
                                <div><span>Temp. prom</span><strong>{registroTransporteDetalle.tempPromedio}°C</strong></div>
                                <div><span>Humedad</span><strong>
                                  {registroTransporteDetalle.humedadMin != null
                                    ? `${registroTransporteDetalle.humedadMin}% · ${registroTransporteDetalle.humedadMax}%`
                                    : '—'}
                                </strong></div>
                              </div>

                              <TransporteDataloggerChart
                                registro={registroTransporteDetalle}
                                serie={transporteSerie}
                                onSerieChange={setTransporteSerie}
                                filtroDesde={transporteFiltroDesde}
                                filtroHasta={transporteFiltroHasta}
                                onFiltroChange={(desde, hasta) => {
                                  setTransporteFiltroDesde(desde);
                                  setTransporteFiltroHasta(hasta);
                                }}
                                ventanaMin={transporteVentanaMin}
                                onVentanaChange={setTransporteVentanaMin}
                              />

                              <details className="transporte-lecturas">
                                <summary>Ver primeras / últimas lecturas del rango</summary>
                                <div className="transporte-lecturas-tabla">
                                  <table>
                                    <thead>
                                      <tr>
                                        <th>Fecha/hora</th>
                                        <th>Temp °C</th>
                                        <th>Humedad %</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {lecturasTransporteFiltradas(registroTransporteDetalle, 9999).slice(0, 8).map((l, i) => (
                                        <tr key={`ini-${i}`}>
                                          <td>{l.fechaTexto}</td>
                                          <td>{l.temperatura}</td>
                                          <td>{l.humedad ?? '—'}</td>
                                        </tr>
                                      ))}
                                      {lecturasTransporteFiltradas(registroTransporteDetalle, 9999).length > 16 && (
                                        <tr><td colSpan={3}>…</td></tr>
                                      )}
                                      {lecturasTransporteFiltradas(registroTransporteDetalle, 9999).slice(-8).map((l, i) => (
                                        <tr key={`fin-${i}`}>
                                          <td>{l.fechaTexto}</td>
                                          <td>{l.temperatura}</td>
                                          <td>{l.humedad ?? '—'}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </details>
                            </>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Quejas por Cliente */}
                <div className="quejas-por-cliente">
                  <h4>Análisis por Cliente</h4>
                  <p className="transporte-help">Hacé clic en un cliente para ver sus datos de transporte (si Herman cargó el datalogger).</p>
                  <div className="clientes-quejas-list">
                    {(() => {
                      const mapa = { ...(estadisticasQuejas.quejasPorCliente || {}) };
                      (registrosDatalogger || []).forEach((reg) => {
                        if (!mapa[reg.clienteId]) {
                          mapa[reg.clienteId] = {
                            empresa: reg.clienteNombre || 'Cliente',
                            total: 0,
                            conQuejas: 0,
                            soloTransporte: true
                          };
                        }
                      });
                      return Object.entries(mapa)
                        .sort(([, a], [, b]) => {
                          const sa = a.total ? (a.conQuejas / a.total) : 0;
                          const sb = b.total ? (b.conQuejas / b.total) : 0;
                          return sb - sa;
                        })
                        .slice(0, 15)
                        .map(([clienteId, stats]) => {
                          const cargas = registrosDeCliente(clienteId).length;
                          const activo = clienteTransporteId === clienteId;
                          return (
                            <button
                              type="button"
                              key={clienteId}
                              className={`cliente-queja-item clickable ${activo ? 'activa' : ''}`}
                              onClick={() => abrirTransporteCliente(clienteId)}
                            >
                              <div className="cliente-info">
                                <strong>{stats.empresa}</strong>
                                <span className="cliente-stats">
                                  {stats.soloTransporte
                                    ? `${cargas} carga(s) de transporte`
                                    : `${stats.total} pedidos - ${stats.conQuejas} quejas`}
                                  {cargas > 0 && !stats.soloTransporte ? ` · ${cargas} transporte` : ''}
                                </span>
                              </div>
                              {!stats.soloTransporte && (
                                <div className="satisfaccion-bar">
                                  <div
                                    className="satisfaccion-fill"
                                    style={{
                                      width: `${((stats.total - stats.conQuejas) / stats.total) * 100}%`,
                                      backgroundColor: stats.conQuejas === 0 ? '#28a745' :
                                        stats.conQuejas / stats.total > 0.3 ? '#dc3545' : '#ffc107'
                                    }}
                                  ></div>
                                  <span className="satisfaccion-text">
                                    {Math.round(((stats.total - stats.conQuejas) / stats.total) * 100)}% satisfacción
                                  </span>
                                </div>
                              )}
                              {cargas > 0 && (
                                <div className="cliente-transporte-badge">
                                  Ver datalogger ({cargas})
                                </div>
                              )}
                            </button>
                          );
                        });
                    })()}
                  </div>
                </div>

                {/* Quejas Recientes */}
                <div className="quejas-recientes">
                  <h4>Quejas y Observaciones Recientes</h4>
                  {estadisticasQuejas.observacionesRecientes.length === 0 ? (
                    <p className="no-quejas">¡Excelente! No hay quejas recientes registradas.</p>
                  ) : (
                    <div className="observaciones-list">
                      {estadisticasQuejas.observacionesRecientes.map((obs, index) => (
                        <div key={index} className="observacion-item">
                          <div className="obs-header">
                            <strong>Pedido {obs.pedido}</strong>
                            <span className="obs-cliente">{obs.cliente}</span>
                            <span className="obs-fecha">
                              {new Date(obs.fecha).toLocaleDateString('es-AR')}
                            </span>
                          </div>
                          <div className="obs-content">
                            {obs.observaciones}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Estadísticas por Mes */}
                <div className="quejas-por-mes">
                  <h4>Tendencia Mensual</h4>
                  <div className="meses-grid">
                    {Object.entries(estadisticasQuejas.quejasPorMes)
                      .sort(([a], [b]) => new Date(b.split('/').reverse().join('-')) - new Date(a.split('/').reverse().join('-')))
                      .slice(0, 6)
                      .map(([mes, stats]) => (
                        <div key={mes} className="mes-item">
                          <div className="mes-header">{mes}</div>
                          <div className="mes-stats">
                            <div>Total: {stats.total}</div>
                            <div>Quejas: {stats.conQuejas}</div>
                            <div className="satisfaccion-mes">
                              {Math.round(((stats.total - stats.conQuejas) / stats.total) * 100)}% satisfacción
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab de Gráficos Personalizados */}
        {activeTab === 'graficos' && user.role === 'admin' && (
          <div className="graficos-section">
            <div className="graficos-header">
              <h3>Gráficos Personalizados</h3>
              <div className="graficos-actions">
                <button
                  className="btn btn-primary"
                  onClick={generarDatosGrafico}
                  disabled={loading}
                >
                  📊  Generar Gráfico
                </button>
                {datosGrafico && (
                  <button
                    className="btn btn-success"
                    onClick={exportarGrafico}
                  >
                    📈 Exportar CSV
                  </button>
                )}
                {datosGrafico?.detalleExport?.length > 0 && (
                  <button
                    className="btn btn-success"
                    onClick={exportarDetalleClientes}
                    title="Todos los clientes en un solo archivo: cliente, semana y raza, con los filtros elegidos"
                  >
                    📥 Excel: clientes × raza × semana
                  </button>
                )}
              </div>
            </div>

            <div className="graficos-content">
              {/* Panel de Configuración */}
              <div className="config-panel">
                <h4>Configuración del Gráfico</h4>

                <div className="config-grid">
                  <div className="config-group">
                    <label>Tipo de Gráfico:</label>
                    <select
                      value={graficoConfig.tipo}
                      onChange={(e) => setGraficoConfig({ ...graficoConfig, tipo: e.target.value })}
                    >
                      <option value="barras">Barras</option>
                      <option value="lineas">Líneas</option>
                      <option value="circular">Circular</option>
                    </select>
                  </div>

                  <div className="config-group">
                    <label>Datos a Mostrar:</label>
                    <select
                      value={graficoConfig.datos}
                      onChange={(e) => setGraficoConfig({ ...graficoConfig, datos: e.target.value })}
                    >
                      <optgroup label="Cantidad de dosis">
                        {Object.entries(GRAFICOS_DISPONIBLES)
                          .filter(([, info]) => info.unidad === 'dosis')
                          .map(([valor, info]) => <option key={valor} value={valor}>{info.titulo}</option>)}
                      </optgroup>
                      <optgroup label="Cantidad de pedidos">
                        {Object.entries(GRAFICOS_DISPONIBLES)
                          .filter(([, info]) => info.unidad === 'pedidos')
                          .map(([valor, info]) => <option key={valor} value={valor}>{info.titulo}</option>)}
                      </optgroup>
                      <optgroup label="Otros">
                        <option value="satisfaccion-por-cliente">Satisfacción por cliente</option>
                      </optgroup>
                    </select>
                  </div>

                  <div className="config-group">
                    <label>Filtrar fechas por:</label>
                    <select
                      value={graficoConfig.fechaBase}
                      onChange={(e) => setGraficoConfig({ ...graficoConfig, fechaBase: e.target.value })}
                    >
                      <option value="llegada">Fecha de llegada deseada</option>
                      <option value="pedido">Fecha en que se cargó el pedido</option>
                    </select>
                  </div>

                  <div className="config-group">
                    <label>Filtrar por semanas:</label>
                    <div className="semanas-acciones">
                      <span>
                        {(() => {
                          const marcadas = semanasParaGrafico.filter(s => estadoSemana(s.semana).marcada).length;
                          if (graficoConfig.filtroSemanas.length) {
                            return `${graficoConfig.filtroSemanas.length} elegida${graficoConfig.filtroSemanas.length === 1 ? '' : 's'}`;
                          }
                          if (graficoConfig.filtroFechaDesde || graficoConfig.filtroFechaHasta) {
                            return `Según Desde/Hasta: ${marcadas} semana${marcadas === 1 ? '' : 's'}`;
                          }
                          return 'Ninguna: todas las fechas';
                        })()}
                      </span>
                      <button
                        type="button"
                        className="semanas-btn"
                        onClick={() => cambiarSemanas(semanasParaGrafico.map(s => s.semana))}
                        disabled={!semanasParaGrafico.length}
                      >
                        Todas
                      </button>
                      <button
                        type="button"
                        className="semanas-btn"
                        onClick={() => cambiarSemanas([])}
                        disabled={!graficoConfig.filtroSemanas.length && !graficoConfig.filtroFechaDesde && !graficoConfig.filtroFechaHasta}
                      >
                        Limpiar
                      </button>
                    </div>
                    <div className="semanas-lista">
                      {semanasParaGrafico.length === 0 ? (
                        <span className="semanas-vacio">No hay pedidos con fecha.</span>
                      ) : semanasParaGrafico.map(({ semana, pedidos: cant, dosis }) => {
                        const { marcada, parcial } = estadoSemana(semana);
                        return (
                          <label
                            key={semana}
                            className={`semana-opcion${marcada ? ' activa' : ''}`}
                          >
                            <input
                              type="checkbox"
                              checked={marcada}
                              onChange={() => alternarSemana(semana)}
                            />
                            <span className="semana-texto">
                              {etiquetaSemana(semana)}
                              <small>
                                {cant} pedido{cant === 1 ? '' : 's'} · {dosis} dosis
                                {parcial && <em className="semana-parcial"> · solo en parte</em>}
                              </small>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="config-group">
                    <label>Desde:</label>
                    <input
                      type="date"
                      value={graficoConfig.filtroFechaDesde}
                      onChange={(e) => cambiarRangoFechas('filtroFechaDesde', e.target.value)}
                    />
                  </div>

                  <div className="config-group">
                    <label>Hasta:</label>
                    <input
                      type="date"
                      value={graficoConfig.filtroFechaHasta}
                      min={graficoConfig.filtroFechaDesde || undefined}
                      onChange={(e) => cambiarRangoFechas('filtroFechaHasta', e.target.value)}
                    />
                  </div>

                  <div className="config-group">
                    <label>Filtrar por día de la semana:</label>
                    <div className="filtro-chips">
                      {DIAS_GRAFICO.map((dia, indice) => (
                        <label key={dia.corto} className={`filtro-chip${diasElegidos.includes(indice) ? ' activa' : ''}`}>
                          <input
                            type="checkbox"
                            checked={diasElegidos.includes(indice)}
                            onChange={() => alternarEnFiltro('filtroDias', indice)}
                          />
                          {dia.corto}
                        </label>
                      ))}
                    </div>
                    <small className="filtro-ayuda">
                      {diasElegidos.length
                        ? `Solo ${[...diasElegidos].sort().map(d => DIAS_GRAFICO[d].plural).join(', ')}`
                        : 'Ninguno marcado: todos los días'}
                    </small>
                  </div>

                  <div className="config-group">
                    <label>Filtrar por Cliente:</label>
                    <div className="semanas-acciones">
                      <span>
                        {clientesElegidos.length
                          ? `${clientesElegidos.length} elegido${clientesElegidos.length === 1 ? '' : 's'}`
                          : 'Ninguno: todos los clientes'}
                      </span>
                      <button
                        type="button"
                        className="semanas-btn"
                        onClick={() => setGraficoConfig({ ...graficoConfig, filtroCliente: [] })}
                        disabled={!clientesElegidos.length}
                      >
                        Limpiar
                      </button>
                    </div>
                    <input
                      type="text"
                      className="filtro-buscar"
                      placeholder="Buscar cliente..."
                      value={buscarClienteGrafico}
                      onChange={(e) => setBuscarClienteGrafico(e.target.value)}
                    />
                    <div className="semanas-lista filtro-lista">
                      {[...clientes]
                        .map(c => ({ id: c.id, nombre: c.empresa || c.razonSocial || c.username || 'Cliente' }))
                        .filter(c => clientesElegidos.includes(c.id)
                          || c.nombre.toLowerCase().includes(buscarClienteGrafico.trim().toLowerCase()))
                        .sort((a, b) => (clientesElegidos.includes(b.id) - clientesElegidos.includes(a.id))
                          || a.nombre.localeCompare(b.nombre))
                        .map(c => (
                          <label key={c.id} className={`semana-opcion${clientesElegidos.includes(c.id) ? ' activa' : ''}`}>
                            <input
                              type="checkbox"
                              checked={clientesElegidos.includes(c.id)}
                              onChange={() => alternarEnFiltro('filtroCliente', c.id)}
                            />
                            <span className="semana-texto">{c.nombre}</span>
                          </label>
                        ))}
                    </div>
                  </div>

                  <div className="config-group">
                    <label>Filtrar por Raza:</label>
                    <div className="filtro-chips">
                      {[
                        { id: 'yorkshire', nombre: 'Yorkshire' },
                        { id: 'duroc', nombre: 'Duroc' },
                        { id: 'landrace', nombre: 'Landrace' },
                        { id: 'hybrid', nombre: 'Hybrid' }
                      ].map(r => (
                        <label key={r.id} className={`filtro-chip${razasElegidas.includes(r.id) ? ' activa' : ''}`}>
                          <input
                            type="checkbox"
                            checked={razasElegidas.includes(r.id)}
                            onChange={() => alternarEnFiltro('filtroRaza', r.id)}
                          />
                          {r.nombre}
                        </label>
                      ))}
                    </div>
                    <small className="filtro-ayuda">
                      {razasElegidas.length ? `Solo ${razasElegidas.join(' y ')}` : 'Ninguna marcada: todas las razas'}
                    </small>
                    {razasElegidas.length > 0 && (
                      <label className="check-raza-exclusiva">
                        <input
                          type="checkbox"
                          checked={graficoConfig.soloRazaExclusiva}
                          onChange={(e) => setGraficoConfig({ ...graficoConfig, soloRazaExclusiva: e.target.checked })}
                        />
                        Solo clientes que compran únicamente {razasElegidas.length === 1 ? 'esta raza' : 'estas razas'}
                      </label>
                    )}
                  </div>

                    <div className="config-group">
                      <label>Filtrar por Laboratorio:</label>
                      <select
                        value={graficoConfig.filtroLaboratorio}
                        onChange={(e) => setGraficoConfig({ ...graficoConfig, filtroLaboratorio: e.target.value })}
                      >
                        <option value="">GPDAN y AGD</option>
                        <option value="GPDAN">Solo GPDAN</option>
                        <option value="AGD">Solo AGD</option>
                      </select>
                    </div>
                    <div className="config-group">
                      <label>Filtrar por Estado:</label>
                    <select
                      value={graficoConfig.filtroEstado}
                      onChange={(e) => setGraficoConfig({ ...graficoConfig, filtroEstado: e.target.value })}
                    >
                      <option value="">Todos los estados</option>
                      <option value="registrado">Registrados (sin enviar)</option>
                      <option value="en_viaje">En viaje</option>
                      <option value="recibido">Recibidos por el cliente</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Ãƒrea del Gráfico */}
              {datosGrafico ? (
                <div className="grafico-container">
                  <div className="grafico-header">
                    <h4>{datosGrafico.titulo}</h4>
                    <p className="grafico-descripcion">{datosGrafico.descripcion}</p>
                    {datosGrafico.unidad === '%' ? (
                      <div className="grafico-stats">
                        <span>Promedio: {datosGrafico.promedio}%</span>
                        <span>Máximo: {datosGrafico.maximo}%</span>
                        <span>Mínimo: {datosGrafico.minimo}%</span>
                      </div>
                    ) : (
                      <div className="grafico-stats">
                        <span>Total: {datosGrafico.totalMostrado} {datosGrafico.unidad}</span>
                        <span>Promedio por {datosGrafico.grupo}: {datosGrafico.promedio}</span>
                        <span>Máximo: {datosGrafico.maximo}</span>
                        <span>Mínimo: {datosGrafico.minimo}</span>
                      </div>
                    )}
                  </div>

                  {datosGrafico.semanasResumen?.length > 0 && (
                    <div className="semanas-resumen">
                      <h5>Dosis por semana y raza</h5>
                      <div className="semanas-leyenda">
                        {datosGrafico.razasSemana.map((raza, i) => (
                          <span key={raza} className="semanas-leyenda-item">
                            <i style={{ backgroundColor: colorRaza(raza, i) }}></i>{raza}
                          </span>
                        ))}
                      </div>
                      <div className="semanas-barras">
                        {datosGrafico.semanasResumen.map(fila => (
                          <div key={fila.semana} className="semana-barra-item">
                            <div className="semana-barra-label">
                              {fila.etiqueta}
                              {fila.parcial && <span className="semana-parcial"> · solo en parte</span>}
                            </div>
                            <div className="semana-barra-container">
                              {datosGrafico.razasSemana.map((raza, i) => {
                                const cant = fila.razas[raza] || 0;
                                if (!cant) return null;
                                return (
                                  <div
                                    key={raza}
                                    className="semana-barra-tramo"
                                    title={`${raza}: ${cant} dosis`}
                                    style={{
                                      width: `${(cant / datosGrafico.maximoSemana) * 100}%`,
                                      backgroundColor: colorRaza(raza, i)
                                    }}
                                  >
                                    {cant / datosGrafico.maximoSemana > 0.08 ? cant : ''}
                                  </div>
                                );
                              })}
                            </div>
                            <span className="semana-barra-valor">{fila.total}</span>
                          </div>
                        ))}
                      </div>
                      <div className="semanas-tabla-scroll">
                        <table className="tabla-datos semanas-tabla">
                          <thead>
                            <tr>
                              <th>Semana</th>
                              {datosGrafico.razasSemana.map(raza => <th key={raza}>{raza}</th>)}
                              <th>Total dosis</th>
                              <th>Pedidos</th>
                            </tr>
                          </thead>
                          <tbody>
                            {datosGrafico.semanasResumen.map(fila => (
                              <tr key={fila.semana}>
                                <td>
                                  {fila.etiqueta}
                                  {fila.parcial && <span className="semana-parcial"> · solo en parte</span>}
                                </td>
                                {datosGrafico.razasSemana.map(raza => (
                                  <td key={raza}>{fila.razas[raza] || '–'}</td>
                                ))}
                                <td><strong>{fila.total}</strong></td>
                                <td>{fila.pedidos}</td>
                              </tr>
                            ))}
                          </tbody>
                          {datosGrafico.semanasResumen.length > 1 && (
                            <tfoot>
                              <tr>
                                <td>Total</td>
                                {datosGrafico.razasSemana.map(raza => (
                                  <td key={raza}>{datosGrafico.totalPorRaza[raza]}</td>
                                ))}
                                <td>{datosGrafico.semanasResumen.reduce((s, f) => s + f.total, 0)}</td>
                                <td>{datosGrafico.semanasResumen.reduce((s, f) => s + f.pedidos, 0)}</td>
                              </tr>
                            </tfoot>
                          )}
                        </table>
                      </div>
                    </div>
                  )}

                  {datosGrafico.clientesResumen?.length > 0 && (
                    <div className="semanas-resumen">
                      <h5>Dosis por cliente y raza</h5>
                      <p className="grafico-descripcion">
                        Con los filtros elegidos. Para ver una sola raza por cliente, elegila en "Filtrar por Raza".
                      </p>
                      <div className="semanas-tabla-scroll">
                        <table className="tabla-datos semanas-tabla">
                          <thead>
                            <tr>
                              <th>Cliente</th>
                              {datosGrafico.razasClientes.map((raza, i) => (
                                <th key={raza}>
                                  <i className="raza-dot" style={{ backgroundColor: colorRaza(raza, i) }}></i>{raza}
                                </th>
                              ))}
                              <th>Total dosis</th>
                              <th>Pedidos</th>
                            </tr>
                          </thead>
                          <tbody>
                            {datosGrafico.clientesResumen.map(fila => (
                              <tr key={fila.cliente}>
                                <td>{fila.cliente}</td>
                                {datosGrafico.razasClientes.map(raza => (
                                  <td key={raza}>{fila.razas[raza] || '–'}</td>
                                ))}
                                <td><strong>{fila.total}</strong></td>
                                <td>{fila.pedidos}</td>
                              </tr>
                            ))}
                          </tbody>
                          {datosGrafico.clientesResumen.length > 1 && (
                            <tfoot>
                              <tr>
                                <td>Total</td>
                                {datosGrafico.razasClientes.map(raza => (
                                  <td key={raza}>
                                    {datosGrafico.clientesResumen.reduce((s, c) => s + (c.razas[raza] || 0), 0)}
                                  </td>
                                ))}
                                <td>{datosGrafico.clientesResumen.reduce((s, c) => s + c.total, 0)}</td>
                                <td>{datosGrafico.clientesResumen.reduce((s, c) => s + c.pedidos, 0)}</td>
                              </tr>
                            </tfoot>
                          )}
                        </table>
                      </div>
                    </div>
                  )}

                  {datosGrafico.labels.length === 0 ? (
                    <div className="no-grafico">
                      <div className="no-grafico-content">
                        <h4>Sin datos</h4>
                        <p>No hay pedidos con estos filtros.</p>
                        {datosGrafico.avisoSinDatos && <p><strong>{datosGrafico.avisoSinDatos}</strong></p>}
                      </div>
                    </div>
                  ) : (
                  <>
                  {/* Gráfico Visual */}
                  <div className="grafico-visual">
                    {graficoConfig.tipo === 'barras' && (
                      <div className="grafico-barras">
                        {datosGrafico.labels.map((label, index) => {
                          const valor = datosGrafico.values[index];
                          const porcentaje = (valor / datosGrafico.maximo) * 100;

                          return (
                            <div key={label} className="barra-item">
                              <div className="barra-label">{label}</div>
                              <div className="barra-container">
                                <div
                                  className="barra-fill"
                                  style={{
                                    width: `${porcentaje}%`,
                                    backgroundColor: `hsl(${(index * 360 / datosGrafico.labels.length)}, 70%, 42%)`
                                  }}
                                ></div>
                              </div>
                              <span className="barra-valor">{valor}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {graficoConfig.tipo === 'circular' && (
                      <div className="grafico-circular">
                        <div className="circular-chart">
                          <svg viewBox="0 0 200 200" className="circular-svg">
                            {datosGrafico.labels.map((label, index) => {
                              const circunferencia = 502.65;
                              const valor = datosGrafico.values[index];
                              const largo = datosGrafico.total ? (valor / datosGrafico.total) * circunferencia : 0;
                              const previos = datosGrafico.values.slice(0, index).reduce((s, v) => s + v, 0);
                              const inicio = datosGrafico.total ? (previos / datosGrafico.total) * circunferencia : 0;
                              const color = `hsl(${(index * 360 / datosGrafico.labels.length)}, 70%, 50%)`;

                              return (
                                <g key={label}>
                                  <circle
                                    cx="100"
                                    cy="100"
                                    r="80"
                                    fill="none"
                                    stroke={color}
                                    strokeWidth="20"
                                    strokeDasharray={`${largo} ${circunferencia}`}
                                    strokeDashoffset={`${-inicio}`}
                                    transform="rotate(-90 100 100)"
                                  />
                                </g>
                              );
                            })}
                          </svg>
                        </div>
                        <div className="circular-legend">
                          {datosGrafico.labels.map((label, index) => {
                            const valor = datosGrafico.values[index];
                            const porcentaje = Math.round((valor / datosGrafico.total) * 100);
                            const color = `hsl(${(index * 360 / datosGrafico.labels.length)}, 70%, 50%)`;

                            return (
                              <div key={label} className="legend-item">
                                <div
                                  className="legend-color"
                                  style={{ backgroundColor: color }}
                                ></div>
                                <span className="legend-text">
                                  {label}: {valor} ({porcentaje}%)
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {graficoConfig.tipo === 'lineas' && (
                      <div className="grafico-lineas">
                        <svg viewBox="0 0 400 200" className="lineas-svg">
                          <defs>
                            <linearGradient id="lineGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                              <stop offset="0%" stopColor="var(--gpdan-primary)" stopOpacity="0.3" />
                              <stop offset="100%" stopColor="var(--gpdan-primary)" stopOpacity="0" />
                            </linearGradient>
                          </defs>

                          {/* LÃƒ­neas de referencia */}
                          {[0, 25, 50, 75, 100].map(y => (
                            <line
                              key={y}
                              x1="40"
                              y1={160 - (y * 1.2)}
                              x2="380"
                              y2={160 - (y * 1.2)}
                              stroke="#e0e0e0"
                              strokeWidth="1"
                            />
                          ))}

                          {/* LÃƒ­nea principal */}
                          <polyline
                            fill="none"
                            stroke="var(--gpdan-primary)"
                            strokeWidth="3"
                            points={datosGrafico.values.map((valor, index) => {
                              const x = 40 + (datosGrafico.values.length > 1 ? index * (340 / (datosGrafico.values.length - 1)) : 170);
                              const y = 160 - (datosGrafico.maximo ? (valor / datosGrafico.maximo) * 120 : 0);
                              return `${x},${y}`;
                            }).join(' ')}
                          />

                          {/* Ãƒrea bajo la lÃƒ­nea */}
                          <polygon
                            fill="url(#lineGradient)"
                            points={`40,160 ${datosGrafico.values.map((valor, index) => {
                              const x = 40 + (datosGrafico.values.length > 1 ? index * (340 / (datosGrafico.values.length - 1)) : 170);
                              const y = 160 - (datosGrafico.maximo ? (valor / datosGrafico.maximo) * 120 : 0);
                              return `${x},${y}`;
                            }).join(' ')} ${datosGrafico.values.length > 1 ? 380 : 210},160`}
                          />

                          {/* Puntos */}
                          {datosGrafico.values.map((valor, index) => {
                            const x = 40 + (datosGrafico.values.length > 1 ? index * (340 / (datosGrafico.values.length - 1)) : 170);
                            const y = 160 - (datosGrafico.maximo ? (valor / datosGrafico.maximo) * 120 : 0);

                            return (
                              <g key={index}>
                                <circle
                                  cx={x}
                                  cy={y}
                                  r="4"
                                  fill="var(--gpdan-primary)"
                                />
                                <text
                                  x={x}
                                  y={y - 10}
                                  textAnchor="middle"
                                  fontSize="10"
                                  fill="var(--gpdan-primary)"
                                >
                                  {valor}
                                </text>
                              </g>
                            );
                          })}

                          {/* Etiquetas del eje X */}
                          {datosGrafico.labels.map((label, index) => {
                            const x = 40 + (datosGrafico.values.length > 1 ? index * (340 / (datosGrafico.values.length - 1)) : 170);
                            return (
                              <text
                                key={index}
                                x={x}
                                y={180}
                                textAnchor="middle"
                                fontSize="10"
                                fill="#666"
                              >
                                {label.length > 10 ? label.substring(0, 8) + '...' : label}
                              </text>
                            );
                          })}
                        </svg>
                      </div>
                    )}
                  </div>

                  {/* Tabla de Datos */}
                  <div className="datos-tabla">
                    <h5>Datos Detallados</h5>
                    <table className="tabla-datos">
                      <thead>
                        <tr>
                          <th>{datosGrafico.grupo ? datosGrafico.grupo.charAt(0).toUpperCase() + datosGrafico.grupo.slice(1) : 'Categoría'}</th>
                          <th>{datosGrafico.unidad === '%' ? 'Satisfacción' : datosGrafico.unidad === 'dosis' ? 'Dosis' : 'Pedidos'}</th>
                          <th>{datosGrafico.unidad === '%' ? '' : '% del total'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {datosGrafico.labels.map((label, index) => {
                          const valor = datosGrafico.values[index];
                          const porcentaje = datosGrafico.totalMostrado
                            ? Math.round((valor / datosGrafico.totalMostrado) * 100)
                            : 0;

                          return (
                            <tr key={label}>
                              <td>{label}</td>
                              <td>{datosGrafico.unidad === '%' ? `${valor}%` : valor}</td>
                              <td>{datosGrafico.unidad === '%' ? '' : `${porcentaje}%`}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  </>
                  )}
                </div>
              ) : (
                <div className="no-grafico">
                  <div className="no-grafico-content">
                    <h4>📊  Generador de Gráficos</h4>
                    <p>Configure los parámetros arriba y haga clic en "Generar Gráfico" para visualizar sus datos.</p>
                    <div className="grafico-ejemplos">
                      <h5>Tipos de análisis disponibles:</h5>
                      <ul>
                        <li><strong>Por Cliente:</strong> Analice pedidos y dosis por cliente</li>
                        <li><strong>Por Raza:</strong> Distribución de pedidos por tipo de raza</li>
                        <li><strong>Por Estado:</strong> Estado actual de los pedidos</li>
                        <li><strong>Temporal:</strong> Evolución mensual de pedidos y dosis</li>
                        <li><strong>Satisfacción:</strong> Nivel de satisfacción por cliente</li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab de Gestión de Animales removido - funcionalidad disponible en sidebar */}
        <div className="animales-section">
          <div className="animales-header">
            <h3>Gestión de Animales</h3>
            <div className="animales-actions">
              <button
                className="btn btn-primary"
                onClick={() => setShowAnimalForm(!showAnimalForm)}
                disabled={loading}
              >
                {showAnimalForm ? '❌ Cancelar' : '➕ Nuevo Animal'}
              </button>
              <button
                className="btn btn-secondary"
                onClick={fetchAnimales}
                disabled={loading}
              >
                🔄 Actualizar Lista
              </button>
              <button
                className="btn btn-success"
                onClick={actualizarDatosAnimalesDiarios}
                disabled={loading}
              >
                📊  Actualizar Datos Diarios
              </button>
              <button
                className="btn btn-info"
                onClick={procesarAnimalesEnPedidos}
                disabled={loading}
              >
                📦 Procesar desde Pedidos
              </button>
            </div>
          </div>

          {ultimaActualizacionAnimales && (
            <div className="actualizacion-info">
              <span className="info-icon">Ã¢â€ž¹Ã¯¸</span>
              <span>Última actualización automática: {ultimaActualizacionAnimales.toLocaleString('es-AR')}</span>
            </div>
          )}

          <div className="animales-content">
            {/* Estadísticas Generales */}
            <div className="animales-stats">
              <div className="stat-card">
                <div className="stat-number">{animales.length}</div>
                <div className="stat-label">Total Animales</div>
              </div>
              <div className="stat-card">
                <div className="stat-number">
                  {animales.filter(a => a.estadoDesarrollo === 'adulto').length}
                </div>
                <div className="stat-label">Adultos</div>
              </div>
              <div className="stat-card">
                <div className="stat-number">
                  {animales.filter(a => ['crecimiento', 'engorde'].includes(a.estadoDesarrollo)).length}
                </div>
                <div className="stat-label">En Crecimiento</div>
              </div>
              <div className="stat-card">
                <div className="stat-number">
                  {animales.filter(a => {
                    const ultimaActualizacion = a.fechaUltimaActualizacion || new Date(0);
                    const horasDesdeActualizacion = (new Date() - ultimaActualizacion) / (1000 * 60 * 60);
                    return horasDesdeActualizacion < 24;
                  }).length}
                </div>
                <div className="stat-label">Actualizados Hoy</div>
              </div>
            </div>

            {/* Formulario para Nuevo Animal */}
            {showAnimalForm && (
              <div className="animal-form-container">
                <h4>🐄 Crear Nuevo Animal</h4>
                <div className="animal-form">
                  <div className="form-row">
                    <div className="form-group">
                      <label>ID/Caravana *:</label>
                      <input
                        type="text"
                        value={nuevoAnimal.animalId}
                        onChange={(e) => setNuevoAnimal({ ...nuevoAnimal, animalId: e.target.value })}
                        placeholder="Ej: A001, CAR123"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Nombre *:</label>
                      <input
                        type="text"
                        value={nuevoAnimal.nombre}
                        onChange={(e) => setNuevoAnimal({ ...nuevoAnimal, nombre: e.target.value })}
                        placeholder="Nombre del animal"
                        required
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>Raza *:</label>
                      <select
                        value={nuevoAnimal.raza}
                        onChange={(e) => setNuevoAnimal({ ...nuevoAnimal, raza: e.target.value })}
                        required
                      >
                        <option value="">Seleccionar raza...</option>
                        <option value="yorkshire">Yorkshire</option>
                        <option value="duroc">Duroc</option>
                        <option value="landrace">Landrace</option>
                        <option value="hybrid">HÃƒ­brido</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Fecha de Nacimiento:</label>
                      <input
                        type="date"
                        value={nuevoAnimal.fechaNacimiento}
                        onChange={(e) => setNuevoAnimal({ ...nuevoAnimal, fechaNacimiento: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>Propietario:</label>
                      <input
                        type="text"
                        value={nuevoAnimal.propietario}
                        onChange={(e) => setNuevoAnimal({ ...nuevoAnimal, propietario: e.target.value })}
                        placeholder="Nombre del propietario"
                      />
                    </div>
                  </div>

                  <div className="form-group full-width">
                    <label>Observaciones:</label>
                    <textarea
                      value={nuevoAnimal.observaciones}
                      onChange={(e) => setNuevoAnimal({ ...nuevoAnimal, observaciones: e.target.value })}
                      placeholder="Observaciones adicionales..."
                      rows="3"
                    />
                  </div>

                  <div className="form-actions">
                    <button
                      className="btn btn-success"
                      onClick={crearAnimalManual}
                      disabled={loading}
                    >
                      {loading ? 'Creando...' : 'Ã¢Å“... Crear Animal'}
                    </button>
                    <button
                      className="btn btn-secondary"
                      onClick={() => {
                        setShowAnimalForm(false);
                        setNuevoAnimal({
                          animalId: '',
                          nombre: '',
                          raza: '',
                          fechaNacimiento: '',
                          propietario: '',
                          observaciones: ''
                        });
                      }}
                    >
                      Ã¢Å’ Cancelar
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Lista de Animales */}
            <div className="animales-list">
              <h4>Registro de Animales</h4>
              {animales.length === 0 ? (
                <div className="no-animales">
                  <p>No hay animales registrados.</p>
                  <p>Los animales se registran automáticamente cuando se crean pedidos con información del animal.</p>
                  <button
                    className="btn btn-primary"
                    onClick={procesarAnimalesEnPedidos}
                  >
                    📦· Procesar Animales desde Pedidos Existentes
                  </button>
                </div>
              ) : (
                <div className="animales-grid">
                  {animales.map(animal => (
                    <div key={animal.id} className="animal-card">
                      <div className="animal-header">
                        <div className="animal-id">
                          <strong>{animal.animalId}</strong>
                          <span className="animal-nombre">{animal.nombre}</span>
                        </div>
                        <div className={`estado-desarrollo ${animal.estadoDesarrollo}`}>
                          {animal.estadoDesarrollo || 'sin_datos'}
                        </div>
                      </div>

                      <div className="animal-details">
                        <div className="detail-row">
                          <span className="detail-label">Raza:</span>
                          <span className="detail-value">{animal.raza}</span>
                        </div>

                        <div className="detail-row">
                          <span className="detail-label">Edad:</span>
                          <span className="detail-value">
                            {animal.edadMeses ? `${animal.edadMeses} meses` : 'No calculada'}
                            {animal.edadDias && ` (${animal.edadDias} dÃƒ­as)`}
                          </span>
                        </div>

                        <div className="detail-row">
                          <span className="detail-label">Peso Estimado:</span>
                          <span className="detail-value">
                            {animal.pesoEstimado ? `${animal.pesoEstimado} kg` : 'No calculado'}
                          </span>
                        </div>

                        <div className="detail-row">
                          <span className="detail-label">Propietario:</span>
                          <span className="detail-value">{animal.propietario || 'No especificado'}</span>
                        </div>

                        {animal.fechaNacimiento && (
                          <div className="detail-row">
                            <span className="detail-label">Fecha Nacimiento:</span>
                            <span className="detail-value">
                              {animal.fechaNacimiento.toLocaleDateString('es-AR')}
                            </span>
                          </div>
                        )}

                        <div className="detail-row">
                          <span className="detail-label">Última Actualización:</span>
                          <span className="detail-value">
                            {animal.fechaUltimaActualizacion ?
                              animal.fechaUltimaActualizacion.toLocaleDateString('es-AR') :
                              'Nunca'
                            }
                          </span>
                        </div>
                      </div>

                      <div className="animal-actions">
                        <button
                          className="btn btn-sm btn-info"
                          onClick={async () => {
                            try {
                              const stats = await animalService.getEstadisticasCrecimiento(animal.animalId);
                              console.log('Estadísticas de crecimiento:', stats);
                              setMessage(`Estadísticas de ${animal.animalId}: ${stats?.totalExtracciones || 0} extracciones`);
                              setTimeout(() => setMessage(''), 3000);
                            } catch (error) {
                              setMessage('Error obteniendo estadÃƒ­sticas');
                            }
                          }}
                        >
                          📦"Ë† Ver Estadísticas
                        </button>
                      </div>

                      {/* Indicador de actualización */}
                      <div className="animal-status">
                        {(() => {
                          const ultimaActualizacion = animal.fechaUltimaActualizacion || new Date(0);
                          const horasDesdeActualizacion = (new Date() - ultimaActualizacion) / (1000 * 60 * 60);

                          if (horasDesdeActualizacion < 12) {
                            return <span className="status-actualizado">Ã¢Å“... Actualizado</span>;
                          } else if (horasDesdeActualizacion < 24) {
                            return <span className="status-pendiente">Ã¢³ Pendiente</span>;
                          } else {
                            return <span className="status-desactualizado">Ã¢Å’ Desactualizado</span>;
                          }
                        })()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Información sobre Actualización AutomÃƒ¡tica */}
            <div className="info-automatica">
              <h4>📦¤- Actualización AutomÃƒ¡tica de Datos</h4>
              <div className="info-content">
                <div className="info-item">
                  <strong>Frecuencia:</strong> Los datos se actualizan automáticamente cada 12 horas
                </div>
                <div className="info-item">
                  <strong>Datos Actualizados:</strong>
                  <ul>
                    <li>Edad en dÃƒ­as y meses (calculada desde fecha de nacimiento)</li>
                    <li>Peso estimado (basado en curvas de crecimiento por raza)</li>
                    <li>Estado de desarrollo (lechón, destete, crecimiento, engorde, adulto)</li>
                  </ul>
                </div>
                <div className="info-item">
                  <strong>Curvas de Crecimiento:</strong>
                  <ul>
                    <li><strong>Yorkshire:</strong> Hasta 250 kg, madurez a 6 meses</li>
                    <li><strong>Duroc:</strong> Hasta 280 kg, madurez a 6.5 meses</li>
                    <li><strong>Landrace:</strong> Hasta 270 kg, madurez a 6.3 meses</li>
                  </ul>
                </div>
                <div className="info-item">
                  <strong>Registro Automático:</strong> Los animales se registran automáticamente cuando se crean pedidos con información del animal
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal de Email */}
        {emailModal.show && (
          <div className="modal-overlay">
            <div className="modal-content">
              <div className="modal-header">
                <h4>Enviar Email a {emailModal.cliente?.empresa || emailModal.cliente?.username}</h4>
                <button
                  className="modal-close"
                  onClick={() => setEmailModal({ show: false, cliente: null, pedido: null })}
                >
                  Ãƒ-
                </button>
              </div>

              <form onSubmit={enviarEmail} className="email-form">
                <div className="form-group">
                  <label>Para:</label>
                  <input
                    type="email"
                    value={emailModal.cliente?.email || ''}
                    disabled
                  />
                </div>

                <div className="form-group">
                  <label>Asunto:</label>
                  <input
                    type="text"
                    value={emailContent.asunto}
                    onChange={(e) => setEmailContent({ ...emailContent, asunto: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Mensaje:</label>
                  <textarea
                    value={emailContent.mensaje}
                    onChange={(e) => setEmailContent({ ...emailContent, mensaje: e.target.value })}
                    rows="8"
                    required
                  />
                </div>

                <div className="modal-actions">
                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    {loading ? 'Enviando...' : 'Enviar Email'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setEmailModal({ show: false, cliente: null, pedido: null })}
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal de Notificación de Estado */}
        {notificacionModal.show && (
          <div className="modal-overlay">
            <div className="modal-content" style={{ display: 'flex', flexDirection: 'column', maxHeight: '90vh', padding: 0, overflow: 'hidden' }}>
              <div className="modal-header" style={{ padding: '1.5rem', borderBottom: '1px solid #eee', flexShrink: 0 }}>
                <h4>Notificar Cambio de Estado</h4>
                <button
                  className="modal-close"
                  onClick={() => setNotificacionModal({ show: false, pedido: null })}
                >
                  ×
                </button>
              </div>

              <div className="notificacion-content" style={{ overflowY: 'auto', padding: '1.5rem', flexGrow: 1 }}>
                <div className="estado-change-info">
                  <div className="pedido-info">
                    <h5>Pedido: {notificacionModal.pedido?.numeroPedido}</h5>
                    <p>Cliente: {notificacionModal.pedido?.cliente?.empresa || 'Cliente'}</p>
                  </div>

                  <div className="estado-transition">
                    <span className="estado-actual">Estado Actual</span>
                    <span className="arrow">→</span>
                    <span className={`estado-nuevo estado-${notificacionModal.pedido?.estado}`}>
                      {notificacionModal.pedido?.estado?.replace('_', ' ').toUpperCase()}
                    </span>
                  </div>
                </div>

                <div className="mensaje-section">
                  <label>Mensaje para el Cliente:</label>
                  <textarea
                    value={mensajeNotificacion}
                    onChange={(e) => setMensajeNotificacion(e.target.value)}
                    rows="4"
                    placeholder="Escriba un mensaje personalizado para el cliente..."
                  />
                </div>

                <div className="preview-section">
                  <h6>Vista Previa del Email:</h6>
                  <div className="email-preview">
                    <div className="email-header">
                      <strong>Asunto:</strong> Actualización de Pedido {notificacionModal.pedido?.numeroPedido}
                    </div>
                    <div className="email-body">
                      <p>Estimado/a cliente,</p>
                      <p>{mensajeNotificacion}</p>
                      <p>Estado actual: <strong>{notificacionModal.pedido?.estado?.replace('_', ' ')}</strong></p>
                      <p>Puede hacer seguimiento de su pedido en nuestro sistema.</p>
                      <p>Saludos cordiales,<br />Equipo GPDAN Argentina</p>
                    </div>
                  </div>
                </div>

                <div className="modal-actions">
                  <button
                    className="btn btn-success"
                    onClick={confirmarCambioEstado}
                    disabled={loading || !mensajeNotificacion.trim()}
                  >
                    {loading ? 'Enviando...' : '📦 Confirmar y Notificar'}
                  </button>
                  <button
                    className="btn btn-secondary"
                    onClick={() => setNotificacionModal({ show: false, pedido: null })}
                  >
                    Cancelar
                  </button>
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
      </div>

      {/* Modal de Perfil de Usuario */}
      {showPerfilModal && (
        <div className="modal-overlay">
          <div className="modal-content perfil-modal">
            <div className="modal-header">
              <h4>⚙️ Configuración de Perfil</h4>
              <button
                className="modal-close"
                onClick={() => setShowPerfilModal(false)}
              >
                Ã¢Å’
              </button>
            </div>

            <form onSubmit={actualizarPerfil} className="perfil-form">
              <div className="form-section">
                <h5>📦'¤ Información Personal</h5>

                <div className="form-group">
                  <label>Nombre Completo:</label>
                  <input
                    type="text"
                    value={perfilData.nombre}
                    onChange={(e) => setPerfilData({ ...perfilData, nombre: e.target.value })}
                    placeholder="Ej: Juan Pérez"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Email:</label>
                  <input
                    type="email"
                    value={perfilData.email}
                    onChange={(e) => setPerfilData({ ...perfilData, email: e.target.value })}
                    placeholder="Ej: juan.perez@gpdan.com"
                    required
                  />
                  <small style={{ color: '#666', fontSize: '0.8rem' }}>
                    Este email se usarÃƒ¡ para enviar notificaciones y reportes
                  </small>
                </div>

                <div className="form-group">
                  <label>Teléfono:</label>
                  <input
                    type="tel"
                    value={perfilData.telefono}
                    onChange={(e) => setPerfilData({ ...perfilData, telefono: e.target.value })}
                    placeholder="Ej: 011-1234-5678"
                  />
                </div>
              </div>

              <div className="form-section">
                <h5>📦"§ Configuración de Notificaciones</h5>
                <div className="info-box">
                  <p><strong>Email configurado:</strong> {perfilData.email || 'No configurado'}</p>
                  <p><strong>Uso:</strong> Notificaciones de cambios de estado, reportes automÃƒ¡ticos</p>
                  <p><strong>Frecuencia:</strong> Inmediata para cambios crÃƒ­ticos</p>
                </div>
              </div>

              <div className="modal-actions">
                <button type="submit" className="btn btn-success" disabled={loading}>
                  {loading ? 'Guardando...' : 'Guardar Cambios'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowPerfilModal(false)}
                >
                  Ã¢Å’ Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Herramientas del Sistema */}
      {showSystemTools && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>🔧 Herramientas del Sistema</h3>
              <button
                onClick={() => setShowSystemTools(false)}
                className="btn btn-secondary"
              >
                ❌ Cerrar
              </button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'flex', gap: '10px', flexDirection: 'column' }}>
                <button
                  onClick={handleVerifyUsers}
                  disabled={loading}
                  className="btn btn-info"
                >
                  {loading ? 'Verificando...' : '🔍 Verificar Usuarios'}
                </button>
                <button
                  onClick={handleCreateSystemUsers}
                  disabled={loading}
                  className="btn btn-success"
                >
                  {loading ? 'Creando...' : '➕ Crear Usuarios'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

        <ManualUsuario
          rol={user.role === 'admin' ? 'admin' : 'laboratorio'}
          pantalla={activeTab || 'pedidos'}
        />
    </>
  );
};

export default LaboratorioDashboard;





