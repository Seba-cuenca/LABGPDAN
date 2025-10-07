const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'client', 'src', 'components', 'ClienteDashboard.js');
let lines = fs.readFileSync(filePath, 'utf8').split('\n');

// Encontrar la línea que contiene "const getUserConfig"
let startIdx = -1;
let endIdx = -1;

for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('const getUserConfig = () => {')) {
    startIdx = i;
    // Buscar el cierre de la función (líneas vacías o siguiente función)
    let braceCount = 0;
    for (let j = i; j < lines.length; j++) {
      if (lines[j].includes('{')) braceCount++;
      if (lines[j].includes('}')) braceCount--;
      if (braceCount === 0 && j > i) {
        endIdx = j;
        break;
      }
    }
    break;
  }
}

if (startIdx !== -1 && endIdx !== -1) {
  console.log(`Encontrado getUserConfig en líneas ${startIdx} a ${endIdx}`);
  
  const newFunction = [
    '  const getUserConfig = () => {',
    '    try {',
    '      const userData = localStorage.getItem(\'user\');',
    '      if (!userData) return getDefaultConfig();',
    '      const u = JSON.parse(userData);',
    '      if (!u || typeof u !== \'object\') return getDefaultConfig();',
    '      return u.configPedido || getDefaultConfig();',
    '    } catch (error) {',
    '      console.error(\'Error obteniendo configuración de usuario:\', error);',
    '      return getDefaultConfig();',
    '    }',
    '  };',
    '',
    '  const getDefaultConfig = () => {',
    '    return {',
    '      autoRepetir: false,',
    '      frecuencia: \'semanal\',',
    '      produceTodosLosDias: true,',
    '      anticipacionHoras: 24,',
    '      diasLlegadaActivos: [\'martes\',\'miercoles\',\'jueves\',\'viernes\',\'sabado\',\'domingo\'],',
    '      razasPermitidas: [\'yorkshire\', \'duroc\', \'landrace\'],',
    '      limites: {',
    '        lunes:    { hasta: \'23:00\', cortes: [{ llegada: \'martes\', hasta: \'12:00\' }] },',
    '        martes:   { hasta: \'12:00\', cortes: [{ llegada: \'miercoles\', hasta: \'12:00\' }] },',
    '        miercoles:{ hasta: \'23:00\', cortes: [{ llegada: \'jueves\', hasta: \'23:00\' }] },',
    '        jueves:   { hasta: \'23:00\', cortes: [{ llegada: \'viernes\', hasta: \'23:00\' }] },',
    '        viernes:  { hasta: \'20:00\', cortes: [{ llegada: \'sabado\', hasta: \'20:00\' }] },',
    '        sabado:   { hasta: \'00:00\', cortes: [] },',
    '        domingo:  { hasta: \'23:00\', cortes: [{ llegada: \'lunes\', hasta: \'23:00\' }] }',
    '      }',
    '    };',
    '  };'
  ];
  
  // Reemplazar las líneas
  const before = lines.slice(0, startIdx);
  const after = lines.slice(endIdx + 1);
  const newLines = [...before, ...newFunction, ...after];
  
  fs.writeFileSync(filePath, newLines.join('\n'), 'utf8');
  console.log('✅ Función getUserConfig reemplazada exitosamente');
} else {
  console.log('❌ No se encontró la función getUserConfig');
}
