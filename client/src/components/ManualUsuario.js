import React, { useState } from 'react';

const ManualUsuario = ({ rol = 'cliente', pantalla = 'principal' }) => {
  const [mostrarManual, setMostrarManual] = useState(false);

  const guias = {
    cliente: {
      principal: {
        titulo: 'Panel Cliente — Ayuda de esta pantalla',
        secciones: [
          {
            titulo: 'Botones de acciones',
            contenido: [
              'Nuevo Pedido: abre el formulario para cargar raza, cantidad de dosis y tipo (tradicional / postcervical).',
              'Repetir último pedido: copia raza, dosis y tipo del último pedido. No se envía solo: tenés que elegir la fecha de llegada, revisar cantidades u observaciones si hace falta, y tocar Crear Pedido.',
              'Auto-repetición ON/OFF: si Comercial la habilitó, podés repetir el último pedido con el botón. El sistema no arma el pedido solo: siempre elegís fecha y confirmás.',
              'Si el botón está bloqueado, Comercial todavía no habilitó la auto-repetición para tu cuenta.',
              'Habilitar Notificaciones: pide permiso al navegador para recordatorios de pedido en el celular.'
            ]
          },
          {
            titulo: 'Cómo armar un pedido',
            contenido: [
              '1. Elegí la raza (solo las que Comercial te habilitó).',
              '2. Ingresá cantidad de dosis y el tipo.',
              '3. Agregar Item: podés sumar varias razas en el mismo pedido.',
              '4. Elegí fecha de llegada (solo días permitidos y con la anticipación mínima).',
              '5. Confirmá el pedido.',
              'El sistema respeta días de llegada y horas de anticipación que configuró Comercial.'
            ]
          },
          {
            titulo: 'Mis Pedidos',
            contenido: [
              'Ver Historial: muestra pedidos cerrados o anteriores.',
              'Ver seguimiento: muestra el estado del pedido (registrado, laboratorio, en viaje, recibido).',
              'Eliminar: anula un pedido que todavía no se procesó.',
              'Tarjetas de la izquierda: pedidos registrados, ingresados a laboratorio y en viaje.'
            ]
          }
        ]
      }
    },
    laboratorio: {
      pedidos: {
        titulo: 'Gestión de Pedidos — Ayuda de esta pantalla',
        secciones: [
          {
            titulo: 'Filtros',
            contenido: [
              'Estado: Todos, Pedidos Registrados o Pedidos en Viaje.',
              'Filtros para Guía: Por Día, Por Semana o Por Mes, para armar el PDF del período.'
            ]
          },
          {
            titulo: 'Botones de reportes',
            contenido: [
              'Generar Guía GPDAN (PDF): PDF de ítems sin tilde AGD (laboratorio GPDAN).',
              'Generar Guía AGD (PDF): PDF de ítems con tilde AGD (empresa socia).',
              'Un pedido mixto se parte: cada ítem va a su guía.',
              'Procesado y Enviado: cierra registrados y en viaje (pasan a recibido / cerrado).',
              'Exportar Pedidos del Día (CSV): planilla del período filtrado.'
            ]
          },
          {
            titulo: 'Pedidos y animales',
            contenido: [
              'Cada tarjeta muestra cliente, razas, dosis y si es GPDAN, AGD o MIXTO.',
              'Podés cambiar estado, anular o ver detalle del pedido.',
              'Agregar Animal / Listado de Animales: ficha de padrillos del laboratorio.',
              'Auto-repetición: la confirma el cliente (elige fecha). Acá no se crean pedidos solos.'
            ]
          }
        ]
      }
    },
    admin: {
      pedidos: {
        titulo: 'Gestión de Pedidos — Ayuda de esta pantalla',
        secciones: [
          {
            titulo: 'Pestañas de arriba',
            contenido: [
              'Gestión de Pedidos: trabajo diario del laboratorio.',
              'Reportes y Métricas: totales, GPDAN vs AGD y PDF.',
              'Análisis Avanzado: gráficos con filtros.',
              'Gestión de Clientes: alta, edición y bloqueo.',
              'Análisis de Quejas: satisfacción al confirmar recepción.',
              'Gráficos Personalizados: armás el gráfico que necesites.'
            ]
          },
          {
            titulo: 'Filtros y botones',
            contenido: [
              'Estado: Todos, Registrados o En Viaje.',
              'Guía por Día / Semana / Mes: elige el período del PDF.',
              'Generar Guía GPDAN / AGD: un PDF por laboratorio según la tilde de cada ítem.',
              'Procesado y Enviado: cierra registrados y en viaje.',
              'Exportar CSV: planilla del día o período filtrado.'
            ]
          }
        ]
      },
      reportes: {
        titulo: 'Reportes y Métricas — Ayuda de esta pantalla',
        secciones: [
          {
            titulo: 'Tarjetas GPDAN y AGD',
            contenido: [
              'GPDAN: pedidos e ítems sin tilde AGD.',
              'AGD: pedidos e ítems con tilde AGD (empresa socia).',
              'Pedidos mixtos cuentan en ambos lados según cada ítem.'
            ]
          },
          {
            titulo: 'Botones',
            contenido: [
              'Generar Reporte PDF: descarga el informe del período con totales, clientes y separación GPDAN / AGD.',
              'Estadísticas por Cliente: Pedidos, Dosis, GPDAN y AGD de cada granja.',
              'La barra verde de cada tarjeta indica el porcentaje de pedidos completados.'
            ]
          }
        ]
      },
      analisis: {
        titulo: 'Análisis Avanzado — Ayuda de esta pantalla',
        secciones: [
          {
            titulo: 'Filtros',
            contenido: [
              'Fecha Inicio / Fecha Fin: recorta el período.',
              'Cliente: una granja o todas.',
              'Raza: Yorkshire, Duroc o Landrace.',
              'Laboratorio: GPDAN y AGD, solo GPDAN o solo AGD.',
              'Estado: registrado, en viaje, recibido, etc.',
              'Tipo de Gráfico: barras, líneas u otro según la vista.',
              'Insumo: filtra por insumo si está cargado.',
              'Aplicar Filtros: recalcula gráficos y totales.',
              'Limpiar: vuelve a todos los datos.'
            ]
          },
          {
            titulo: 'Gráficos',
            contenido: [
              'Cantidad de Pedidos por Cliente: el número va fuera de la barra para leerlo bien.',
              'Dosis GPDAN vs AGD: compara los dos laboratorios.',
              'Raza por laboratorio: Yorkshire / Duroc / Landrace en GPDAN y AGD.'
            ]
          }
        ]
      },
      clientes: {
        titulo: 'Gestión de Clientes (Admin) — Ayuda de esta pantalla',
        secciones: [
          {
            titulo: 'Buscar y crear',
            contenido: [
              'Buscador: nombre, CUIT, email, usuario o ciudad.',
              'Nuevo Cliente: alta con datos fiscales y de contacto.',
              'Ver Eliminados: lista clientes dados de baja (no se borran del todo).'
            ]
          },
          {
            titulo: 'Botones de cada tarjeta',
            contenido: [
              'Ver Detalle: datos y pedidos del cliente.',
              'Editar: cambia datos y configuración.',
              'Bloquear: impide que haga pedidos nuevos.',
              'Eliminar: baja lógica (pide motivo).',
              'El CUIT se muestra destacado para identificar la granja.'
            ]
          }
        ]
      },
      quejas: {
        titulo: 'Análisis de Quejas — Ayuda de esta pantalla',
        secciones: [
          {
            titulo: 'Qué muestra',
            contenido: [
              'Pedidos Cerrados: los que el cliente ya confirmó recepción.',
              'Sin Quejas / Con Quejas: según lo que marcó el cliente al confirmar.',
              'Satisfacción: porcentaje sin quejas sobre el total cerrado.',
              'Actualizar Datos: vuelve a leer Firebase.'
            ]
          }
        ]
      },
      graficos: {
        titulo: 'Gráficos Personalizados — Ayuda de esta pantalla',
        secciones: [
          {
            titulo: 'Configuración',
            contenido: [
              'Tipo de Gráfico: barras, líneas o circular.',
              'Datos a Mostrar: pedidos/dosis por cliente, raza, mes, laboratorio (GPDAN vs AGD) o satisfacción.',
              'Filtrar desde Fecha / Cliente / Laboratorio: recorta los datos.',
              'Generar Gráfico: dibuja con la configuración elegida.',
              'Exportar CSV: baja la tabla del gráfico.'
            ]
          }
        ]
      }
    },
    comercial: {
      clientes: {
        titulo: 'Gestión de Clientes (Comercial) — Ayuda de esta pantalla',
        secciones: [
          {
            titulo: 'Botones de cada cliente',
            contenido: [
              'Ver Detalle: ficha y métricas (pedidos, dosis, satisfacción).',
              'Editar: datos de la granja.',
              'Configuración de Pedidos: auto-repetición, días, razas y anticipación.',
              'Bloquear / Desbloquear: habilita o corta pedidos del cliente.',
              'Eliminar: baja el cliente (pide motivo).'
            ]
          },
          {
            titulo: 'Configuración de Pedidos (modal)',
            contenido: [
              'Habilitar auto-repetición: permite que el cliente use el botón "Repetir último pedido".',
              'El cliente copia raza y dosis del último pedido, elige la fecha (días habilitados) y confirma. No se genera solo.',
              'Anticipación mínima por día: horas de aviso según el día de llegada.',
              'Días permitidos: qué días puede pedir / recibir (ej. miércoles y domingo).',
              'Razas permitidas: Yorkshire, Duroc y/o Landrace.',
              'Guardar Cambios: aplica la configuración. Cancelar: cierra sin guardar.'
            ]
          }
        ]
      },
      mapa: {
        titulo: 'Mapa de Clientes — Ayuda de esta pantalla',
        secciones: [
          {
            titulo: 'Uso del mapa',
            contenido: [
              'Muestra clientes con latitud y longitud cargadas.',
              'Sirve para ver distribución geográfica y planificar visitas.',
              'Si un cliente no aparece, editalo y completá coordenadas.'
            ]
          }
        ]
      },
      estadisticas: {
        titulo: 'Estadísticas Comerciales — Ayuda de esta pantalla',
        secciones: [
          {
            titulo: 'Qué ver',
            contenido: [
              'Resumen de pedidos, dosis y clientes a cargo.',
              'Sirve para seguimiento comercial, no reemplaza los reportes de Admin.',
              'Volvé a Gestión de Clientes para cambiar días, razas o auto-repetición.'
            ]
          }
        ]
      }
    }
  };

  const porRol = guias[rol] || guias.cliente;
  const manualActual = porRol[pantalla] || porRol.principal || porRol.pedidos || porRol.clientes || {
    titulo: 'Ayuda',
    secciones: [{ titulo: 'Esta pantalla', contenido: ['Usá los botones y filtros visibles. Si falta algo, avisá a soporte.'] }]
  };

  return (
    <>
      <button
        onClick={() => setMostrarManual(!mostrarManual)}
        style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          width: '58px',
          height: '58px',
          borderRadius: '50%',
          backgroundColor: '#fff',
          padding: 0,
          overflow: 'hidden',
          border: '3px solid #fff',
          cursor: 'pointer',
          boxShadow: '0 4px 12px rgba(0,0,0,0.35)',
          zIndex: 999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'all 0.3s ease'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'scale(1.08)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'scale(1)';
        }}
        title="Ayuda de esta pantalla"
      >
        <img
          src="/yorkshire.webp"
          alt="Ayuda"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            borderRadius: '50%',
            display: 'block',
            pointerEvents: 'none'
          }}
        />
      </button>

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
            <div style={{
              background: 'linear-gradient(135deg, #3BA8D0 0%, #2B8BB0 100%)',
              padding: '20px',
              color: 'white',
              position: 'relative',
              overflow: 'hidden'
            }}>
              <div style={{ position: 'relative', zIndex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '10px' }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: '28px', fontWeight: 'bold' }}>GPDAN</h2>
                    <p style={{ margin: 0, fontSize: '16px', color: '#e8f6fb' }}>Ayuda de esta pantalla</p>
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
                  justifyContent: 'center'
                }}
              >
                ×
              </button>
            </div>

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
                    color: '#2B8BB0',
                    marginTop: 0,
                    marginBottom: '15px',
                    fontSize: '18px',
                    borderBottom: '2px solid #3BA8D0',
                    paddingBottom: '8px'
                  }}>
                    {seccion.titulo}
                  </h4>
                  {seccion.contenido.map((item, i) => (
                    <p key={i} style={{
                      margin: '8px 0',
                      paddingLeft: '15px',
                      color: '#333',
                      fontSize: '14px',
                      lineHeight: '1.6'
                    }}>
                      {item}
                    </p>
                  ))}
                </div>
              ))}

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
