const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cron = require('node-cron');
const nodemailer = require('nodemailer');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/gpdan-lab', {
    useNewUrlParser: true,
    useUnifiedTopology: true,
});

// Schemas
const UserSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    passwordOriginal: { type: String }, // Para mostrar al admin
    role: { type: String, enum: ['cliente', 'laboratorio', 'admin'], required: true },
    empresa: { type: String },
    email: { type: String },
    telefono: { type: String },
    direccion: { type: String },
    // Campos adicionales para clientes
    cuit: { type: String },
    razonSocial: { type: String },
    nombreFantasia: { type: String },
    ciudad: { type: String },
    provincia: { type: String },
    codigoPostal: { type: String },
    contactoNombre: { type: String },
    contactoTelefono: { type: String },
    contactoEmail: { type: String },
    observaciones: { type: String },
    activo: { type: Boolean, default: true },
    fechaCreacion: { type: Date, default: Date.now }
});

const PedidoSchema = new mongoose.Schema({
    numeroPedido: { type: String, unique: true, required: true },
    cliente: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    raza: { type: String, enum: ['yorkshire', 'duroc', 'landrace', 'hybrid'], required: true },
    fechaPedido: { type: Date, default: Date.now },
    fechaLlegadaDeseada: { type: Date, required: true },
    cantidad: { type: Number, required: true },
    tipoDosis: { type: String, enum: ['postcervical', 'tradicional'], required: true },
    observaciones: { type: String },

    // Estados y tiempos
    estado: {
        type: String,
        enum: ['pendiente', 'en_proceso', 'listo', 'enviado', 'entregado'],
        default: 'pendiente'
    },
    tiempoPedido: { type: Date, default: Date.now },
    tiempoSalidaLab: { type: Date },
    tiempoLlegadaDestino: { type: Date },

    // Datos del laboratorio
    tecnicoAsignado: { type: String },
    loteProduccion: { type: String },
    calidadMuestra: { type: String },

    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', UserSchema);
const Pedido = mongoose.model('Pedido', PedidoSchema);

// Middleware de autenticación
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.sendStatus(401);
    }

    jwt.verify(token, process.env.JWT_SECRET || 'gpdan-secret-key', (err, user) => {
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
        const user = await User.findOne({ username });

        if (!user || !await bcrypt.compare(password, user.password)) {
            return res.status(401).json({ message: 'Credenciales inválidas' });
        }

        const token = jwt.sign(
            { userId: user._id, username: user.username, role: user.role },
            process.env.JWT_SECRET || 'gpdan-secret-key',
            { expiresIn: '24h' }
        );

        res.json({ token, user: { id: user._id, username: user.username, role: user.role } });
    } catch (error) {
        res.status(500).json({ message: 'Error del servidor' });
    }
});

// Rutas de pedidos
app.get('/api/pedidos', authenticateToken, async (req, res) => {
    try {
        let query = {};
        if (req.user.role === 'cliente') {
            query.cliente = req.user.userId;
        }

        const pedidos = await Pedido.find(query).populate('cliente', 'username empresa').sort({ createdAt: -1 });
        res.json(pedidos);
    } catch (error) {
        res.status(500).json({ message: 'Error al obtener pedidos' });
    }
});

app.post('/api/pedidos', authenticateToken, async (req, res) => {
    try {
        const numeroPedido = 'GP' + Date.now();
        const pedido = new Pedido({
            ...req.body,
            numeroPedido,
            cliente: req.user.userId
        });

        await pedido.save();
        await pedido.populate('cliente', 'username empresa');
        res.status(201).json(pedido);
    } catch (error) {
        res.status(500).json({ message: 'Error al crear pedido' });
    }
});

app.put('/api/pedidos/:id', authenticateToken, async (req, res) => {
    try {
        const pedido = await Pedido.findByIdAndUpdate(
            req.params.id,
            { ...req.body, updatedAt: Date.now() },
            { new: true }
        ).populate('cliente', 'username empresa');

        res.json(pedido);
    } catch (error) {
        res.status(500).json({ message: 'Error al actualizar pedido' });
    }
});

// Configuración de email
const transporter = nodemailer.createTransporter({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// Reporte diario automático a las 00:00
cron.schedule('0 0 * * *', async () => {
    try {
        const hoy = new Date();
        const ayer = new Date(hoy.getTime() - 24 * 60 * 60 * 1000);

        const pedidosNuevos = await Pedido.find({
            createdAt: { $gte: ayer, $lt: hoy }
        }).populate('cliente', 'username empresa');

        const pedidosEnProceso = await Pedido.find({
            estado: { $in: ['en_proceso', 'listo'] }
        }).populate('cliente', 'username empresa');

        const reporteHTML = `
      <h2>Reporte Diario GPDAN - ${hoy.toLocaleDateString('es-AR')}</h2>
      <h3>Pedidos Nuevos (${pedidosNuevos.length})</h3>
      ${pedidosNuevos.map(p => `
        <p><strong>${p.numeroPedido}</strong> - ${p.cliente.empresa} - ${p.raza} - ${p.cantidad} dosis</p>
      `).join('')}
      
      <h3>Pedidos en Proceso (${pedidosEnProceso.length})</h3>
      ${pedidosEnProceso.map(p => `
        <p><strong>${p.numeroPedido}</strong> - Estado: ${p.estado} - ${p.cliente.empresa}</p>
      `).join('')}
    `;

        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: process.env.ADMIN_EMAIL,
            subject: `Reporte Diario GPDAN - ${hoy.toLocaleDateString('es-AR')}`,
            html: reporteHTML
        });

        console.log('Reporte diario enviado exitosamente');
    } catch (error) {
        console.error('Error enviando reporte diario:', error);
    }
});

// Crear usuario admin por defecto
async function createDefaultUsers() {
    try {
        const adminExists = await User.findOne({ username: 'admin' });
        if (!adminExists) {
            const hashedPassword = await bcrypt.hash('admin123', 10);
            await User.create({
                username: 'admin',
                password: hashedPassword,
                role: 'admin',
                empresa: 'GPDAN Argentina',
                email: 'admin@gpdan.com'
            });
            console.log('Usuario admin creado');
        }

        const labExists = await User.findOne({ username: 'laboratorio' });
        if (!labExists) {
            const hashedPassword = await bcrypt.hash('lab123', 10);
            await User.create({
                username: 'laboratorio',
                password: hashedPassword,
                role: 'laboratorio',
                empresa: 'GPDAN Argentina',
                email: 'lab@gpdan.com'
            });
            console.log('Usuario laboratorio creado');
        }
    } catch (error) {
        console.error('Error creando usuarios por defecto:', error);
    }
}

// Ruta para obtener reportes (solo admin)
app.get('/api/reportes', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Solo administradores pueden acceder a reportes' });
        }

        const pedidos = await Pedido.find().populate('cliente');
        
        // Estadísticas generales
        const totalPedidos = pedidos.length;
        const pedidosCompletados = pedidos.filter(p => p.estado === 'entregado').length;
        const pedidosPendientes = pedidos.filter(p => ['pendiente', 'en_proceso'].includes(p.estado)).length;
        
        // Estadísticas por estado
        const estadisticasEstado = {};
        pedidos.forEach(p => {
            estadisticasEstado[p.estado] = (estadisticasEstado[p.estado] || 0) + 1;
        });
        
        // Estadísticas por raza
        const estadisticasRaza = {};
        pedidos.forEach(p => {
            estadisticasRaza[p.raza] = (estadisticasRaza[p.raza] || 0) + 1;
        });
        
        // Estadísticas por tipo de dosis
        const estadisticasTipoDosis = {};
        pedidos.forEach(p => {
            estadisticasTipoDosis[p.tipoDosis] = (estadisticasTipoDosis[p.tipoDosis] || 0) + 1;
        });
        
        // Pedidos por mes (últimos 6 meses)
        const pedidosPorMes = {
            labels: [],
            data: []
        };
        
        for (let i = 5; i >= 0; i--) {
            const fecha = new Date();
            fecha.setMonth(fecha.getMonth() - i);
            const mes = fecha.toLocaleDateString('es-AR', { month: 'short', year: 'numeric' });
            const cantidad = pedidos.filter(p => {
                const pedidoFecha = new Date(p.fechaPedido);
                return pedidoFecha.getMonth() === fecha.getMonth() && 
                       pedidoFecha.getFullYear() === fecha.getFullYear();
            }).length;
            
            pedidosPorMes.labels.push(mes);
            pedidosPorMes.data.push(cantidad);
        }

        res.json({
            resumen: {
                totalPedidos,
                pedidosCompletados,
                pedidosPendientes,
                tasaCompletado: totalPedidos > 0 ? Math.round((pedidosCompletados / totalPedidos) * 100) : 0
            },
            estadisticasEstado,
            estadisticasRaza,
            estadisticasTipoDosis,
            pedidosPorMes
        });
    } catch (error) {
        console.error('Error al obtener reportes:', error);
        res.status(500).json({ message: 'Error al obtener reportes' });
    }
});

// Ruta para obtener datos de análisis con filtros
app.get('/api/analisis', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Solo administradores pueden acceder a análisis' });
        }

        const { fechaInicio, fechaFin, cliente, raza, estado } = req.query;

        let query = {};
        
        // Aplicar filtros
        if (fechaInicio) {
            query.fechaPedido = { ...query.fechaPedido, $gte: new Date(fechaInicio) };
        }
        if (fechaFin) {
            query.fechaPedido = { ...query.fechaPedido, $lte: new Date(fechaFin) };
        }
        if (cliente) {
            query.cliente = cliente;
        }
        if (raza) {
            query.raza = raza;
        }
        if (estado) {
            query.estado = estado;
        }

        const pedidos = await Pedido.find(query).populate('cliente');
        const usuarios = await User.find({ role: 'cliente' });

        // Datos para gráficos cruzados
        const datosCruzados = pedidos.map(p => ({
            id: p._id,
            numeroPedido: p.numeroPedido,
            fecha: p.fechaPedido,
            cliente: p.cliente ? p.cliente.username : 'Desconocido',
            clienteEmpresa: p.cliente ? p.cliente.empresa : 'Desconocido',
            raza: p.raza,
            cantidad: parseInt(p.cantidad),
            tipoDosis: p.tipoDosis,
            estado: p.estado,
            tiempoProceso: p.fechaEntrega ?
                Math.round((new Date(p.fechaEntrega) - new Date(p.fechaPedido)) / (1000 * 60 * 60 * 24)) : null
        }));

        res.json({
            datos: datosCruzados,
            filtros: {
                clientes: usuarios.map(u => ({
                    id: u._id,
                    username: u.username,
                    empresa: u.empresa
                })),
                razas: ['yorkshire', 'duroc', 'landrace', 'hybrid'],
                estados: ['pendiente', 'en_proceso', 'listo', 'enviado', 'entregado', 'recibido']
            }
        });
    } catch (error) {
        console.error('Error al obtener datos de análisis:', error);
        res.status(500).json({ message: 'Error al obtener datos de análisis' });
    }
});

// Rutas para gestión de clientes (solo admin)
app.get('/api/clientes', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Solo administradores pueden gestionar clientes' });
        }

        const clientes = await User.find({ role: 'cliente' });
        
        const clientesData = clientes.map(cliente => ({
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
            fechaCreacion: cliente.fechaCreacion || cliente.createdAt,
            // Mostrar credenciales generadas (solo para admin)
            credencialesGeneradas: {
                usuario: cliente.username,
                password: cliente.passwordOriginal || 'Generada automáticamente'
            }
        }));

        res.json(clientesData);
    } catch (error) {
        console.error('Error al obtener clientes:', error);
        res.status(500).json({ message: 'Error al obtener clientes' });
    }
});

app.post('/api/clientes', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Solo administradores pueden crear clientes' });
        }

        const {
            cuit, razonSocial, nombreFantasia, email, telefono, direccion,
            ciudad, provincia, codigoPostal, contactoNombre, contactoTelefono,
            contactoEmail, observaciones
        } = req.body;

        // Generar credenciales automáticamente
        const username = `cliente_${cuit.replace(/[^0-9]/g, '')}`;
        const password = Math.random().toString(36).slice(-8);
        const hashedPassword = await bcrypt.hash(password, 10);

        const nuevoCliente = new User({
            username,
            password: hashedPassword,
            passwordOriginal: password, // Guardar para mostrar al admin
            role: 'cliente',
            empresa: razonSocial,
            email,
            telefono,
            direccion,
            cuit,
            razonSocial,
            nombreFantasia,
            ciudad,
            provincia,
            codigoPostal,
            contactoNombre,
            contactoTelefono,
            contactoEmail,
            observaciones,
            activo: true,
            fechaCreacion: new Date()
        });

        await nuevoCliente.save();

        // Aquí podrías enviar un email con las credenciales
        console.log(`Cliente creado: ${username} / ${password}`);

        res.json({
            message: 'Cliente creado exitosamente',
            cliente: {
                id: nuevoCliente._id,
                username,
                password, // Solo para mostrar al admin una vez
                email
            }
        });
    } catch (error) {
        console.error('Error al crear cliente:', error);
        res.status(500).json({ message: 'Error al crear cliente' });
    }
});

app.listen(PORT, () => {
    console.log(`Servidor corriendo en puerto ${PORT}`);
    createDefaultUsers();
});