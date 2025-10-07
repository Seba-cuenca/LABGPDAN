const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'client', 'src', 'components', 'ClienteDashboard.js');
let content = fs.readFileSync(filePath, 'utf8');

// Reemplazar la línea problemática
const oldLine = `    const horaActual = \`\${hh}:\${mm}\`;`;
const newLines = `    const horaActual = hh + ':' + mm;`;

if (content.includes(oldLine)) {
  content = content.replace(oldLine, newLines);
  fs.writeFileSync(filePath, content, 'utf8');
  console.log('✅ Template literal reemplazado exitosamente en línea 152!');
} else {
  console.log('❌ No se encontró el texto exact. Buscando variantes...');
  
  // Intentar encontrar cualquier línea similar
  if (content.includes('horaActual = `${hh}:${mm}`')) {
    content = content.replace(/horaActual = `\$\{hh\}:\$\{mm\}`/g, "horaActual = hh + ':' + mm");
    fs.writeFileSync(filePath, content, 'utf8');
    console.log('✅ Template literal reemplazado (variante)!');
  } else {
    console.log('❌ No se pudo encontrar el template literal para reemplazar');
  }
}
