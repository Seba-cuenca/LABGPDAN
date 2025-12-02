import jsPDF from 'jspdf';
import QRCode from 'qrcode';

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
  pdf.text(`Total de pedidos a procesar: ${pedidosParaReporte.length}`, margin + 8, yPosition);
  yPosition += 5;

  // Calcular totales
  const totalPedidos = pedidosParaReporte.length;
  const totalDosis = pedidosParaReporte.reduce((sum, p) => sum + (parseInt(p.cantidad) || 0), 0);

  // Agrupar por raza
  const dosisPorRaza = pedidosParaReporte.reduce((acc, p) => {
    const raza = p.raza || 'Desconocida';
    acc[raza] = (acc[raza] || 0) + (parseInt(p.cantidad) || 0);
    return acc;
  }, {});

  pdf.text(`Total de dosis a producir: ${totalDosis}`, margin + 8, yPosition);
  yPosition += 5;

  // Resumen por raza
  const resumenRazas = {};
  pedidosParaReporte.forEach(pedido => {
    if (pedido.items && pedido.items.length > 0) {
      pedido.items.forEach(item => {
        if (!resumenRazas[item.raza]) resumenRazas[item.raza] = 0;
        resumenRazas[item.raza] += item.cantidad || 0;
      });
    } else {
      if (!resumenRazas[pedido.raza]) resumenRazas[pedido.raza] = 0;
      resumenRazas[pedido.raza] += pedido.cantidad || 0;
    }
  });

  const razasTexto = Object.entries(resumenRazas)
    .map(([raza, cant]) => `${raza}: ${cant}`)
    .join(' | ');
  pdf.text(`Dosis por raza: ${razasTexto}`, margin + 8, yPosition);

  yPosition += 15;

  // Lista detallada de pedidos - MEJORADA con tipo de dosis
  pdf.setFontSize(11);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(139, 21, 56);
  pdf.text('LISTA DETALLADA DE PEDIDOS:', margin, yPosition);
  yPosition += 8;

  // Headers de tabla mejorados con fondo
  pdf.setFillColor(139, 21, 56);
  pdf.rect(margin, yPosition, pageWidth - 2 * margin, 6, 'F');

  pdf.setFontSize(7);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(255, 255, 255);
  pdf.text('N° Pedido', margin + 2, yPosition + 4);
  pdf.text('Cliente', margin + 28, yPosition + 4);
  pdf.text('Provincia', margin + 58, yPosition + 4);
  pdf.text('Raza', margin + 82, yPosition + 4);
  pdf.text('Cant.', margin + 109, yPosition + 4);
  pdf.text('Tipo Dosis', margin + 125, yPosition + 4);
  pdf.text('Fecha de Entrega', margin + 162, yPosition + 4);

  yPosition += 10;

  // Procesar cada pedido - CADA ITEM EN SU PROPIO RENGLÓN
  pedidosParaReporte.forEach((pedido, pedidoIndex) => {
    const cliente = pedido.clienteInfo?.empresa || pedido.cliente?.empresa || 'Cliente';
    const clienteTruncado = cliente.length > 17 ? cliente.substring(0, 14) + '...' : cliente;
    const numeroPedido = pedido.numeroPedido || `PED-${pedidoIndex + 1}`;

    // Extraer provincia del pedido
    const provincia = pedido.clienteInfo?.provincia || pedido.cliente?.provincia || 'N/A';
    const provinciaTruncada = provincia.length > 12 ? provincia.substring(0, 9) + '...' : provincia;

    // Debug: verificar qué fechas están disponibles
    console.log('Pedido:', numeroPedido, 'fechas disponibles:', {
      fechaLlegadaDeseada: pedido.fechaLlegadaDeseada,
      fechaEntrega: pedido.fechaEntrega,
      fechaPedido: pedido.fechaPedido,
      tipoLlegada: typeof pedido.fechaLlegadaDeseada,
      tipoPedido: typeof pedido.fechaPedido
    });

    // Función helper para convertir cualquier fecha a string para mostrar en tabla
    function convertirFechaParaTabla(fecha) {
      // Si es string en formato YYYY-MM-DD, extraer directamente día y mes
      if (typeof fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
        const [year, month, day] = fecha.split('-');
        return `${day}/${month}`;
      }

      const fechaObj = convertirFechaADate(fecha);
      if (!fechaObj) return 'N/A';

      // Usar UTC para evitar problemas de zona horaria
      const day = fechaObj.getUTCDate().toString().padStart(2, '0');
      const month = (fechaObj.getUTCMonth() + 1).toString().padStart(2, '0');
      return `${day}/${month}`;
    }

    // Prioridad: fechaLlegadaDeseada > fechaEntrega > fechaPedido
    const fechaEntrega = convertirFechaParaTabla(pedido.fechaLlegadaDeseada) !== 'N/A' ?
      convertirFechaParaTabla(pedido.fechaLlegadaDeseada) :
      (convertirFechaParaTabla(pedido.fechaEntrega) !== 'N/A' ?
        convertirFechaParaTabla(pedido.fechaEntrega) :
        convertirFechaParaTabla(pedido.fechaPedido));

    console.log('Fecha final para PDF:', fechaEntrega);

    // Construir lista de items
    const items = [];
    if (pedido.items && pedido.items.length > 0) {
      pedido.items.forEach(item => {
        items.push({
          raza: item.raza || 'N/A',
          cantidad: item.cantidad || 0,
          tipoDosis: item.tipoDosis || 'N/A'
        });
      });
    } else {
      // Compatibilidad con pedidos antiguos
      items.push({
        raza: pedido.raza || 'N/A',
        cantidad: pedido.cantidad || 0,
        tipoDosis: pedido.tipoDosis || 'N/A'
      });
    }

    // Imprimir cada item en su propia fila
    items.forEach((item, itemIndex) => {
      // Verificar si necesitamos nueva página
      if (yPosition > pageHeight - 35) {
        pdf.addPage();
        yPosition = 20;

        // Repetir header en nueva página
        pdf.setFontSize(10);
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(139, 21, 56);
        pdf.text('GUÍA DE PEDIDOS DEL DÍA (continuación)', pageWidth / 2, yPosition, { align: 'center' });
        yPosition += 10;

        // Headers de tabla
        pdf.setFillColor(139, 21, 56);
        pdf.rect(margin, yPosition, pageWidth - 2 * margin, 6, 'F');

        pdf.setFontSize(7);
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(255, 255, 255);
        pdf.text('N° Pedido', margin + 2, yPosition + 4);
        pdf.text('Cliente', margin + 28, yPosition + 4);
        pdf.text('Provincia', margin + 58, yPosition + 4);
        pdf.text('Raza', margin + 82, yPosition + 4);
        pdf.text('Cant.', margin + 109, yPosition + 4);
        pdf.text('Tipo Dosis', margin + 125, yPosition + 4);
        pdf.text('Fecha de Entrega', margin + 162, yPosition + 4);

        yPosition += 10;
      }

      // Fondo alternado para mejor legibilidad
      if (pedidoIndex % 2 === 0) {
        pdf.setFillColor(248, 248, 248);
        pdf.rect(margin, yPosition - 3, pageWidth - 2 * margin, 5, 'F');
      }

      pdf.setFontSize(7);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(0, 0, 0);

      // Solo mostrar número, cliente y provincia en la primera fila del pedido
      if (itemIndex === 0) {
        pdf.setFont('helvetica', 'bold');
        pdf.text(numeroPedido, margin + 2, yPosition);
        pdf.setFont('helvetica', 'normal');
        pdf.text(clienteTruncado, margin + 28, yPosition);
        pdf.text(provinciaTruncada, margin + 58, yPosition);
      }

      // Mostrar item
      pdf.text(item.raza, margin + 82, yPosition); // Ajustado a la posición del header 'Raza'
      pdf.text(item.cantidad.toString(), margin + 109, yPosition); // Ajustado a la posición del header 'Cant.'
      pdf.text(item.tipoDosis, margin + 125, yPosition); // Ajustado a la posición del header 'Tipo Dosis'

      // Fecha de entrega solo en primera fila
      if (itemIndex === 0) {
        pdf.text(fechaEntrega, margin + 172, yPosition); // Ajustado a la posición del header 'Fecha de Entrega'
      }

      yPosition += 5;
    });

    // Línea separadora sutil entre pedidos
    pdf.setDrawColor(220, 220, 220);
    pdf.setLineWidth(0.3);
    pdf.line(margin + 2, yPosition, pageWidth - margin - 2, yPosition);
    yPosition += 2;
  });

  // Sección de notas y observaciones
  yPosition += 12;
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
  pdf.text('Observaciones del día:', margin + 3, yPosition);
  yPosition += 6;

  // Líneas para escribir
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
