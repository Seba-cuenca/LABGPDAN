import React, { useState, useEffect } from 'react';
import { userService, pedidoService } from '../services/firebaseService';
import ConnectivityStatus from './ConnectivityStatus';
import SyncNotification from './SyncNotification';
import ManualUsuario from './ManualUsuario';

const ComercialDashboard = ({ user, onLogout }) => {
  const [clientes, setClientes] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [showClienteForm, setShowClienteForm] = useState(false);
  const [clienteEditando, setClienteEditando] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [mostrarEliminados, setMostrarEliminados] = useState(false);
  const [clientesEliminados, setClientesEliminados] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [activeTab, setActiveTab] = useState('clientes');
  const [clienteSeleccionado, setClienteSeleccionado] = useState(null);
  const [weatherData, setWeatherData] = useState({});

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
    observaciones: '',
    // Nuevos campos para comercial
    latitud: '',
    longitud: '',
    tipoCliente: 'potencial', // potencial, activo, inactivo
    fechaProspeccion: new Date().toISOString().split('T')[0],
    vendedorAsignado: user?.username || '',
    prioridadComercial: 'media', // alta, media, baja
    estadoNegociacion: 'inicial', // inicial, contactado, propuesta, negociacion, cerrado
    notas: ''
  });

  // Estados para modal de perfil
  const [showPerfilModal, setShowPerfilModal] = useState(false);
  const [perfilData, setPerfilData] = useState({
    nombre: user?.nombre || '',
    email: user?.email || '',
    telefono: user?.telefono || ''
  });

  useEffect(() => {
    fetchClientes();
    fetchPedidos();
  }, []);

  // Función para formatear fechas de manera consistente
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
        // Parsear manualmente para evitar problemas de timezone
        const [year, month, day] = date.split('-').map(Number);
        dateObj = new Date(year, month - 1, day);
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

  const fetchClientes = async () => {
    try {
      const clientesData = await userService.getUsers();
      const clientesFiltrados = clientesData.filter(u =>
        u.role === 'cliente' && u.activo !== false && u.eliminado !== true
      );
      const eliminados = clientesData.filter(u =>
        u.role === 'cliente' && (u.eliminado === true || u.activo === false)
      );
      setClientes(clientesFiltrados);
      setClientesEliminados(eliminados);
    } catch (error) {
      console.error('Error al cargar clientes:', error);
    }
  };

  const bloquearCliente = async (cliente) => {
    try {
      const nuevoEstado = !cliente.bloqueado;
      await userService.updateUser(cliente.id, {
        bloqueado: nuevoEstado,
        activo: !nuevoEstado,
        updatedAt: new Date()
      });
      setMessage(nuevoEstado ? '🚫 Cliente bloqueado para pedidos' : '✅ Cliente desbloqueado');
      fetchClientes();
    } catch (error) {
      console.error('Error al bloquear/desbloquear cliente:', error);
      setMessage('Error al actualizar estado del cliente: ' + error.message);
    }
  };

  const eliminarCliente = async (cliente, motivo) => {
    if (!motivo || motivo.trim().length === 0) {
      setMessage('❌ Debe especificar un motivo de eliminación');
      return;
    }

    try {
      await userService.updateUser(cliente.id, {
        activo: false,
        eliminado: true,
        motivoEliminacion: motivo,
        eliminadoPor: user?.username || 'comercial',
        fechaEliminacion: new Date()
      });
      setMessage('✅ Cliente marcado como eliminado con motivo registrado');
      fetchClientes();
    } catch (error) {
      console.error('Error al eliminar cliente:', error);
      setMessage('Error al eliminar cliente: ' + error.message);
    }
  };

  const eliminarClientePermanentemente = async (cliente) => {
    if (!window.confirm(`⚠️ ¿Eliminar PERMANENTEMENTE a "${cliente.razonSocial || cliente.nombreFantasia}"?\n\nEsta acción NO se puede deshacer.\nSe borrarán todos sus datos del sistema.`)) {
      return;
    }

    setLoading(true);
    try {
      await userService.deleteUser(cliente.id);
      setMessage('✅ Cliente eliminado permanentemente del sistema');
      fetchClientes();
    } catch (error) {
      console.error('Error al eliminar permanentemente:', error);
      setMessage('❌ Error al eliminar permanentemente: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchPedidos = async () => {
    try {
      const pedidosData = await pedidoService.getPedidos();
      setPedidos(Array.isArray(pedidosData) ? pedidosData : []);
    } catch (error) {
      console.error('Error al cargar pedidos:', error);
    }
  };

  const obtenerClima = async (ciudad, provincia) => {
    try {
      // Simulación de API de clima (reemplazar con API real)
      const climaSimulado = {
        temperatura: Math.round(Math.random() * 15 + 15), // 15-30°C
        descripcion: ['Soleado', 'Parcialmente nublado', 'Nublado', 'Lluvia ligera'][Math.floor(Math.random() * 4)],
        humedad: Math.round(Math.random() * 40 + 40), // 40-80%
        viento: Math.round(Math.random() * 20 + 5) // 5-25 km/h
      };

      setWeatherData(prev => ({
        ...prev,
        [`${ciudad}-${provincia}`]: climaSimulado
      }));
    } catch (error) {
      console.error('Error obteniendo clima:', error);
    }
  };

  const obtenerCoordenadas = async (direccion, ciudad, provincia) => {
    try {
      // Simulación de geocodificación (reemplazar con API real de Google Maps)
      const coordenadasSimuladas = {
        lat: -34.6037 + (Math.random() - 0.5) * 10, // Alrededor de Buenos Aires
        lng: -58.3816 + (Math.random() - 0.5) * 10
      };

      setNuevoCliente(prev => ({
        ...prev,
        latitud: coordenadasSimuladas.lat.toFixed(6),
        longitud: coordenadasSimuladas.lng.toFixed(6)
      }));

      return coordenadasSimuladas;
    } catch (error) {
      console.error('Error obteniendo coordenadas:', error);
      return null;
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
    } finally {
      setLoading(false);
    }
  };

  const crearCliente = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Validación obligatoria de Razón Social o Nombre Fantasía
      if (!nuevoCliente.razonSocial?.trim() && !nuevoCliente.nombreFantasia?.trim()) {
        setMessage('❌ Debe especificar la Razón Social o el Nombre Fantasía del cliente');
        setLoading(false);
        return;
      }

      // Obtener coordenadas si no las tiene
      if (!nuevoCliente.latitud || !nuevoCliente.longitud) {
        await obtenerCoordenadas(nuevoCliente.direccion, nuevoCliente.ciudad, nuevoCliente.provincia);
      }

      // Crear cliente en Firebase
      // Username basado en nombre de granja (nombreFantasia o razonSocial)
      const baseNombre = (nuevoCliente.nombreFantasia || nuevoCliente.razonSocial || 'cliente')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
      const username = baseNombre || `cliente_${(nuevoCliente.cuit || '').replace(/[^0-9]/g, '')}`;
      const password = 'GPDAN2025';

      // Configuración de pedido por defecto (editable luego)
      const configPedido = {
        autoRepetir: false,
        autoRepeticionHabilitada: true,
        frecuencia: 'semanal',
        produceTodosLosDias: true,
        anticipacionHoras: 24,
        anticipacionPorDia: {
          lunes: 24,
          martes: 24,
          miercoles: 24,
          jueves: 24,
          viernes: 24,
          sabado: 24,
          domingo: 24
        },
        diasLlegadaActivos: ['martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'],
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

      await userService.createUser({
        ...nuevoCliente,
        // Campo empresa para que aparezca correctamente en PDFs y reportes
        empresa: nuevoCliente.razonSocial?.trim() || nuevoCliente.nombreFantasia?.trim() || username,
        username: username,
        password: password,
        role: 'cliente',
        activo: true,
        bloqueado: false,
        credencialesGeneradas: {
          usuario: username,
          password: password,
          passwordFija: true
        },
        configPedido,
        fechaCreacion: new Date(),
        creadoPor: user?.username || 'comercial'
      });
      setMessage(`✅ Cliente creado: ${username} / ${password}`);
      setShowClienteForm(false);
      await fetchClientes();
    } catch (error) {
      console.error('Error al crear cliente:', error);
      setMessage('Error al crear cliente: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const verDetalleCliente = async (cliente) => {
    setClienteSeleccionado(cliente);

    // Clima deshabilitado (datos simulados confusos)
    // if (cliente.ciudad && cliente.provincia) {
    //   await obtenerClima(cliente.ciudad, provincia);
    // }
  };

  const guardarEdicionCliente = async () => {
    if (!clienteEditando) return;
    setLoading(true);
    try {
      // Actualizar campo empresa si se modificó razón social o nombre fantasía
      const datosActualizados = {
        ...clienteEditando,
        empresa: clienteEditando.razonSocial?.trim() || clienteEditando.nombreFantasia?.trim() || clienteEditando.username,
        updatedAt: new Date()
      };

      await userService.updateUser(clienteEditando.id, datosActualizados);
      setMessage('✅ Cliente actualizado exitosamente');
      setShowEditModal(false);
      setClienteEditando(null);
      await fetchClientes();
    } catch (error) {
      console.error('Error al editar cliente:', error);
      setMessage('Error al editar cliente: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const getEstadisticasCliente = (clienteId) => {
    const pedidosCliente = pedidos.filter(p => p.clienteId === clienteId);
    const totalPedidos = pedidosCliente.length;

    // Solo contar dosis de pedidos que NO han sido recibidos/confirmados por el cliente
    // Los pedidos con estado 'recibido' ya fueron confirmados y no deben contar en las dosis pendientes
    const pedidosNoRecibidos = pedidosCliente.filter(p => p.estado !== 'recibido');
    const totalDosis = pedidosNoRecibidos.reduce((sum, p) => {
      if (p.items && p.items.length > 0) {
        return sum + p.items.reduce((itemSum, item) => itemSum + (parseInt(item.cantidad) || 0), 0);
      }
      return sum + (parseInt(p.cantidad) || 0);
    }, 0);

    const pedidosConQuejas = pedidosCliente.filter(p => p.tieneQuejas).length;
    const satisfaccion = totalPedidos > 0 ? Math.round(((totalPedidos - pedidosConQuejas) / totalPedidos) * 100) : 100;

    const ultimoPedido = pedidosCliente.length > 0 ?
      pedidosCliente.sort((a, b) => new Date(b.fechaPedido) - new Date(a.fechaPedido))[0] : null;

    return {
      totalPedidos,
      totalDosis,
      satisfaccion,
      ultimoPedido,
      pedidosConQuejas
    };
  };

  const getColorEstado = (estado) => {
    const colores = {
      'inicial': '#6c757d',
      'contactado': '#17a2b8',
      'propuesta': '#ffc107',
      'negociacion': '#fd7e14',
      'cerrado': '#28a745'
    };
    return colores[estado] || '#6c757d';
  };

  const getColorPrioridad = (prioridad) => {
    const colores = {
      'alta': '#dc3545',
      'media': '#ffc107',
      'baja': '#28a745'
    };
    return colores[prioridad] || '#ffc107';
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
              <h1>Panel Comercial</h1>
              <p>GPDAN Argentina - Gestión de Clientes</p>
            </div>
          </div>
          <div className="user-info">
            <span>Bienvenido, {user?.username}</span>
            <button
              onClick={() => setShowPerfilModal(true)}
              className="btn btn-secondary"
              style={{ marginRight: '0.5rem', padding: '0.3rem 0.6rem', fontSize: '0.8rem' }}
            >
              ⚙️ Perfil
            </button>
            <button onClick={onLogout} className="logout-btn">Cerrar Sesión</button>
          </div>
        </div>

        <div className="tabs">
          <button
            className={`tab ${activeTab === 'clientes' ? 'active' : ''}`}
            onClick={() => setActiveTab('clientes')}
          >
            Gestión de Clientes
          </button>
          <button
            className={`tab ${activeTab === 'mapa' ? 'active' : ''}`}
            onClick={() => setActiveTab('mapa')}
          >
            Mapa de Clientes
          </button>
          <button
            className={`tab ${activeTab === 'estadisticas' ? 'active' : ''}`}
            onClick={() => setActiveTab('estadisticas')}
          >
            Estadísticas Comerciales
          </button>
        </div>

        {message && (
          <div className={message.includes('Error') ? 'error-message' : 'success-message'}>
            {message}
          </div>
        )}

        {/* Tab de Gestión de Clientes */}
        {activeTab === 'clientes' && (
          <div className="comercial-clientes-section">
            <div className="clientes-header">
              <h3>Gestión de Clientes</h3>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  className="btn btn-primary"
                  onClick={() => setShowClienteForm(true)}
                >
                  ➕ Nuevo Cliente
                </button>
                <button
                  className={`btn ${mostrarEliminados ? 'btn-secondary' : 'btn-warning'}`}
                  onClick={() => setMostrarEliminados(!mostrarEliminados)}
                >
                  {mostrarEliminados ? '👤 Ver Activos' : `🗑️ Ver Eliminados (${clientesEliminados.length})`}
                </button>
              </div>
            </div>

            {/* Estadísticas Generales */}
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-number">{clientes.length}</div>
                <div className="stat-label">Total Clientes</div>
                <div className="stat-description">Todos los clientes registrados</div>
              </div>
              <div className="stat-card">
                <div className="stat-number">
                  {clientes.filter(c => c.tipoCliente === 'activo').length}
                </div>
                <div className="stat-label">Clientes Activos</div>
                <div className="stat-description">Con pedidos recientes</div>
              </div>
              <div className="stat-card">
                <div className="stat-number">
                  {clientes.filter(c => c.tipoCliente === 'potencial').length}
                </div>
                <div className="stat-label">Prospectos</div>
                <div className="stat-description">En proceso de negociación</div>
              </div>
              <div className="stat-card">
                <div className="stat-number">
                  {clientes.filter(c => c.estadoNegociacion === 'cerrado').length}
                </div>
                <div className="stat-label">Negocios Cerrados</div>
                <div className="stat-description">Ventas exitosas concretadas</div>
              </div>
            </div>

            {/* Lista de Clientes */}
            <div className="clientes-comercial-grid">
              {!mostrarEliminados && clientes.map(cliente => {
                const stats = getEstadisticasCliente(cliente.id);
                const clima = weatherData[`${cliente.ciudad}-${cliente.provincia}`];

                return (
                  <div key={cliente.id} className="cliente-comercial-card">
                    <div className="cliente-header">
                      <div className="cliente-info">
                        <h4>{cliente.razonSocial || cliente.nombreFantasia}</h4>
                        <p>{cliente.ciudad}, {cliente.provincia}</p>
                      </div>
                      <div className="cliente-badges">
                        <span
                          className="badge"
                          style={{ backgroundColor: getColorEstado(cliente.estadoNegociacion) }}
                        >
                          {cliente.estadoNegociacion || 'inicial'}
                        </span>
                        <span
                          className="badge"
                          style={{ backgroundColor: getColorPrioridad(cliente.prioridadComercial) }}
                        >
                          {cliente.prioridadComercial || 'media'}
                        </span>
                      </div>
                    </div>

                    <div className="cliente-stats">
                      <div className="stat-item">
                        <span className="stat-value">{stats.totalPedidos}</span>
                        <span className="stat-label">Pedidos</span>
                      </div>
                      <div className="stat-item">
                        <span className="stat-value">{stats.totalDosis}</span>
                        <span className="stat-label">Dosis</span>
                      </div>
                      <div className="stat-item">
                        <span className="stat-value">{stats.satisfaccion}%</span>
                        <span className="stat-label">Satisfacción</span>
                      </div>
                    </div>

                    {clima && (
                      <div className="clima-info">
                        <div className="clima-header">
                          <span>🌤️ Clima hoy</span>
                        </div>
                        <div className="clima-details">
                          <span>{clima.temperatura}°C - {clima.descripcion}</span>
                          <small>Humedad: {clima.humedad}% | Viento: {clima.viento} km/h</small>
                        </div>
                      </div>
                    )}

                    <div className="cliente-actions">
                      <button
                        className="btn btn-sm btn-info"
                        onClick={() => verDetalleCliente(cliente)}
                      >
                        👁️ Ver Detalle
                      </button>
                      <button
                        className="btn btn-sm btn-secondary"
                        onClick={() => { setClienteEditando(cliente); setShowEditModal(true); }}
                      >
                        ✏️ Editar
                      </button>
                      <button
                        className="btn btn-sm btn-warning"
                        onClick={() => bloquearCliente(cliente)}
                      >
                        {cliente.bloqueado ? '✅ Desbloquear' : '🚫 Bloquear'}
                      </button>
                      <button
                        className="btn btn-sm btn-danger"
                        onClick={() => {
                          const motivo = prompt('Ingrese el motivo de la eliminación:')
                          if (motivo && motivo.trim()) {
                            eliminarCliente(cliente, motivo);
                          } else if (motivo !== null) {
                            setMessage('❌ Debe especificar un motivo de eliminación');
                          }
                        }}
                      >
                        🗑️ Eliminar
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Lista de Clientes Eliminados */}
              {mostrarEliminados && clientesEliminados.map(cliente => (
                <div key={cliente.id} className="cliente-comercial-card" style={{ backgroundColor: '#fff3cd', borderLeft: '4px solid #ffc107' }}>
                  <div className="cliente-header">
                    <div className="cliente-info">
                      <h4>{cliente.razonSocial || cliente.nombreFantasia}</h4>
                      <p>🗑️ Eliminado: {formatDate(cliente.fechaEliminacion)}</p>
                      {cliente.motivoEliminacion && (
                        <p style={{ color: '#856404', fontSize: '0.9rem', marginTop: '5px' }}>
                          <strong>Motivo:</strong> {cliente.motivoEliminacion}
                        </p>
                      )}
                      {cliente.eliminadoPor && (
                        <p style={{ color: '#856404', fontSize: '0.85rem' }}>
                          <strong>Por:</strong> {cliente.eliminadoPor}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="cliente-actions">
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => eliminarClientePermanentemente(cliente)}
                      disabled={loading}
                    >
                      💀 Eliminar Permanentemente
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Formulario de Nuevo Cliente */}
        {showClienteForm && (
          <div className="modal-overlay">
            <div className="modal-content cliente-form-modal">
              <div className="modal-header">
                <h4>Nuevo Cliente</h4>
                <button
                  className="modal-close"
                  onClick={() => setShowClienteForm(false)}
                >
                  ×
                </button>
              </div>

              <div className="modal-body">
                <form onSubmit={crearCliente} className="cliente-form">
                  {/* Información Comercial */}
                  <div className="form-section">
                    <h5>📊 Información Comercial</h5>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Tipo de Cliente:</label>
                        <select
                          value={nuevoCliente.tipoCliente}
                          onChange={(e) => setNuevoCliente({ ...nuevoCliente, tipoCliente: e.target.value })}
                          required
                        >
                          <option value="potencial">Potencial</option>
                          <option value="activo">Activo</option>
                          <option value="inactivo">Inactivo</option>
                        </select>
                      </div>

                      <div className="form-group">
                        <label>Estado de Negociación:</label>
                        <select
                          value={nuevoCliente.estadoNegociacion}
                          onChange={(e) => setNuevoCliente({ ...nuevoCliente, estadoNegociacion: e.target.value })}
                          required
                        >
                          <option value="inicial">Inicial</option>
                          <option value="contactado">Contactado</option>
                          <option value="propuesta">Propuesta Enviada</option>
                          <option value="negociacion">En Negociación</option>
                          <option value="cerrado">Cerrado</option>
                        </select>
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Prioridad Comercial:</label>
                        <select
                          value={nuevoCliente.prioridadComercial}
                          onChange={(e) => setNuevoCliente({ ...nuevoCliente, prioridadComercial: e.target.value })}
                          required
                        >
                          <option value="alta">Alta</option>
                          <option value="media">Media</option>
                          <option value="baja">Baja</option>
                        </select>
                      </div>


                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Fecha de Prospección:</label>
                        <input
                          type="date"
                          value={nuevoCliente.fechaProspeccion}
                          onChange={(e) => setNuevoCliente({ ...nuevoCliente, fechaProspeccion: e.target.value })}
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label>Vendedor Asignado:</label>
                        <input
                          type="text"
                          value={nuevoCliente.vendedorAsignado}
                          onChange={(e) => setNuevoCliente({ ...nuevoCliente, vendedorAsignado: e.target.value })}
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {/* Información Básica */}
                  <div className="form-section">
                    <h5>🏢 Información Básica</h5>

                    <div className="form-row">
                      <div className="form-group">
                        <label>CUIT:</label>
                        <input
                          type="text"
                          value={nuevoCliente.cuit}
                          onChange={(e) => setNuevoCliente({ ...nuevoCliente, cuit: e.target.value })}
                          required
                          placeholder="20-12345678-9"
                        />
                      </div>

                      <div className="form-group">
                        <label>Razón Social:</label>
                        <input
                          type="text"
                          value={nuevoCliente.razonSocial}
                          onChange={(e) => setNuevoCliente({ ...nuevoCliente, razonSocial: e.target.value })}
                          required
                        />
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Nombre Fantasía:</label>
                        <input
                          type="text"
                          value={nuevoCliente.nombreFantasia}
                          onChange={(e) => setNuevoCliente({ ...nuevoCliente, nombreFantasia: e.target.value })}
                        />
                      </div>

                      <div className="form-group">
                        <label>Email:</label>
                        <input
                          type="email"
                          value={nuevoCliente.email}
                          onChange={(e) => setNuevoCliente({ ...nuevoCliente, email: e.target.value })}
                          required
                        />
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Teléfono:</label>
                        <input
                          type="tel"
                          value={nuevoCliente.telefono}
                          onChange={(e) => setNuevoCliente({ ...nuevoCliente, telefono: e.target.value })}
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {/* Ubicación */}
                  <div className="form-section">
                    <h5>📍 Ubicación</h5>

                    <div className="form-group full-width">
                      <label>Dirección:</label>
                      <input
                        type="text"
                        value={nuevoCliente.direccion}
                        onChange={(e) => setNuevoCliente({ ...nuevoCliente, direccion: e.target.value })}
                        required
                      />
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Ciudad:</label>
                        <input
                          type="text"
                          value={nuevoCliente.ciudad}
                          onChange={(e) => setNuevoCliente({ ...nuevoCliente, ciudad: e.target.value })}
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label>Provincia:</label>
                        <input
                          type="text"
                          value={nuevoCliente.provincia}
                          onChange={(e) => setNuevoCliente({ ...nuevoCliente, provincia: e.target.value })}
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label>Código Postal:</label>
                        <input
                          type="text"
                          value={nuevoCliente.codigoPostal}
                          onChange={(e) => setNuevoCliente({ ...nuevoCliente, codigoPostal: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Latitud:</label>
                        <input
                          type="number"
                          step="any"
                          value={nuevoCliente.latitud}
                          onChange={(e) => setNuevoCliente({ ...nuevoCliente, latitud: e.target.value })}
                          placeholder="Ej: -34.6037"
                        />
                      </div>

                      <div className="form-group">
                        <label>Longitud:</label>
                        <input
                          type="number"
                          step="any"
                          value={nuevoCliente.longitud}
                          onChange={(e) => setNuevoCliente({ ...nuevoCliente, longitud: e.target.value })}
                          placeholder="Ej: -58.3816"
                        />
                      </div>

                      <div className="form-group">
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => obtenerCoordenadas(nuevoCliente.direccion, nuevoCliente.ciudad, nuevoCliente.provincia)}
                        >
                          📍 Obtener Coordenadas
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Contacto */}
                  <div className="form-section">
                    <h5>👤 Contacto</h5>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Nombre del Contacto:</label>
                        <input
                          type="text"
                          value={nuevoCliente.contactoNombre}
                          onChange={(e) => setNuevoCliente({ ...nuevoCliente, contactoNombre: e.target.value })}
                        />
                      </div>

                      <div className="form-group">
                        <label>Teléfono del Contacto:</label>
                        <input
                          type="tel"
                          value={nuevoCliente.contactoTelefono}
                          onChange={(e) => setNuevoCliente({ ...nuevoCliente, contactoTelefono: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label>Email del Contacto:</label>
                      <input
                        type="email"
                        value={nuevoCliente.contactoEmail}
                        onChange={(e) => setNuevoCliente({ ...nuevoCliente, contactoEmail: e.target.value })}
                      />
                    </div>
                  </div>

                  {/* Notas */}
                  <div className="form-section">
                    <h5>📝 Notas y Observaciones</h5>

                    <div className="form-group full-width">
                      <label>Notas Comerciales:</label>
                      <textarea
                        value={nuevoCliente.notas}
                        onChange={(e) => setNuevoCliente({ ...nuevoCliente, notas: e.target.value })}
                        rows="3"
                        placeholder="Notas sobre el proceso comercial, intereses del cliente, etc."
                      />
                    </div>

                    <div className="form-group full-width">
                      <label>Observaciones Generales:</label>
                      <textarea
                        value={nuevoCliente.observaciones}
                        onChange={(e) => setNuevoCliente({ ...nuevoCliente, observaciones: e.target.value })}
                        rows="3"
                        placeholder="Observaciones adicionales..."
                      />
                    </div>
                  </div>

                  <div className="form-actions">
                    <button type="submit" className="btn btn-success" disabled={loading}>
                      {loading ? 'Creando...' : '✅ Crear Cliente'}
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
            </div>
          </div>
        )}

        {/* Tab de Mapa de Clientes */}
        {activeTab === 'mapa' && (
          <div className="comercial-mapa-section">
            <h3>🗺️ Mapa de Clientes</h3>

            <div className="mapa-container">
              <div className="mapa-placeholder">
                <div className="mapa-info">
                  <h4>📍 Distribución Geográfica de Clientes</h4>
                  <p>Visualización de clientes por ubicación geográfica</p>

                  <div className="ubicaciones-ejemplo">
                    <div className="ubicacion-item">
                      <span className="ubicacion-marker">📍</span>
                      <div className="ubicacion-info">
                        <strong>Buenos Aires</strong>
                        <p>{clientes.filter(c => c.provincia === 'Buenos Aires').length} clientes</p>
                      </div>
                    </div>

                    <div className="ubicacion-item">
                      <span className="ubicacion-marker">📍</span>
                      <div className="ubicacion-info">
                        <strong>Córdoba</strong>
                        <p>{clientes.filter(c => c.provincia === 'Córdoba').length} clientes</p>
                      </div>
                    </div>

                    <div className="ubicacion-item">
                      <span className="ubicacion-marker">📍</span>
                      <div className="ubicacion-info">
                        <strong>Santa Fe</strong>
                        <p>{clientes.filter(c => c.provincia === 'Santa Fe').length} clientes</p>
                      </div>
                    </div>
                  </div>

                  <div className="mapa-stats">
                    <div className="stat-item">
                      <span className="stat-value">{clientes.length}</span>
                      <span className="stat-label">Total Clientes</span>
                    </div>
                    <div className="stat-item">
                      <span className="stat-value">{new Set(clientes.map(c => c.provincia)).size}</span>
                      <span className="stat-label">Provincias</span>
                    </div>
                    <div className="stat-item">
                      <span className="stat-value">{new Set(clientes.map(c => c.ciudad)).size}</span>
                      <span className="stat-label">Ciudades</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab de Estadísticas Comerciales */}
        {activeTab === 'estadisticas' && (
          <div className="comercial-estadisticas-section">
            <h3>📊 Estadísticas Comerciales</h3>

            <div className="estadisticas-grid">
              {/* Resumen General */}
              <div className="estadistica-card">
                <h4>📈 Resumen General</h4>
                <div className="estadistica-content">
                  <div className="stat-row">
                    <span>Total Clientes:</span>
                    <strong>{clientes.length}</strong>
                  </div>
                  <div className="stat-row">
                    <span>Clientes Activos:</span>
                    <strong>{clientes.filter(c => c.activo).length}</strong>
                  </div>
                  <div className="stat-row">
                    <span>Nuevos este mes:</span>
                    <strong>{clientes.filter(c => {
                      const fechaCreacion = c.fechaCreacion?.toDate ? c.fechaCreacion.toDate() : new Date(c.fechaCreacion);
                      const ahora = new Date();
                      return fechaCreacion && fechaCreacion.getMonth() === ahora.getMonth() && fechaCreacion.getFullYear() === ahora.getFullYear();
                    }).length}</strong>
                  </div>
                </div>
              </div>

              {/* Por Tipo de Cliente */}
              <div className="estadistica-card">
                <h4>🏢 Por Tipo de Cliente</h4>
                <div className="estadistica-content">
                  <div className="stat-row">
                    <span>Activos:</span>
                    <strong>{clientes.filter(c => c.tipoCliente === 'activo').length}</strong>
                  </div>
                  <div className="stat-row">
                    <span>Potenciales:</span>
                    <strong>{clientes.filter(c => c.tipoCliente === 'potencial').length}</strong>
                  </div>
                  <div className="stat-row">
                    <span>Inactivos:</span>
                    <strong>{clientes.filter(c => c.tipoCliente === 'inactivo').length}</strong>
                  </div>
                </div>
              </div>

              {/* Por Prioridad */}
              <div className="estadistica-card">
                <h4>⭐ Por Prioridad Comercial</h4>
                <div className="estadistica-content">
                  <div className="stat-row">
                    <span>Alta:</span>
                    <strong>{clientes.filter(c => c.prioridadComercial === 'alta').length}</strong>
                  </div>
                  <div className="stat-row">
                    <span>Media:</span>
                    <strong>{clientes.filter(c => c.prioridadComercial === 'media').length}</strong>
                  </div>
                  <div className="stat-row">
                    <span>Baja:</span>
                    <strong>{clientes.filter(c => c.prioridadComercial === 'baja').length}</strong>
                  </div>
                </div>
              </div>

              {/* Por Estado de Negociación */}
              <div className="estadistica-card">
                <h4>🤝 Estado de Negociación</h4>
                <div className="estadistica-content">
                  <div className="stat-row">
                    <span>Inicial:</span>
                    <strong>{clientes.filter(c => c.estadoNegociacion === 'inicial').length}</strong>
                  </div>
                  <div className="stat-row">
                    <span>Contactado:</span>
                    <strong>{clientes.filter(c => c.estadoNegociacion === 'contactado').length}</strong>
                  </div>
                  <div className="stat-row">
                    <span>En Negociación:</span>
                    <strong>{clientes.filter(c => c.estadoNegociacion === 'negociacion').length}</strong>
                  </div>
                  <div className="stat-row">
                    <span>Cerrado:</span>
                    <strong>{clientes.filter(c => c.estadoNegociacion === 'cerrado').length}</strong>
                  </div>
                </div>
              </div>

              {/* Por Ubicación */}
              <div className="estadistica-card">
                <h4>📍 Por Ubicación</h4>
                <div className="estadistica-content">
                  {Array.from(new Set(clientes.map(c => c.provincia))).filter(p => p).slice(0, 5).map(provincia => (
                    <div key={provincia} className="stat-row">
                      <span>{provincia}:</span>
                      <strong>{clientes.filter(c => c.provincia === provincia).length}</strong>
                    </div>
                  ))}
                </div>
              </div>

              {/* Actividad Reciente */}
              <div className="estadistica-card">
                <h4>🕒 Actividad Reciente</h4>
                <div className="estadistica-content">
                  <div className="stat-row">
                    <span>Creados hoy:</span>
                    <strong>{clientes.filter(c => {
                      const fechaCreacion = c.fechaCreacion?.toDate ? c.fechaCreacion.toDate() : new Date(c.fechaCreacion);
                      const hoy = new Date();
                      return fechaCreacion && fechaCreacion.toDateString() === hoy.toDateString();
                    }).length}</strong>
                  </div>
                  <div className="stat-row">
                    <span>Esta semana:</span>
                    <strong>{clientes.filter(c => {
                      const fechaCreacion = c.fechaCreacion?.toDate ? c.fechaCreacion.toDate() : new Date(c.fechaCreacion);
                      const ahora = new Date();
                      const semanaAtras = new Date(ahora.getTime() - (7 * 24 * 60 * 60 * 1000));
                      return fechaCreacion && fechaCreacion >= semanaAtras;
                    }).length}</strong>
                  </div>
                  <div className="stat-row">
                    <span>Este mes:</span>
                    <strong>{clientes.filter(c => {
                      const fechaCreacion = c.fechaCreacion?.toDate ? c.fechaCreacion.toDate() : new Date(c.fechaCreacion);
                      const ahora = new Date();
                      return fechaCreacion && fechaCreacion.getMonth() === ahora.getMonth() && fechaCreacion.getFullYear() === ahora.getFullYear();
                    }).length}</strong>
                  </div>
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
              <h4>⚙️ Configuración de Perfil Comercial</h4>
              <button
                className="modal-close"
                onClick={() => setShowPerfilModal(false)}
              >
                ❌
              </button>
            </div>

            <div className="modal-body">
              <form onSubmit={actualizarPerfil} className="perfil-form">
                <div className="form-section">
                  <h5>👤 Información Personal</h5>

                  <div className="form-group">
                    <label>Nombre Completo:</label>
                    <input
                      type="text"
                      value={perfilData.nombre}
                      onChange={(e) => setPerfilData({ ...perfilData, nombre: e.target.value })}
                      placeholder="Ej: María González"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Email Comercial:</label>
                    <input
                      type="email"
                      value={perfilData.email}
                      onChange={(e) => setPerfilData({ ...perfilData, email: e.target.value })}
                      placeholder="Ej: maria.gonzalez@gpdan.com"
                      required
                    />
                    <small style={{ color: '#666', fontSize: '0.8rem' }}>
                      Este email se usará para enviar credenciales a clientes y comunicaciones comerciales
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
                  <h5>📧 Configuración Comercial</h5>
                  <div className="info-box">
                    <p><strong>Email configurado:</strong> {perfilData.email || 'No configurado'}</p>
                    <p><strong>Uso:</strong> Envío de credenciales a clientes, reportes comerciales</p>
                    <p><strong>Funciones:</strong> Creación de clientes, gestión comercial, estadísticas</p>
                  </div>
                </div>

                <div className="modal-actions">
                  <button type="submit" className="btn btn-success" disabled={loading}>
                    {loading ? 'Guardando...' : '✅ Guardar Cambios'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowPerfilModal(false)}
                  >
                    ❌ Cancelar
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Edición de Cliente */}
      {showEditModal && clienteEditando && (
        <div className="modal-overlay">
          <div className="modal-content cliente-edit-modal">
            <div className="modal-header">
              <h4>✏️ Editar Cliente: {clienteEditando.nombreFantasia || clienteEditando.razonSocial}</h4>
              <button
                className="modal-close"
                onClick={() => { setShowEditModal(false); setClienteEditando(null); }}
              >
                ×
              </button>
            </div>

            <div className="modal-body" style={{ maxHeight: '60vh', overflowY: 'auto', padding: '1rem' }}>
              {/* Configuración de Pedidos */}
              <div className="form-section">
                <h5>📅 Configuración de Pedidos</h5>

                <div className="form-group">
                  <label>Habilitar auto-repetición de pedidos:</label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      type="checkbox"
                      checked={clienteEditando.configPedido?.autoRepeticionHabilitada !== false}
                      onChange={(e) => setClienteEditando({
                        ...clienteEditando,
                        configPedido: {
                          ...(clienteEditando.configPedido || {}),
                          autoRepeticionHabilitada: e.target.checked
                        }
                      })}
                    />
                    {clienteEditando.configPedido?.autoRepeticionHabilitada !== false ? '✅ Habilitada' : '🔒 Deshabilitada'}
                  </label>
                  <small>
                    Si el cliente la prende, cada día de llegada repite su propio pedido todas las semanas (el jueves no se mezcla con el domingo). Si modifica el pedido de un día, sigue así las semanas siguientes. No duplica si ya hay pedido para esa fecha.
                  </small>
                </div>

                <div className="form-group">
                  <label>Anticipación mínima por día (horas):</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
                    {['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'].map(dia => {
                      const anticipacionPorDia = clienteEditando.configPedido?.anticipacionPorDia || {};
                      const horasDefault = 24;
                      return (
                        <div key={dia} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <label style={{ minWidth: '80px', textTransform: 'capitalize' }}>{dia}:</label>
                          <input
                            type="number"
                            value={anticipacionPorDia[dia] || horasDefault}
                            onChange={(e) => {
                              const nuevaAnticipacion = {
                                ...(clienteEditando.configPedido?.anticipacionPorDia || {}),
                                [dia]: parseInt(e.target.value) || horasDefault
                              };
                              setClienteEditando({
                                ...clienteEditando,
                                configPedido: {
                                  ...(clienteEditando.configPedido || {}),
                                  anticipacionPorDia: nuevaAnticipacion
                                }
                              });
                            }}
                            min="12"
                            step="1"
                            style={{ width: '70px' }}
                          />
                          <span style={{ fontSize: '0.85rem' }}>hs</span>
                        </div>
                      );
                    })}
                  </div>
                  <small style={{ display: 'block', marginTop: '0.5rem' }}>Horas mínimas de anticipación para crear pedidos según el día de entrega</small>
                </div>

                <div className="form-group">
                  <label>Días permitidos para llegada de pedidos:</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'].map(dia => (
                      <label key={dia} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        <input
                          type="checkbox"
                          checked={(clienteEditando.configPedido?.diasLlegadaActivos || []).includes(dia)}
                          onChange={(e) => {
                            const activos = clienteEditando.configPedido?.diasLlegadaActivos || [];
                            const nuevosActivos = e.target.checked
                              ? [...activos, dia]
                              : activos.filter(d => d !== dia);
                            setClienteEditando({
                              ...clienteEditando,
                              configPedido: {
                                ...(clienteEditando.configPedido || {}),
                                diasLlegadaActivos: nuevosActivos
                              }
                            });
                          }}
                        />
                        {dia.charAt(0).toUpperCase() + dia.slice(1)}
                      </label>
                    ))}
                  </div>
                </div>

                <div className="form-group">
                  <label>Razas permitidas para pedir:</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {['yorkshire', 'duroc', 'landrace'].map(raza => (
                      <label key={raza} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        <input
                          type="checkbox"
                          checked={(clienteEditando.configPedido?.razasPermitidas || ['yorkshire', 'duroc', 'landrace']).includes(raza)}
                          onChange={(e) => {
                            const permitidas = clienteEditando.configPedido?.razasPermitidas || ['yorkshire', 'duroc', 'landrace'];
                            const nuevasPermitidas = e.target.checked
                              ? [...permitidas, raza]
                              : permitidas.filter(r => r !== raza);
                            setClienteEditando({
                              ...clienteEditando,
                              configPedido: {
                                ...(clienteEditando.configPedido || {}),
                                razasPermitidas: nuevasPermitidas
                              }
                            });
                          }}
                        />
                        {raza.charAt(0).toUpperCase() + raza.slice(1)}
                      </label>
                    ))}
                  </div>
                  <small>Selecciona qué razas puede pedir este cliente en sus pedidos</small>
                </div>

                {/* Configuración de Horarios Límite por Día */}
                <div className="form-group">
                  <label style={{ fontSize: '1.1rem', fontWeight: 'bold', marginBottom: '1rem', display: 'block' }}>
                    ⏰ Horarios Límite para Pedidos por Día
                  </label>
                  <small style={{ display: 'block', marginBottom: '1rem', color: '#666' }}>
                    Configura hasta qué hora el cliente puede realizar pedidos para cada día de llegada
                  </small>

                  <div style={{ display: 'grid', gap: '1rem' }}>
                    {['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'].map(dia => {
                      const limites = clienteEditando.configPedido?.limites || {};
                      const limiteActual = limites[dia] || { hasta: '23:00', cortes: [] };

                      return (
                        <div key={dia} style={{
                          border: '1px solid #ddd',
                          borderRadius: '8px',
                          padding: '1rem',
                          backgroundColor: '#f9f9f9'
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
                            <label style={{
                              minWidth: '100px',
                              textTransform: 'capitalize',
                              fontWeight: 'bold',
                              fontSize: '1rem'
                            }}>
                              {dia}:
                            </label>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <span style={{ fontSize: '0.9rem' }}>Hasta las</span>
                              <input
                                type="time"
                                value={limiteActual.hasta || '23:00'}
                                onChange={(e) => {
                                  const nuevosLimites = {
                                    ...(clienteEditando.configPedido?.limites || {}),
                                    [dia]: {
                                      ...limiteActual,
                                      hasta: e.target.value
                                    }
                                  };
                                  setClienteEditando({
                                    ...clienteEditando,
                                    configPedido: {
                                      ...(clienteEditando.configPedido || {}),
                                      limites: nuevosLimites
                                    }
                                  });
                                }}
                                style={{
                                  padding: '0.5rem',
                                  border: '1px solid #ccc',
                                  borderRadius: '4px',
                                  fontSize: '1rem'
                                }}
                              />
                              <span style={{ fontSize: '0.9rem' }}>hs</span>
                            </div>
                          </div>

                          {/* Cortes específicos por día de llegada */}
                          <div style={{ marginTop: '0.5rem', paddingLeft: '110px' }}>
                            <small style={{ color: '#666', display: 'block', marginBottom: '0.5rem' }}>
                              Horarios específicos según día de llegada:
                            </small>
                            {(limiteActual.cortes || []).map((corte, idx) => (
                              <div key={idx} style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                marginBottom: '0.3rem',
                                fontSize: '0.9rem'
                              }}>
                                <span>Para llegada el</span>
                                <select
                                  value={corte.llegada}
                                  onChange={(e) => {
                                    const nuevosCortes = [...(limiteActual.cortes || [])];
                                    nuevosCortes[idx] = { ...corte, llegada: e.target.value };
                                    const nuevosLimites = {
                                      ...(clienteEditando.configPedido?.limites || {}),
                                      [dia]: {
                                        ...limiteActual,
                                        cortes: nuevosCortes
                                      }
                                    };
                                    setClienteEditando({
                                      ...clienteEditando,
                                      configPedido: {
                                        ...(clienteEditando.configPedido || {}),
                                        limites: nuevosLimites
                                      }
                                    });
                                  }}
                                  style={{ padding: '0.3rem', borderRadius: '4px' }}
                                >
                                  {['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'].map(d => (
                                    <option key={d} value={d}>{d.charAt(0).toUpperCase() + d.slice(1)}</option>
                                  ))}
                                </select>
                                <span>hasta las</span>
                                <input
                                  type="time"
                                  value={corte.hasta}
                                  onChange={(e) => {
                                    const nuevosCortes = [...(limiteActual.cortes || [])];
                                    nuevosCortes[idx] = { ...corte, hasta: e.target.value };
                                    const nuevosLimites = {
                                      ...(clienteEditando.configPedido?.limites || {}),
                                      [dia]: {
                                        ...limiteActual,
                                        cortes: nuevosCortes
                                      }
                                    };
                                    setClienteEditando({
                                      ...clienteEditando,
                                      configPedido: {
                                        ...(clienteEditando.configPedido || {}),
                                        limites: nuevosLimites
                                      }
                                    });
                                  }}
                                  style={{ padding: '0.3rem', borderRadius: '4px' }}
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nuevosCortes = (limiteActual.cortes || []).filter((_, i) => i !== idx);
                                    const nuevosLimites = {
                                      ...(clienteEditando.configPedido?.limites || {}),
                                      [dia]: {
                                        ...limiteActual,
                                        cortes: nuevosCortes
                                      }
                                    };
                                    setClienteEditando({
                                      ...clienteEditando,
                                      configPedido: {
                                        ...(clienteEditando.configPedido || {}),
                                        limites: nuevosLimites
                                      }
                                    });
                                  }}
                                  style={{
                                    padding: '0.2rem 0.5rem',
                                    backgroundColor: '#dc3545',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '4px',
                                    cursor: 'pointer',
                                    fontSize: '0.8rem'
                                  }}
                                >
                                  ❌
                                </button>
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() => {
                                const nuevosCortes = [
                                  ...(limiteActual.cortes || []),
                                  { llegada: 'martes', hasta: '12:00' }
                                ];
                                const nuevosLimites = {
                                  ...(clienteEditando.configPedido?.limites || {}),
                                  [dia]: {
                                    ...limiteActual,
                                    cortes: nuevosCortes
                                  }
                                };
                                setClienteEditando({
                                  ...clienteEditando,
                                  configPedido: {
                                    ...(clienteEditando.configPedido || {}),
                                    limites: nuevosLimites
                                  }
                                });
                              }}
                              style={{
                                padding: '0.3rem 0.6rem',
                                backgroundColor: '#28a745',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '0.8rem',
                                marginTop: '0.3rem'
                              }}
                            >
                              ➕ Agregar horario específico
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div style={{
                    marginTop: '1rem',
                    padding: '1rem',
                    backgroundColor: '#e7f3ff',
                    borderRadius: '4px',
                    border: '1px solid #b3d9ff'
                  }}>
                    <strong>💡 Ejemplo de uso:</strong>
                    <p style={{ margin: '0.5rem 0', fontSize: '0.9rem' }}>
                      Si configuras "Lunes hasta las 23:00" con un corte específico "Para llegada el martes hasta las 12:00",
                      significa que:
                    </p>
                    <ul style={{ margin: '0.5rem 0', paddingLeft: '1.5rem', fontSize: '0.9rem' }}>
                      <li>El cliente puede pedir los lunes hasta las 23:00 hs en general</li>
                      <li>Pero si quiere que llegue el martes, solo puede pedir hasta las 12:00 hs del lunes</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Información Básica */}
              <div className="form-section">
                <h5>🏢 Información Básica</h5>

                <div className="form-group">
                  <label>Razón Social:</label>
                  <input
                    type="text"
                    value={clienteEditando.razonSocial || ''}
                    onChange={(e) => setClienteEditando({ ...clienteEditando, razonSocial: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Email:</label>
                  <input
                    type="email"
                    value={clienteEditando.email || ''}
                    onChange={(e) => setClienteEditando({ ...clienteEditando, email: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Teléfono:</label>
                  <input
                    type="tel"
                    value={clienteEditando.telefono || ''}
                    onChange={(e) => setClienteEditando({ ...clienteEditando, telefono: e.target.value })}
                  />
                </div>
              </div>

              {/* Credenciales */}
              {clienteEditando.credencialesGeneradas && (
                <div className="form-section" style={{ backgroundColor: '#f0f8ff', padding: '1rem', borderRadius: '4px' }}>
                  <h5>🔐 Credenciales de Acceso</h5>
                  <p><strong>Usuario:</strong> {clienteEditando.credencialesGeneradas.usuario || clienteEditando.username}</p>
                  <p><strong>Contraseña:</strong> {clienteEditando.credencialesGeneradas.password || 'GPDAN2025'}</p>
                  <small style={{ color: '#666' }}>Estas credenciales permiten al cliente acceder al sistema</small>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-success"
                onClick={guardarEdicionCliente}
                disabled={loading}
              >
                {loading ? 'Guardando...' : '✅ Guardar Cambios'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => { setShowEditModal(false); setClienteEditando(null); }}
              >
                ❌ Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

        <ManualUsuario rol="comercial" pantalla={activeTab || 'clientes'} />
    </>
  );
};

export default ComercialDashboard;