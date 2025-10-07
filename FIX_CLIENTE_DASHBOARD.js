// SOLUCIÓN PARA PANTALLA VIOLETA - ClienteDashboard.js
// Reemplazar la línea 52 con esto:

// ANTES (LÍNEA 52 - CAUSA ERROR):
// const razasPermitidas = getUserConfig().razasPermitidas || ['yorkshire', 'duroc', 'landrace'];

// DESPUÉS (REEMPLAZAR CON ESTO):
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
const razasPermitidas = getRazasPermitidasSafe();

// TAMBIÉN AGREGAR ESTO EN getUserConfig() (línea 112):
const getUserConfig = () => {
  try {
    const userData = localStorage.getItem('user');
    if (!userData) {
      return {
        autoRepetir: false,
        frecuencia: 'semanal',
        produceTodosLosDias: true,
        anticipacionHoras: 24,
        diasLlegadaActivos: ['martes','miercoles','jueves','viernes','sabado','domingo'],
        razasPermitidas: ['yorkshire', 'duroc', 'landrace'],
        limites: {
          lunes: { hasta: '23:00', cortes: [{ llegada: 'martes', hasta: '12:00' }] },
          martes: { hasta: '12:00', cortes: [{ llegada: 'miercoles', hasta: '12:00' }] },
          miercoles: { hasta: '23:00', cortes: [{ llegada: 'jueves', hasta: '23:00' }] },
          jueves: { hasta: '23:00', cortes: [{ llegada: 'viernes', hasta: '23:00' }] },
          viernes: { hasta: '20:00', cortes: [{ llegada: 'sabado', hasta: '20:00' }] },
          sabado: { hasta: '00:00', cortes: [] },
          domingo: { hasta: '23:00', cortes: [{ llegada: 'lunes', hasta: '23:00' }] }
        }
      };
    }
    const u = JSON.parse(userData);
    return u.configPedido || {
      autoRepetir: false,
      frecuencia: 'semanal',
      produceTodosLosDias: true,
      anticipacionHoras: 24,
      diasLlegadaActivos: ['martes','miercoles','jueves','viernes','sabado','domingo'],
      razasPermitidas: ['yorkshire', 'duroc', 'landrace'],
      limites: {
        lunes: { hasta: '23:00', cortes: [{ llegada: 'martes', hasta: '12:00' }] },
        martes: { hasta: '12:00', cortes: [{ llegada: 'miercoles', hasta: '12:00' }] },
        miercoles: { hasta: '23:00', cortes: [{ llegada: 'jueves', hasta: '23:00' }] },
        jueves: { hasta: '23:00', cortes: [{ llegada: 'viernes', hasta: '23:00' }] },
        viernes: { hasta: '20:00', cortes: [{ llegada: 'sabado', hasta: '20:00' }] },
        sabado: { hasta: '00:00', cortes: [] },
        domingo: { hasta: '23:00', cortes: [{ llegada: 'lunes', hasta: '23:00' }] }
      }
    };
  } catch (error) {
    console.error('Error parseando configuración de usuario:', error);
    return {
      autoRepetir: false,
      frecuencia: 'semanal',
      produceTodosLosDias: true,
      anticipacionHoras: 24,
      diasLlegadaActivos: ['martes','miercoles','jueves','viernes','sabado','domingo'],
      razasPermitidas: ['yorkshire', 'duroc', 'landrace'],
      limites: {
        lunes: { hasta: '23:00', cortes: [{ llegada: 'martes', hasta: '12:00' }] },
        martes: { hasta: '12:00', cortes: [{ llegada: 'miercoles', hasta: '12:00' }] },
        miercoles: { hasta: '23:00', cortes: [{ llegada: 'jueves', hasta: '23:00' }] },
        jueves: { hasta: '23:00', cortes: [{ llegada: 'viernes', hasta: '23:00' }] },
        viernes: { hasta: '20:00', cortes: [{ llegada: 'sabado', hasta: '20:00' }] },
        sabado: { hasta: '00:00', cortes: [] },
        domingo: { hasta: '23:00', cortes: [{ llegada: 'lunes', hasta: '23:00' }] }
      }
    };
  }
};
