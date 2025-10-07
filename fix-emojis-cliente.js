const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'client', 'src', 'components', 'ClienteDashboard.js');
let content = fs.readFileSync(filePath, 'utf8');

// Mapeo de emojis corruptos a correctos
const fixes = [
  ['ðŸ""', '🔔'],
  ['ðŸ"•', '🔕'],
  ['ðŸ"±', '📱'],
  ['ðŸ"‹', '📋'],
  ['âž•', '➕'],
  ['â‰Œ', '⏸️'],
  ['ðŸ"', '🔍'],
  ['â™»ï¸', '♻️'],
  ['âœ…', '✅'],
  ['â�',', '⚠️'],
  ['ðŸ—'ï¸', '🗑️'],
  ['ðŸ"„', '🔄'],
  ['ðŸ"', '🔒'],
  ['ðŸ'¤', '👤'],
  ['ðŸ"…', '📅'],
  ['ðŸ"', '📝'],
  ['ðŸ"Š', '📊'],
  ['ðŸŽ¯', '🎯'],
  ['ðŸš€', '🚀'],
  ['ðŸ"§', '🔧'],
  ['âš™ï¸', '⚙️'],
  ['ðŸ"', '📈'],
  ['ðŸ"'', '📉'],
  ['ðŸš', '🚚'],
  ['ðŸ�', '🏠'],
  ['ðŸ"', '📦'],
  ['âœ"ï¸', '✔️'],
  ['âœ–ï¸', '✖️'],
  ['â—', '❌'],
  ['ðŸ"Œ', '📌'],
];

// Aplicar todos los fixes
fixes.forEach(([corrupted, correct]) => {
  const regex = new RegExp(corrupted.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
  const before = content.length;
  content = content.replace(regex, correct);
  const after = content.length;
  if (before !== after) {
    console.log(`✅ Reemplazado: ${corrupted} → ${correct}`);
  }
});

// Guardar archivo
fs.writeFileSync(filePath, content, 'utf8');
console.log('\n✅ Emojis corregidos exitosamente en ClienteDashboard.js');
