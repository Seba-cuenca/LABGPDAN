const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// Base de datos en memoria para demo
let users = [
  {
    _id: '1',
    username: 'laboratorio',
    password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // lab123
    role: 'laboratorio',
    empresa: 'GPDAN Argentina',
    email: 'lab@gpdan.com'
  },
  {
    _id: '2',
    username: 'admin',
    password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // admin123
    role: 'admin',
    empresa: 'GPDAN Argentina',
    email: 'admin@gpdan.com'
  },
  {
    _id: '3',
    username: 'cliente1',
    password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // cliente123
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
    createdAt: new Date('2020-03-15'),
    updatedAt: new Date('2025-01-27')
  }
];

let pedidos = [
  {
    _id: '1',
    numeroPedido: 'GP1706123456789',
    cliente: '3',
    raza: 'yorkshire',
    fechaPedido: new Date('2025-01-27'),
    fechaLlegadaDeseada: new Date('2025-01-30'),
    cantidad: 15,
    tipoDosis: 'postcervical',
    observaciones: 'Pedido urgente para inseminación programada',
    animalId: 'AR001234',
    animalNombre: 'Campeón',
    animalRaza: 'Yorkshire Puro',
    animalEdad: '24',
    animalPeso: '180',
    propietario: 'Juan Carlos Martínez',
    estado: 'pendiente',
    prioridad: 'alta',
    tiempoPedido: new Date('2025-01-27T10:30:00'),
    createdAt: new Date('2025-01-27T10:30:00'),
    updatedAt: new Date('2025-01-27T10:30:00')
  },
  {
    _id: '2',
    numeroPedido: 'GP1706123456790',
    cliente: '3',
    raza: 'duroc',
    fechaPedido: new Date('2025-01-26'),
    fechaLlegadaDeseada: new Date('2025-01-29'),
    cantidad: 10,
    tipoDosis: 'tradicional',
    observaciones: '',
    animalId: 'AR001235',
    animalNombre: 'Emperador',
    animalRaza: 'Duroc Puro',
    animalEdad: '30',
    animalPeso: '200',
    propietario: 'María González',
    estado: 'en_proceso',
    prioridad: 'urgente',
    tiempoPedido: new Date('2025-01-26T14:15:00'),
    tiempoSalidaLab: new Date('2025-01-27T09:00:00'),
    createdAt: new Date('2025-01-26T14:15:00'),
    updatedAt: new Date('2025-01-27T09:00:00')
  },
  {
    _id: '3',
    numeroPedido: 'GP1706123456791',
    cliente: '3',
    raza: 'landrace',
    fechaPedido: new Date('2025-01-25'),
    fechaLlegadaDeseada: new Date('2025-01-28'),
    cantidad: 20,
    tipoDosis: 'postcervical',
    observaciones: 'Cliente preferencial',
    animalId: 'AR001236',
    animalNombre: 'Titán',
    animalRaza: 'Landrace Puro',
    animalEdad: '18',
    animalPeso: '160',
    propietario: 'Carlos Rodríguez',
    estado: 'entregado',
    prioridad: 'normal',
    tiempoPedido: new Date('2025-01-25T11:00:00'),
    tiempoSalidaLab: new Date('2025-01-26T08:30:00'),
    fechaEntrega: new Date('2025-01-27T16:00:00'),
    createdAt: new Date('2025-01-25T11:00:00'),
    updatedAt: new Date('2025-01-27T16:00:00')
  },
  {
    _id: '4',
    numeroPedido: 'GP1706123456792',
    cliente: '3',
    raza: 'hybrid',
    fechaPedido: new Date('2025-01-24'),
    fechaLlegadaDeseada: new Date('2025-01-27'),
    cantidad: 8,
    tipoDosis: 'tradicional',
    observaciones: '',
    animalId: 'AR001237',
    animalNombre: 'Supremo',
    animalRaza: 'Híbrido F1',
    animalEdad: '22',
    animalPeso: '175',
    propietario: 'Ana López',
    estado: 'recibido',
    tiempoPedido: new Date('2025-01-24T09:15:00'),
    tiempoSalidaLab: new Date('2025-01-25T10:00:00'),
    fechaEntrega: new Date('2025-01-26T14:30:00'),
    fechaRecepcion: new Date('2025-01-26T15:00:00'),
    createdAt: new Date('2025-01-24T09:15:00'),
    updatedAt: new Date('2025-01-26T15:00:00')
  },
  {
    _id: '5',
    numeroPedido: 'GP1706123456793',
    cliente: '3',
    raza: 'yorkshire',
    fechaPedido: new Date('2025-01-20'),
    fechaLlegadaDeseada: new Date('2025-01-23'),
    cantidad: 12,
    tipoDosis: 'postcervical',
    observaciones: 'Pedido para reproducción especial',
    animalId: 'AR001238',
    animalNombre: 'Magnífico',
    animalRaza: 'Yorkshire Elite',
    animalEdad: '26',
    animalPeso: '190',
    propietario: 'Roberto Silva',
    estado: 'entregado',
    tiempoPedido: new Date('2025-01-20T13:45:00'),
    tiempoSalidaLab: new Date('2025-01-21T09:30:00'),
    fechaEntrega: new Date('2025-01-22T11:15:00'),
    createdAt: new Date('2025-01-20T13:45:00'),
    updatedAt: new Date('2025-01-22T11:15:00')
  }
];

let nextPedidoId = 6;

// Middleware de autenticación
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.sendStatus(401);
  }

  jwt.verify(token, 'gpdan-secret-key-2024-laboratorio', (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// Health check endpoint
app.get('/api/health-check', (req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.head('/api/health-check', (req, res) => {
    res.status(200).end();
});

// Rutas de autenticación
app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = users.find(u => u.username === username);

    if (!user) {
      return res.status(401).json({ message: 'Usuario no encontrado' });
    }

    // Para demo, aceptamos las contraseñas simples
    const validPasswords = {
      'laboratorio': 'lab123',
      'admin': 'admin123',
      'cliente1': 'cliente123'
    };

    if (password !== validPasswords[username]) {
      return res.status(401).json({ message: 'Contraseña incorrecta' });
    }

    const token = jwt.sign(
      { userId: user._id, username: user.username, role: user.role },
      'gpdan-secret-key-2024-laboratorio',
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user._id,
        username: user.username,
        role: user.role,
        empresa: user.empresa
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error del servidor' });
  }
});

// Rutas de pedidos
app.get('/api/pedidos', authenticateToken, (req, res) => {
  try {
    let filteredPedidos = pedidos;

    if (req.user.role === 'cliente') {
      filteredPedidos = pedidos.filter(p => p.cliente === req.user.userId);
    }

    // Agregar información del cliente
    const pedidosConCliente = filteredPedidos.map(pedido => ({
      ...pedido,
      cliente: req.user.role === 'cliente' ?
        { _id: req.user.userId, username: req.user.username, empresa: users.find(u => u._id === req.user.userId)?.empresa } :
        { _id: pedido.cliente, username: users.find(u => u._id === pedido.cliente)?.username, empresa: users.find(u => u._id === pedido.cliente)?.empresa }
    }));

    res.json(pedidosConCliente);
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener pedidos' });
  }
});

app.post('/api/pedidos', authenticateToken, (req, res) => {
  try {
    const numeroPedido = 'GP' + Date.now();
    const nuevoPedido = {
      _id: (++nextPedidoId).toString(),
      ...req.body,
      numeroPedido,
      cliente: req.user.userId,
      fechaPedido: new Date(),
      estado: 'pendiente',
      tiempoPedido: new Date(),
      createdAt: new Date(),
      updatedAt: new Date()
    };

    pedidos.push(nuevoPedido);

    // Agregar info del cliente
    const cliente = users.find(u => u._id === req.user.userId);
    nuevoPedido.cliente = {
      _id: cliente._id,
      username: cliente.username,
      empresa: cliente.empresa
    };

    res.status(201).json(nuevoPedido);
  } catch (error) {
    res.status(500).json({ message: 'Error al crear pedido' });
  }
});

app.put('/api/pedidos/:id', authenticateToken, (req, res) => {
  try {
    const pedidoIndex = pedidos.findIndex(p => p._id === req.params.id);

    if (pedidoIndex === -1) {
      return res.status(404).json({ message: 'Pedido no encontrado' });
    }

    pedidos[pedidoIndex] = {
      ...pedidos[pedidoIndex],
      ...req.body,
      updatedAt: new Date()
    };

    // Agregar info del cliente
    const cliente = users.find(u => u._id === pedidos[pedidoIndex].cliente);
    const pedidoActualizado = {
      ...pedidos[pedidoIndex],
      cliente: {
        _id: cliente._id,
        username: cliente.username,
        empresa: cliente.empresa
      }
    };

    res.json(pedidoActualizado);
  } catch (error) {
    res.status(500).json({ message: 'Error al actualizar pedido' });
  }
});

// Ruta para confirmar recepción del cliente
app.put('/api/pedidos/:id/confirmar-recepcion', authenticateToken, (req, res) => {
  try {
    const pedidoId = req.params.id;
    const pedidoIndex = pedidos.findIndex(p => p._id === pedidoId);

    if (pedidoIndex === -1) {
      return res.status(404).json({ message: 'Pedido no encontrado' });
    }

    // Solo el cliente puede confirmar recepción de sus propios pedidos
    if (req.user.role !== 'cliente' || pedidos[pedidoIndex].cliente !== req.user.userId) {
      return res.status(403).json({ message: 'No autorizado' });
    }

    // Solo se puede confirmar si está entregado
    if (pedidos[pedidoIndex].estado !== 'entregado') {
      return res.status(400).json({ message: 'El pedido debe estar entregado para confirmar recepción' });
    }

    pedidos[pedidoIndex].estado = 'recibido';
    pedidos[pedidoIndex].fechaRecepcion = new Date();
    pedidos[pedidoIndex].updatedAt = new Date();

    // Agregar info del cliente
    const cliente = users.find(u => u._id === pedidos[pedidoIndex].cliente);
    const pedidoActualizado = {
      ...pedidos[pedidoIndex],
      cliente: {
        _id: cliente._id,
        username: cliente.username,
        empresa: cliente.empresa
      }
    };

    res.json(pedidoActualizado);
  } catch (error) {
    res.status(500).json({ message: 'Error al confirmar recepción' });
  }
});

// Ruta para obtener datos de análisis con filtros
app.get('/api/analisis', authenticateToken, (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Solo administradores pueden acceder a análisis' });
    }

    const { fechaInicio, fechaFin, cliente, raza, estado } = req.query;

    let pedidosFiltrados = [...pedidos];

    // Aplicar filtros
    if (fechaInicio) {
      pedidosFiltrados = pedidosFiltrados.filter(p => new Date(p.fechaPedido) >= new Date(fechaInicio));
    }
    if (fechaFin) {
      pedidosFiltrados = pedidosFiltrados.filter(p => new Date(p.fechaPedido) <= new Date(fechaFin));
    }
    if (cliente) {
      pedidosFiltrados = pedidosFiltrados.filter(p => p.cliente === cliente);
    }
    if (raza) {
      pedidosFiltrados = pedidosFiltrados.filter(p => p.raza === raza);
    }
    if (estado) {
      pedidosFiltrados = pedidosFiltrados.filter(p => p.estado === estado);
    }

    // Datos para gráficos cruzados
    const datosCruzados = pedidosFiltrados.map(p => {
      const cliente = users.find(u => u._id === p.cliente);
      return {
        id: p._id,
        numeroPedido: p.numeroPedido,
        fecha: p.fechaPedido,
        cliente: cliente ? cliente.username : 'Desconocido',
        clienteEmpresa: cliente ? cliente.empresa : 'Desconocido',
        raza: p.raza,
        cantidad: parseInt(p.cantidad),
        tipoDosis: p.tipoDosis,
        estado: p.estado,
        tiempoProceso: p.fechaEntrega ?
          Math.round((new Date(p.fechaEntrega) - new Date(p.fechaPedido)) / (1000 * 60 * 60 * 24)) : null
      };
    });

    res.json({
      datos: datosCruzados,
      filtros: {
        clientes: users.filter(u => u.role === 'cliente').map(u => ({
          id: u._id,
          username: u.username,
          empresa: u.empresa
        })),
        razas: ['yorkshire', 'duroc', 'landrace', 'hybrid'],
        estados: ['pendiente', 'en_proceso', 'listo', 'enviado', 'entregado', 'recibido']
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener datos de análisis' });
  }
});

// Rutas para gestión de clientes (solo admin)
app.get('/api/clientes', authenticateToken, (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Solo administradores pueden gestionar clientes' });
    }

    const clientesData = users.filter(u => u.role === 'cliente').map(cliente => ({
      _id: cliente._id,
      username: cliente.username,
      cuit: cliente.cuit || 'No especificado',
      razonSocial: cliente.razonSocial || cliente.empresa,
      nombreFantasia: cliente.nombreFantasia || '',
      email: cliente.email,
      telefono: cliente.telefono || '',
      direccion: cliente.direccion || '',
      ciudad: cliente.ciudad || '',
      provincia: cliente.provincia || '',
      codigoPostal: cliente.codigoPostal || '',
      contactoNombre: cliente.contactoNombre || '',
      contactoTelefono: cliente.contactoTelefono || '',
      contactoEmail: cliente.contactoEmail || '',
      observaciones: cliente.observaciones || '',
      activo: cliente.activo !== false,
      fechaCreacion: cliente.createdAt || new Date(),
      ultimoAcceso: cliente.lastLogin || null
    }));

    res.json(clientesData);
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener clientes' });
  }
});

app.post('/api/clientes', authenticateToken, (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Solo administradores pueden crear clientes' });
    }

    const {
      cuit, razonSocial, nombreFantasia, email, telefono, direccion,
      ciudad, provincia, codigoPostal, contactoNombre, contactoTelefono,
      contactoEmail, observaciones
    } = req.body;

    // Validaciones básicas
    if (!cuit || !razonSocial || !email) {
      return res.status(400).json({ message: 'CUIT, Razón Social y Email son obligatorios' });
    }

    // Verificar si ya existe un cliente con ese CUIT o email
    const clienteExistente = users.find(u => 
      (u.cuit && u.cuit === cuit) || (u.email === email)
    );
    
    if (clienteExistente) {
      return res.status(400).json({ message: 'Ya existe un cliente con ese CUIT o email' });
    }

    // Generar username único basado en el CUIT
    const username = `cliente_${cuit.replace(/[-]/g, '')}`;
    
    // Generar contraseña temporal más segura
    const passwordTemp = Math.random().toString(36).slice(-8) + Math.floor(Math.random() * 100);
    
    const nuevoCliente = {
      _id: String(users.length + 1),
      username,
      password: passwordTemp, // En producción, esto debería estar hasheado
      role: 'cliente',
      cuit,
      razonSocial,
      nombreFantasia,
      empresa: nombreFantasia || razonSocial,
      email,
      telefono,
      direccion,
      ciudad,
      provincia,
      codigoPostal,
      contactoNombre,
      contactoTelefono,
      contactoEmail,
      observaciones,
      activo: true,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    users.push(nuevoCliente);

    // Simular envío de email (en producción, aquí iría el servicio de email real)
    console.log(`📧 EMAIL ENVIADO A: ${email}`);
    console.log(`Asunto: Bienvenido a GPDAN - Credenciales de Acceso`);
    console.log(`Usuario: ${username}`);
    console.log(`Contraseña: ${passwordTemp}`);
    console.log(`---`);

    res.json({ 
      message: 'Cliente creado exitosamente',
      cliente: {
        _id: nuevoCliente._id,
        username: nuevoCliente.username,
        email: nuevoCliente.email,
        razonSocial: nuevoCliente.razonSocial
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error al crear cliente' });
  }
});

app.put('/api/clientes/:id/toggle', authenticateToken, (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Solo administradores pueden modificar clientes' });
    }

    const clienteId = req.params.id;
    const { activo } = req.body;
    
    const clienteIndex = users.findIndex(u => u._id === clienteId && u.role === 'cliente');
    
    if (clienteIndex === -1) {
      return res.status(404).json({ message: 'Cliente no encontrado' });
    }

    users[clienteIndex].activo = activo;
    users[clienteIndex].updatedAt = new Date();

    res.json({ message: `Cliente ${activo ? 'activado' : 'desactivado'} exitosamente` });
  } catch (error) {
    res.status(500).json({ message: 'Error al actualizar cliente' });
  }
});

// Ruta para obtener reportes y métricas (solo admin)
app.get('/api/reportes', authenticateToken, (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Solo administradores pueden acceder a reportes' });
    }

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Métricas generales
    const totalPedidos = pedidos.length;
    const pedidosEsteMes = pedidos.filter(p => new Date(p.fechaPedido) >= startOfMonth).length;

    // Distribución por estado
    const estadisticasEstado = {
      pendiente: pedidos.filter(p => p.estado === 'pendiente').length,
      en_proceso: pedidos.filter(p => p.estado === 'en_proceso').length,
      entregado: pedidos.filter(p => p.estado === 'entregado').length,
      recibido: pedidos.filter(p => p.estado === 'recibido').length
    };

    // Distribución por raza
    const estadisticasRaza = {};
    pedidos.forEach(p => {
      estadisticasRaza[p.raza] = (estadisticasRaza[p.raza] || 0) + 1;
    });

    // Distribución por tipo de dosis
    const estadisticasTipoDosis = {};
    pedidos.forEach(p => {
      estadisticasTipoDosis[p.tipoDosis] = (estadisticasTipoDosis[p.tipoDosis] || 0) + 1;
    });

    // Estadísticas por cliente
    const estadisticasCliente = {};
    pedidos.forEach(p => {
      const cliente = users.find(u => u._id === p.cliente);
      const clienteKey = cliente ? cliente.username : 'Desconocido';
      const clienteNombre = cliente ? cliente.empresa || cliente.username : 'Desconocido';

      if (!estadisticasCliente[clienteKey]) {
        estadisticasCliente[clienteKey] = {
          nombre: clienteNombre,
          totalPedidos: 0,
          totalDosis: 0,
          pedidosPendientes: 0,
          pedidosCompletados: 0
        };
      }

      estadisticasCliente[clienteKey].totalPedidos++;
      estadisticasCliente[clienteKey].totalDosis += parseInt(p.cantidad);

      if (p.estado === 'pendiente' || p.estado === 'en_proceso') {
        estadisticasCliente[clienteKey].pedidosPendientes++;
      } else if (p.estado === 'entregado' || p.estado === 'recibido') {
        estadisticasCliente[clienteKey].pedidosCompletados++;
      }
    });

    // Tiempos promedio de procesamiento
    const pedidosCompletados = pedidos.filter(p => p.fechaEntrega);
    const tiempoPromedioEntrega = pedidosCompletados.length > 0
      ? pedidosCompletados.reduce((acc, p) => {
        const tiempoProceso = new Date(p.fechaEntrega) - new Date(p.fechaPedido);
        return acc + tiempoProceso;
      }, 0) / pedidosCompletados.length / (1000 * 60 * 60 * 24) // en días
      : 0;

    // Cantidad total de dosis
    const totalDosis = pedidos.reduce((acc, p) => acc + parseInt(p.cantidad), 0);

    // Pedidos por mes (últimos 6 meses)
    const pedidosPorMes = {};
    const mesesLabels = [];
    for (let i = 5; i >= 0; i--) {
      const fecha = new Date();
      fecha.setMonth(fecha.getMonth() - i);
      const mesKey = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`;
      const mesLabel = fecha.toLocaleDateString('es-AR', { month: 'short', year: 'numeric' });
      mesesLabels.push(mesLabel);
      pedidosPorMes[mesKey] = 0;
    }

    pedidos.forEach(p => {
      const fecha = new Date(p.fechaPedido);
      const mesKey = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`;
      if (pedidosPorMes.hasOwnProperty(mesKey)) {
        pedidosPorMes[mesKey]++;
      }
    });

    res.json({
      resumen: {
        totalPedidos,
        pedidosEsteMes,
        totalDosis,
        tiempoPromedioEntrega: Math.round(tiempoPromedioEntrega * 10) / 10
      },
      estadisticasEstado,
      estadisticasRaza,
      estadisticasTipoDosis,
      estadisticasCliente,
      pedidosPorMes: {
        labels: mesesLabels,
        data: Object.values(pedidosPorMes)
      },
      pedidosRecientes: pedidos.slice(-10).reverse()
    });
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener reportes' });
  }
});

// Ruta para enviar emails
app.post('/api/enviar-email', authenticateToken, (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'laboratorio') {
      return res.status(403).json({ message: 'No autorizado para enviar emails' });
    }

    const { clienteId, pedidoId, asunto, mensaje } = req.body;
    
    const cliente = users.find(u => u._id === clienteId);
    if (!cliente) {
      return res.status(404).json({ message: 'Cliente no encontrado' });
    }

    // Simular envío de email (en producción, usar servicio real como SendGrid, etc.)
    console.log(`📧 EMAIL ENVIADO`);
    console.log(`Para: ${cliente.email} (${cliente.empresa || cliente.username})`);
    console.log(`Asunto: ${asunto}`);
    console.log(`Mensaje: ${mensaje}`);
    console.log(`Fecha: ${new Date().toLocaleString('es-AR')}`);
    console.log(`---`);

    res.json({ message: 'Email enviado exitosamente' });
  } catch (error) {
    res.status(500).json({ message: 'Error al enviar email' });
  }
});

// Ruta para modificar pedido con notificación automática
app.put('/api/pedidos/:id/modificar', authenticateToken, (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'laboratorio') {
      return res.status(403).json({ message: 'No autorizado para modificar pedidos' });
    }

    const pedidoId = req.params.id;
    const { fechaLlegadaDeseada, cantidad, estado, observaciones, prioridad, motivoCambio, notificarCliente } = req.body;
    
    const pedidoIndex = pedidos.findIndex(p => p._id === pedidoId);
    if (pedidoIndex === -1) {
      return res.status(404).json({ message: 'Pedido no encontrado' });
    }

    const pedidoAnterior = { ...pedidos[pedidoIndex] };
    const cliente = users.find(u => u._id === pedidos[pedidoIndex].cliente);

    // Actualizar pedido
    if (fechaLlegadaDeseada) pedidos[pedidoIndex].fechaLlegadaDeseada = new Date(fechaLlegadaDeseada);
    if (cantidad) pedidos[pedidoIndex].cantidad = parseInt(cantidad);
    if (estado) pedidos[pedidoIndex].estado = estado;
    if (observaciones !== undefined) pedidos[pedidoIndex].observaciones = observaciones;
    if (prioridad) pedidos[pedidoIndex].prioridad = prioridad;
    
    pedidos[pedidoIndex].updatedAt = new Date();
    pedidos[pedidoIndex].ultimaModificacion = {
      fecha: new Date(),
      motivo: motivoCambio,
      modificadoPor: req.user.username
    };

    // Enviar notificación automática por email si se solicita
    if (notificarCliente && cliente) {
      const cambios = [];
      
      if (fechaLlegadaDeseada && new Date(fechaLlegadaDeseada).getTime() !== new Date(pedidoAnterior.fechaLlegadaDeseada).getTime()) {
        cambios.push(`Fecha de llegada: ${new Date(pedidoAnterior.fechaLlegadaDeseada).toLocaleDateString('es-AR')} → ${new Date(fechaLlegadaDeseada).toLocaleDateString('es-AR')}`);
      }
      if (cantidad && cantidad != pedidoAnterior.cantidad) {
        cambios.push(`Cantidad: ${pedidoAnterior.cantidad} → ${cantidad} dosis`);
      }
      if (estado && estado !== pedidoAnterior.estado) {
        cambios.push(`Estado: ${pedidoAnterior.estado} → ${estado}`);
      }
      if (prioridad && prioridad !== pedidoAnterior.prioridad) {
        cambios.push(`Prioridad: ${pedidoAnterior.prioridad || 'normal'} → ${prioridad}`);
      }

      const emailContent = `
Estimado/a ${cliente.empresa || cliente.username},

Le informamos que su pedido ${pedidos[pedidoIndex].numeroPedido} ha sido modificado:

CAMBIOS REALIZADOS:
${cambios.map(cambio => `• ${cambio}`).join('\n')}

MOTIVO: ${motivoCambio}

DATOS ACTUALIZADOS DEL PEDIDO:
• Número: ${pedidos[pedidoIndex].numeroPedido}
• Raza: ${pedidos[pedidoIndex].raza}
• Cantidad: ${pedidos[pedidoIndex].cantidad} dosis
• Tipo: ${pedidos[pedidoIndex].tipoDosis}
• Fecha de llegada: ${new Date(pedidos[pedidoIndex].fechaLlegadaDeseada).toLocaleDateString('es-AR')}
• Estado: ${pedidos[pedidoIndex].estado}
• Prioridad: ${pedidos[pedidoIndex].prioridad || 'normal'}

Si tiene alguna consulta, no dude en contactarnos.

Saludos cordiales,
Equipo GPDAN Argentina
      `;

      console.log(`📧 NOTIFICACIÓN AUTOMÁTICA ENVIADA`);
      console.log(`Para: ${cliente.email} (${cliente.empresa || cliente.username})`);
      console.log(`Asunto: Modificación de Pedido ${pedidos[pedidoIndex].numeroPedido}`);
      console.log(`Cambios: ${cambios.join(', ')}`);
      console.log(`Motivo: ${motivoCambio}`);
      console.log(`---`);
    }

    res.json({ 
      message: 'Pedido modificado exitosamente',
      pedido: pedidos[pedidoIndex]
    });
  } catch (error) {
    res.status(500).json({ message: 'Error al modificar pedido' });
  }
});

// Ruta para anular pedido con notificación
app.put('/api/pedidos/:id/anular', authenticateToken, (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'laboratorio') {
      return res.status(403).json({ message: 'No autorizado para anular pedidos' });
    }

    const pedidoId = req.params.id;
    const { motivo, notificarCliente } = req.body;
    
    const pedidoIndex = pedidos.findIndex(p => p._id === pedidoId);
    if (pedidoIndex === -1) {
      return res.status(404).json({ message: 'Pedido no encontrado' });
    }

    const cliente = users.find(u => u._id === pedidos[pedidoIndex].cliente);

    // Anular pedido
    pedidos[pedidoIndex].estado = 'anulado';
    pedidos[pedidoIndex].fechaAnulacion = new Date();
    pedidos[pedidoIndex].motivoAnulacion = motivo;
    pedidos[pedidoIndex].anuladoPor = req.user.username;
    pedidos[pedidoIndex].updatedAt = new Date();

    // Enviar notificación automática
    if (notificarCliente && cliente) {
      const emailContent = `
Estimado/a ${cliente.empresa || cliente.username},

Lamentamos informarle que su pedido ${pedidos[pedidoIndex].numeroPedido} ha sido ANULADO.

DATOS DEL PEDIDO ANULADO:
• Número: ${pedidos[pedidoIndex].numeroPedido}
• Raza: ${pedidos[pedidoIndex].raza}
• Cantidad: ${pedidos[pedidoIndex].cantidad} dosis
• Fecha original: ${new Date(pedidos[pedidoIndex].fechaLlegadaDeseada).toLocaleDateString('es-AR')}

MOTIVO DE ANULACIÓN: ${motivo}

Nos disculpamos por las molestias ocasionadas. Si desea realizar un nuevo pedido o tiene alguna consulta, no dude en contactarnos.

Saludos cordiales,
Equipo GPDAN Argentina
      `;

      console.log(`📧 NOTIFICACIÓN DE ANULACIÓN ENVIADA`);
      console.log(`Para: ${cliente.email} (${cliente.empresa || cliente.username})`);
      console.log(`Asunto: ANULACIÓN de Pedido ${pedidos[pedidoIndex].numeroPedido}`);
      console.log(`Motivo: ${motivo}`);
      console.log(`---`);
    }

    res.json({ 
      message: 'Pedido anulado exitosamente',
      pedido: pedidos[pedidoIndex]
    });
  } catch (error) {
    res.status(500).json({ message: 'Error al anular pedido' });
  }
});

// Ruta para cambiar prioridad con notificación
app.put('/api/pedidos/:id/prioridad', authenticateToken, (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'laboratorio') {
      return res.status(403).json({ message: 'No autorizado para cambiar prioridad' });
    }

    const pedidoId = req.params.id;
    const { prioridad, notificarCliente } = req.body;
    
    const pedidoIndex = pedidos.findIndex(p => p._id === pedidoId);
    if (pedidoIndex === -1) {
      return res.status(404).json({ message: 'Pedido no encontrado' });
    }

    const prioridadAnterior = pedidos[pedidoIndex].prioridad || 'normal';
    const cliente = users.find(u => u._id === pedidos[pedidoIndex].cliente);

    // Actualizar prioridad
    pedidos[pedidoIndex].prioridad = prioridad;
    pedidos[pedidoIndex].updatedAt = new Date();

    // Enviar notificación si la prioridad cambió significativamente
    if (notificarCliente && cliente && prioridad !== prioridadAnterior) {
      const prioridadTexto = {
        'baja': 'Baja 🔵',
        'normal': 'Normal ⚪',
        'alta': 'Alta 🟡',
        'urgente': 'Urgente 🔴'
      };

      const emailContent = `
Estimado/a ${cliente.empresa || cliente.username},

Le informamos que la prioridad de su pedido ${pedidos[pedidoIndex].numeroPedido} ha sido modificada:

CAMBIO DE PRIORIDAD:
• Anterior: ${prioridadTexto[prioridadAnterior]}
• Nueva: ${prioridadTexto[prioridad]}

${prioridad === 'urgente' ? 'Su pedido será procesado con máxima prioridad.' : 
  prioridad === 'alta' ? 'Su pedido será procesado con alta prioridad.' :
  'Su pedido será procesado según la nueva prioridad asignada.'}

Saludos cordiales,
Equipo GPDAN Argentina
      `;

      console.log(`📧 NOTIFICACIÓN DE CAMBIO DE PRIORIDAD`);
      console.log(`Para: ${cliente.email} (${cliente.empresa || cliente.username})`);
      console.log(`Pedido: ${pedidos[pedidoIndex].numeroPedido}`);
      console.log(`Prioridad: ${prioridadAnterior} → ${prioridad}`);
      console.log(`---`);
    }

    res.json({ 
      message: 'Prioridad actualizada exitosamente',
      pedido: pedidos[pedidoIndex]
    });
  } catch (error) {
    res.status(500).json({ message: 'Error al cambiar prioridad' });
  }
});

// Ruta para cambiar estado con notificación personalizada
app.put('/api/pedidos/:id/cambiar-estado', authenticateToken, (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'laboratorio') {
      return res.status(403).json({ message: 'No autorizado para cambiar estado' });
    }

    const pedidoId = req.params.id;
    const { estado, mensajeCliente, notificarCliente, tiempoSalidaLab } = req.body;
    
    const pedidoIndex = pedidos.findIndex(p => p._id === pedidoId);
    if (pedidoIndex === -1) {
      return res.status(404).json({ message: 'Pedido no encontrado' });
    }

    const estadoAnterior = pedidos[pedidoIndex].estado;
    const cliente = users.find(u => u._id === pedidos[pedidoIndex].cliente);

    // Actualizar estado
    pedidos[pedidoIndex].estado = estado;
    pedidos[pedidoIndex].updatedAt = new Date();
    
    // Agregar timestamps específicos según el estado
    if (estado === 'en_proceso' && tiempoSalidaLab) {
      pedidos[pedidoIndex].tiempoSalidaLab = new Date(tiempoSalidaLab);
    }
    if (estado === 'enviado') {
      pedidos[pedidoIndex].fechaEnvio = new Date();
    }
    if (estado === 'entregado') {
      pedidos[pedidoIndex].fechaEntrega = new Date();
    }

    // Agregar notificación al historial del pedido
    if (!pedidos[pedidoIndex].notificaciones) {
      pedidos[pedidoIndex].notificaciones = [];
    }
    
    pedidos[pedidoIndex].notificaciones.push({
      fecha: new Date(),
      estado: estado,
      mensaje: mensajeCliente,
      enviadoPor: req.user.username,
      tipo: 'cambio_estado'
    });

    // Enviar notificación automática por email
    if (notificarCliente && cliente && mensajeCliente) {
      const estadosEmojis = {
        'pendiente': '⏳',
        'en_proceso': '🔬',
        'listo': '✅',
        'enviado': '🚚',
        'entregado': '📦',
        'recibido': '🎉',
        'anulado': '❌'
      };

      const emailContent = `
Estimado/a ${cliente.empresa || cliente.username},

${mensajeCliente}

DETALLES DEL PEDIDO:
• Número: ${pedidos[pedidoIndex].numeroPedido}
• Estado actual: ${estadosEmojis[estado]} ${estado.replace('_', ' ').toUpperCase()}
• Raza: ${pedidos[pedidoIndex].raza}
• Cantidad: ${pedidos[pedidoIndex].cantidad} dosis
• Animal: ${pedidos[pedidoIndex].animalNombre} (${pedidos[pedidoIndex].animalId})

${estado === 'enviado' ? 
  '🚚 Su pedido está en camino. Manténgase atento a la entrega.' :
  estado === 'listo' ?
  '✅ Su pedido está listo para el envío. Será despachado pronto.' :
  estado === 'en_proceso' ?
  '🔬 Su pedido está siendo procesado en nuestro laboratorio.' :
  'Puede hacer seguimiento de su pedido en nuestro sistema.'
}

Saludos cordiales,
Equipo GPDAN Argentina

---
Esta es una notificación automática del sistema GPDAN.
      `;

      console.log(`📧 NOTIFICACIÓN DE CAMBIO DE ESTADO`);
      console.log(`Para: ${cliente.email} (${cliente.empresa || cliente.username})`);
      console.log(`Asunto: ${estadosEmojis[estado]} Actualización de Pedido ${pedidos[pedidoIndex].numeroPedido}`);
      console.log(`Estado: ${estadoAnterior} → ${estado}`);
      console.log(`Mensaje: ${mensajeCliente}`);
      console.log(`---`);
    }

    res.json({ 
      message: 'Estado actualizado y cliente notificado exitosamente',
      pedido: pedidos[pedidoIndex]
    });
  } catch (error) {
    res.status(500).json({ message: 'Error al cambiar estado' });
  }
});

// Ruta para obtener notificaciones de un pedido
app.get('/api/pedidos/:id/notificaciones', authenticateToken, (req, res) => {
  try {
    const pedidoId = req.params.id;
    const pedido = pedidos.find(p => p._id === pedidoId);
    
    if (!pedido) {
      return res.status(404).json({ message: 'Pedido no encontrado' });
    }

    // Verificar que el usuario tenga acceso al pedido
    if (req.user.role === 'cliente' && pedido.cliente !== req.user.userId) {
      return res.status(403).json({ message: 'No autorizado' });
    }

    res.json({
      notificaciones: pedido.notificaciones || [],
      timeline: [
        { fecha: pedido.createdAt, estado: 'creado', mensaje: 'Pedido creado' },
        ...(pedido.tiempoSalidaLab ? [{ fecha: pedido.tiempoSalidaLab, estado: 'en_proceso', mensaje: 'Procesamiento iniciado' }] : []),
        ...(pedido.fechaEnvio ? [{ fecha: pedido.fechaEnvio, estado: 'enviado', mensaje: 'Pedido enviado' }] : []),
        ...(pedido.fechaEntrega ? [{ fecha: pedido.fechaEntrega, estado: 'entregado', mensaje: 'Pedido entregado' }] : []),
        ...(pedido.fechaRecepcion ? [{ fecha: pedido.fechaRecepcion, estado: 'recibido', mensaje: 'Recepción confirmada' }] : [])
      ].sort((a, b) => new Date(a.fecha) - new Date(b.fecha))
    });
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener notificaciones' });
  }
});

// Ruta para generar PDF con QR
app.get('/api/pedidos/:id/pdf', authenticateToken, (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'laboratorio') {
      return res.status(403).json({ message: 'No autorizado para generar PDFs' });
    }

    const pedidoId = req.params.id;
    const pedido = pedidos.find(p => p._id === pedidoId);
    
    if (!pedido) {
      return res.status(404).json({ message: 'Pedido no encontrado' });
    }

    const cliente = users.find(u => u._id === pedido.cliente);
    
    // Simular generación de PDF (en producción, usar librerías como PDFKit, jsPDF, etc.)
    const pdfContent = {
      titulo: 'GPDAN Argentina - Reporte de Pedido',
      numeroPedido: pedido.numeroPedido,
      fecha: new Date().toLocaleDateString('es-AR'),
      cliente: {
        empresa: cliente?.empresa || 'Cliente',
        cuit: cliente?.cuit || 'N/A',
        email: cliente?.email || 'N/A'
      },
      pedido: {
        raza: pedido.raza,
        cantidad: pedido.cantidad,
        tipoDosis: pedido.tipoDosis,
        estado: pedido.estado,
        fechaPedido: new Date(pedido.fechaPedido).toLocaleDateString('es-AR'),
        fechaLlegadaDeseada: new Date(pedido.fechaLlegadaDeseada).toLocaleDateString('es-AR')
      },
      animal: {
        id: pedido.animalId || 'N/A',
        nombre: pedido.animalNombre || 'N/A',
        raza: pedido.animalRaza || 'N/A',
        edad: pedido.animalEdad || 'N/A',
        peso: pedido.animalPeso || 'N/A',
        propietario: pedido.propietario || 'N/A'
      },
      qrData: `GPDAN-${pedido.numeroPedido}-${pedido.animalId || 'ANIMAL'}`,
      observaciones: pedido.observaciones || 'Sin observaciones'
    };

    console.log(`📄 PDF GENERADO`);
    console.log(`Pedido: ${pdfContent.numeroPedido}`);
    console.log(`Cliente: ${pdfContent.cliente.empresa}`);
    console.log(`Animal: ${pdfContent.animal.nombre} (${pdfContent.animal.id})`);
    console.log(`QR Code: ${pdfContent.qrData}`);
    console.log(`---`);

    // En producción, aquí se generaría el PDF real
    // Por ahora, devolvemos un JSON con la estructura
    res.json(pdfContent);
  } catch (error) {
    res.status(500).json({ message: 'Error al generar PDF' });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor GPDAN Demo corriendo en puerto ${PORT}`);
  console.log(`📱 Frontend disponible en: http://localhost:3000`);
  console.log(`🔧 Backend API en: http://localhost:${PORT}`);
  console.log('');
  console.log('👥 USUARIOS DE PRUEBA:');
  console.log('   Laboratorio: laboratorio / lab123');
  console.log('   Admin: admin / admin123');
  console.log('   Cliente: cliente1 / cliente123');
  console.log('');
  console.log('✅ Sistema listo para probar!');
});