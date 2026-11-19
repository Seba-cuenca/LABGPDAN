import jsPDF from 'jspdf';
import QRCode from 'qrcode';

// Función para agregar header con logo GPDAN/DANBRED
const addGPDANHeader = (pdf, titulo = 'REPORTE GPDAN') => {
  const pageWidth = pdf.internal.pageSize.width;
  const margin = 20;
  let yPosition = 20;

  // Logo GPDAN/DANBRED (simulado con texto estilizado)
  pdf.setFontSize(24);
  pdf.setTextColor(139, 21, 56); // Color bordo GPDAN
  pdf.text('GPDAN', margin, yPosition);
  
  pdf.setFontSize(16);
  pdf.setTextColor(212, 175, 55); // Color dorado
  pdf.text('DANBRED', margin + 45, yPosition);
  
  // Subtítulo
  pdf.setFontSize(10);
  pdf.setTextColor(0, 0, 0);
  pdf.text('Argentina - Sistema de Gestión de Laboratorio', margin, yPosition + 8);
  
  // Línea separadora
  pdf.setDrawColor(139, 21, 56);
  pdf.setLineWidth(0.5);
  pdf.line(margin, yPosition + 15, pageWidth - margin, yPosition + 15);
  
  // Título del documento
  pdf.setFontSize(14);
  pdf.setTextColor(139, 21, 56);
  pdf.text(titulo, margin, yPosition + 25);
  
  return yPosition + 35; // Retorna la posición Y donde continuar
};

// Función para obtener estadísticas del animal
const getAnimalStats = async (animalId, pedidos) => {
  if (!animalId || !pedidos) return null;
  
  // Filtrar pedidos del animal específico
  const pedidosAnimal = pedidos.filter(p => p.animalId === animalId);
  
  if (pedidosAnimal.length === 0) return null;
  
  const ahora = new Date();
  const inicioSemana = new Date(ahora.getTime() - (7 * 24 * 60 * 60 * 1000));
  const inicioMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1);
  const inicioAno = new Date(ahora.getFullYear(), 0, 1);
  const hoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  
  // Calcular estadísticas por período
  const estadisticasPorMes = {};
  const estadisticasPorSemana = {};
  let dosisHoy = 0;
  let dosisSemana = 0;
  let dosisMes = 0;
  let dosisAno = 0;
  let muestrasHoy = 0;
  let muestrasSemana = 0;
  let muestrasMes = 0;
  let muestrasAno = 0;
  
  pedidosAnimal.forEach(pedido => {
    const fechaPedido = new Date(pedido.fechaPedido);
    const mesAno = `${fechaPedido.getMonth() + 1}/${fechaPedido.getFullYear()}`;
    const semanaAno = `S${Math.ceil(fechaPedido.getDate() / 7)}-${fechaPedido.getMonth() + 1}/${fechaPedido.getFullYear()}`;
    
    // Calcular dosis del pedido (considerando items múltiples)
    let dosisDelPedido = 0;
    if (pedido.items && pedido.items.length > 0) {
      dosisDelPedido = pedido.items.reduce((sum, item) => sum + (parseInt(item.cantidad) || 0), 0);
    } else {
      dosisDelPedido = parseInt(pedido.cantidad) || 0;
    }
    
    // Por mes
    if (!estadisticasPorMes[mesAno]) {
      estadisticasPorMes[mesAno] = { cantidad: 0, dosis: 0 };
    }
    estadisticasPorMes[mesAno].cantidad += 1;
    estadisticasPorMes[mesAno].dosis += dosisDelPedido;
    
    // Por semana
    if (!estadisticasPorSemana[semanaAno]) {
      estadisticasPorSemana[semanaAno] = { cantidad: 0, dosis: 0 };
    }
    estadisticasPorSemana[semanaAno].cantidad += 1;
    estadisticasPorSemana[semanaAno].dosis += dosisDelPedido;
    
    // Estadísticas por período específico
    if (fechaPedido >= hoy && fechaPedido < new Date(hoy.getTime() + 24 * 60 * 60 * 1000)) {
      dosisHoy += dosisDelPedido;
      muestrasHoy += 1;
    }
    
    if (fechaPedido >= inicioSemana) {
      dosisSemana += dosisDelPedido;
      muestrasSemana += 1;
    }
    
    if (fechaPedido >= inicioMes) {
      dosisMes += dosisDelPedido;
      muestrasMes += 1;
    }
    
    if (fechaPedido >= inicioAno) {
      dosisAno += dosisDelPedido;
      muestrasAno += 1;
    }
  });
  
  return {
    totalMuestras: pedidosAnimal.length,
    totalDosis: pedidosAnimal.reduce((sum, p) => {
      if (p.items && p.items.length > 0) {
        return sum + p.items.reduce((itemSum, item) => itemSum + (parseInt(item.cantidad) || 0), 0);
      }
      return sum + (parseInt(p.cantidad) || 0);
    }, 0),
    ultimaExtraccion: pedidosAnimal.sort((a, b) => new Date(b.fechaPedido) - new Date(a.fechaPedido))[0].fechaPedido,
    estadisticasPorMes,
    estadisticasPorSemana,
    razasUtilizadas: [...new Set(pedidosAnimal.map(p => p.raza))],
    estadoActual: pedidosAnimal[0].estado,
    // Nuevas estadísticas por período
    estadisticasPeriodo: {
      hoy: { muestras: muestrasHoy, dosis: dosisHoy },
      semana: { muestras: muestrasSemana, dosis: dosisSemana },
      mes: { muestras: muestrasMes, dosis: dosisMes },
      ano: { muestras: muestrasAno, dosis: dosisAno }
    },
    promedios: {
      dosisPromedioPorMuestra: pedidosAnimal.length > 0 ? Math.round((pedidosAnimal.reduce((sum, p) => {
        if (p.items && p.items.length > 0) {
          return sum + p.items.reduce((itemSum, item) => itemSum + (parseInt(item.cantidad) || 0), 0);
        }
        return sum + (parseInt(p.cantidad) || 0);
      }, 0) / pedidosAnimal.length) * 10) / 10 : 0,
      muestrasPromedioPorMes: pedidosAnimal.length > 0 ? Math.round((pedidosAnimal.length / Object.keys(estadisticasPorMes).length) * 10) / 10 : 0
    }
  };
};

// Función para obtener el número de pedido con el prefijo correcto según AGD/GPDAN
const getNumeroPedidoConPrefijo = (pedido) => {
  let numOriginal = pedido.numeroPedido || '';
  // Quitar prefijos conocidos si ya los tiene
  let baseNumber = numOriginal.replace(/^(GPAGD|GP|AG)/, '');
  
  if (!baseNumber) {
    baseNumber = numOriginal;
  }
  
  // Solo 4 dígitos numéricos luego de las letras
  baseNumber = baseNumber.substring(0, 4);
  
  const items = (pedido.items && pedido.items.length > 0) ? pedido.items : [pedido];
  const hasAgd = items.some(item => item.agd);
  const hasGpdan = items.some(item => !item.agd);
  
  if (hasAgd && hasGpdan) {
    return `GPAGD${baseNumber}`;
  } else if (hasAgd) {
    return `AG${baseNumber}`;
  } else {
    return `GP${baseNumber}`;
  }
};

export const generatePedidoPDF = async (pedido, cliente, todosPedidos = []) => {
  const pdf = new jsPDF();
  
  // Configuración
  const pageWidth = pdf.internal.pageSize.width;
  const margin = 20;
  
  const numeroPedidoConPrefijo = getNumeroPedidoConPrefijo(pedido);
  
  // Header con logo GPDAN/DANBRED
  let yPosition = addGPDANHeader(pdf, `REPORTE DE PEDIDO - ${numeroPedidoConPrefijo}`);
  
  yPosition += 10;

  // Información del cliente
  pdf.setFontSize(12);
  pdf.setTextColor(0, 0, 0);
  pdf.text('INFORMACIÓN DEL CLIENTE:', margin, yPosition);
  yPosition += 10;
  
  pdf.setFontSize(10);
  pdf.text(`Empresa: ${cliente?.empresa || 'N/A'}`, margin + 10, yPosition);
  yPosition += 8;
  pdf.text(`CUIT: ${cliente?.cuit || 'N/A'}`, margin + 10, yPosition);
  yPosition += 8;
  pdf.text(`Email: ${cliente?.email || 'N/A'}`, margin + 10, yPosition);
  yPosition += 8;
  pdf.text(`Teléfono: ${cliente?.telefono || 'N/A'}`, margin + 10, yPosition);
  
  yPosition += 20;

  // Información del pedido
  pdf.setFontSize(12);
  pdf.setTextColor(139, 21, 56);
  pdf.text('DETALLES DEL PEDIDO:', margin, yPosition);
  yPosition += 10;
  
  pdf.setFontSize(10);
  pdf.setTextColor(0, 0, 0);
  pdf.text(`Número de Pedido: ${getNumeroPedidoConPrefijo(pedido)}`, margin + 10, yPosition);
  yPosition += 8;
  pdf.text(`Raza: ${pedido.raza}`, margin + 10, yPosition);
  yPosition += 8;
  pdf.text(`Cantidad: ${pedido.cantidad} dosis`, margin + 10, yPosition);
  yPosition += 8;
  pdf.text(`Tipo de Dosis: ${pedido.tipoDosis}`, margin + 10, yPosition);
  yPosition += 8;
  pdf.text(`Estado: ${pedido.estado.replace('_', ' ').toUpperCase()}`, margin + 10, yPosition);
  yPosition += 8;
  pdf.text(`Fecha de Pedido: ${new Date(pedido.fechaPedido).toLocaleDateString('es-AR')}`, margin + 10, yPosition);
  yPosition += 8;
  pdf.text(`Fecha Deseada: ${new Date(pedido.fechaLlegadaDeseada).toLocaleDateString('es-AR')}`, margin + 10, yPosition);
  
  yPosition += 20;

  // Información del animal
  if (pedido.animalId) {
    pdf.setFontSize(12);
    pdf.setTextColor(139, 21, 56);
    pdf.text('INFORMACIÓN DEL ANIMAL:', margin, yPosition);
    yPosition += 10;
    
    pdf.setFontSize(10);
    pdf.setTextColor(0, 0, 0);
    pdf.text(`ID/Caravana: ${pedido.animalId}`, margin + 10, yPosition);
    yPosition += 8;
    pdf.text(`Nombre: ${pedido.animalNombre}`, margin + 10, yPosition);
    yPosition += 8;
    if (pedido.animalRaza) {
      pdf.text(`Raza del Animal: ${pedido.animalRaza}`, margin + 10, yPosition);
      yPosition += 8;
    }
    if (pedido.animalEdad) {
      pdf.text(`Edad: ${pedido.animalEdad} meses`, margin + 10, yPosition);
      yPosition += 8;
    }
    if (pedido.animalPeso) {
      pdf.text(`Peso: ${pedido.animalPeso} kg`, margin + 10, yPosition);
      yPosition += 8;
    }
    if (pedido.propietario) {
      pdf.text(`Propietario: ${pedido.propietario}`, margin + 10, yPosition);
      yPosition += 8;
    }
    
    // Información de cruce si aplica
    if (pedido.esCruce && pedido.animal2Id) {
      yPosition += 10;
      pdf.setFontSize(12);
      pdf.setTextColor(139, 21, 56);
      pdf.text('SEGUNDO ANIMAL (CRUCE):', margin, yPosition);
      yPosition += 10;
      
      pdf.setFontSize(10);
      pdf.setTextColor(0, 0, 0);
      pdf.text(`ID/Caravana: ${pedido.animal2Id}`, margin + 10, yPosition);
      yPosition += 8;
      pdf.text(`Nombre: ${pedido.animal2Nombre}`, margin + 10, yPosition);
      yPosition += 8;
      if (pedido.animal2Raza) {
        pdf.text(`Raza: ${pedido.animal2Raza}`, margin + 10, yPosition);
        yPosition += 8;
      }
    }
  }

  // Observaciones
  if (pedido.observaciones) {
    yPosition += 20;
    pdf.setFontSize(12);
    pdf.setTextColor(139, 21, 56);
    pdf.text('OBSERVACIONES:', margin, yPosition);
    yPosition += 10;
    
    pdf.setFontSize(10);
    pdf.setTextColor(0, 0, 0);
    const observaciones = pdf.splitTextToSize(pedido.observaciones, pageWidth - 2 * margin - 20);
    pdf.text(observaciones, margin + 10, yPosition);
    yPosition += observaciones.length * 6;
  }

  // Obtener estadísticas del animal si hay ID
  let animalStats = null;
  if (pedido.animalId && todosPedidos.length > 0) {
    animalStats = await getAnimalStats(pedido.animalId, todosPedidos);
  }

  // Generar código QR con información completa del animal
  const qrAnimalData = {
    animalId: pedido.animalId || 'N/A',
    nombre: pedido.animalNombre || 'N/A',
    raza: pedido.animalRaza || pedido.raza,
    edad: pedido.animalEdad || 'N/A',
    peso: pedido.animalPeso || 'N/A',
    propietario: pedido.propietario || 'N/A',
    totalMuestras: animalStats?.totalMuestras || 1,
    totalDosis: animalStats?.totalDosis || pedido.cantidad,
    ultimaExtraccion: animalStats?.ultimaExtraccion || pedido.fechaPedido,
    empresa: cliente?.empresa || 'GPDAN',
    telefono: cliente?.telefono || 'N/A',
    // Nuevas estadísticas detalladas
    estadisticas: animalStats?.estadisticasPeriodo ? {
      hoy: `${animalStats.estadisticasPeriodo.hoy.muestras} muestras, ${animalStats.estadisticasPeriodo.hoy.dosis} dosis`,
      semana: `${animalStats.estadisticasPeriodo.semana.muestras} muestras, ${animalStats.estadisticasPeriodo.semana.dosis} dosis`,
      mes: `${animalStats.estadisticasPeriodo.mes.muestras} muestras, ${animalStats.estadisticasPeriodo.mes.dosis} dosis`,
      ano: `${animalStats.estadisticasPeriodo.ano.muestras} muestras, ${animalStats.estadisticasPeriodo.ano.dosis} dosis`
    } : null,
    promedios: animalStats?.promedios || null,
    generado: new Date().toISOString()
  };
  
  const qrData = JSON.stringify(qrAnimalData);
  
  try {
    const qrCodeDataURL = await QRCode.toDataURL(qrData, {
      width: 120,
      margin: 2,
      color: {
        dark: '#8B1538',
        light: '#FFFFFF'
      }
    });
    
    // Verificar si necesitamos nueva página
    if (yPosition > pageHeight - 100) {
      pdf.addPage();
      yPosition = 30;
    }

    // Agregar QR al PDF con información detallada
    yPosition += 20;
    pdf.setFontSize(12);
    pdf.setTextColor(139, 21, 56);
    pdf.text('FICHA QR DEL ANIMAL - PARA CORRAL:', margin, yPosition);
    yPosition += 15;
    
    // QR más grande para mejor lectura
    pdf.addImage(qrCodeDataURL, 'PNG', margin + 10, yPosition, 40, 40);
    
    // Información al lado del QR con mejor espaciado
    pdf.setFontSize(9);
    pdf.setTextColor(0, 0, 0);
    pdf.text('Información en el QR:', margin + 60, yPosition + 5);
    pdf.text(`• ID Animal: ${pedido.animalId || 'N/A'}`, margin + 60, yPosition + 12);
    pdf.text(`• Nombre: ${pedido.animalNombre || 'N/A'}`, margin + 60, yPosition + 18);
    pdf.text(`• Raza: ${pedido.animalRaza || pedido.raza || 'N/A'}`, margin + 60, yPosition + 24);
    
    if (animalStats) {
      pdf.text(`• Total Muestras: ${animalStats.totalMuestras}`, margin + 60, yPosition + 30);
      pdf.text(`• Total Dosis: ${animalStats.totalDosis}`, margin + 60, yPosition + 36);
      
      // Estadísticas por período si están disponibles
      if (animalStats.estadisticasPeriodo) {
        pdf.text(`• Hoy: ${animalStats.estadisticasPeriodo.hoy.muestras}m, ${animalStats.estadisticasPeriodo.hoy.dosis}d`, margin + 60, yPosition + 42);
        pdf.text(`• Esta semana: ${animalStats.estadisticasPeriodo.semana.muestras}m, ${animalStats.estadisticasPeriodo.semana.dosis}d`, margin + 60, yPosition + 48);
      }
    }
    
    yPosition += 70; // Más espacio para las nuevas estadísticas
    
    // Estadísticas detalladas si están disponibles
    if (animalStats) {
      // Verificar si necesitamos nueva página
      if (yPosition > pageHeight - 120) {
        pdf.addPage();
        yPosition = 30;
      }

      pdf.setFontSize(12);
      pdf.setTextColor(139, 21, 56);
      pdf.text('ESTADÍSTICAS DE EXTRACCIÓN:', margin, yPosition);
      yPosition += 12;
      
      pdf.setFontSize(9);
      pdf.setTextColor(0, 0, 0);
      pdf.text(`Total de extracciones realizadas: ${animalStats.totalMuestras}`, margin + 10, yPosition);
      yPosition += 8;
      pdf.text(`Total de dosis producidas: ${animalStats.totalDosis}`, margin + 10, yPosition);
      yPosition += 8;
      pdf.text(`Última extracción: ${new Date(animalStats.ultimaExtraccion).toLocaleDateString('es-AR')}`, margin + 10, yPosition);
      yPosition += 8;
      pdf.text(`Razas utilizadas: ${animalStats.razasUtilizadas.join(', ')}`, margin + 10, yPosition);
      yPosition += 12;

      // Estadísticas por período
      if (animalStats.estadisticasPeriodo) {
        pdf.setFontSize(10);
        pdf.setTextColor(139, 21, 56);
        pdf.text('ESTADÍSTICAS POR PERÍODO:', margin, yPosition);
        yPosition += 10;
        
        pdf.setFontSize(9);
        pdf.setTextColor(0, 0, 0);
        pdf.text(`Hoy: ${animalStats.estadisticasPeriodo.hoy.muestras} extracciones, ${animalStats.estadisticasPeriodo.hoy.dosis} dosis`, margin + 10, yPosition);
        yPosition += 7;
        pdf.text(`Esta semana: ${animalStats.estadisticasPeriodo.semana.muestras} extracciones, ${animalStats.estadisticasPeriodo.semana.dosis} dosis`, margin + 10, yPosition);
        yPosition += 7;
        pdf.text(`Este mes: ${animalStats.estadisticasPeriodo.mes.muestras} extracciones, ${animalStats.estadisticasPeriodo.mes.dosis} dosis`, margin + 10, yPosition);
        yPosition += 7;
        pdf.text(`Este año: ${animalStats.estadisticasPeriodo.ano.muestras} extracciones, ${animalStats.estadisticasPeriodo.ano.dosis} dosis`, margin + 10, yPosition);
        yPosition += 12;
      }

      // Promedios
      if (animalStats.promedios) {
        pdf.setFontSize(10);
        pdf.setTextColor(139, 21, 56);
        pdf.text('PROMEDIOS:', margin, yPosition);
        yPosition += 10;
        
        pdf.setFontSize(9);
        pdf.setTextColor(0, 0, 0);
        pdf.text(`Dosis promedio por extracción: ${animalStats.promedios.dosisPromedioPorMuestra}`, margin + 10, yPosition);
        yPosition += 7;
        pdf.text(`Extracciones promedio por mes: ${animalStats.promedios.muestrasPromedioPorMes}`, margin + 10, yPosition);
        yPosition += 12;
      }
      
      yPosition += 5;
      
      // Estadísticas por mes (últimos 6 meses)
      const mesesRecientes = Object.entries(animalStats.estadisticasPorMes)
        .sort(([a], [b]) => new Date(b.split('/').reverse().join('-')) - new Date(a.split('/').reverse().join('-')))
        .slice(0, 6);
      
      if (mesesRecientes.length > 0) {
        pdf.setFontSize(10);
        pdf.setTextColor(139, 21, 56);
        pdf.text('EXTRACCIONES POR MES (últimos 6 meses):', margin, yPosition);
        yPosition += 8;
        
        pdf.setFontSize(8);
        pdf.setTextColor(0, 0, 0);
        mesesRecientes.forEach(([mes, stats]) => {
          pdf.text(`${mes}: ${stats.cantidad} extracciones, ${stats.dosis} dosis`, margin + 10, yPosition);
          yPosition += 6;
        });
      }
    }
    
    // Instrucciones para el QR
    yPosition += 10;
    pdf.setFontSize(8);
    pdf.setTextColor(100, 100, 100);
    pdf.text('INSTRUCCIONES: Escanee este código QR para acceder a la información completa del animal', margin, yPosition);
    pdf.text('incluyendo historial de extracciones, estadísticas y datos de contacto.', margin, yPosition + 6);
    
  } catch (error) {
    console.error('Error generando QR:', error);
    // QR de respaldo más simple
    yPosition += 20;
    pdf.setFontSize(12);
    pdf.setTextColor(139, 21, 56);
    pdf.text('INFORMACIÓN DEL ANIMAL:', margin, yPosition);
    yPosition += 10;
    pdf.setFontSize(10);
    pdf.setTextColor(0, 0, 0);
    pdf.text(`ID: ${pedido.animalId} - ${pedido.animalNombre}`, margin + 10, yPosition);
  }

  // Footer
  const pageHeight = pdf.internal.pageSize.height;
  pdf.setFontSize(8);
  pdf.setTextColor(100, 100, 100);
  pdf.text('GPDAN Argentina - Sistema de Gestión de Laboratorio', margin, pageHeight - 20);
  pdf.text(`Generado el: ${new Date().toLocaleString('es-AR')}`, margin, pageHeight - 10);

  return pdf;
};

// Función específica para generar ficha del animal para el corral
export const generateAnimalFichaPDF = async (pedido, cliente, todosPedidos = []) => {
  const pdf = new jsPDF();
  
  // Configuración para ficha más compacta
  const pageWidth = pdf.internal.pageSize.width;
  const margin = 15;
  
  // Header con logo GPDAN/DANBRED
  let yPosition = addGPDANHeader(pdf, `FICHA DEL ANIMAL - ${pedido.animalNombre || pedido.animalId}`);
  
  yPosition += 5;

  // Obtener estadísticas del animal
  let animalStats = null;
  if (pedido.animalId && todosPedidos.length > 0) {
    animalStats = await getAnimalStats(pedido.animalId, todosPedidos);
  }

  // Información básica del animal en formato destacado
  pdf.setFontSize(14);
  pdf.setTextColor(139, 21, 56);
  pdf.text(`ANIMAL: ${pedido.animalNombre || pedido.animalId}`, margin, yPosition);
  yPosition += 12;
  
  pdf.setFontSize(11);
  pdf.setTextColor(0, 0, 0);
  pdf.text(`ID/Caravana: ${pedido.animalId}`, margin, yPosition);
  pdf.text(`Raza: ${pedido.animalRaza || pedido.raza}`, pageWidth / 2, yPosition);
  yPosition += 10;
  
  if (pedido.animalEdad || pedido.animalPeso) {
    pdf.text(`Edad: ${pedido.animalEdad || 'N/A'} meses`, margin, yPosition);
    pdf.text(`Peso: ${pedido.animalPeso || 'N/A'} kg`, pageWidth / 2, yPosition);
    yPosition += 10;
  }
  
  pdf.text(`Propietario: ${pedido.propietario || 'N/A'}`, margin, yPosition);
  yPosition += 15;

  // Estadísticas de extracción
  if (animalStats) {
    pdf.setFontSize(12);
    pdf.setTextColor(139, 21, 56);
    pdf.text('HISTORIAL DE EXTRACCIONES:', margin, yPosition);
    yPosition += 10;
    
    pdf.setFontSize(10);
    pdf.setTextColor(0, 0, 0);
    pdf.text(`Total extracciones: ${animalStats.totalMuestras}`, margin, yPosition);
    pdf.text(`Total dosis: ${animalStats.totalDosis}`, pageWidth / 2, yPosition);
    yPosition += 8;
    
    pdf.text(`Última extracción: ${new Date(animalStats.ultimaExtraccion).toLocaleDateString('es-AR')}`, margin, yPosition);
    yPosition += 8;
    
    pdf.text(`Estado actual: ${animalStats.estadoActual.replace('_', ' ').toUpperCase()}`, margin, yPosition);
    yPosition += 15;
    
    // Tabla de extracciones por mes
    const mesesRecientes = Object.entries(animalStats.estadisticasPorMes)
      .sort(([a], [b]) => new Date(b.split('/').reverse().join('-')) - new Date(a.split('/').reverse().join('-')))
      .slice(0, 4);
    
    if (mesesRecientes.length > 0) {
      pdf.setFontSize(10);
      pdf.setTextColor(139, 21, 56);
      pdf.text('EXTRACCIONES POR MES:', margin, yPosition);
      yPosition += 8;
      
      // Crear tabla simple
      pdf.setFontSize(9);
      pdf.setTextColor(0, 0, 0);
      pdf.text('Mes/Año', margin, yPosition);
      pdf.text('Extracciones', margin + 40, yPosition);
      pdf.text('Dosis', margin + 80, yPosition);
      yPosition += 6;
      
      // Línea de separación
      pdf.setDrawColor(200, 200, 200);
      pdf.line(margin, yPosition, margin + 100, yPosition);
      yPosition += 4;
      
      mesesRecientes.forEach(([mes, stats]) => {
        pdf.text(mes, margin, yPosition);
        pdf.text(stats.cantidad.toString(), margin + 40, yPosition);
        pdf.text(stats.dosis.toString(), margin + 80, yPosition);
        yPosition += 6;
      });
      
      yPosition += 10;
    }
  }

  // Generar QR optimizado para escaneo
  const qrAnimalData = {
    tipo: 'ANIMAL_GPDAN',
    animalId: pedido.animalId || 'N/A',
    nombre: pedido.animalNombre || 'N/A',
    raza: pedido.animalRaza || pedido.raza || 'N/A',
    edad: pedido.animalEdad || 'N/A',
    peso: pedido.animalPeso || 'N/A',
    propietario: pedido.propietario || 'N/A',
    totalMuestras: animalStats?.totalMuestras || 1,
    totalDosis: animalStats?.totalDosis || pedido.cantidad || 0,
    ultimaExtraccion: animalStats?.ultimaExtraccion || pedido.fechaPedido,
    empresa: cliente?.empresa || 'GPDAN Argentina',
    telefono: cliente?.telefono || 'N/A',
    contacto: cliente?.email || 'info@gpdan.com',
    generado: new Date().toLocaleDateString('es-AR'),
    url: `https://gpdan.com/animal/${pedido.animalId}`
  };
  
  // Crear datos del QR más compactos para mejor escaneo
  const qrData = `GPDAN-ANIMAL:${pedido.animalId}|${pedido.animalNombre}|${pedido.animalRaza || pedido.raza}|${pedido.propietario}|${new Date().toLocaleDateString('es-AR')}`;
  
  try {
    const qrCodeDataURL = await QRCode.toDataURL(qrData, {
      width: 200,
      margin: 2,
      color: {
        dark: '#8B1538',
        light: '#FFFFFF'
      },
      errorCorrectionLevel: 'M'
    });
    
    // Posicionar QR en la esquina superior derecha para mejor uso
    const qrSize = 40;
    const qrX = pageWidth - margin - qrSize;
    const qrY = 45; // Posición fija en la parte superior
    
    // Marco para el QR
    pdf.setDrawColor(139, 21, 56);
    pdf.setLineWidth(0.5);
    pdf.rect(qrX - 2, qrY - 2, qrSize + 4, qrSize + 4);
    
    pdf.addImage(qrCodeDataURL, 'PNG', qrX, qrY, qrSize, qrSize);
    
    // Etiqueta del QR
    pdf.setFontSize(7);
    pdf.setTextColor(139, 21, 56);
    pdf.text('ESCANEAR', qrX + (qrSize / 2), qrY + qrSize + 8, { align: 'center' });
    pdf.text('PARA INFO', qrX + (qrSize / 2), qrY + qrSize + 12, { align: 'center' });
    
  } catch (error) {
    console.error('Error generando QR para ficha:', error);
    // Mostrar mensaje de error en el PDF
    pdf.setFontSize(8);
    pdf.setTextColor(220, 53, 69);
    pdf.text('Error generando QR', pageWidth - margin - 30, 50);
  }

  // Footer con información de contacto
  const pageHeight = pdf.internal.pageSize.height;
  pdf.setFontSize(8);
  pdf.setTextColor(139, 21, 56);
  pdf.text(`Empresa: ${cliente?.empresa || 'GPDAN Argentina'}`, margin, pageHeight - 25);
  pdf.text(`Teléfono: ${cliente?.telefono || 'N/A'}`, margin, pageHeight - 20);
  pdf.text(`Email: ${cliente?.email || 'N/A'}`, margin, pageHeight - 15);
  pdf.text(`Generado: ${new Date().toLocaleDateString('es-AR')}`, margin, pageHeight - 10);

  return pdf;
};

// Función para generar la guía de pedidos del día
export const generateGuiaPedidosDia = async (pedidos, fecha = new Date()) => {
  const pdf = new jsPDF();
  
  // Configuración
  const pageWidth = pdf.internal.pageSize.width;
  const pageHeight = pdf.internal.pageSize.height;
  const margin = 15;
  
  // Header con logo GPDAN/DANBRED
  let yPosition = addGPDANHeader(pdf, `GUÍA DE PEDIDOS - ${fecha.toLocaleDateString('es-AR')}`);
  
  yPosition += 5;
  pdf.setFontSize(14);
  pdf.text('GUÍA DE PEDIDOS DEL DÍA', pageWidth / 2, yPosition, { align: 'center' });
  
  yPosition += 6;
  pdf.setFontSize(12);
  pdf.setTextColor(0, 0, 0);
  pdf.text(`Fecha: ${fecha.toLocaleDateString('es-AR')}`, pageWidth / 2, yPosition, { align: 'center' });
  
  // Línea separadora
  yPosition += 8;
  pdf.setDrawColor(139, 21, 56);
  pdf.setLineWidth(1);
  pdf.line(margin, yPosition, pageWidth - margin, yPosition);
  
  yPosition += 15;

  // Filtrar pedidos registrados (pendientes de procesar)
  const pedidosRegistrados = pedidos.filter(p => 
    ['registrado', 'pendiente', 'en_proceso', 'listo'].includes(p.estado)
  );

  // Resumen ejecutivo
  pdf.setFontSize(12);
  pdf.setTextColor(139, 21, 56);
  pdf.text('RESUMEN DEL DÍA:', margin, yPosition);
  yPosition += 10;
  
  pdf.setFontSize(10);
  pdf.setTextColor(0, 0, 0);
  pdf.text(`Total de pedidos a procesar: ${pedidosRegistrados.length}`, margin + 5, yPosition);
  yPosition += 6;
  
  // Calcular total de dosis por pedido (sumando items)
  const totalDosis = pedidosRegistrados.reduce((sum, pedido) => {
    if (pedido.items && pedido.items.length > 0) {
      return sum + pedido.items.reduce((itemSum, item) => itemSum + (item.cantidad || 0), 0);
    }
    return sum + (pedido.cantidad || 0);
  }, 0);
  
  pdf.text(`Total de dosis a producir: ${totalDosis}`, margin + 5, yPosition);
  yPosition += 6;

  // Resumen por raza y tipo de dosis
  const resumenRazas = {};
  pedidosRegistrados.forEach(pedido => {
    if (pedido.items && pedido.items.length > 0) {
      pedido.items.forEach(item => {
        const key = `${item.raza} - ${item.tipoDosis || 'N/A'}`;
        if (!resumenRazas[key]) resumenRazas[key] = 0;
        resumenRazas[key] += item.cantidad || 0;
      });
    } else {
      const key = `${pedido.raza} - ${pedido.tipoDosis || 'N/A'}`;
      if (!resumenRazas[key]) resumenRazas[key] = 0;
      resumenRazas[key] += pedido.cantidad || 0;
    }
  });

  pdf.text('Dosis por raza y tipo:', margin + 5, yPosition);
  yPosition += 6;
  Object.entries(resumenRazas).forEach(([razaTipo, cantidad]) => {
    pdf.text(`  • ${razaTipo}: ${cantidad} dosis`, margin + 10, yPosition);
    yPosition += 5;
  });

  yPosition += 10;

  // Lista detallada de pedidos
  pdf.setFontSize(12);
  pdf.setTextColor(139, 21, 56);
  pdf.text('LISTA DETALLADA DE PEDIDOS:', margin, yPosition);
  yPosition += 10;

  // Headers de tabla
  pdf.setFontSize(8);
  pdf.setTextColor(0, 0, 0);
  pdf.text('N° Pedido', margin, yPosition);
  pdf.text('Cliente', margin + 35, yPosition);
  pdf.text('Items', margin + 75, yPosition);
  pdf.text('Total', margin + 120, yPosition);
  pdf.text('F.Pedido', margin + 140, yPosition);
  pdf.text('F.Entrega', margin + 165, yPosition);
  
  yPosition += 3;
  pdf.setDrawColor(200, 200, 200);
  pdf.line(margin, yPosition, pageWidth - margin, yPosition);
  yPosition += 8;

  // Procesar cada pedido
  pedidosRegistrados.forEach((pedido, index) => {
    // Verificar si necesitamos nueva página
    if (yPosition > pageHeight - 40) {
      pdf.addPage();
      yPosition = 25;
      
      // Repetir header en nueva página
      pdf.setFontSize(10);
      pdf.setTextColor(139, 21, 56);
      pdf.text('GUÍA DE PEDIDOS DEL DÍA (continuación)', pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 15;
      
      // Headers de tabla
      pdf.setFontSize(8);
      pdf.setTextColor(0, 0, 0);
      pdf.text('N° Pedido', margin, yPosition);
      pdf.text('Cliente', margin + 35, yPosition);
      pdf.text('Items', margin + 75, yPosition);
      pdf.text('Total', margin + 120, yPosition);
      pdf.text('F.Pedido', margin + 140, yPosition);
      pdf.text('F.Entrega', margin + 165, yPosition);
      
      yPosition += 3;
      pdf.setDrawColor(200, 200, 200);
      pdf.line(margin, yPosition, pageWidth - margin, yPosition);
      yPosition += 8;
    }

    pdf.setFontSize(8);
    pdf.setTextColor(0, 0, 0);
    
    // Número de pedido
    pdf.text(pedido.numeroPedido || `PED-${index + 1}`, margin, yPosition);
    
    // Cliente (truncar si es muy largo)
    const cliente = pedido.clienteInfo?.empresa || pedido.cliente?.empresa || 'Cliente';
    const clienteTruncado = cliente.length > 20 ? cliente.substring(0, 17) + '...' : cliente;
    pdf.text(clienteTruncado, margin + 35, yPosition);
    
    // Items del pedido
    let itemsTexto = '';
    let totalPedido = 0;
    
    if (pedido.items && pedido.items.length > 0) {
      const itemsResumen = {};
      pedido.items.forEach(item => {
        const key = `${item.raza}-${item.tipoDosis}`;
        if (!itemsResumen[key]) {
          itemsResumen[key] = { raza: item.raza, tipoDosis: item.tipoDosis, cantidad: 0 };
        }
        itemsResumen[key].cantidad += item.cantidad || 0;
        totalPedido += item.cantidad || 0;
      });
      
      itemsTexto = Object.values(itemsResumen)
        .map(item => `${item.raza}(${item.cantidad})`)
        .join(', ');
    } else {
      // Compatibilidad con pedidos antiguos
      itemsTexto = `${pedido.raza}(${pedido.cantidad})`;
      totalPedido = pedido.cantidad || 0;
    }
    
    // Truncar items si es muy largo
    if (itemsTexto.length > 20) {
      itemsTexto = itemsTexto.substring(0, 17) + '...';
    }
    
    pdf.text(itemsTexto, margin + 75, yPosition);
    pdf.text(totalPedido.toString(), margin + 120, yPosition);
    
    // Fecha del pedido
    const fechaPedido = pedido.fechaPedido ? 
      new Date(pedido.fechaPedido).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' }) : 
      'N/A';
    pdf.text(fechaPedido, margin + 140, yPosition);
    
    // Fecha de entrega
    const fechaEntrega = pedido.fechaLlegadaDeseada ? 
      new Date(pedido.fechaLlegadaDeseada).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' }) : 
      'N/A';
    pdf.text(fechaEntrega, margin + 165, yPosition);
    
    yPosition += 8;
    
    // Línea separadora sutil cada 5 pedidos
    if ((index + 1) % 5 === 0) {
      pdf.setDrawColor(240, 240, 240);
      pdf.line(margin, yPosition, pageWidth - margin, yPosition);
      yPosition += 3;
    }
  });

  // Sección de notas y observaciones
  yPosition += 15;
  if (yPosition > pageHeight - 60) {
    pdf.addPage();
    yPosition = 25;
  }

  pdf.setFontSize(12);
  pdf.setTextColor(139, 21, 56);
  pdf.text('NOTAS DE PRODUCCIÓN:', margin, yPosition);
  yPosition += 10;

  // Espacio para notas manuscritas
  pdf.setFontSize(8);
  pdf.setTextColor(150, 150, 150);
  pdf.text('Observaciones del día:', margin + 5, yPosition);
  yPosition += 8;
  
  // Líneas para escribir
  for (let i = 0; i < 5; i++) {
    pdf.setDrawColor(200, 200, 200);
    pdf.line(margin + 5, yPosition, pageWidth - margin - 5, yPosition);
    yPosition += 8;
  }

  yPosition += 10;
  pdf.text('Responsable de producción:', margin + 5, yPosition);
  yPosition += 8;
  pdf.line(margin + 5, yPosition, margin + 80, yPosition);
  
  pdf.text('Firma:', pageWidth - margin - 50, yPosition - 8);
  pdf.line(pageWidth - margin - 45, yPosition, pageWidth - margin - 5, yPosition);

  // Footer
  pdf.setFontSize(8);
  pdf.setTextColor(100, 100, 100);
  pdf.text('GPDAN Argentina - Guía de Producción Diaria', margin, pageHeight - 15);
  pdf.text(`Generado: ${new Date().toLocaleString('es-AR')}`, margin, pageHeight - 8);
  pdf.text(`Página ${pdf.internal.getNumberOfPages()}`, pageWidth - margin - 20, pageHeight - 8);

  return pdf;
};

export const generateReportesPDF = async (reportes) => {
  const pdf = new jsPDF();
  
  // Header con logo GPDAN/DANBRED
  let yPosition = addGPDANHeader(pdf, 'REPORTE DE MÉTRICAS Y ESTADÍSTICAS');
  
  yPosition += 10;

  // Resumen general
  pdf.setFontSize(14);
  pdf.setTextColor(139, 21, 56);
  pdf.text('RESUMEN GENERAL:', 20, yPosition);
  yPosition += 15;
  
  pdf.setFontSize(10);
  pdf.setTextColor(0, 0, 0);
  pdf.text(`Total de Pedidos: ${reportes.resumen.totalPedidos}`, 30, yPosition);
  yPosition += 8;
  pdf.text(`Pedidos Este Mes: ${reportes.resumen.pedidosEsteMes}`, 30, yPosition);
  yPosition += 8;
  pdf.text(`Total de Dosis: ${reportes.resumen.totalDosis}`, 30, yPosition);
  yPosition += 8;
  pdf.text(`Días promedio entre carga y llegada: ${reportes.resumen.tiempoPromedioEntrega}`, 30, yPosition);
  
  yPosition += 20;

  // Estados de pedidos
  pdf.setFontSize(14);
  pdf.setTextColor(139, 21, 56);
  pdf.text('DISTRIBUCIÓN POR ESTADO:', 20, yPosition);
  yPosition += 15;
  
  pdf.setFontSize(10);
  pdf.setTextColor(0, 0, 0);
  Object.entries(reportes.estadisticasEstado).forEach(([estado, cantidad]) => {
    pdf.text(`${estado.replace('_', ' ').toUpperCase()}: ${cantidad}`, 30, yPosition);
    yPosition += 8;
  });

  yPosition += 15;

  // Distribución por raza
  pdf.setFontSize(14);
  pdf.setTextColor(139, 21, 56);
  pdf.text('DISTRIBUCIÓN POR RAZA:', 20, yPosition);
  yPosition += 15;
  
  pdf.setFontSize(10);
  pdf.setTextColor(0, 0, 0);
  Object.entries(reportes.estadisticasRaza).forEach(([raza, cantidad]) => {
    pdf.text(`${raza.toUpperCase()}: ${cantidad}`, 30, yPosition);
    yPosition += 8;
  });

  // Footer
  const pageHeight = pdf.internal.pageSize.height;
  pdf.setFontSize(8);
  pdf.setTextColor(100, 100, 100);
  pdf.text('GPDAN Argentina - Sistema de Gestión de Laboratorio', 20, pageHeight - 20);
  pdf.text(`Generado el: ${new Date().toLocaleString('es-AR')}`, 20, pageHeight - 10);

  return pdf;
};