# Sistema GPDAN - Laboratorio de Genética Porcina

Sistema completo de gestión para laboratorio de extracción de semen porcino de GPDAN Argentina.

## Características

### 🔐 Sistema de Autenticación
- **Panel Cliente**: Gestión de pedidos con usuario y contraseña
- **Panel Laboratorio**: Procesamiento de pedidos con usuario y contraseña
- **Reportes Automáticos**: Envío diario por email a las 00:00 hs

### 📊 Tracking Completo
- Tiempo de pedido (registro automático)
- Tiempo de salida del laboratorio
- Tiempo de llegada a destino
- Estados: Pendiente → En Proceso → Listo → Enviado → Entregado

### 🐷 Gestión de Razas
- **Yorkshire**: Raza blanca, prolífica
- **Duroc**: Raza roja, carne de calidad
- **Landrace**: Raza blanca, maternal
- **Híbrido**: Cruces especializados

### 💉 Tipos de Dosis
- **Post-cervical**: Técnica avanzada
- **Tradicional**: Método estándar

## Instalación

### Prerrequisitos
- Node.js (v16 o superior)
- MongoDB (local o Atlas)
- Git

### Paso 1: Clonar e instalar dependencias
```bash
# Instalar dependencias del servidor
npm install

# Instalar dependencias del cliente
cd client
npm install
cd ..
```

### Paso 2: Configurar variables de entorno
Edita el archivo `.env` con tus configuraciones:

```env
# Base de datos
MONGODB_URI=mongodb://localhost:27017/gpdan-lab

# JWT Secret
JWT_SECRET=tu-clave-secreta-aqui

# Email para reportes (Gmail)
EMAIL_USER=tu-email@gmail.com
EMAIL_PASS=tu-password-de-aplicacion
ADMIN_EMAIL=admin@gpdan.com

# Puerto
PORT=5000
```

### Paso 3: Iniciar MongoDB
```bash
# Si usas MongoDB local
mongod
```

### Paso 4: Ejecutar la aplicación
```bash
# Modo desarrollo (servidor + cliente)
npm run dev

# Solo servidor
npm run server

# Solo cliente
cd client && npm start
```

## Usuarios por Defecto

### Laboratorio
- **Usuario**: `laboratorio`
- **Contraseña**: `lab123`
- **Funciones**: Gestionar pedidos, cambiar estados, procesar órdenes

### Administrador
- **Usuario**: `admin`
- **Contraseña**: `admin123`
- **Funciones**: Acceso completo al sistema

## Uso del Sistema

### Panel Cliente
1. **Nuevo Pedido**:
   - Seleccionar raza (con imágenes)
   - Elegir fecha de llegada deseada
   - Especificar cantidad de dosis
   - Seleccionar tipo de dosis
   - Agregar observaciones

2. **Seguimiento**:
   - Ver estado actual del pedido
   - Historial de tiempos
   - Detalles completos

### Panel Laboratorio
1. **Gestión de Pedidos**:
   - Ver todos los pedidos
   - Filtrar por estado
   - Cambiar estados de pedidos
   - Registrar tiempos automáticamente

2. **Estados de Pedido**:
   - **Pendiente**: Recién creado
   - **En Proceso**: Laboratorio trabajando
   - **Listo**: Terminado, listo para envío
   - **Enviado**: En camino al cliente
   - **Entregado**: Recibido por el cliente

### Reportes Automáticos
- Se envían diariamente a las 00:00 hs
- Incluyen pedidos nuevos del día
- Estado de pedidos en proceso
- Estadísticas de funcionamiento

## Estructura del Proyecto

```
gpdan-laboratorio/
├── server.js              # Servidor Express
├── package.json           # Dependencias del servidor
├── .env                   # Variables de entorno
├── client/                # Aplicación React
│   ├── src/
│   │   ├── components/    # Componentes React
│   │   ├── App.js         # Componente principal
│   │   └── App.css        # Estilos
│   ├── public/            # Archivos estáticos
│   └── package.json       # Dependencias del cliente
└── README.md              # Este archivo
```

## API Endpoints

### Autenticación
- `POST /api/login` - Iniciar sesión

### Pedidos
- `GET /api/pedidos` - Obtener pedidos (filtrados por rol)
- `POST /api/pedidos` - Crear nuevo pedido
- `PUT /api/pedidos/:id` - Actualizar pedido

## Tecnologías Utilizadas

### Backend
- **Node.js** + **Express**: Servidor web
- **MongoDB** + **Mongoose**: Base de datos
- **JWT**: Autenticación
- **Nodemailer**: Envío de emails
- **Node-cron**: Tareas programadas

### Frontend
- **React**: Interfaz de usuario
- **React Router**: Navegación
- **Axios**: Peticiones HTTP
- **CSS Grid/Flexbox**: Diseño responsivo

## Configuración de Email

Para los reportes automáticos, configura Gmail:

1. Habilita la verificación en 2 pasos
2. Genera una contraseña de aplicación
3. Usa esa contraseña en `EMAIL_PASS`

## Soporte

Para soporte técnico, contacta a:
- **Email**: soporte@gpdan.com
- **Teléfono**: +54 11 XXXX-XXXX

---

**GPDAN Argentina** - Genética Porcina de Excelencia