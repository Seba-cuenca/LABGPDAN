// Script para crear usuarios del sistema en Firebase

console.log('🔧 Creando usuarios del sistema en Firebase...');

// Usuarios predefinidos del sistema
const usuariosSistema = [
  {
    username: 'admin',
    role: 'admin',
    activo: true,
    nombre: 'Administrador',
    email: 'admin@gpdan.com',
    telefono: '011-1234-5678'
  },
  {
    username: 'laboratorio1',
    role: 'laboratorio',
    activo: true,
    nombre: 'Operador Laboratorio 1',
    email: 'lab1@gpdan.com',
    telefono: '011-1234-5679',
    operadorId: 'op1',
    operadorNombre: 'Operador 1',
    turno: 'mañana'
  },
  {
    username: 'laboratorio2',
    role: 'laboratorio',
    activo: true,
    nombre: 'Operador Laboratorio 2',
    email: 'lab2@gpdan.com',
    telefono: '011-1234-5680',
    operadorId: 'op2',
    operadorNombre: 'Operador 2',
    turno: 'tarde'
  },
  {
    username: 'laboratorio3',
    role: 'laboratorio',
    activo: true,
    nombre: 'Operador Laboratorio 3',
    email: 'lab3@gpdan.com',
    telefono: '011-1234-5681',
    operadorId: 'op3',
    operadorNombre: 'Operador 3',
    turno: 'noche'
  },
  {
    username: 'laboratorio4',
    role: 'laboratorio',
    activo: true,
    nombre: 'Operador Laboratorio 4',
    email: 'lab4@gpdan.com',
    telefono: '011-1234-5682',
    operadorId: 'op4',
    operadorNombre: 'Operador 4',
    turno: 'extra'
  },
  {
    username: 'comercial',
    role: 'comercial',
    activo: true,
    nombre: 'Área Comercial',
    email: 'comercial@gpdan.com',
    telefono: '011-1234-5683',
    empresa: 'GPDAN Argentina',
    cargo: 'Responsable Comercial'
  },
  {
    username: 'cliente1',
    role: 'cliente',
    activo: true,
    nombre: 'Cliente de Prueba',
    email: 'cliente1@test.com',
    telefono: '011-1234-5684',
    razonSocial: 'Granja de Prueba S.A.',
    nombreFantasia: 'Granja Test',
    cuit: '20-12345678-9',
    direccion: 'Av. Test 123',
    ciudad: 'Buenos Aires',
    provincia: 'Buenos Aires',
    codigoPostal: '1000'
  }
];

// Credenciales predefinidas
const credencialesSistema = {
  'admin': 'admin123',
  'laboratorio1': 'lab123',
  'laboratorio2': 'lab123',
  'laboratorio3': 'lab123',
  'laboratorio4': 'lab123',
  'comercial': 'comercial123',
  'cliente1': 'cliente123'
};

// Función para simular la creación de usuarios
const crearUsuariosSistema = async () => {
  console.log('📋 Usuarios a crear:');
  
  usuariosSistema.forEach((usuario, index) => {
    const password = credencialesSistema[usuario.username];
    
    console.log(`\n${index + 1}. Usuario: ${usuario.username}`);
    console.log(`   - Rol: ${usuario.role}`);
    console.log(`   - Nombre: ${usuario.nombre}`);
    console.log(`   - Email: ${usuario.email}`);
    console.log(`   - Password: ${password}`);
    console.log(`   - Activo: ${usuario.activo ? 'SÍ' : 'NO'}`);
    
    if (usuario.operadorId) {
      console.log(`   - Operador ID: ${usuario.operadorId}`);
      console.log(`   - Turno: ${usuario.turno}`);
    }
    
    if (usuario.razonSocial) {
      console.log(`   - Empresa: ${usuario.razonSocial}`);
      console.log(`   - CUIT: ${usuario.cuit}`);
    }
  });
  
  console.log('\n✅ Estructura de usuarios verificada');
  return usuariosSistema;
};

// Función para verificar credenciales
const verificarCredenciales = () => {
  console.log('\n🔐 Credenciales del sistema:');
  
  Object.entries(credencialesSistema).forEach(([username, password]) => {
    const usuario = usuariosSistema.find(u => u.username === username);
    console.log(`${username} / ${password} (${usuario?.role})`);
  });
  
  console.log('\n📝 Para usar en la aplicación:');
  console.log('Usuario: [username] / Contraseña: [password]');
  console.log('');
  console.log('Ejemplos:');
  console.log('- Admin: admin / admin123');
  console.log('- Laboratorio: laboratorio1 / lab123');
  console.log('- Comercial: comercial / comercial123');
  console.log('- Cliente: cliente1 / cliente123');
};

// Función para generar código Firebase
const generarCodigoFirebase = () => {
  console.log('\n🔥 Código para crear usuarios en Firebase:');
  console.log('');
  console.log('// Agregar este código al firebaseService.js o ejecutar en consola Firebase');
  console.log('');
  
  usuariosSistema.forEach((usuario, index) => {
    console.log(`// Usuario ${index + 1}: ${usuario.username}`);
    console.log(`await userService.createUser({`);
    console.log(`  username: '${usuario.username}',`);
    console.log(`  role: '${usuario.role}',`);
    console.log(`  activo: ${usuario.activo},`);
    console.log(`  nombre: '${usuario.nombre}',`);
    console.log(`  email: '${usuario.email}',`);
    console.log(`  telefono: '${usuario.telefono}',`);
    
    if (usuario.operadorId) {
      console.log(`  operadorId: '${usuario.operadorId}',`);
      console.log(`  operadorNombre: '${usuario.operadorNombre}',`);
      console.log(`  turno: '${usuario.turno}',`);
    }
    
    if (usuario.razonSocial) {
      console.log(`  razonSocial: '${usuario.razonSocial}',`);
      console.log(`  nombreFantasia: '${usuario.nombreFantasia}',`);
      console.log(`  cuit: '${usuario.cuit}',`);
      console.log(`  direccion: '${usuario.direccion}',`);
      console.log(`  ciudad: '${usuario.ciudad}',`);
      console.log(`  provincia: '${usuario.provincia}',`);
      console.log(`  codigoPostal: '${usuario.codigoPostal}',`);
    }
    
    if (usuario.empresa) {
      console.log(`  empresa: '${usuario.empresa}',`);
      console.log(`  cargo: '${usuario.cargo}',`);
    }
    
    console.log(`});`);
    console.log('');
  });
};

// Ejecutar funciones
console.log('🚀 Iniciando verificación de usuarios del sistema...\n');

crearUsuariosSistema()
  .then(() => {
    verificarCredenciales();
    generarCodigoFirebase();
    
    console.log('\n🎯 RESUMEN:');
    console.log('1. ✅ Estructura de usuarios verificada');
    console.log('2. ✅ Credenciales listadas');
    console.log('3. ✅ Código Firebase generado');
    console.log('');
    console.log('📋 PRÓXIMOS PASOS:');
    console.log('1. Verificar que los usuarios existan en Firebase');
    console.log('2. Si no existen, crearlos usando el código generado');
    console.log('3. Probar las credenciales en la aplicación');
    console.log('');
    console.log('🔧 SOLUCIÓN RÁPIDA:');
    console.log('Si los usuarios no funcionan, es porque no están en Firebase.');
    console.log('Necesitas crearlos manualmente o usar el código generado.');
  })
  .catch(error => {
    console.error('❌ Error:', error);
  });