const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Conectar a MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/gpdan-lab');

// Schema de usuario
const UserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['cliente', 'laboratorio', 'admin'], required: true },
  empresa: { type: String },
  email: { type: String },
  telefono: { type: String },
  direccion: { type: String }
});

const User = mongoose.model('User', UserSchema);

async function crearClientePrueba() {
  try {
    console.log('Creando cliente de prueba...');
    
    // Verificar si ya existe
    const existeCliente = await User.findOne({ username: 'cliente1' });
    if (existeCliente) {
      console.log('El cliente de prueba ya existe');
      process.exit(0);
    }

    // Crear cliente
    const hashedPassword = await bcrypt.hash('cliente123', 10);
    const cliente = new User({
      username: 'cliente1',
      password: hashedPassword,
      role: 'cliente',
      empresa: 'Granja San Martin',
      email: 'cliente@granjasanmartin.com',
      telefono: '+54 11 1234-5678',
      direccion: 'Ruta 9 Km 45, Buenos Aires'
    });

    await cliente.save();
    console.log('✅ Cliente de prueba creado exitosamente');
    console.log('Usuario: cliente1');
    console.log('Contraseña: cliente123');
    console.log('Empresa: Granja San Martin');
    
  } catch (error) {
    console.error('Error creando cliente:', error.message);
  } finally {
    mongoose.connection.close();
  }
}

crearClientePrueba();