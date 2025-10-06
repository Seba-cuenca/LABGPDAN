const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'client', 'src', 'components', 'LaboratorioDashboard.js');
let content = fs.readFileSync(filePath, 'utf8');

const searchText = `                        <button
                          className="btn btn-sm btn-primary"
                          onClick={() => abrirEmailOutlook(cliente)}
                        >
                          ✉️ Enviar Email
                        </button>
                      </div>`;

const botonEliminar = `                        <button
                          className="btn btn-sm btn-danger"
                          onClick={async () => {
                            const motivo = prompt('Ingrese el motivo de la eliminación:');
                            if (!motivo || motivo.trim().length === 0) {
                              if (motivo !== null) {
                                setMessage('❌ Debe especificar un motivo de eliminación');
                              }
                              return;
                            }
                            
                            if (!window.confirm(\`¿Eliminar cliente "\${cliente.razonSocial || cliente.nombreFantasia}"?\\n\\nMotivo: \${motivo}\`)) {
                              return;
                            }
                            
                            setLoading(true);
                            try {
                              await userService.updateUser(cliente.id, {
                                eliminado: true,
                                fechaEliminacion: new Date(),
                                motivoEliminacion: motivo,
                                eliminadoPor: user.username
                              });
                              setMessage(\`✅ Cliente eliminado: \${cliente.razonSocial || cliente.nombreFantasia}\`);
                              fetchClientes();
                            } catch (error) {
                              console.error('Error al eliminar cliente:', error);
                              setMessage(\`❌ Error: \${error.message}\`);
                            } finally {
                              setLoading(false);
                              setTimeout(() => setMessage(''), 3000);
                            }
                          }}
                        >
                          🗑️ Eliminar
                        </button>`;

const replacementText = `                        <button
                          className="btn btn-sm btn-primary"
                          onClick={() => abrirEmailOutlook(cliente)}
                        >
                          ✉️ Enviar Email
                        </button>
${botonEliminar}
                      </div>`;

if (content.includes(searchText)) {
  content = content.replace(searchText, replacementText);
  fs.writeFileSync(filePath, content, 'utf8');
  console.log('✅ Botón "Eliminar" agregado exitosamente!');
} else {
  console.log('❌ No se encontró el texto a reemplazar');
  console.log('Buscando solo el botón Enviar Email...');
  
  const searchSimpler = `✉️ Enviar Email`;
  if (content.includes(searchSimpler)) {
    console.log('✅ Encontrado! Revisa manualmente el archivo AGREGAR_BOTON_ELIMINAR_ADMIN.txt');
  } else {
    console.log('❌ No se encontró ni siquiera el texto simple');
  }
}
