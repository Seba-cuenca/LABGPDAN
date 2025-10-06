// Servicio de Email para GPDAN Sistema

// Configuración de emails
const EMAIL_CONFIG = {
  laboratorio: {
    email: 'laboratorio@gpdan.com',
    nombre: 'Laboratorio GPDAN'
  },
  admin: {
    email: 'admin@gpdan.com', 
    nombre: 'Administración GPDAN'
  },
  comercial: {
    email: 'comercial@gpdan.com',
    nombre: 'Área Comercial GPDAN'
  },
  empresa: {
    email: 'info@gpdan.com',
    nombre: 'GPDAN Argentina',
    telefono: '011-4567-8900',
    direccion: 'Av. Principal 123, Buenos Aires'
  }
};

// Plantillas de email
const EMAIL_TEMPLATES = {
  cambioEstado: (pedido, nuevoEstado, mensaje) => ({
    asunto: `GPDAN - Actualización de Pedido ${pedido.numeroPedido}`,
    cuerpo: `
Estimado/a cliente,

Le informamos que su pedido ha sido actualizado:

📋 INFORMACIÓN DEL PEDIDO:
• Número: ${pedido.numeroPedido}
• Estado actual: ${nuevoEstado.replace('_', ' ').toUpperCase()}
• Fecha de actualización: ${new Date().toLocaleDateString('es-AR')}

📦 DETALLES:
${pedido.items && pedido.items.length > 0 
  ? pedido.items.map(item => `• ${item.raza}: ${item.cantidad} dosis (${item.tipoDosis})`).join('\n')
  : `• ${pedido.raza}: ${pedido.cantidad} dosis (${pedido.tipoDosis})`
}

${mensaje ? `\n💬 MENSAJE DEL LABORATORIO:\n${mensaje}\n` : ''}

${pedido.animalId ? `
🐷 INFORMACIÓN DEL ANIMAL:
• ID/Caravana: ${pedido.animalId}
• Nombre: ${pedido.animalNombre || 'N/A'}
• Propietario: ${pedido.propietario || 'N/A'}
` : ''}

📞 CONTACTO:
Si tiene consultas, puede contactarnos:
• Email: ${EMAIL_CONFIG.empresa.email}
• Teléfono: ${EMAIL_CONFIG.empresa.telefono}

Saludos cordiales,
${EMAIL_CONFIG.laboratorio.nombre}
GPDAN Argentina
    `.trim()
  }),

  pedidoCreado: (pedido, cliente) => ({
    asunto: `GPDAN - Confirmación de Pedido ${pedido.numeroPedido}`,
    cuerpo: `
Estimado/a ${cliente.empresa || cliente.username},

Confirmamos la recepción de su pedido:

📋 PEDIDO REGISTRADO:
• Número: ${pedido.numeroPedido}
• Fecha: ${new Date().toLocaleDateString('es-AR')}
• Estado: Registrado

📦 DETALLES:
${pedido.items && pedido.items.length > 0 
  ? pedido.items.map(item => `• ${item.raza}: ${item.cantidad} dosis (${item.tipoDosis})`).join('\n')
  : `• ${pedido.raza}: ${pedido.cantidad} dosis (${pedido.tipoDosis})`
}

📅 FECHA DESEADA: ${new Date(pedido.fechaLlegadaDeseada).toLocaleDateString('es-AR')}

${pedido.observaciones ? `📝 OBSERVACIONES: ${pedido.observaciones}` : ''}

Su pedido será procesado según nuestro cronograma de producción.

📞 CONTACTO:
• Email: ${EMAIL_CONFIG.empresa.email}
• Teléfono: ${EMAIL_CONFIG.empresa.telefono}

Saludos cordiales,
${EMAIL_CONFIG.laboratorio.nombre}
GPDAN Argentina
    `.trim()
  }),

  credencialesCliente: (cliente, credenciales) => ({
    asunto: 'GPDAN - Credenciales de Acceso al Sistema',
    cuerpo: `
Estimado/a ${cliente.contactoNombre || cliente.razonSocial},

Le damos la bienvenida al sistema GPDAN Argentina.

🔐 SUS CREDENCIALES DE ACCESO:
• Usuario: ${credenciales.usuario}
• Contraseña: ${credenciales.password}
• URL: ${window.location.origin}

🏢 INFORMACIÓN DE SU CUENTA:
• Empresa: ${cliente.razonSocial}
• CUIT: ${cliente.cuit}
• Email: ${cliente.email}

📱 FUNCIONALIDADES DISPONIBLES:
• Crear y gestionar pedidos
• Seguimiento en tiempo real
• Confirmación de recepción
• Historial completo

🔒 SEGURIDAD:
Por favor, cambie su contraseña en el primer acceso.
Mantenga sus credenciales seguras.

📞 SOPORTE:
Si necesita ayuda, contáctenos:
• Email: ${EMAIL_CONFIG.empresa.email}
• Teléfono: ${EMAIL_CONFIG.empresa.telefono}

Saludos cordiales,
${EMAIL_CONFIG.comercial.nombre}
GPDAN Argentina
    `.trim()
  })
};

// Servicio de Email
export const emailService = {
  // Enviar email usando mailto (abre cliente de email)
  enviarEmail: (destinatario, asunto, cuerpo, remitente = EMAIL_CONFIG.empresa.email) => {
    const mailtoLink = `mailto:${destinatario}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
    window.open(mailtoLink);
    return true;
  },

  // Notificar cambio de estado
  notificarCambioEstado: (pedido, nuevoEstado, mensaje = '', clienteEmail) => {
    if (!clienteEmail) {
      console.warn('No se puede enviar email: email del cliente no disponible');
      return false;
    }

    const template = EMAIL_TEMPLATES.cambioEstado(pedido, nuevoEstado, mensaje);
    return emailService.enviarEmail(clienteEmail, template.asunto, template.cuerpo);
  },

  // Confirmar pedido creado
  confirmarPedidoCreado: (pedido, cliente) => {
    if (!cliente.email) {
      console.warn('No se puede enviar email: email del cliente no disponible');
      return false;
    }

    const template = EMAIL_TEMPLATES.pedidoCreado(pedido, cliente);
    return emailService.enviarEmail(cliente.email, template.asunto, template.cuerpo);
  },

  // Enviar credenciales a nuevo cliente
  enviarCredenciales: (cliente, credenciales) => {
    if (!cliente.email) {
      console.warn('No se puede enviar email: email del cliente no disponible');
      return false;
    }

    const template = EMAIL_TEMPLATES.credencialesCliente(cliente, credenciales);
    return emailService.enviarEmail(cliente.email, template.asunto, template.cuerpo);
  },

  // Obtener configuración de email
  getEmailConfig: () => EMAIL_CONFIG,

  // Generar email personalizado
  generarEmailPersonalizado: (destinatario, asunto, mensaje, pedido = null) => {
    let cuerpo = `
Estimado/a cliente,

${mensaje}

${pedido ? `
📋 REFERENCIA DEL PEDIDO:
• Número: ${pedido.numeroPedido}
• Estado: ${pedido.estado}
• Fecha: ${new Date(pedido.fechaPedido).toLocaleDateString('es-AR')}
` : ''}

📞 CONTACTO:
• Email: ${EMAIL_CONFIG.empresa.email}
• Teléfono: ${EMAIL_CONFIG.empresa.telefono}

Saludos cordiales,
${EMAIL_CONFIG.laboratorio.nombre}
GPDAN Argentina
    `.trim();

    return emailService.enviarEmail(destinatario, asunto, cuerpo);
  }
};

export default emailService;