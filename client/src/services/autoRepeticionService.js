import { pedidoService, userService } from './firebaseService';

export const claveItem = (item) => {
  const raza = String(item?.raza || '').toLowerCase();
  const tipo = item?.tipoDosis || 'tradicional';
  const origen = item?.agd ? 'agd' : 'gpdan';
  return `${raza}|${tipo}|${origen}`;
};

export const normalizarItemPlantilla = (item, autoRepetir = true) => ({
  raza: String(item?.raza || '').toLowerCase(),
  cantidad: parseInt(item?.cantidad, 10) || 0,
  tipoDosis: item?.tipoDosis || 'tradicional',
  agd: !!item?.agd,
  autoRepetir: item?.autoRepetir === undefined ? !!autoRepetir : !!item.autoRepetir
});

export const itemsPedidoParaGuardar = (items) =>
  (items || [])
    .map((item) => ({
      raza: String(item.raza || '').toLowerCase(),
      cantidad: parseInt(item.cantidad, 10) || 0,
      tipoDosis: item.tipoDosis || 'tradicional',
      agd: !!item.agd
    }))
    .filter((item) => item.cantidad > 0 && item.raza && item.raza !== 'n/a');

export const itemsAutoActivos = (items) =>
  (items || [])
    .map((item) => normalizarItemPlantilla(item, item?.autoRepetir !== false))
    .filter((item) => item.cantidad > 0 && item.raza && item.raza !== 'n/a' && item.autoRepetir !== false);

export const fusionarPlantillaItems = (plantillaItems, nuevosItems, { masterOn = true } = {}) => {
  const mapa = new Map();
  (plantillaItems || []).forEach((item) => {
    const n = normalizarItemPlantilla(item, item?.autoRepetir !== false);
    if (!n.raza || n.raza === 'n/a') return;
    mapa.set(claveItem(n), n);
  });
  (nuevosItems || []).forEach((item) => {
    const n = normalizarItemPlantilla(item, item?.autoRepetir !== false && masterOn);
    if (!n.raza || n.raza === 'n/a' || n.cantidad <= 0) return;
    const prev = mapa.get(claveItem(n));
    const autoRepetir = item.autoRepetir === undefined
      ? (prev ? prev.autoRepetir !== false : masterOn)
      : !!item.autoRepetir && masterOn;
    mapa.set(claveItem(n), { ...n, autoRepetir });
  });
  return Array.from(mapa.values());
};

export const combinarPedidoConPlantilla = (itemsForm, plantillaItems) => {
  const mapa = new Map();
  itemsAutoActivos(plantillaItems).forEach((item) => {
    mapa.set(claveItem(item), {
      raza: item.raza,
      cantidad: item.cantidad,
      tipoDosis: item.tipoDosis,
      agd: item.agd
    });
  });
  itemsPedidoParaGuardar(itemsForm).forEach((item) => {
    mapa.set(claveItem(item), item);
  });
  return Array.from(mapa.values());
};

export const DIAS_SEMANA = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];

export const diaDeFechaKey = (fechaKey) => {
  if (!fechaKey) return null;
  const d = new Date(`${String(fechaKey).slice(0, 10)}T12:00:00`);
  return Number.isNaN(d.getTime()) ? null : DIAS_SEMANA[d.getDay()];
};

// Cada día de llegada tiene su propia plantilla (plantillasPorDia[dia].items).
// Si un día todavía no tiene una, se usa la plantilla general (formato anterior).
export const plantillaDelDia = (cfg, dia) => {
  const propia = cfg?.plantillasPorDia?.[dia]?.items;
  if (Array.isArray(propia)) return propia;
  return Array.isArray(cfg?.plantilla?.items) ? cfg.plantilla.items : [];
};

// Separa la plantilla general en una por cada día activo, para que cambiar un día no afecte a otro.
const separarPlantillasPorDia = (cfg) => {
  const porDia = { ...(cfg?.plantillasPorDia || {}) };
  (cfg?.diasLlegadaActivos || []).filter(Boolean).forEach((dia) => {
    if (!Array.isArray(porDia[dia]?.items)) {
      porDia[dia] = { items: plantillaDelDia(cfg, dia) };
    }
  });
  return porDia;
};

export const cfgConPlantillaDia = (cfg, dia, items, extra = {}) => {
  const porDia = separarPlantillasPorDia(cfg);
  porDia[dia] = { ...(porDia[dia] || {}), ...extra, items };
  return { ...cfg, plantillasPorDia: porDia };
};

export const esPedidoAuto = (pedido) =>
  /auto-repetici[oó]n/i.test(String(pedido?.observaciones || ''));

export const fechaPedidoKey = (valor) => {
  if (!valor) return '';
  if (typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}/.test(valor)) {
    return valor.slice(0, 10);
  }
  let d = null;
  if (valor instanceof Date) d = valor;
  else if (typeof valor.toDate === 'function') d = valor.toDate();
  else if (typeof valor.seconds === 'number') d = new Date(valor.seconds * 1000);
  else d = new Date(valor);
  if (!d || Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const buscarPedidoMismaFecha = (pedidos, clienteId, fechaKey) => {
  const mismos = (pedidos || []).filter((p) => {
    if (p.clienteId !== clienteId) return false;
    if (['anulado', 'cancelado'].includes(p.estado)) return false;
    return fechaPedidoKey(p.fechaLlegadaDeseada) === fechaKey;
  });
  if (!mismos.length) return null;
  return mismos.find(esPedidoAuto) || mismos[0];
};

const getPedidoItems = (pedido) => {
  if (pedido?.items && pedido.items.length > 0) {
    return pedido.items.map((item) => ({
      raza: String(item.raza || pedido.raza || 'N/A').toLowerCase(),
      cantidad: parseInt(item.cantidad, 10) || 0,
      tipoDosis: item.tipoDosis || pedido.tipoDosis || 'tradicional',
      agd: !!item.agd
    }));
  }
  return [{
    raza: String(pedido?.raza || 'N/A').toLowerCase(),
    cantidad: parseInt(pedido?.cantidad, 10) || 0,
    tipoDosis: pedido?.tipoDosis || 'tradicional',
    agd: !!pedido?.agd
  }];
};

const firmaItems = (items) =>
  itemsPedidoParaGuardar(items)
    .map((item) => `${claveItem(item)}:${item.cantidad}`)
    .sort()
    .join(';');

const fechasProximasDia = (diaKey, anticipacionHoras, semanas = 4) => {
  const targetIdx = DIAS_SEMANA.indexOf(diaKey);
  if (targetIdx === -1) return [];
  const ahora = new Date();
  const out = [];
  const horizonte = semanas * 7 + 1;
  for (let add = 0; add <= horizonte; add++) {
    const d = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + add, 12, 0, 0, 0);
    if (d.getDay() !== targetIdx) continue;
    const diffHoras = (d.getTime() - ahora.getTime()) / (1000 * 60 * 60);
    if (diffHoras >= anticipacionHoras) out.push(d);
  }
  return out;
};

const hoyKeyLocal = () => fechaPedidoKey(new Date());

export const generarPedidosAutoRepeticion = async () => {
  try {
    const usuarios = await userService.getUsers();
    if (!Array.isArray(usuarios)) return;
    const todosPedidos = await pedidoService.getPedidos(null, 'admin');
    const pedidos = Array.isArray(todosPedidos) ? todosPedidos : [];

    const ultimoPorCliente = {};
    const ultimoPorClienteDia = {};
    const tiempo = (p) => (p ? new Date(p.createdAt || p.fechaPedido || 0).getTime() : -1);
    pedidos.forEach((p) => {
      if (!p?.clienteId) return;
      if (['anulado', 'cancelado'].includes(p.estado)) return;
      const t = tiempo(p);
      if (Number.isNaN(t)) return;
      if (t >= tiempo(ultimoPorCliente[p.clienteId])) ultimoPorCliente[p.clienteId] = p;
      const dia = diaDeFechaKey(fechaPedidoKey(p.fechaLlegadaDeseada));
      if (!dia) return;
      const k = `${p.clienteId}|${dia}`;
      if (t >= tiempo(ultimoPorClienteDia[k])) ultimoPorClienteDia[k] = p;
    });

    const hoyKey = hoyKeyLocal();

    for (const u of usuarios) {
      if (u.role !== 'cliente') continue;
      if (u.bloqueado === true || u.activo === false || u.eliminado === true) continue;
      const cfg = u.configPedido || {};
      if (!cfg.autoRepetir) continue;
      if (cfg.autoRepeticionHabilitada === false) continue;

      const diasObjetivo = Array.isArray(cfg.diasLlegadaActivos) ? cfg.diasLlegadaActivos.filter(Boolean) : [];
      if (!diasObjetivo.length) continue;

      const razasOk = cfg.razasPermitidas || ['yorkshire', 'duroc', 'landrace'];
      let cfgActual = cfg;

      for (const diaLlegada of diasObjetivo) {
        let plantillaItems = plantillaDelDia(cfgActual, diaLlegada);
        let itemsFuente = itemsAutoActivos(plantillaItems)
          .filter((i) => razasOk.includes(i.raza));

        // Día sin plantilla (nunca se cargó): se arma con el último pedido de ese día de la semana.
        if (!plantillaItems.length) {
          const ultimo = ultimoPorClienteDia[`${u.id}|${diaLlegada}`] || ultimoPorCliente[u.id];
          if (!ultimo) continue;
          plantillaItems = fusionarPlantillaItems([], getPedidoItems(ultimo), { masterOn: true });
          itemsFuente = itemsAutoActivos(plantillaItems)
            .filter((i) => razasOk.includes(i.raza));
          if (!itemsFuente.length) continue;
          cfgActual = cfgConPlantillaDia({ ...cfgActual, autoRepetir: true }, diaLlegada, plantillaItems);
          try {
            await userService.updateUser(u.id, { configPedido: cfgActual });
          } catch (e) {
            console.warn('No se pudo guardar plantilla inicial para', u.username, diaLlegada, e?.message);
          }
        }

        const itemsParaPedido = itemsPedidoParaGuardar(itemsFuente);
        if (!itemsParaPedido.length) continue;

        const anticipacion = (cfg.anticipacionPorDia && typeof cfg.anticipacionPorDia[diaLlegada] === 'number')
          ? cfg.anticipacionPorDia[diaLlegada]
          : (typeof cfg.anticipacionHoras === 'number' ? cfg.anticipacionHoras : 24);
        const fechas = fechasProximasDia(diaLlegada, anticipacion, 4);

        for (const fechaLlegada of fechas) {
          const destinoKey = fechaPedidoKey(fechaLlegada);
          const existente = buscarPedidoMismaFecha(pedidos, u.id, destinoKey);

          if (existente) {
            const sePuedeActualizar = existente.estado === 'registrado'
              && esPedidoAuto(existente)
              && destinoKey >= hoyKey
              && existente.id;
            if (sePuedeActualizar && firmaItems(existente.items) !== firmaItems(itemsParaPedido)) {
              try {
                await pedidoService.updatePedido(existente.id, { items: itemsParaPedido });
                existente.items = itemsParaPedido;
              } catch (e) {
                console.error('Error actualizando auto-repetición de', u.username, destinoKey, e);
              }
            }
            continue;
          }

          const pedidoData = {
            clienteId: u.id,
            clienteInfo: {
              empresa: u.empresa || u.razonSocial || u.nombreFantasia || u.username,
              contacto: u.username,
              provincia: u.provincia || 'N/A',
              ciudad: u.ciudad || 'N/A',
              direccion: u.direccion || '',
              email: u.email || '',
              telefono: u.telefono || '',
              cuit: u.cuit || ''
            },
            items: itemsParaPedido,
            observaciones: 'Auto-repetición',
            fechaLlegadaDeseada: destinoKey,
            estado: 'registrado'
          };

          try {
            const creado = await pedidoService.createPedido(pedidoData);
            if (creado?.id) {
              pedidos.push({
                ...pedidoData,
                id: creado.id,
                clienteId: u.id,
                fechaLlegadaDeseada: destinoKey,
                estado: 'registrado'
              });
            }
          } catch (e) {
            console.error('Error generando pedido auto para', u.username, destinoKey, e);
          }
        }
      }
    }
  } catch (error) {
    console.error('Error en generador de auto-repetición:', error);
  }
};
