import jsPDF from 'jspdf';

const IMAGENES_CERDOS = [
  '/duroc.webp',
  '/yorkshire.webp',
  '/landrace.webp',
  '/hybrid.webp',
  '/4-cerdos-juntos.jpg'
];

const getImagenCerdoDelDia = (fecha) => {
  const d = fecha instanceof Date ? fecha : new Date(fecha);
  const utc = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const start = Date.UTC(d.getUTCFullYear(), 0, 0);
  const dayOfYear = Math.floor((utc - start) / 86400000);
  return IMAGENES_CERDOS[Math.abs(dayOfYear) % IMAGENES_CERDOS.length];
};

const loadImageAsJpeg = (src) => new Promise((resolve) => {
  const img = new Image();
  img.onload = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      resolve({
        dataUrl: canvas.toDataURL('image/jpeg', 0.82),
        width: img.width,
        height: img.height
      });
    } catch (error) {
      console.warn('No se pudo convertir la imagen de cerdo:', error);
      resolve(null);
    }
  };
  img.onerror = () => resolve(null);
  img.src = src;
});

const filtrarPedidosPorLaboratorio = (pedidos, laboratorio) => {
  const quiereAgd = laboratorio === 'AGD';
  return (pedidos || [])
    .map(pedido => {
      if (pedido.items && pedido.items.length > 0) {
        const items = pedido.items.filter(item => !!item.agd === quiereAgd);
        if (items.length === 0) return null;
        return { ...pedido, items };
      }
      if (!!pedido.agd === quiereAgd) return pedido;
      return null;
    })
    .filter(Boolean);
};

const getColorLab = (laboratorio) => (
  laboratorio === 'AGD' ? [27, 79, 114] : [139, 21, 56]
);

// Función para obtener el número de pedido con el prefijo correcto según AGD/GPDAN
const getNumeroPedidoConPrefijo = (pedido) => {
  let numOriginal = pedido.numeroPedido || '';
  let baseNumber = numOriginal.replace(/^(GPAGD|GP|AG)/, '');

  if (!baseNumber) {
    baseNumber = numOriginal;
  }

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

const addGPDANHeader = (pdf, titulo = 'REPORTE GPDAN', opciones = {}) => {
  const pageWidth = pdf.internal.pageSize.width;
  const margin = 12;
  let yPosition = 12;
  const { imagenCerdo, laboratorio } = opciones;
  const esAgd = laboratorio === 'AGD';
  const colorLab = getColorLab(laboratorio);

  pdf.setFillColor(245, 245, 245);
  pdf.rect(0, 0, pageWidth, 48, 'F');

  pdf.setFontSize(26);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(colorLab[0], colorLab[1], colorLab[2]);
  pdf.text(esAgd ? 'AGD' : 'GPDAN', margin, yPosition + 8);

  pdf.setFontSize(18);
  pdf.setTextColor(212, 175, 55);
  pdf.text('DANBRED', margin + (esAgd ? 32 : 48), yPosition + 8);

  pdf.setFontSize(9);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(80, 80, 80);
  pdf.text('Argentina - Sistema de Gestión de Laboratorio', margin, yPosition + 15);

  if (imagenCerdo?.dataUrl) {
    const maxW = 36;
    const maxH = 26;
    const aspect = imagenCerdo.width / imagenCerdo.height;
    let w = maxW;
    let h = maxW / aspect;
    if (h > maxH) {
      h = maxH;
      w = maxH * aspect;
    }
    pdf.addImage(imagenCerdo.dataUrl, 'JPEG', pageWidth - margin - w, 8, w, h);
  }

  pdf.setDrawColor(colorLab[0], colorLab[1], colorLab[2]);
  pdf.setLineWidth(1.5);
  pdf.line(margin, yPosition + 22, pageWidth - margin, yPosition + 22);
  pdf.setLineWidth(0.5);
  pdf.line(margin, yPosition + 24, pageWidth - margin, yPosition + 24);

  pdf.setFontSize(12);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(colorLab[0], colorLab[1], colorLab[2]);
  pdf.text(titulo, margin, yPosition + 34);

  return yPosition + 48;
};

export const generateGuiaPedidosDia = async (pedidos, fecha = new Date(), laboratorio = 'GPDAN') => {
  const pdf = new jsPDF();
  const pageWidth = pdf.internal.pageSize.width;
  const pageHeight = pdf.internal.pageSize.height;
  const margin = 12;
  const colorLab = getColorLab(laboratorio);
  const pedidosParaReporte = filtrarPedidosPorLaboratorio(pedidos, laboratorio);
  const imagenCerdo = await loadImageAsJpeg(getImagenCerdoDelDia(fecha));

  function convertirFechaADate(fechaValor) {
    if (!fechaValor) return null;

    try {
      let fechaObj;

      if (fechaValor.toDate && typeof fechaValor.toDate === 'function') {
        fechaObj = fechaValor.toDate();
      } else if (fechaValor._methodName === 'serverTimestamp') {
        fechaObj = new Date();
      } else if (typeof fechaValor === 'string') {
        if (/^\d{4}-\d{2}-\d{2}$/.test(fechaValor)) {
          fechaObj = new Date(fechaValor + 'T00:00:00');
        } else {
          fechaObj = new Date(fechaValor);
        }
      } else if (fechaValor instanceof Date) {
        fechaObj = fechaValor;
      } else {
        return null;
      }

      if (isNaN(fechaObj.getTime())) {
        return null;
      }

      return fechaObj;
    } catch (error) {
      console.warn(`Error convirtiendo fecha: ${error.message}`);
      return null;
    }
  }

  const formatearFechaParaHeader = (fechaValor) => {
    if (!fechaValor) return 'N/A';
    const fechaObj = fechaValor instanceof Date ? fechaValor : new Date(fechaValor);
    const day = fechaObj.getUTCDate().toString().padStart(2, '0');
    const month = (fechaObj.getUTCMonth() + 1).toString().padStart(2, '0');
    const year = fechaObj.getUTCFullYear();
    return `${day}/${month}/${year}`;
  };

  const fechaFormateada = formatearFechaParaHeader(fecha);

  let yPosition = addGPDANHeader(
    pdf,
    `GUÍA DE PEDIDOS ${laboratorio} - ENTREGA: ${fechaFormateada}`,
    { imagenCerdo, laboratorio }
  );

  yPosition += 6;
  pdf.setFontSize(13);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(0, 0, 0);
  pdf.text(`GUÍA DE PRODUCCIÓN ${laboratorio}`, pageWidth / 2, yPosition, { align: 'center' });

  yPosition += 5;
  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(100, 100, 100);
  pdf.text(`Fecha de Entrega: ${fechaFormateada}  |  Laboratorio: ${laboratorio}`, pageWidth / 2, yPosition, { align: 'center' });

  yPosition += 12;

  pdf.setFillColor(250, 250, 250);
  pdf.roundedRect(margin, yPosition, pageWidth - 2 * margin, 35, 2, 2, 'F');

  yPosition += 8;
  pdf.setFontSize(11);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(colorLab[0], colorLab[1], colorLab[2]);
  pdf.text(`RESUMEN DEL DIA - ${laboratorio}`, margin + 5, yPosition);
  yPosition += 8;

  pdf.setFontSize(9);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(0, 0, 0);

  let totalTradicional = 0;
  let totalPoscervical = 0;
  const resumenRazasDetallado = {};

  pedidosParaReporte.forEach(pedido => {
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
  pdf.text(`Total Dosis ${laboratorio}: ${totalDosis} (Tradicional: ${totalTradicional} | Poscervical: ${totalPoscervical})`, margin + 8, yPosition);
  yPosition += 5;

  const razasTexto = Object.entries(resumenRazasDetallado)
    .map(([raza, datos]) => {
      const totalRaza = datos.tradicional + datos.poscervical;
      return `${raza}: ${totalRaza} (${datos.tradicional} T / ${datos.poscervical} P)`;
    })
    .join(' | ');

  const splitRazas = pdf.splitTextToSize(`Dosis por raza: ${razasTexto || 'sin datos'}`, pageWidth - (margin * 2) - 10);
  pdf.text(splitRazas, margin + 8, yPosition);
  yPosition += (splitRazas.length * 5) + 10;

  pdf.setFontSize(11);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(colorLab[0], colorLab[1], colorLab[2]);
  pdf.text(`LISTA DETALLADA ${laboratorio} (POR PROVINCIA):`, margin, yPosition);
  yPosition += 8;

  const convertirFechaParaTabla = (fechaValor) => {
    const d = convertirFechaADate(fechaValor);
    return d ? `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}` : 'N/A';
  };

  const printTableHeaders = (y) => {
    pdf.setFillColor(colorLab[0], colorLab[1], colorLab[2]);
    pdf.rect(margin, y, pageWidth - 2 * margin, 6, 'F');
    pdf.setFontSize(7);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(255, 255, 255);

    pdf.text('N° Pedido', margin + 2, y + 4);
    pdf.text('Cliente', margin + 23, y + 4);
    pdf.text('Raza', margin + 73, y + 4);
    pdf.text('Cant.', margin + 98, y + 4);
    pdf.text('Tipo Dosis', margin + 113, y + 4);
    pdf.text('LAB', margin + 138, y + 4);
    pdf.text('Total', margin + 153, y + 4);
    pdf.text('Fecha Entrega', margin + 168, y + 4);
  };

  printTableHeaders(yPosition);
  yPosition += 10;

  const pedidosPorProvincia = {};
  pedidosParaReporte.forEach(p => {
    const provincia = (p.clienteInfo?.provincia || p.cliente?.provincia || 'SIN PROVINCIA').toUpperCase();
    if (!pedidosPorProvincia[provincia]) pedidosPorProvincia[provincia] = [];
    pedidosPorProvincia[provincia].push(p);
  });

  Object.keys(pedidosPorProvincia).sort().forEach(provincia => {
    if (yPosition > pageHeight - 25) {
      pdf.addPage();
      yPosition = 20;
      printTableHeaders(yPosition);
      yPosition += 10;
    }

    pdf.setFillColor(230, 230, 230);
    pdf.rect(margin, yPosition - 4, pageWidth - 2 * margin, 6, 'F');
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(0, 0, 0);
    pdf.text(`PROVINCIA: ${provincia}`, margin + 2, yPosition);
    yPosition += 6;

    pedidosPorProvincia[provincia].forEach((pedido) => {
      const cliente = pedido.clienteInfo?.empresa || pedido.cliente?.empresa || 'Cliente';
      const clienteTruncado = cliente.length > 25 ? cliente.substring(0, 22) + '...' : cliente;
      const numeroPedido = getNumeroPedidoConPrefijo(pedido);
      const fechaEntrega = convertirFechaParaTabla(pedido.fechaLlegadaDeseada);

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

        if (itemIndex === 0) {
          pdf.text(String(numeroPedido), margin + 2, yPosition);
          pdf.text(clienteTruncado, margin + 23, yPosition);
          pdf.text(String(totalPedido), margin + 153, yPosition);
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

        pdf.setDrawColor(220, 220, 220);
        pdf.line(margin, yPosition + 2, pageWidth - margin, yPosition + 2);

        yPosition += 6;
      });
    });
    yPosition += 4;
  });

  yPosition += 6;
  if (yPosition > pageHeight - 40) {
    pdf.addPage();
    yPosition = 25;
  }

  pdf.setFillColor(248, 248, 248);
  pdf.roundedRect(margin, yPosition, pageWidth - 2 * margin, 16, 1, 1, 'F');
  pdf.setDrawColor(220, 220, 220);
  pdf.setLineWidth(0.2);
  pdf.roundedRect(margin, yPosition, pageWidth - 2 * margin, 16, 1, 1, 'D');

  yPosition += 6;
  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(colorLab[0], colorLab[1], colorLab[2]);
  pdf.text(`TOTAL ${laboratorio}: ${totalDosis} dosis  |  Pedidos: ${pedidosParaReporte.length}`, margin + 5, yPosition + 4);

  yPosition += 18;

  if (yPosition > pageHeight - 55) {
    pdf.addPage();
    yPosition = 25;
  }

  pdf.setFontSize(11);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(colorLab[0], colorLab[1], colorLab[2]);
  pdf.text('NOTAS DE PRODUCCIÓN:', margin, yPosition);
  yPosition += 8;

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

  pdf.setFillColor(245, 245, 245);
  pdf.rect(0, pageHeight - 18, pageWidth, 18, 'F');

  pdf.setFontSize(7);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(100, 100, 100);
  pdf.text(`${laboratorio} - DANBRED | Guía de Producción Diaria`, margin, pageHeight - 10);
  pdf.text(`Generado: ${new Date().toLocaleString('es-AR')}`, margin, pageHeight - 5);
  pdf.text(`Página ${pdf.internal.getNumberOfPages()}`, pageWidth - margin - 18, pageHeight - 5);

  return pdf;
};

export { addGPDANHeader };
export * from './pdfService';
