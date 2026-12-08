import React, { useEffect, useMemo, useRef, useState } from 'react';

const parseTs = (lectura) => {
  if (lectura?.timestamp) {
    const t = new Date(lectura.timestamp).getTime();
    if (!Number.isNaN(t)) return t;
  }
  if (lectura?.fechaTexto) {
    const m = String(lectura.fechaTexto).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})/);
    if (m) {
      return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), Number(m[4]), Number(m[5])).getTime();
    }
  }
  return null;
};

const labelHora = (lecturaOrMs) => {
  if (lecturaOrMs == null) return '';
  if (typeof lecturaOrMs === 'number') {
    const d = new Date(lecturaOrMs);
    if (Number.isNaN(d.getTime())) return '';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    return `${dd}/${mm} ${hh}:${mi}`;
  }
  if (lecturaOrMs.fechaTexto && /\d{1,2}:\d{2}/.test(lecturaOrMs.fechaTexto)) {
    const partes = String(lecturaOrMs.fechaTexto).trim().split(/\s+/);
    const hora = (partes[1] || partes[0]).slice(0, 5);
    const fecha = partes[0].includes('/') ? partes[0].slice(0, 5) : '';
    return fecha ? `${fecha} ${hora}` : hora;
  }
  const t = parseTs(lecturaOrMs);
  return t != null ? labelHora(t) : '';
};

const TransporteDataloggerChart = ({
  registro,
  serie = 'ambos',
  onSerieChange,
  filtroDesde,
  filtroHasta,
  onFiltroChange,
  ventanaMin,
  onVentanaChange
}) => {
  const svgRef = useRef(null);
  const stageRef = useRef(null);
  const [hover, setHover] = useState(null); // { idx, x }
  const dragRef = useRef(null);
  const panByMsRef = useRef(() => {});
  const zoomRef = useRef(() => {});

  const lecturasAll = useMemo(
    () => (Array.isArray(registro?.lecturas) ? registro.lecturas : []),
    [registro]
  );

  const rangoFull = useMemo(() => {
    const tiempos = lecturasAll.map(parseTs).filter((t) => t != null);
    if (!tiempos.length) return null;
    return { minMs: Math.min(...tiempos), maxMs: Math.max(...tiempos) };
  }, [lecturasAll]);

  const desdeMs = filtroDesde ? new Date(filtroDesde).getTime() : rangoFull?.minMs;
  const hastaMs = filtroHasta ? new Date(filtroHasta).getTime() : rangoFull?.maxMs;

  const pts = useMemo(() => {
    let list = lecturasAll;
    if (desdeMs != null && hastaMs != null) {
      list = list.filter((l) => {
        const t = parseTs(l);
        if (t == null) return true;
        return t >= desdeMs && t <= hastaMs;
      });
    }
    const maxPuntos = 180;
    if (list.length <= maxPuntos) return list;
    const step = Math.ceil(list.length / maxPuntos);
    return list.filter((_, i) => i % step === 0 || i === list.length - 1);
  }, [lecturasAll, desdeMs, hastaMs]);

  const showTemp = serie === 'ambos' || serie === 'temperatura';
  const showHum = serie === 'ambos' || serie === 'humedad';

  const w = 640;
  const h = 280;
  const padL = 48;
  const padR = 48;
  const padT = 18;
  const padB = 44;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const temps = pts.map((p) => Number(p.temperatura)).filter((n) => Number.isFinite(n));
  const hums = pts.map((p) => Number(p.humedad)).filter((n) => Number.isFinite(n));
  const minT = temps.length ? Math.min(...temps) : 0;
  const maxT = temps.length ? Math.max(...temps) : 1;
  const minH = hums.length ? Math.min(...hums) : 0;
  const maxH = hums.length ? Math.max(...hums) : 1;
  const yMinT = minT - Math.max(0.3, (maxT - minT) * 0.12);
  const yMaxT = maxT + Math.max(0.3, (maxT - minT) * 0.12);
  const yMinH = minH - Math.max(1, (maxH - minH) * 0.12);
  const yMaxH = maxH + Math.max(1, (maxH - minH) * 0.12);

  const xAt = (i) => padL + (i / Math.max(1, pts.length - 1)) * plotW;
  const yTemp = (v) => padT + plotH - ((v - yMinT) / (yMaxT - yMinT || 1)) * plotH;
  const yHum = (v) => padT + plotH - ((v - yMinH) / (yMaxH - yMinH || 1)) * plotH;

  const polyTemp = showTemp
    ? pts.map((p, i) => `${xAt(i)},${yTemp(Number(p.temperatura))}`).join(' ')
    : '';
  const polyHum = showHum && hums.length
    ? pts
        .map((p, i) => (Number.isFinite(Number(p.humedad)) ? `${xAt(i)},${yHum(Number(p.humedad))}` : null))
        .filter(Boolean)
        .join(' ')
    : '';

  const tickIdx = pts.length > 1
    ? [0, Math.floor((pts.length - 1) / 3), Math.floor(((pts.length - 1) * 2) / 3), pts.length - 1]
        .filter((v, i, arr) => arr.indexOf(v) === i)
    : [0];

  const gridYs = [0, 0.25, 0.5, 0.75, 1].map((f) => padT + plotH * (1 - f));

  const setRango = (desde, hasta, ventana = ventanaMin) => {
    onFiltroChange?.(
      new Date(desde).toISOString(),
      new Date(hasta).toISOString()
    );
    if (ventana !== ventanaMin) onVentanaChange?.(ventana);
  };

  const ventanaActualMs = () => {
    if (!rangoFull || desdeMs == null || hastaMs == null) return 0;
    const total = Math.max(1, rangoFull.maxMs - rangoFull.minMs);
    if (ventanaMin > 0) return Math.min(ventanaMin * 60 * 1000, total);
    return Math.max(60 * 1000, hastaMs - desdeMs);
  };

  const asegurarVentana = () => {
    if (!rangoFull) return null;
    const total = Math.max(1, rangoFull.maxMs - rangoFull.minMs);
    let ventana = ventanaActualMs();
    let vMin = ventanaMin;
    if (!vMin || vMin <= 0 || ventana >= total * 0.98) {
      vMin = 120;
      ventana = Math.min(120 * 60 * 1000, total);
      onVentanaChange?.(vMin);
    }
    return { ventana, vMin, total };
  };

  const panByMs = (deltaMs) => {
    if (!rangoFull || desdeMs == null || hastaMs == null) return;
    const info = asegurarVentana();
    if (!info) return;
    const { ventana } = info;
    let nuevoDesde = desdeMs + deltaMs;
    const maxDesde = Math.max(rangoFull.minMs, rangoFull.maxMs - ventana);
    nuevoDesde = Math.max(rangoFull.minMs, Math.min(maxDesde, nuevoDesde));
    setRango(nuevoDesde, Math.min(rangoFull.maxMs, nuevoDesde + ventana), info.vMin);
  };

  const zoomWheel = (deltaY) => {
    if (!rangoFull || desdeMs == null || hastaMs == null) return;
    const total = Math.max(1, rangoFull.maxMs - rangoFull.minMs);
    const actual = ventanaActualMs() || total;
    const factor = deltaY > 0 ? 1.25 : 0.8;
    const nueva = Math.max(15 * 60 * 1000, Math.min(total, actual * factor));
    const minutos = Math.round(nueva / 60000);
    const centro = (desdeMs + hastaMs) / 2;
    let desde = centro - nueva / 2;
    desde = Math.max(rangoFull.minMs, Math.min(rangoFull.maxMs - nueva, desde));
    const vFinal = minutos >= Math.round(total / 60000) ? 0 : minutos;
    onVentanaChange?.(vFinal);
    setRango(desde, desde + nueva, vFinal);
  };

  panByMsRef.current = (deltaY) => {
    const info = asegurarVentana();
    if (!info) return;
    const paso = info.ventana * 0.12;
    panByMs(deltaY > 0 ? paso : -paso);
  };
  zoomRef.current = zoomWheel;

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;
    const handler = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.ctrlKey || e.metaKey) zoomRef.current(e.deltaY);
      else panByMsRef.current(e.deltaY);
    };
    el.addEventListener('wheel', handler, { passive: false });
    return () => el.removeEventListener('wheel', handler);
  }, []);

  const aplicarVentana = (minutos) => {
    if (!rangoFull) return;
    if (!minutos || minutos <= 0) {
      onVentanaChange?.(0);
      setRango(rangoFull.minMs, rangoFull.maxMs, 0);
      return;
    }
    const total = Math.max(1, rangoFull.maxMs - rangoFull.minMs);
    const ventana = Math.min(minutos * 60 * 1000, total);
    let desde = desdeMs != null ? desdeMs : rangoFull.minMs;
    desde = Math.max(rangoFull.minMs, Math.min(desde, rangoFull.maxMs - ventana));
    onVentanaChange?.(minutos);
    setRango(desde, desde + ventana, minutos);
  };

  const clientToIdx = (clientX) => {
    const svg = svgRef.current;
    if (!svg || pts.length < 2) return null;
    const rect = svg.getBoundingClientRect();
    const xSvg = ((clientX - rect.left) / rect.width) * w;
    if (xSvg < padL || xSvg > w - padR) return null;
    const ratio = (xSvg - padL) / plotW;
    const idx = Math.round(ratio * (pts.length - 1));
    return Math.max(0, Math.min(pts.length - 1, idx));
  };

  const onMove = (e) => {
    const idx = clientToIdx(e.clientX);
    if (idx == null) {
      setHover(null);
      return;
    }
    const x = xAt(idx);
    setHover({ idx, x });

    if (dragRef.current) {
      const svg = svgRef.current;
      const rect = svg.getBoundingClientRect();
      const dxPx = e.clientX - dragRef.current.startX;
      const dxRatio = dxPx / rect.width;
      // Arrastrar a la derecha = ir al pasado (como mapas de tiempo)
      const ventana = dragRef.current.ventana;
      const deltaMs = -dxRatio * ventana;
      let nuevoDesde = dragRef.current.startDesde + deltaMs;
      const maxDesde = Math.max(rangoFull.minMs, rangoFull.maxMs - ventana);
      nuevoDesde = Math.max(rangoFull.minMs, Math.min(maxDesde, nuevoDesde));
      setRango(nuevoDesde, Math.min(rangoFull.maxMs, nuevoDesde + ventana), dragRef.current.vMin);
    }
  };

  const onLeave = () => {
    setHover(null);
    dragRef.current = null;
  };

  const onDown = (e) => {
    if (!rangoFull || desdeMs == null) return;
    const info = asegurarVentana();
    if (!info) return;
    dragRef.current = {
      startX: e.clientX,
      startDesde: desdeMs,
      ventana: info.ventana,
      vMin: info.vMin
    };
  };

  const onUp = () => {
    dragRef.current = null;
  };

  const selPct = () => {
    if (!rangoFull || desdeMs == null || hastaMs == null) return { left: 0, width: 100 };
    const total = Math.max(1, rangoFull.maxMs - rangoFull.minMs);
    const left = ((desdeMs - rangoFull.minMs) / total) * 100;
    const width = ((hastaMs - desdeMs) / total) * 100;
    return {
      left: Math.max(0, Math.min(100, left)),
      width: Math.max(1.5, Math.min(100 - left, width))
    };
  };

  const onBrushClick = (e) => {
    if (!rangoFull) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    const info = asegurarVentana();
    if (!info) return;
    const { ventana, vMin } = info;
    const maxDesde = Math.max(rangoFull.minMs, rangoFull.maxMs - ventana);
    const desde = rangoFull.minMs + ratio * (maxDesde - rangoFull.minMs);
    setRango(desde, Math.min(rangoFull.maxMs, desde + ventana), vMin);
  };

  if (!registro || !rangoFull) {
    return <p className="no-quejas">Sin datos de datalogger.</p>;
  }

  if (pts.length < 2) {
    return (
      <div className="transporte-chart-wrap">
        <p className="no-quejas">No hay lecturas en el rango elegido. Probá “Todo” o ampliá la ventana.</p>
      </div>
    );
  }

  const hoverPt = hover ? pts[hover.idx] : null;
  const sel = selPct();

  return (
    <div className="transporte-smart-chart">
      <div className="transporte-chart-controls">
        <div className="transporte-serie-select">
          <span>Mostrar:</span>
          {[
            { id: 'ambos', label: 'Ambos' },
            { id: 'temperatura', label: 'Temperatura' },
            { id: 'humedad', label: 'Humedad' }
          ].map((op) => (
            <label key={op.id} className={serie === op.id ? 'activa' : ''}>
              <input
                type="radio"
                name="transporte-serie-smart"
                checked={serie === op.id}
                onChange={() => onSerieChange?.(op.id)}
              />
              {op.label}
            </label>
          ))}
        </div>
        <div className="transporte-ventana-chips">
          <span>Ventana:</span>
          {[
            { m: 0, label: 'Todo' },
            { m: 30, label: '30 min' },
            { m: 60, label: '1 h' },
            { m: 120, label: '2 h' },
            { m: 240, label: '4 h' }
          ].map((op) => (
            <button
              type="button"
              key={op.label}
              className={ventanaMin === op.m ? 'activa' : ''}
              onClick={() => aplicarVentana(op.m)}
            >
              {op.label}
            </button>
          ))}
        </div>
      </div>

      <div className="transporte-chart-wrap transporte-chart-interactive">
        <div className="transporte-chart-label">
          {serie === 'ambos'
            ? 'Temperatura y humedad durante el traslado'
            : serie === 'temperatura'
              ? 'Temperatura durante el traslado'
              : 'Humedad durante el traslado'}
          <span className="transporte-chart-rango">
            {labelHora(pts[0])} → {labelHora(pts[pts.length - 1])} · scroll = desplazar · Ctrl+scroll = zoom · arrastrar = pan
          </span>
        </div>
        <div className="transporte-legend">
          {showTemp && <span className="leg-temp">Temperatura °C</span>}
          {showHum && <span className="leg-hum">Humedad %</span>}
        </div>

        <div className="transporte-chart-stage" ref={stageRef}>
          <svg
            ref={svgRef}
            viewBox={`0 0 ${w} ${h}`}
            className="transporte-chart"
            role="img"
            aria-label="Gráfico interactivo de transporte"
            onMouseMove={onMove}
            onMouseLeave={onLeave}
            onMouseDown={onDown}
            onMouseUp={onUp}
          >
            {gridYs.map((gy, i) => (
              <line key={`g-${i}`} x1={padL} y1={gy} x2={w - padR} y2={gy} stroke="#e6edf5" strokeWidth="1" />
            ))}
            <line x1={padL} y1={padT} x2={padL} y2={h - padB} stroke="#90a4ae" strokeWidth="1.2" />
            <line x1={w - padR} y1={padT} x2={w - padR} y2={h - padB} stroke="#90a4ae" strokeWidth="1.2" />
            <line x1={padL} y1={h - padB} x2={w - padR} y2={h - padB} stroke="#90a4ae" strokeWidth="1.2" />

            {showTemp && (
              <>
                <text x={8} y={padT + 4} fontSize="11" fill="#1f6feb">{maxT.toFixed(1)}°</text>
                <text x={8} y={h - padB} fontSize="11" fill="#1f6feb">{minT.toFixed(1)}°</text>
              </>
            )}
            {showHum && hums.length > 0 && (
              <>
                <text x={w - padR + 6} y={padT + 4} fontSize="11" fill="#c62828">{maxH.toFixed(0)}%</text>
                <text x={w - padR + 6} y={h - padB} fontSize="11" fill="#c62828">{minH.toFixed(0)}%</text>
              </>
            )}

            {showTemp && polyTemp && (
              <polyline fill="none" stroke="#1f6feb" strokeWidth="2.4" points={polyTemp} />
            )}
            {showHum && polyHum && (
              <polyline fill="none" stroke="#c62828" strokeWidth="2.4" strokeDasharray="5 3" points={polyHum} />
            )}

            {tickIdx.map((idx) => (
              <g key={`t-${idx}`}>
                <line x1={xAt(idx)} y1={h - padB} x2={xAt(idx)} y2={h - padB + 5} stroke="#607d8b" strokeWidth="1" />
                <text
                  x={xAt(idx)}
                  y={h - 12}
                  fontSize="10"
                  fill="#455a64"
                  textAnchor={idx === 0 ? 'start' : idx === pts.length - 1 ? 'end' : 'middle'}
                >
                  {labelHora(pts[idx])}
                </text>
              </g>
            ))}

            {hover && (
              <g className="transporte-crosshair" pointerEvents="none">
                <line
                  x1={hover.x}
                  y1={padT}
                  x2={hover.x}
                  y2={h - padB}
                  stroke="#111827"
                  strokeWidth="1.4"
                  strokeDasharray="4 3"
                />
                {showTemp && Number.isFinite(Number(hoverPt?.temperatura)) && (
                  <circle
                    cx={hover.x}
                    cy={yTemp(Number(hoverPt.temperatura))}
                    r="4.5"
                    fill="#1f6feb"
                    stroke="#fff"
                    strokeWidth="1.5"
                  />
                )}
                {showHum && Number.isFinite(Number(hoverPt?.humedad)) && (
                  <circle
                    cx={hover.x}
                    cy={yHum(Number(hoverPt.humedad))}
                    r="4.5"
                    fill="#c62828"
                    stroke="#fff"
                    strokeWidth="1.5"
                  />
                )}
              </g>
            )}

            {/* Área invisible para captura de eventos */}
            <rect
              x={padL}
              y={padT}
              width={plotW}
              height={plotH}
              fill="transparent"
              style={{ cursor: 'ew-resize' }}
            />
          </svg>

          {hoverPt && hover && (
            <div
              className="transporte-tooltip"
              style={{
                left: `${Math.min(92, Math.max(8, (hover.x / w) * 100))}%`
              }}
            >
              <div className="transporte-tooltip-time">{labelHora(hoverPt)}</div>
              {showTemp && (
                <div className="tt-temp">Temp: <strong>{hoverPt.temperatura}°C</strong></div>
              )}
              {showHum && hoverPt.humedad != null && (
                <div className="tt-hum">Humedad: <strong>{hoverPt.humedad}%</strong></div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="transporte-overview" onClick={onBrushClick} title="Clic para saltar a otra parte del viaje">
        <div className="transporte-overview-track">
          <div
            className="transporte-overview-sel"
            style={{ left: `${sel.left}%`, width: `${sel.width}%` }}
          />
        </div>
        <div className="transporte-overview-labels">
          <span>{labelHora(rangoFull.minMs)}</span>
          <span>{labelHora(rangoFull.maxMs)}</span>
        </div>
      </div>
    </div>
  );
};

export default TransporteDataloggerChart;
