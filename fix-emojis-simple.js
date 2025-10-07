const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'client', 'src', 'components', 'ClienteDashboard.js');
let content = fs.readFileSync(filePath, 'utf8');

// Reemplazar emojis corruptos uno por uno
content = content.replace(/ðŸ""/g, '🔔');
content = content.replace(/ðŸ"•/g, '🔕');
content = content.replace(/ðŸ"±/g, '📱');
content = content.replace(/ðŸ"‹/g, '📋');
content = content.replace(/âž•/g, '➕');
content = content.replace(/â‰Œ/g, '⏸');
content = content.replace(/ðŸ"/g, '🔍');
content = content.replace(/ðŸ—'ï¸/g, '🗑️');
content = content.replace(/ðŸ"„/g, '🔄');
content = content.replace(/ðŸ"/g, '🔒');
content = content.replace(/ðŸ'¤/g, '👤');
content = content.replace(/ðŸ"…/g, '📅');
content = content.replace(/ðŸ"/g, '📝');
content = content.replace(/ðŸ"Š/g, '📊');
content = content.replace(/ðŸŽ¯/g, '🎯');
content = content.replace(/ðŸš€/g, '🚀');
content = content.replace(/ðŸ"§/g, '🔧');
content = content.replace(/ðŸ"/g, '📈');
content = content.replace(/ðŸ"'/g, '📉');
content = content.replace(/ðŸš/g, '🚚');
content = content.replace(/ðŸ"/g, '📦');

// Guardar archivo
fs.writeFileSync(filePath, content, 'utf8');
console.log('✅ Emojis corregidos exitosamente');
