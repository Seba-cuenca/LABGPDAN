const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'client', 'src', 'components', 'ClienteDashboard.js');
let content = fs.readFileSync(filePath, 'utf8');

// Agregar console.logs en handleSubmit para debug
const oldHandleSubmit = `  const handleSubmit = async () => {
    setLoading(true);
    setMessage('');

    // Verificar si se pueden realizar pedidos
    const verificacion = puedeRealizarPedidos();
    if (!verificacion.puede) {`;

const newHandleSubmit = `  const handleSubmit = async () => {
    console.log('🔵 handleSubmit llamado');
    console.log('📦 Items en pedido:', newPedido.items);
    console.log('📅 Fecha llegada:', newPedido.fechaLlegadaDeseada);
    
    setLoading(true);
    setMessage('');

    // Verificar si se pueden realizar pedidos
    const verificacion = puedeRealizarPedidos();
    console.log('⏰ Verificación horarios:', verificacion);
    
    if (!verificacion.puede) {`;

content = content.replace(oldHandleSubmit, newHandleSubmit);

// Hacer que el botón muestre por qué está deshabilitado
const oldButton = `                <button 
                  type="button" 
                  className="btn btn-success btn-xs" 
                  disabled={loading || newPedido.items.length === 0}
                  onClick={handleSubmit}
                  style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
                >
                  {loading ? 'Creando...' : 'âœ… Crear Pedido'}
                </button>`;

const newButton = `                <button 
                  type="button" 
                  className="btn btn-success btn-xs" 
                  disabled={loading || newPedido.items.length === 0}
                  onClick={handleSubmit}
                  style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
                  title={newPedido.items.length === 0 ? 'Debe agregar al menos un item primero' : 'Crear pedido'}
                >
                  {loading ? 'Creando...' : newPedido.items.length === 0 ? '📦 Agregar Items Primero' : '✅ Crear Pedido'}
                </button>`;

content = content.replace(oldButton, newButton);

// Agregar mensaje más claro cuando no hay items
const oldValidateForm = `  const validateForm = () => {
    const errors = [];
    
    if (!newPedido.fechaLlegadaDeseada) errors.push('Debe seleccionar una fecha de llegada');
    if (newPedido.items.length === 0) errors.push('Debe agregar al menos un item al pedido');
    
    return errors;
  };`;

const newValidateForm = `  const validateForm = () => {
    const errors = [];
    
    if (!newPedido.fechaLlegadaDeseada) errors.push('Debe seleccionar una fecha de llegada');
    if (newPedido.items.length === 0) errors.push('Debe agregar al menos un item al pedido');
    
    console.log('📝 Validación formulario:', errors.length === 0 ? 'OK' : errors);
    
    return errors;
  };`;

content = content.replace(oldValidateForm, newValidateForm);

fs.writeFileSync(filePath, content, 'utf8');
console.log('✅ Logs de debug agregados a handleSubmit');
console.log('✅ Botón ahora muestra mensaje claro cuando está deshabilitado');
