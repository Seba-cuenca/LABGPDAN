// Mock API para demo estático en Netlify
const DEMO_USERS = [
  {
    id: '1',
    username: 'laboratorio',
    password: 'lab123',
    role: 'laboratorio',
    empresa: 'GPDAN Argentina'
  },
  {
    id: '2', 
    username: 'admin',
    password: 'admin123',
    role: 'admin',
    empresa: 'GPDAN Argentina'
  },
  {
    id: '3',
    username: 'cliente1', 
    password: 'cliente123',
    role: 'cliente',
    empresa: 'Granja San Martin'
  }
];

const DEMO_PEDIDOS = [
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
    cliente: {
      _id: '3',
      username: 'cliente1',
      empresa: 'Granja San Martin'
    }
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
    cliente: {
      _id: '3',
      username: 'cliente1',
      empresa: 'Granja San Martin'
    }
  }
];

// Simular delay de red
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

export const mockApi = {
  // Health check simulado
  healthCheck: async () => {
    await delay(100);
    return { status: 'ok', timestamp: new Date().toISOString() };
  },

  // Login simulado
  login: async (credentials) => {
    await delay(800); // Simular tiempo de respuesta
    
    const user = DEMO_USERS.find(u => 
      u.username === credentials.username && 
      u.password === credentials.password
    );
    
    if (!user) {
      throw new Error('Credenciales incorrectas');
    }
    
    const token = `demo-token-${user.id}-${Date.now()}`;
    
    return {
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        empresa: user.empresa
      }
    };
  },

  // Obtener pedidos
  getPedidos: async (token) => {
    await delay(500);
    
    // Extraer user ID del token demo
    const userId = token.split('-')[2];
    
    if (userId === '3') { // Cliente
      return DEMO_PEDIDOS;
    } else { // Admin/Laboratorio
      return DEMO_PEDIDOS;
    }
  },

  // Crear pedido
  createPedido: async (pedidoData, token) => {
    await delay(1000);
    
    const nuevoPedido = {
      _id: String(Date.now()),
      numeroPedido: `GP${Date.now()}`,
      cliente: '3',
      ...pedidoData,
      estado: 'pendiente',
      fechaPedido: new Date(),
      cliente: {
        _id: '3',
        username: 'cliente1',
        empresa: 'Granja San Martin'
      }
    };
    
    DEMO_PEDIDOS.push(nuevoPedido);
    return nuevoPedido;
  },

  // Reportes demo
  getReportes: async (token) => {
    await delay(700);
    
    return {
      resumen: {
        totalPedidos: 8,
        pedidosEsteMes: 5,
        totalDosis: 95,
        tiempoPromedioEntrega: 2.3
      },
      estadisticasEstado: {
        pendiente: 2,
        en_proceso: 1,
        listo: 1,
        enviado: 1,
        entregado: 2,
        recibido: 1
      },
      estadisticasRaza: {
        yorkshire: 3,
        duroc: 2,
        landrace: 2,
        hybrid: 1
      },
      estadisticasTipoDosis: {
        postcervical: 5,
        tradicional: 3
      },
      estadisticasCliente: {
        'Granja San Martin': {
          nombre: 'Granja San Martin',
          totalPedidos: 3,
          totalDosis: 33,
          pedidosPendientes: 1,
          pedidosCompletados: 2,
          progreso: 67
        },
        'Granja Los Robles': {
          nombre: 'Granja Los Robles',
          totalPedidos: 3,
          totalDosis: 35,
          pedidosPendientes: 0,
          pedidosCompletados: 3,
          progreso: 100
        },
        'Establecimiento El Campo': {
          nombre: 'Establecimiento El Campo',
          totalPedidos: 2,
          totalDosis: 27,
          pedidosPendientes: 1,
          pedidosCompletados: 1,
          progreso: 50
        }
      },
      pedidosPorMes: {
        labels: ['Oct 24', 'Nov 24', 'Dic 24', 'Ene 25'],
        data: [2, 3, 1, 2]
      },
      pedidosRecientes: DEMO_PEDIDOS.slice().reverse()
    };
  },

  // Análisis demo
  getAnalisis: async (filtros, token) => {
    await delay(600);
    
    // Generar más datos de demo para gráficos más ricos
    const datosDemoExtendidos = [
      ...DEMO_PEDIDOS.map(p => ({
        id: p._id,
        numeroPedido: p.numeroPedido,
        fecha: p.fechaPedido,
        cliente: p.cliente.username,
        clienteEmpresa: p.cliente.empresa,
        raza: p.raza,
        cantidad: p.cantidad,
        tipoDosis: p.tipoDosis,
        estado: p.estado,
        tiempoProceso: p.estado === 'entregado' ? 2 : p.estado === 'en_proceso' ? 1 : null
      })),
      // Datos adicionales para gráficos más ricos
      {
        id: 'demo_3',
        numeroPedido: 'GP1706123456791',
        fecha: new Date('2025-01-25'),
        cliente: 'cliente2',
        clienteEmpresa: 'Granja Los Robles',
        raza: 'landrace',
        cantidad: 20,
        tipoDosis: 'postcervical',
        estado: 'entregado',
        tiempoProceso: 3
      },
      {
        id: 'demo_4',
        numeroPedido: 'GP1706123456792',
        fecha: new Date('2025-01-24'),
        cliente: 'cliente3',
        clienteEmpresa: 'Establecimiento El Campo',
        raza: 'hybrid',
        cantidad: 12,
        tipoDosis: 'tradicional',
        estado: 'listo',
        tiempoProceso: 2
      },
      {
        id: 'demo_5',
        numeroPedido: 'GP1706123456793',
        fecha: new Date('2025-01-23'),
        cliente: 'cliente1',
        clienteEmpresa: 'Granja San Martin',
        raza: 'yorkshire',
        cantidad: 8,
        tipoDosis: 'postcervical',
        estado: 'enviado',
        tiempoProceso: 1
      }
    ];
    
    return {
      datos: datosDemoExtendidos,
      filtros: {
        clientes: [
          { id: '3', username: 'cliente1', empresa: 'Granja San Martin' },
          { id: '4', username: 'cliente2', empresa: 'Granja Los Robles' },
          { id: '5', username: 'cliente3', empresa: 'Establecimiento El Campo' }
        ],
        razas: ['yorkshire', 'duroc', 'landrace', 'hybrid'],
        estados: ['pendiente', 'en_proceso', 'listo', 'enviado', 'entregado', 'recibido']
      }
    };
  },

  // Clientes demo
  getClientes: async (token) => {
    await delay(400);
    
    // Clientes base
    const clientesBase = [
      {
        _id: '3',
        username: 'cliente1',
        cuit: '20-12345678-9',
        razonSocial: 'Granja San Martin S.A.',
        nombreFantasia: 'Granja San Martin',
        email: 'cliente@granjasanmartin.com',
        telefono: '011-4567-8900',
        direccion: 'Ruta 9 Km 45',
        ciudad: 'San Antonio de Areco',
        provincia: 'Buenos Aires',
        codigoPostal: '2760',
        contactoNombre: 'Juan Pérez',
        contactoTelefono: '011-4567-8901',
        contactoEmail: 'juan.perez@granjasanmartin.com',
        observaciones: 'Cliente premium con descuentos especiales',
        activo: true,
        fechaCreacion: '2024-01-15T10:30:00Z',
        credencialesGeneradas: {
          usuario: 'cliente1',
          password: 'cliente123'
        }
      },
      {
        _id: '4',
        username: 'cliente_20123456789',
        cuit: '20-98765432-1',
        razonSocial: 'Establecimiento La Esperanza',
        nombreFantasia: 'La Esperanza',
        email: 'admin@laesperanza.com.ar',
        telefono: '0223-456-7890',
        direccion: 'Camino Rural 123',
        ciudad: 'Tandil',
        provincia: 'Buenos Aires',
        codigoPostal: '7000',
        contactoNombre: 'María González',
        contactoTelefono: '0223-456-7891',
        contactoEmail: 'maria.gonzalez@laesperanza.com.ar',
        observaciones: 'Nuevo cliente - requiere seguimiento especial',
        activo: true,
        fechaCreacion: '2024-02-20T14:15:00Z',
        credencialesGeneradas: {
          usuario: 'cliente_20987654321',
          password: 'auto_gen_2024'
        }
      }
    ];
    
    // Obtener clientes creados dinámicamente
    const clientesCreados = JSON.parse(localStorage.getItem('gpdan_clientes_demo') || '[]');
    
    // Combinar clientes base con los creados
    return [...clientesBase, ...clientesCreados];
  },

  // Crear cliente demo
  createCliente: async (clienteData, token) => {
    await delay(800);
    
    // Generar credenciales automáticamente
    const username = `cliente_${clienteData.cuit.replace(/[^0-9]/g, '')}`;
    const password = Math.random().toString(36).slice(-8);
    
    // Crear el nuevo cliente
    const nuevoCliente = {
      _id: 'temp_' + Date.now(),
      username,
      cuit: clienteData.cuit,
      razonSocial: clienteData.razonSocial,
      nombreFantasia: clienteData.nombreFantasia || clienteData.razonSocial,
      email: clienteData.email,
      telefono: clienteData.telefono || '',
      direccion: clienteData.direccion || '',
      ciudad: clienteData.ciudad || '',
      provincia: clienteData.provincia || '',
      codigoPostal: clienteData.codigoPostal || '',
      contactoNombre: clienteData.contactoNombre || '',
      contactoTelefono: clienteData.contactoTelefono || '',
      contactoEmail: clienteData.contactoEmail || '',
      observaciones: clienteData.observaciones || '',
      activo: true,
      fechaCreacion: new Date().toISOString(),
      credencialesGeneradas: {
        usuario: username,
        password: password
      }
    };
    
    // Guardar en localStorage para persistencia
    const clientesExistentes = JSON.parse(localStorage.getItem('gpdan_clientes_demo') || '[]');
    clientesExistentes.push(nuevoCliente);
    localStorage.setItem('gpdan_clientes_demo', JSON.stringify(clientesExistentes));
    
    return {
      message: 'Cliente creado exitosamente',
      cliente: {
        id: nuevoCliente._id,
        username,
        password,
        email: clienteData.email
      }
    };
  }
};

// Detectar si estamos en modo demo 
export const isDemoMode = () => {
  // En Netlify, usar siempre mockApi por ahora hasta que Firebase esté bien configurado
  return window.location.hostname.includes('netlify') || 
         window.location.hostname.includes('localhost');
};