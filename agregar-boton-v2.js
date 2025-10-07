const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'client', 'src', 'components', 'LaboratorioDashboard.js');
let content = fs.readFileSync(filePath, 'utf8');
const lines = content.split('\n');

// Buscar la línea que contiene "✉️ Enviar Email" y el cierre de botón
let targetIndex = -1;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('✉️ Enviar Email')) {
    // Buscar el cierre del botón (</button>)
    for (let j = i; j < i + 5; j++) {
      if (lines[j].trim() === '</button>') {
        targetIndex = j;
        break;
      }
    }
    if (targetIndex !== -1) break;
  }
}

if (targetIndex === -1) {
  console.log('❌ No se encontró la ubicación del botón Enviar Email');
  process.exit(1);
}

console.log(`✅ Encontrado en línea ${targetIndex + 1}`);

// Insertar el nuevo botón después del cierre del botón "Enviar Email"
const botonEliminar = [
  '                        <button',
  '                          className="btn btn-sm btn-danger"',
  '                          onClick={async () => {',
  '                            const motivo = prompt(\'Ingrese el motivo de la eliminación:\');',
  '                            if (!motivo || motivo.trim().length === 0) {',
  '                              if (motivo !== null) {',
  '                                setMessage(\'❌ Debe especificar un motivo de eliminación\');',
  '                              }',
  '                              return;',
  '                            }',
  '                            ',
  '                            if (!window.confirm(`¿Eliminar cliente "${cliente.razonSocial || cliente.nombreFantasia}"?\\n\\nMotivo: ${motivo}`)) {',
  '                              return;',
  '                            }',
  '                            ',
  '                            setLoading(true);',
  '                            try {',
  '                              await userService.updateUser(cliente.id, {',
  '                                eliminado: true,',
  '                                fechaEliminacion: new Date(),',
  '                                motivoEliminacion: motivo,',
  '                                eliminadoPor: user.username',
  '                              });',
  '                              setMessage(`✅ Cliente eliminado: ${cliente.razonSocial || cliente.nombreFantasia}`);',
  '                              fetchClientes();',
  '                            } catch (error) {',
  '                              console.error(\'Error al eliminar cliente:\', error);',
  '                              setMessage(`❌ Error: ${error.message}`);',
  '                            } finally {',
  '                              setLoading(false);',
  '                              setTimeout(() => setMessage(\'\'), 3000);',
  '                            }',
  '                          }}',
  '                        >',
  '                          🗑️ Eliminar',
  '                        </button>'
];

// Verificar si ya existe el botón
if (content.includes('🗑️ Eliminar') && content.includes('setMessage(\'❌ Debe especificar un motivo')) {
  console.log('⚠️ El botón ya parece existir en el archivo');
  process.exit(0);
}

// Insertar las nuevas líneas
lines.splice(targetIndex + 1, 0, ...botonEliminar);

// Escribir el archivo
const newContent = lines.join('\n');
fs.writeFileSync(filePath, newContent, 'utf8');

console.log('✅ Botón "🗑️ Eliminar" agregado exitosamente en línea', targetIndex + 2);
console.log('📝 Total de líneas agregadas:', botonEliminar.length);
