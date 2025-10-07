const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'client', 'src', 'components', 'ClienteDashboard.js');
let content = fs.readFileSync(filePath, 'utf8');

// Buscar la función getUserConfig y reemplazarla completamente
const regex = /const getUserConfig = \(\) => \{[\s\S]*?\n  \};\n\n  const getDayKey/;

const replacement = `const getUserConfig = () => {
    try {
      const userData = localStorage.getItem('user');
      if (!userData) return getDefaultConfig();
      const u = JSON.parse(userData);
      if (!u || typeof u !== 'object') return getDefaultConfig();
      return u.configPedido || getDefaultConfig();
    } catch (error) {
      console.error('Error obteniendo configuración de usuario:', error);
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

  const getDayKey`;

if (regex.test(content)) {
  content = content.replace(regex, replacement);
  fs.writeFileSync(filePath, content, 'utf8');
  console.log('✅ getUserConfig corregido exitosamente con regex');
} else {
  console.log('❌ No se encontró el patrón getUserConfig');
}
