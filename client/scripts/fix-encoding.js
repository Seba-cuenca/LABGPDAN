// Fix mojibake/encoding issues by normalizing to plain ASCII text in key UI files
// Usage: node client/scripts/fix-encoding.js

const fs = require('fs');
const path = require('path');

const files = [
  path.join(__dirname, '..', 'src', 'components', 'ClienteDashboard.js'),
  path.join(__dirname, '..', 'src', 'components', 'LaboratorioDashboard.js')
];

// Common mojibake sequences mapped to ASCII
const replacements = new Map([
  ['Ã¡','a'], ['Ã©','e'], ['Ã­','i'], ['Ã³','o'], ['Ãº','u'],
  ['Ã','A'], ['Ã‰','E'], ['Ã','I'], ['Ã“','O'], ['Ãš','U'],
  ['Ã±','n'], ['Ã‘','N'],
  ['Ã¼','u'], ['Ãœ','U'],
  // Punctuation/artifacts
  ['Ã‚',''], ['Â',''], ['â€“','-'], ['â€”','-'], ['â€¦','...'],
  ['â€œ','"'], ['â€','"'], ['â€˜',"'"], ['â€™',"'"], ['â€¢','- '],
  ['Ã“n','On'],
  // Common Spanish words seen corrupted
  ['GestiÃ³n','Gestion'], ['ActualizaciÃ³n','Actualizacion'], ['NotificaciÃ³n','Notificacion'], ['TelÃ©fono','Telefono'],
  ['SesiÃ³n','Sesion'], ['dÃ­as','dias'], ['mÃ­nima','minima'], ['anticipaciÃ³n','anticipacion'],
  ['RecepciÃ³n','Recepcion'], ['DescripciÃ³n','Descripcion'], ['AcciÃ³n','Accion']
]);

function normalize(content) {
  let out = content;
  for (const [bad, good] of replacements) {
    out = out.split(bad).join(good);
  }
  return out;
}

let totalChanges = 0;

for (const f of files) {
  try {
    if (!fs.existsSync(f)) continue;
    const original = fs.readFileSync(f, 'utf8');
    const fixed = normalize(original);
    if (fixed !== original) {
      fs.writeFileSync(f, fixed, 'utf8');
      console.log('Fixed encoding in:', f);
      totalChanges++;
    } else {
      console.log('No changes needed for:', f);
    }
  } catch (e) {
    console.error('Error fixing file', f, e.message);
  }
}

console.log('Encoding fix completed. Files changed:', totalChanges);
