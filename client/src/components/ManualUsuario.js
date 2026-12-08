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
              'Repetir último pedido: es UNA sola vez, para un día extra. Copia raza y dosis, elegís fecha y confirmás. No deja nada programado.',
              'Auto-repetición ON / OFF: es el automático semanal. No es lo mismo que "Repetir último pedido". Cómo usarlo está en la sección de abajo.',
              'Si Auto-repetición está bloqueada, Comercial todavía no la habilitó para tu cuenta.',
              'Habilitar Notificaciones: pide permiso al navegador para recordatorios de pedido en el celular.'
            ]
          },
          {
            titulo: 'Auto-repetición (cómo funciona)',
            contenido: [
              'ON: el sistema arma solo el pedido todas las semanas, en los días que Comercial te habilitó (ej. domingo y miércoles). OFF: no se genera nada solo.',
              'Se copia por ÍTEM, no el pedido entero. Yorkshire, Duroc y Landrace se prenden o se apagan por separado.',
              'Ejemplo: tu pedido habitual es Yorkshire 100 + Duroc 50. La semana que viene necesitás Yorkshire 80 y el mismo Duroc. Cargás solo Yorkshire 80. El pedido sale Yorkshire 80 + Duroc 50. Duroc sigue las semanas siguientes.',
              'En la izquierda ves "Ítems que se repiten". Ahí cada línea tiene ON/OFF. Si apagás Duroc, Yorkshire sigue y Duroc deja de copiarse.',
              'En el formulario, cada ítem tiene "Repetir cada semana". Un ítem nuevo viene SIN tilde: va solo en ese pedido. Tildalo si querés que llegue igual todas las semanas ese día. Lo que ya se repite ese día aparece tildado.',
              'Un pedido suelto (por ejemplo un domingo con cantidad distinta) no se vuelve fijo: si no tildás "Repetir cada semana", no se carga solo las semanas siguientes.',
              'Para cortar TODO: Auto-repetición OFF. Los pedidos que ya se generaron y el laboratorio todavía no tomó siguen ahí; no se siguen creando semanas nuevas.',
              'Si el pedido de esa fecha ya está en laboratorio, no se modifica solo. Pedile al lab el cambio o elegí otra fecha.',
              'La observación "Auto-repetición" es el automático. "Repetición del último pedido" es el botón de un día extra. No son lo mismo.'
            ]
          },
          {
            titulo: 'Cómo armar un pedido',
            contenido: [
              '1. Elegí la raza (solo las que Comercial te habilitó).',
              '2. Ingresá cantidad de dosis y el tipo (tradicional o post-cervical).',
              '3. Agregar Item: podés sumar varias razas en el mismo pedido.',
              '4. Con auto-repetición ON, tildá "Repetir cada semana" solo en los ítems que tienen que llegar todas las semanas ese día.',
              '5. Elegí fecha de llegada (solo días permitidos y con la anticipación mínima).',
              '6. Confirmá. Si auto-repetición está ON y cargás solo el ítem que cambia, los demás se suman solos a ese pedido y siguen las semanas siguientes.',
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
              'Procesado y Enviado: cierra registrados y en viaje HASTA la fecha de la guía (o hoy). Los pedidos a futuro (ej. domingo si hoy es viernes) no se tocan.',
              'Exportar Pedidos del Día (CSV): planilla del período filtrado.'
            ]
          },
          {
            titulo: 'Pedidos y animales',
            contenido: [
              'Cada tarjeta muestra cliente, razas, dosis y si es GPDAN, AGD o MIXTO.',
              'Podés cambiar estado, anular o ver detalle del pedido.',
              'Agregar Animal / Listado de Animales: ficha de padrillos del laboratorio.'
            ]
          },
          {
            titulo: 'Auto-repetición (qué hace el sistema)',
            contenido: [
              'Si el cliente la dejó ON, al abrir esta pantalla se arman solos los pedidos de las próximas semanas, en los días que Comercial le habilitó. No duplica si ya hay pedido para esa fecha.',
              'Copia por ÍTEM, no el pedido entero. El cliente puede cambiar Yorkshire y dejar Duroc; el automático sigue con Duroc y la nueva cantidad de Yorkshire.',
              'Los automáticos salen con observación "Auto-repetición" y estado registrado. "Repetición del último pedido" es un botón manual del cliente, una sola vez.',
              'Si el cliente cambia un ítem y el pedido sigue en registrado, el sistema actualiza esos pedidos futuros. Si ya lo tomó el laboratorio, no se pisa: hay que editarlo a mano.',
              'No prendas ni apagues la auto-repetición desde acá. Eso lo maneja el cliente (si Comercial se la habilitó). Si un cliente dice que "solo se repitió una vez", suele ser que usó el botón de un día extra o que dejó Auto-repetición OFF.'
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
              'Procesado y Enviado: cierra registrados y en viaje hasta la fecha seleccionada. No cierra pedidos futuros.',
              'Exportar CSV: planilla del día o período filtrado.'
            ]
          },
          {
            titulo: 'Auto-repetición',
            contenido: [
              'Al abrir Gestión de Pedidos se generan los automáticos de los clientes que la tienen ON, ítem por ítem, sin duplicar fechas.',
              'El cliente decide qué raza se copia. Si cambia un ítem, los demás siguen. Comercial solo habilita o bloquea la función; no arma las cantidades.',
              'Observación "Auto-repetición" = automático semanal. "Repetición del último pedido" = un día extra cargado a mano.',
              'Pedidos futuros todavía registrados se actualizan si el cliente cambia un ítem. Los que ya están en laboratorio no se tocan solos.',
              'Si un cliente pide cortar o prender el automático, eso se hace en su panel (o Comercial le habilita / bloquea la función).'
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
            titulo: 'Resumen y gráficos',
            contenido: [
              'Todos los números usan el historial completo, incluidos los pedidos recibidos y cerrados.',
              'Días entre carga y llegada: cuántos días antes se carga, en promedio, un pedido respecto de la llegada que pide.',
              'Estados de Pedidos: registrados, en viaje y recibidos / cerrados.',
              'Pedidos por Mes: los últimos 12 meses, según la fecha de carga.',
              'Pedidos Recientes: los últimos 10 cargados.'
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
          },
          {
            titulo: 'Auto-repetición del cliente',
            contenido: [
              'Comercial habilita o bloquea la función en Configuración de Pedidos. El cliente la prende o apaga y elige qué ítems se copian.',
              'No es "copiar el último pedido entero". Cada raza/dosis se repite o no por separado.',
              'Los días, la anticipación y las razas permitidas las define Comercial. Las cantidades las define el cliente con una plantilla de ítems por cada día de llegada.'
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
              'Datos a Mostrar: arranca en Dosis por cliente. También dosis por raza, semana, mes o laboratorio (GPDAN vs AGD), cantidad de pedidos o satisfacción.',
              'Filtrar fechas por: Fecha de llegada deseada (la misma que usa la guía de pedidos) o Fecha en que se cargó el pedido.',
              'Filtrar por semanas: marcá una o varias semanas (de domingo a sábado), aunque no sean seguidas. Cada una muestra cuántos pedidos y dosis tiene. "Todas" marca todas y "Limpiar" las saca.',
              'Cada semana lleva su número: la semana 1 es la que contiene el 1 de enero. Por ejemplo, Sem 46 = domingo 8/11 al sábado 14/11 y Sem 47 = domingo 15/11 al sábado 21/11 de 2026.',
              'Semanas y Desde / Hasta van juntos: al marcar semanas, Desde y Hasta se completan solos (del domingo de la primera al sábado de la última); al elegir Desde / Hasta, se marcan solas las semanas que tocan ese rango y cada una cuenta entera, de domingo a sábado (por ejemplo, Hasta un lunes 16/11 incluye toda la semana hasta el sábado 21/11).',
              'La lista de semanas respeta Día de la semana, Cliente, Raza, Laboratorio y Estado: muestra los pedidos y dosis que después aparecen en el gráfico.',
              'Filtrar por día de la semana: marcá uno o varios días (por ejemplo solo Jue) para ver únicamente los pedidos que llegan ese día. Sin ninguno marcado, cuentan todos los días.',
              'Filtrar por Cliente: marcá uno o varios clientes (podés buscarlos por nombre). Sin ninguno marcado, cuentan todos. Ejemplo: un cliente + Jue = solo los jueves de ese cliente.',
              'Filtrar por Raza: marcá una o varias razas (por ejemplo Landrace y Yorkshire). Sin ninguna marcada, cuentan todas.',
              'Si marcás semanas salteadas, el gráfico cuenta solo esas semanas aunque Desde / Hasta muestre el período completo.',
              'Arriba del gráfico aparece "Dosis por semana y raza": una barra por cada semana, partida en colores por raza, y una tabla con las dosis de cada raza, el total y los pedidos de cada semana.',
              'Colores fijos de la granja: Duroc (DD) bordó, Landrace (LL) celeste y Yorkshire (YY) naranja.',
              'Debajo aparece "Dosis por cliente y raza": cada cliente con sus dosis de cada raza. Para ver una sola raza por cliente (por ejemplo, solo Yorkshire), elegila en "Filtrar por Raza".',
              'Al elegir una raza aparece "Solo clientes que compran únicamente esta raza": deja solo los clientes que, en el período y filtros elegidos, no pidieron ninguna otra raza (por ejemplo, los que piden solo Yorkshire).',
              'Cliente, Raza, Laboratorio o Estado: recortan los datos.',
              'Raza y Laboratorio cuentan solo las dosis de esa raza o laboratorio, no el pedido entero.',
              'Debajo del título se lee qué filtros están activos y cuántos pedidos entran.',
              'El gráfico se actualiza solo al cambiar un filtro; Generar Gráfico lo vuelve a dibujar.',
              'Exportar CSV: baja la tabla del gráfico.',
              'Excel: clientes × raza × semana: baja en un solo archivo todos los clientes, con una fila por cliente, semana y raza (dosis y pedidos), respetando los filtros elegidos. Se abre directo en Excel.'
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
              'Habilitar auto-repetición: le permite al cliente prenderla. Si está deshabilitada, el botón del cliente queda bloqueado.',
              'Eso NO copia el pedido entero. El cliente elige qué ítem se repite. Si la semana que viene cambia Yorkshire, Duroc sigue si lo dejó ON.',
              'Días, anticipación y razas permitidas las define Comercial. Las cantidades las arma el cliente (lista "Ítems que se repiten").',
              'Anticipación mínima por día: horas de aviso según el día de llegada.',
              'Días permitidos: qué días puede pedir / recibir (ej. miércoles y domingo). Ahí es donde cae el automático.',
              'Razas permitidas: Yorkshire, Duroc y/o Landrace.',
              'Guardar Cambios: aplica la configuración. Cancelar: cierra sin guardar.'
            ]
          },
          {
            titulo: 'Cómo explicarle la auto-repetición al cliente',
            contenido: [
              'Hay dos botones distintos. "Repetir último pedido" = una vez, elige fecha y confirma. Auto-repetición ON = todas las semanas, hasta que la apague.',
              'Con Auto-repetición ON no hace falta cargar de nuevo Yorkshire y Duroc cada semana. Si cambia uno, carga solo ese; el otro se suma solo y sigue.',
              'Para dejar de repetir una raza: la apaga en "Ítems que se repiten", a la izquierda. Para cortar todo: Auto-repetición OFF.',
              'Si dice que "solo se repitió una vez", casi siempre usó el botón de un día extra o apagó el automático. No hace falta que Comercial le vuelva a prender nada si él mismo lo dejó OFF.',
              'Comercial no debe prender el ON del cliente sin avisarle: eso le crea pedidos solos en los días habilitados.'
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
