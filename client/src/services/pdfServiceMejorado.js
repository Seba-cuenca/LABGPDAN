import jsPDF from 'jspdf';
import QRCode from 'qrcode';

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

// Función para agregar header con logo GPDAN/DANBRED mejorado
const addGPDANHeader = (pdf, titulo = 'REPORTE GPDAN') => {
  const pageWidth = pdf.internal.pageSize.width;
  const pageHeight = pdf.internal.pageSize.height;
  const margin = 20;
  let yPosition = 15;

  // Fondo sutil para header
  pdf.setFillColor(245, 245, 245);
  pdf.rect(0, 0, pageWidth, 45, 'F');

  // Logo GPDAN/DANBRED (simulado con texto estilizado)
  pdf.setFontSize(26);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(139, 21, 56); // Color bordo GPDAN
  pdf.text('GPDAN', margin, yPosition + 8);

  pdf.setFontSize(18);
  pdf.setTextColor(212, 175, 55); // Color dorado DANBRED
  pdf.text('DANBRED', margin + 48, yPosition + 8);

  // Subtítulo
  pdf.setFontSize(9);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(80, 80, 80);
  pdf.text('Argentina - Sistema de Gestión de Laboratorio', margin, yPosition + 15);

  // Línea decorativa doble
  pdf.setDrawColor(139, 21, 56);
  pdf.setLineWidth(1.5);
  pdf.line(margin, yPosition + 22, pageWidth - margin, yPosition + 22);
  pdf.setLineWidth(0.5);
  pdf.line(margin, yPosition + 24, pageWidth - margin, yPosition + 24);

  // Título del documento
  pdf.setFontSize(13);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(139, 21, 56);
  pdf.text(titulo, margin, yPosition + 33);

  return yPosition + 45; // Retorna la posición Y donde continuar
};

// Mantener las demás funciones del archivo original...
// (Para brevedad, solo muestro la función mejorada de guía de pedidos)

export const generateGuiaPedidosDia = async (pedidos, fecha = new Date()) => {
  const pdf = new jsPDF();

  // Configuración
  const pageWidth = pdf.internal.pageSize.width;
  const pageHeight = pdf.internal.pageSize.height;
  const margin = 12;

  // Usar directamente los pedidos pasados como argumento (ya vienen filtrados por el dashboard)
  const pedidosParaReporte = pedidos;

  // Función helper para convertir cualquier fecha a objeto Date
  function convertirFechaADate(fecha) {
    if (!fecha) return null;

    try {
      let fechaObj;

      // Si es un timestamp de Firebase
      if (fecha.toDate && typeof fecha.toDate === 'function') {
        fechaObj = fecha.toDate();
      }
      // Si es un serverTimestamp
      else if (fecha._methodName === 'serverTimestamp') {
        fechaObj = new Date();
      }
      // Si es string, intentar convertir
      else if (typeof fecha === 'string') {
        // Si es formato YYYY-MM-DD, agregar hora para evitar problemas de zona horaria
        if (/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
          fechaObj = new Date(fecha + 'T00:00:00');
        } else {
          fechaObj = new Date(fecha);
        }
      }
      // Si ya es una fecha
      else if (fecha instanceof Date) {
        fechaObj = fecha;
      }
      else {
        return null;
      }

      // Verificar si la fecha es válida
      if (isNaN(fechaObj.getTime())) {
        return null;
      }

      return fechaObj;
    } catch (error) {
      console.warn(`Error convirtiendo fecha: ${error.message}`);
      return null;
    }
  }

  // Usar la fecha pasada como parámetro (ya viene filtrada correctamente)
  let fechaEntregaObjetivo = fecha;

  // Formatear fecha usando UTC para evitar problemas de zona horaria
  const formatearFechaParaHeader = (fecha) => {
    if (!fecha) return 'N/A';
    const fechaObj = fecha instanceof Date ? fecha : new Date(fecha);
    const day = fechaObj.getUTCDate().toString().padStart(2, '0');
    const month = (fechaObj.getUTCMonth() + 1).toString().padStart(2, '0');
    const year = fechaObj.getUTCFullYear();
    return `${day}/${month}/${year}`;
  };

  const fechaFormateada = formatearFechaParaHeader(fechaEntregaObjetivo);

  // Header mejorado con logo GPDAN/DANBRED usando la fecha de entrega objetivo
  let yPosition = addGPDANHeader(pdf, `GUÍA DE PEDIDOS - FECHA DE ENTREGA: ${fechaFormateada}`);

  yPosition += 8;
  pdf.setFontSize(13);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(0, 0, 0);
  pdf.text('GUÍA DE PRODUCCIÓN DIARIA', pageWidth / 2, yPosition, { align: 'center' });

  yPosition += 5;
  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(100, 100, 100);
  pdf.text(`Fecha de Entrega: ${fechaFormateada}`, pageWidth / 2, yPosition, { align: 'center' });

  yPosition += 12;

  // Resumen ejecutivo con fondo
  pdf.setFillColor(250, 250, 250);
  pdf.roundedRect(margin, yPosition, pageWidth - 2 * margin, 35, 2, 2, 'F');

  yPosition += 8;
  pdf.setFontSize(11);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(139, 21, 56);
  pdf.text('RESUMEN DEL DIA', margin + 5, yPosition);
  yPosition += 8;

  pdf.setFontSize(9);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(0, 0, 0);
  // Calcular totales detallados
  let totalTradicional = 0;
  let totalPoscervical = 0;
  const resumenRazasDetallado = {};

  pedidosParaReporte.forEach(pedido => {
    // Manejar items si existen (aunque en la vista actual parece ser plano, prevemos items)
    const items = (pedido.items && pedido.items.length > 0) ? pedido.items : [pedido];

    items.forEach(item => {
      const cantidad = parseInt(item.cantidad) || 0;
      const tipoDosis = (item.tipoDosis || pedido.tipoDosis || '').toLowerCase().includes('pos') ? 'poscervical' : 'tradicional';
      const raza = item.raza || pedido.raza || 'Desconocida';

      if (tipoDosis === 'poscervical') totalPoscervical += cantidad;
      else totalTradicional += cantidad;

      if (!resumenRazasDetallado[raza]) resumenRazasDetallado[raza] = { tradicional: 0, poscervical: 0 };

      if (tipoDosis === 'poscervical') resumenRazasDetallado[raza].poscervical += cantidad;
      else resumenRazasDetallado[raza].tradicional += cantidad;
    });
  });

  const totalDosis = totalTradicional + totalPoscervical;

  pdf.text(`Total de pedidos: ${pedidosParaReporte.length}`, margin + 8, yPosition);
  yPosition += 5;
  pdf.text(`Total Dosis: ${totalDosis} (Tradicional: ${totalTradicional} | Poscervical: ${totalPoscervical})`, margin + 8, yPosition);
  yPosition += 5;

  // Generar texto de resumen por raza
  const razasTexto = Object.entries(resumenRazasDetallado)
    .map(([raza, datos]) => {
      const totalRaza = datos.tradicional + datos.poscervical;
      return `${raza}: ${totalRaza} (${datos.tradicional} T / ${datos.poscervical} P)`;
    })
    .join(' | ');

  const splitRazas = pdf.splitTextToSize(`Dosis por raza: ${razasTexto}`, pageWidth - (margin * 2) - 10);
  pdf.text(splitRazas, margin + 8, yPosition);
  yPosition += (splitRazas.length * 5) + 10;

  // Lista detallada de pedidos - AGRUPADA POR PROVINCIA
  pdf.setFontSize(11);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(139, 21, 56);
  pdf.text('LISTA DETALLADA DE PEDIDOS (POR PROVINCIA):', margin, yPosition);
  yPosition += 8;

  // Función para formatear la fecha para la tabla
  const convertirFechaParaTabla = (fecha) => {
    const d = convertirFechaADate(fecha);
    return d ? `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}` : 'N/A';
  };

  // Headers de tabla
  const printTableHeaders = (y) => {
    pdf.setFillColor(139, 21, 56);
    pdf.rect(margin, y, pageWidth - 2 * margin, 6, 'F');
    pdf.setFontSize(7);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(255, 255, 255);

    // Definición de columnas
    pdf.text('N° Pedido', margin + 2, y + 4);
    pdf.text('Cliente', margin + 23, y + 4);
    pdf.text('Raza', margin + 73, y + 4);
    pdf.text('Cant.', margin + 98, y + 4);
    pdf.text('Tipo Dosis', margin + 113, y + 4);
    pdf.text('LAB', margin + 138, y + 4); // Nueva columna LAB
    pdf.text('Total', margin + 153, y + 4);
    pdf.text('Fecha Entrega', margin + 168, y + 4);
  };

  printTableHeaders(yPosition);
  yPosition += 10;

  // Agrupar pedidos por provincia
  const pedidosPorProvincia = {};
  pedidosParaReporte.forEach(p => {
    const provincia = (p.clienteInfo?.provincia || p.cliente?.provincia || 'SIN PROVINCIA').toUpperCase();
    if (!pedidosPorProvincia[provincia]) pedidosPorProvincia[provincia] = [];
    pedidosPorProvincia[provincia].push(p);
  });

  // Iterar por provincias ordenadas
  Object.keys(pedidosPorProvincia).sort().forEach(provincia => {
    // Verificar espacio para cabecera de provincia
    if (yPosition > pageHeight - 25) {
      pdf.addPage();
      yPosition = 20;
      printTableHeaders(yPosition);
      yPosition += 10;
    }

    // Cabecera de Provincia
    pdf.setFillColor(230, 230, 230);
    pdf.rect(margin, yPosition - 4, pageWidth - 2 * margin, 6, 'F');
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(0, 0, 0);
    pdf.text(`PROVINCIA: ${provincia}`, margin + 2, yPosition);
    yPosition += 6;

    // Pedidos de la provincia
    pedidosPorProvincia[provincia].forEach((pedido, index) => {
      const cliente = pedido.clienteInfo?.empresa || pedido.cliente?.empresa || 'Cliente';
      const clienteTruncado = cliente.length > 25 ? cliente.substring(0, 22) + '...' : cliente;
      const numeroPedido = getNumeroPedidoConPrefijo(pedido);
      const fechaEntrega = convertirFechaParaTabla(pedido.fechaLlegadaDeseada);

      // Calcular total del pedido
      const items = (pedido.items && pedido.items.length > 0) ? pedido.items : [pedido];
      const totalPedido = items.reduce((sum, item) => sum + (parseInt(item.cantidad) || 0), 0);

      items.forEach((item, itemIndex) => {
        if (yPosition > pageHeight - 15) {
          pdf.addPage();
          yPosition = 20;
          printTableHeaders(yPosition);
          yPosition += 10;
        }

        pdf.setFontSize(7);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(0, 0, 0);

        // Solo mostrar datos generales del pedido en la primera línea del item
        if (itemIndex === 0) {
          pdf.text(String(numeroPedido), margin + 2, yPosition);
          pdf.text(clienteTruncado, margin + 23, yPosition);
          pdf.text(String(totalPedido), margin + 153, yPosition); // Total del pedido
          pdf.text(String(fechaEntrega), margin + 168, yPosition);
        }

        const raza = item.raza || pedido.raza || '-';
        const cantidad = item.cantidad || pedido.cantidad || 0;
        const tipo = (item.tipoDosis || pedido.tipoDosis || 'tradicional');
        const lab = item.agd ? 'AGD' : 'GPDAN';

        pdf.text(String(raza), margin + 73, yPosition);
        pdf.text(String(cantidad), margin + 98, yPosition);
        pdf.text(String(tipo), margin + 113, yPosition);
        pdf.text(String(lab), margin + 138, yPosition);

        // Línea separadora sutil
        pdf.setDrawColor(220, 220, 220);
        pdf.line(margin, yPosition + 2, pageWidth - margin, yPosition + 2);

        yPosition += 6;
      });
    });
    yPosition += 4; // Espacio entre provincias
  });

  // Sección de notas y observaciones
  yPosition += 8;
  if (yPosition > pageHeight - 55) {
    pdf.addPage();
    yPosition = 25;
  }

  pdf.setFontSize(11);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(139, 21, 56);
  pdf.text('NOTAS DE PRODUCCIÓN:', margin, yPosition);
  yPosition += 8;

  // Espacio para notas manuscritas
  pdf.setFontSize(8);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(150, 150, 150);
  pdf.text('Observaciones del día:', margin, yPosition);
  yPosition += 5;
  for (let i = 0; i < 4; i++) {
    pdf.setDrawColor(200, 200, 200);
    pdf.setLineWidth(0.3);
    pdf.line(margin + 3, yPosition, pageWidth - margin - 3, yPosition);
    yPosition += 7;
  }

  yPosition += 8;
  pdf.setTextColor(100, 100, 100);
  pdf.text('Responsable de producción:', margin + 3, yPosition);
  yPosition += 6;
  pdf.setDrawColor(150, 150, 150);
  pdf.line(margin + 3, yPosition, margin + 75, yPosition);

  pdf.text('Firma:', pageWidth - margin - 45, yPosition - 6);
  pdf.line(pageWidth - margin - 40, yPosition, pageWidth - margin - 3, yPosition);

  // Footer mejorado
  pdf.setFillColor(245, 245, 245);
  pdf.rect(0, pageHeight - 18, pageWidth, 18, 'F');

  pdf.setFontSize(7);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(100, 100, 100);
  pdf.text('GPDAN Argentina - DANBRED | Guía de Producción Diaria', margin, pageHeight - 10);
  pdf.text(`Generado: ${new Date().toLocaleString('es-AR')}`, margin, pageHeight - 5);
  pdf.text(`Página ${pdf.internal.getNumberOfPages()}`, pageWidth - margin - 18, pageHeight - 5);

  return pdf;
};

// Re-exportar el resto de las funciones del archivo original
export { addGPDANHeader };
export * from './pdfService';
