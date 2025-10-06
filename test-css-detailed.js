// Test detallado para encontrar problemas específicos en CSS

const fs = require('fs');

console.log('🔍 Análisis detallado del CSS...');

try {
  const cssContent = fs.readFileSync('client/src/App.css', 'utf8');
  const lines = cssContent.split('\n');
  
  console.log('🔎 Buscando problemas específicos...\n');
  
  let problemsFound = 0;
  
  // Buscar caracteres problemáticos
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineNum = i + 1;
    
    // Buscar }/ o {/
    if (line.includes('}/') || line.includes('{/')) {
      console.log(`❌ Línea ${lineNum}: Carácter problemático encontrado: ${line.trim()}`);
      problemsFound++;
    }
    
    // Buscar propiedades CSS fuera de reglas (muy básico)
    if (line.trim().match(/^[a-z-]+\s*:\s*[^;]+;\s*$/) && 
        !line.includes('--') && // No variables CSS
        i > 0 && 
        !lines[i-1].includes('{') && 
        !lines[i-1].trim().endsWith(',') &&
        !lines[i-1].trim().match(/^[^{}]*{/)) {
      
      // Verificar contexto - buscar hacia atrás por una regla abierta
      let foundOpenRule = false;
      for (let j = i - 1; j >= 0; j--) {
        if (lines[j].includes('}')) break;
        if (lines[j].includes('{')) {
          foundOpenRule = true;
          break;
        }
      }
      
      if (!foundOpenRule) {
        console.log(`⚠️ Línea ${lineNum}: Posible propiedad CSS fuera de regla: ${line.trim()}`);
        problemsFound++;
      }
    }
  }
  
  if (problemsFound === 0) {
    console.log('✅ No se encontraron problemas obvios de sintaxis');
  } else {
    console.log(`\n❌ Se encontraron ${problemsFound} problemas potenciales`);
  }
  
  // Verificar balance de llaves por secciones
  console.log('\n📊 Análisis de balance de llaves:');
  let openBraces = 0;
  let maxNesting = 0;
  let currentNesting = 0;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const opens = (line.match(/{/g) || []).length;
    const closes = (line.match(/}/g) || []).length;
    
    currentNesting += opens - closes;
    maxNesting = Math.max(maxNesting, currentNesting);
    
    if (currentNesting < 0) {
      console.log(`❌ Línea ${i + 1}: Llave de cierre sin apertura: ${line.trim()}`);
      problemsFound++;
    }
  }
  
  console.log(`   - Nivel máximo de anidación: ${maxNesting}`);
  console.log(`   - Balance final: ${currentNesting === 0 ? '✅ Correcto' : '❌ Desbalanceado'}`);
  
  // Verificar que el footer esté presente
  console.log('\n📄 Verificación del footer:');
  const hasFooterClass = cssContent.includes('.dashboard-footer');
  const hasFooterContent = cssContent.includes('.footer-content');
  const hasResponsiveFooter = cssContent.includes('Responsive para footer');
  
  console.log(`   - Clase .dashboard-footer: ${hasFooterClass ? '✅' : '❌'}`);
  console.log(`   - Clase .footer-content: ${hasFooterContent ? '✅' : '❌'}`);
  console.log(`   - Responsive footer: ${hasResponsiveFooter ? '✅' : '❌'}`);
  
  console.log(`\n🎯 Resumen: ${problemsFound === 0 ? '✅ CSS VÁLIDO' : `❌ ${problemsFound} PROBLEMAS ENCONTRADOS`}`);
  
} catch (error) {
  console.log(`❌ Error: ${error.message}`);
}