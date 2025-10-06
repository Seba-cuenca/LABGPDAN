import React, { useState } from 'react';

const ManualUsuario = ({ rol }) => {
  const [mostrarManual, setMostrarManual] = useState(false);

  const manuales = {
    cliente: {
      titulo: 'Manual del Cliente',
      secciones: [
        {
          titulo: '📦 Crear Pedido',
          contenido: [
            '1. Click en "Nuevo Pedido"',
            '2. Selecciona la raza (según las permitidas por tu comercial)',
            '3. Ingresa cantidad de dosis y tipo (Fresco/Congelado)',
            '4. Agrega items con "Agregar Item"',
            '5. Selecciona fecha de llegada deseada',
            '6. Confirma el pedido',
            '⚠️ Respeta los horarios límite y anticipación mínima configurados'
          ]
        },
        {
          titulo: '📋 Ver Pedidos',
          contenido: [
            'Pedidos Activos: muestra pedidos en proceso',
            'Ver Historial: muestra pedidos completados',
            'Estados: en_proceso → listo → enviado → recibido'
          ]
        },
        {
          titulo: '✅ Confirmar Recepción',
          contenido: [
            '1. En pedido "enviado", click "Confirmar Recepción"',
            '2. Agrega observaciones si es necesario',
            '3. Marca si tiene quejas',
            '4. Confirma para cerrar el pedido'
          ]
        }
      ]
    },
    laboratorio: {
      titulo: 'Manual del Laboratorio',
      secciones: [
        {
          titulo: '📊 Gestión de Pedidos',
          contenido: [
            'Visualiza todos los pedidos por estado',
            'Cambia estado: en_proceso → listo → enviado',
            'Agrega observaciones en cada cambio',
            'Descarga guía PDF del día con todos los pedidos pendientes'
          ]
        },
        {
          titulo: '📄 Guía de Pedidos del Día (PDF)',
          contenido: [
            'Click en "Descargar Guía PDF"',
            'Contiene: cliente, raza, cantidad, tipo dosis, fecha entrega',
            'Usa esta guía para organizar producción del día',
            'Incluye espacio para notas y firma'
          ]
        },
        {
          titulo: '🔔 Auto-repetición Semanal',
          contenido: [
            'Revisa pedidos auto-repetibles cada 3 horas',
            'Crea automáticamente si está habilitado',
            'Respeta configuración de días y horarios'
          ]
        }
      ]
    },
    comercial: {
      titulo: 'Manual del Comercial',
      secciones: [
        {
          titulo: '👥 Gestión de Clientes',
          contenido: [
            '➕ Crear Cliente: completa datos y configura pedidos',
            '✏️ Editar Cliente: modifica configuración (días, razas, anticipación)',
            '🚫 Bloquear Cliente: impide que realice pedidos',
            '🗑️ Eliminar Cliente: marca como eliminado (registra motivo)'
          ]
        },
        {
          titulo: '⚙️ Configuración de Pedidos por Cliente',
          contenido: [
            'Auto-repetición: habilita pedidos recurrentes semanales',
            'Anticipación mínima: horas requeridas antes de llegada',
            'Días permitidos: selecciona qué días puede recibir pedidos',
            'Razas permitidas: elige Yorkshire, Duroc, Landrace'
          ]
        },
        {
          titulo: '🔐 Credenciales de Cliente',
          contenido: [
            'Usuario generado automáticamente del nombre de granja',
            'Contraseña por defecto: GPDAN2025',
            'Visibles al crear y en modal "Editar Cliente"',
            'Comunica credenciales al cliente para su acceso'
          ]
        }
      ]
    },
    admin: {
      titulo: 'Manual del Administrador',
      secciones: [
        {
          titulo: '👥 Gestión de Usuarios',
          contenido: [
            'Crea usuarios del sistema (laboratorio, admin, comercial)',
            'Verifica existencia de usuarios',
            'Credenciales en consola del navegador',
            'Roles: cliente, laboratorio, comercial, admin'
          ]
        },
        {
          titulo: '🔧 Herramientas del Sistema',
          contenido: [
            'Verificar Usuarios: comprueba usuarios en Firebase',
            'Crear Usuarios: genera usuarios del sistema si faltan',
            'Reiniciar Datos: limpia base de datos (CUIDADO)',
            'Exportar/Importar: backup de datos'
          ]
        },
        {
          titulo: '📊 Estadísticas y Reportes',
          contenido: [
            'Total pedidos, clientes, dosis producidas',
            'Distribución por estado y raza',
            'Métricas por cliente y período',
            'Exporta reportes en PDF'
          ]
        }
      ]
    }
  };

  const manualActual = manuales[rol] || manuales.cliente;

  return (
    <>
      {/* Botón flotante pequeño */}
      <button
        onClick={() => setMostrarManual(!mostrarManual)}
        style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          width: '50px',
          height: '50px',
          borderRadius: '50%',
          backgroundColor: '#8b1538',
          color: 'white',
          border: 'none',
          fontSize: '24px',
          cursor: 'pointer',
          boxShadow: '0 4px 8px rgba(0,0,0,0.3)',
          zIndex: 999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'all 0.3s ease'
        }}
        onMouseEnter={(e) => {
          e.target.style.backgroundColor = '#a41b44';
          e.target.style.transform = 'scale(1.1)';
        }}
        onMouseLeave={(e) => {
          e.target.style.backgroundColor = '#8b1538';
          e.target.style.transform = 'scale(1)';
        }}
        title="Manual de Usuario"
      >
        📖
      </button>

      {/* Modal del manual */}
      {mostrarManual && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px'
          }}
          onClick={() => setMostrarManual(false)}
        >
          <div 
            style={{
              backgroundColor: 'white',
              borderRadius: '12px',
              maxWidth: '700px',
              width: '100%',
              maxHeight: '80vh',
              overflow: 'hidden',
              boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
              position: 'relative'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header con fondo y logos */}
            <div style={{
              background: 'linear-gradient(135deg, #8b1538 0%, #a41b44 100%)',
              padding: '20px',
              color: 'white',
              position: 'relative',
              overflow: 'hidden'
            }}>
              {/* Imagen de fondo sutil de cerdos */}
              <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                opacity: 0.1,
                backgroundImage: 'url(/yorkshire.webp)',
                backgroundSize: 'cover',
                backgroundPosition: 'center'
              }}></div>
              
              <div style={{ position: 'relative', zIndex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '10px' }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: '28px', fontWeight: 'bold' }}>GPDAN</h2>
                    <p style={{ margin: 0, fontSize: '16px', color: '#d4af37' }}>DANBRED Argentina</p>
                  </div>
                </div>
                <h3 style={{ margin: '10px 0 0 0', fontSize: '20px' }}>{manualActual.titulo}</h3>
              </div>
              
              <button
                onClick={() => setMostrarManual(false)}
                style={{
                  position: 'absolute',
                  top: '15px',
                  right: '15px',
                  background: 'rgba(255,255,255,0.2)',
                  border: 'none',
                  color: 'white',
                  fontSize: '24px',
                  width: '35px',
                  height: '35px',
                  borderRadius: '50%',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'background 0.3s'
                }}
                onMouseEnter={(e) => e.target.style.background = 'rgba(255,255,255,0.3)'}
                onMouseLeave={(e) => e.target.style.background = 'rgba(255,255,255,0.2)'}
              >
                ×
              </button>
            </div>

            {/* Contenido del manual */}
            <div style={{ 
              padding: '25px', 
              overflowY: 'auto', 
              maxHeight: 'calc(80vh - 150px)',
              backgroundColor: '#f8f9fa'
            }}>
              {manualActual.secciones.map((seccion, idx) => (
                <div key={idx} style={{ 
                  marginBottom: '25px',
                  backgroundColor: 'white',
                  padding: '20px',
                  borderRadius: '8px',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                }}>
                  <h4 style={{ 
                    color: '#8b1538', 
                    marginTop: 0,
                    marginBottom: '15px',
                    fontSize: '18px',
                    borderBottom: '2px solid #8b1538',
                    paddingBottom: '8px'
                  }}>
                    {seccion.titulo}
                  </h4>
                  {seccion.contenido.map((item, i) => (
                    <p key={i} style={{ 
                      margin: '8px 0',
                      paddingLeft: item.startsWith('⚠️') ? '0' : '15px',
                      color: item.startsWith('⚠️') ? '#dc3545' : '#333',
                      fontWeight: item.startsWith('⚠️') ? 'bold' : 'normal',
                      fontSize: '14px',
                      lineHeight: '1.6'
                    }}>
                      {item}
                    </p>
                  ))}
                </div>
              ))}

              {/* Footer */}
              <div style={{ 
                textAlign: 'center', 
                padding: '20px', 
                color: '#666',
                fontSize: '12px',
                borderTop: '1px solid #ddd',
                marginTop: '20px',
                backgroundColor: 'white',
                borderRadius: '8px'
              }}>
                <p style={{ margin: 0 }}>
                  © 2025 <strong>Autolink Solutions SRL</strong> - Sistema GPDAN Argentina
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ManualUsuario;
