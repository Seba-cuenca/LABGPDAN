// Utilidad para crear usuarios del sistema en Firebase
import { userService } from '../services/firebaseService';

// Usuarios predefinidos del sistema
const SYSTEM_USERS = [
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
  },
  {
    username: 'herman',
    role: 'transportista',
    activo: true,
    nombre: 'Herman',
    email: 'herman@gpdan.com',
    telefono: '',
    empresa: 'GPDAN Argentina',
    cargo: 'Transportista',
    password: 'herman123'
  }
];

// Función para crear usuarios del sistema
export const createSystemUsers = async () => {
  console.log('🔧 Creando usuarios del sistema en Firebase...');
  
  try {
    // Obtener usuarios existentes
    const existingUsers = await userService.getUsers();
    const existingUsernames = existingUsers.map(u => u.username);
    
    let createdCount = 0;
    let skippedCount = 0;
    
    for (const userData of SYSTEM_USERS) {
      if (existingUsernames.includes(userData.username)) {
        console.log(`⏭️ Usuario ${userData.username} ya existe, omitiendo...`);
        skippedCount++;
        continue;
      }
      
      try {
        await userService.createUser(userData);
        console.log(`✅ Usuario ${userData.username} creado exitosamente`);
        createdCount++;
      } catch (error) {
        console.error(`❌ Error creando usuario ${userData.username}:`, error);
      }
    }
    
    console.log(`\n🎉 Proceso completado:`);
    console.log(`   - Usuarios creados: ${createdCount}`);
    console.log(`   - Usuarios omitidos (ya existían): ${skippedCount}`);
    console.log(`   - Total usuarios del sistema: ${SYSTEM_USERS.length}`);
    
    return { created: createdCount, skipped: skippedCount, total: SYSTEM_USERS.length };
    
  } catch (error) {
    console.error('❌ Error en el proceso de creación de usuarios:', error);
    throw error;
  }
};

// Función para verificar usuarios del sistema
export const verifySystemUsers = async () => {
  console.log('🔍 Verificando usuarios del sistema...');
  
  try {
    const existingUsers = await userService.getUsers();
    const existingUsernames = existingUsers.map(u => u.username);
    
    const missingUsers = SYSTEM_USERS.filter(u => !existingUsernames.includes(u.username));
    const presentUsers = SYSTEM_USERS.filter(u => existingUsernames.includes(u.username));
    
    console.log(`\n📊 Estado de usuarios del sistema:`);
    console.log(`   - Usuarios presentes: ${presentUsers.length}`);
    console.log(`   - Usuarios faltantes: ${missingUsers.length}`);
    
    if (presentUsers.length > 0) {
      console.log(`\n✅ Usuarios presentes:`);
      presentUsers.forEach(u => {
        console.log(`   - ${u.username} (${u.role})`);
      });
    }
    
    if (missingUsers.length > 0) {
      console.log(`\n❌ Usuarios faltantes:`);
      missingUsers.forEach(u => {
        console.log(`   - ${u.username} (${u.role})`);
      });
    }
    
    return {
      present: presentUsers,
      missing: missingUsers,
      allPresent: missingUsers.length === 0
    };
    
  } catch (error) {
    console.error('❌ Error verificando usuarios:', error);
    throw error;
  }
};

// Credenciales para referencia
export const SYSTEM_CREDENTIALS = {
  'admin': 'admin123',
  'laboratorio1': 'lab123',
  'laboratorio2': 'lab123',
  'laboratorio3': 'lab123',
  'laboratorio4': 'lab123',
  'comercial': 'comercial123',
  'cliente1': 'cliente123',
  'herman': 'herman123'
};

// Función para mostrar credenciales
export const showCredentials = () => {
  console.log('\n🔐 Credenciales del sistema:');
  Object.entries(SYSTEM_CREDENTIALS).forEach(([username, password]) => {
    const user = SYSTEM_USERS.find(u => u.username === username);
    console.log(`${username} / ${password} (${user?.role})`);
  });
};

export default { createSystemUsers, verifySystemUsers, showCredentials, SYSTEM_CREDENTIALS };