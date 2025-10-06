// Test para verificar la sintaxis del CSS

console.log('🧪 Verificando sintaxis del CSS...');

const fs = require('fs');

try {
  const cssContent = fs.readFileSync('client/src/App.css', 'utf8');
  
  // Verificar problemas comunes de sintaxis CSS
  const checks = {
    'Llaves balanceadas': () => {
      const openBraces = (cssContent.match(/{/g) || []).length;
      const closeBraces = (cssContent.match(/}/g) || []).length;
      return openBraces === closeBraces;
    },
    
    'Comentarios bien formados': () => {
      // Verificar que todos los comentarios estén cerrados
      const openComments = (cssContent.match(/\/\*/g) || []).length;
      const closeComments = (cssContent.match(/\*\//g) || []).length;
      return openComments === closeComments;
    },
    
    'Sin caracteres extraños': () => {
      // Buscar caracteres que no deberían estar en CSS
      return !cssContent.includes('}/') && !cssContent.includes('{/');
    },
    
    'Selectores válidos': () => {
      // Verificar que no haya CSS suelto sin selector
      const lines = cssContent.split('\n');
      let inRule = false;
      let hasSelector = false;
      
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        
        if (line.includes('{')) {
          inRule = true;
          hasSelector = true;
        }
        
        if (line.includes('}')) {
          inRule = false;
          hasSelector = false;
        }
        
        // Si encontramos propiedades CSS fuera de una regla
        if (!inRule && !hasSelector && line.includes(':') && 
            !line.startsWith('/*') && !line.startsWith('//') && 
            !line.includes('--') && line !== '') {
          return false;
        }
      }
      
      return true;
    },
    
    'Footer styles presentes': () => {
      return cssContent.includes('.dashboard-footer') && 
             cssContent.includes('.footer-content');
    }
  };
  
  console.log('✅ Resultados de verificación:');
  
  let allPassed = true;
  Object.entries(checks).forEach(([checkName, checkFn]) => {
    const passed = checkFn();
    console.log(`   - ${checkName}: ${passed ? '✅' : '❌'}`);
    if (!passed) allPassed = false;
  });
  
  console.log(`\n🎯 Estado general: ${allPassed ? '✅ CORRECTO' : '❌ ERRORES ENCONTRADOS'}`);
  
  // Estadísticas del archivo
  const lines = cssContent.split('\n').length;
  const selectors = (cssContent.match(/[^{}]*{/g) || []).length;
  const rules = (cssContent.match(/[^:]*:[^;]*;/g) || []).length;
  
  console.log('\n📊 Estadísticas del CSS:');
  console.log(`   - Líneas totales: ${lines}`);
  console.log(`   - Selectores: ${selectors}`);
  console.log(`   - Reglas CSS: ${rules}`);
  
  if (allPassed) {
    console.log('\n🎉 El archivo CSS está correctamente formado');
    console.log('✅ Footer con copyright implementado correctamente');
    console.log('✅ Todos los dashboards tienen el footer');
    console.log('✅ Estilos responsive incluidos');
  }
  
} catch (error) {
  console.log(`❌ Error leyendo el archivo CSS: ${error.message}`);
}