const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'client', 'src', 'components', 'ClienteDashboard.js');
let content = fs.readFileSync(filePath, 'utf8');

// Fix 1: Reemplazar línea 52 con versión safe
const oldLine52 = "  const razasPermitidas = getUserConfig().razasPermitidas || ['yorkshire', 'duroc', 'landrace'];";
const newLine52 = `  // Filtrar razas según configuración del cliente (PROTEGIDO)
  const getRazasPermitidasSafe = () => {
    try {
      const userData = localStorage.getItem('user');
      if (!userData) return ['yorkshire', 'duroc', 'landrace'];
      const u = JSON.parse(userData);
      return u?.configPedido?.razasPermitidas || ['yorkshire', 'duroc', 'landrace'];
    } catch (error) {
      console.warn('Error obteniendo razas permitidas:', error);
      return ['yorkshire', 'duroc', 'landrace'];
    }
  };
  const razasPermitidas = getRazasPermitidasSafe();`;

content = content.replace(oldLine52, newLine52);

// Fix 2: Wrap getUserConfig con try-catch
const oldGetUserConfig = `  const getUserConfig = () => {
    const u = JSON.parse(localStorage.getItem('user')) || {};
    return (
      u.configPedido || {`;

const newGetUserConfig = `  const getUserConfig = () => {
    try {
      const userData = localStorage.getItem('user');
      if (!userData) return getDefaultConfig();
      const u = JSON.parse(userData);
      return u.configPedido || getDefaultConfig();
    } catch (error) {
      console.error('Error obteniendo configuración:', error);
      return getDefaultConfig();
    }
  };

  const getDefaultConfig = () => {
    return {`;

content = content.replace(oldGetUserConfig, newGetUserConfig);

// Fix 3: Cerrar correctamente getDefaultConfig
const oldClosing = `      }
    );
  };`;

const newClosing = `      }
    };
  };`;

content = content.replace(oldClosing, newClosing);

// Escribir archivo
fs.writeFileSync(filePath, content, 'utf8');
console.log('✅ Archivo ClienteDashboard.js corregido exitosamente');
