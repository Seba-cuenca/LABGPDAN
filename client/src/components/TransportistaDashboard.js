import React, { useEffect, useMemo, useState } from 'react';
import { userService, dataloggerService } from '../services/firebaseService';
import ConnectivityStatus from './ConnectivityStatus';

const nombreCliente = (cliente) =>
  cliente?.nombreFantasia ||
  cliente?.razonSocial ||
  cliente?.empresa ||
  cliente?.nombre ||
  cliente?.username ||
  'Cliente';

const parsearNumero = (valor) => {
  if (valor === undefined || valor === null || valor === '') return null;
  const n = Number(String(valor).trim().replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

const parsearFechaDatalogger = (texto) => {
  if (!texto) return null;
  const limpio = String(texto).trim();
  // Formato del ITH-11-B: DD/MM/YYYY HH:mm
  const m = limpio.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (m) {
    const [, d, mo, y, h, mi, s] = m;
    const fecha = new Date(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s || 0));
    return Number.isNaN(fecha.getTime()) ? null : fecha;
  }
  const fallback = new Date(limpio);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
};

const detectarDispositivo = (nombreArchivo = '', primeraLinea = '') => {
  const desdeNombre = String(nombreArchivo).match(/ITH-[\w-]+/i);
  if (desdeNombre) return desdeNombre[0].toUpperCase();
  const desdeMac = String(primeraLinea).match(/MAC:([0-9A-Fa-f:]+)/);
  if (desdeMac) return `ITH (${desdeMac[1]})`;
  return 'ITH-11-B';
};

/** Los ITH-11-B suelen exportar CSV en UTF-16 LE (con BOM). */
export const decodificarArchivoDatalogger = async (file) => {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  if (!bytes.length) throw new Error('El archivo está vacío.');

  const tieneBomUtf16Le = bytes[0] === 0xff && bytes[1] === 0xfe;
  const tieneBomUtf16Be = bytes[0] === 0xfe && bytes[1] === 0xff;
  const tieneBomUtf8 = bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;

  let encoding = 'utf-8';
  if (tieneBomUtf16Le) encoding = 'utf-16le';
  else if (tieneBomUtf16Be) encoding = 'utf-16be';
  else if (tieneBomUtf8) encoding = 'utf-8';
  else {
    const sample = bytes.slice(0, Math.min(400, bytes.length));
    const nulls = sample.filter((b) => b === 0).length;
    if (nulls > sample.length / 5) encoding = 'utf-16le';
  }

  return new TextDecoder(encoding).decode(bytes);
};

export const parsearCsvDatalogger = (contenido, nombreArchivo = '') => {
  // Si quedó basura de UTF-16 mal leído, sacamos caracteres nulos
  const limpio = Array.from(String(contenido || ''))
    .filter((ch) => ch !== '\0')
    .join('')
    .replace(/^\uFEFF/, '');

  const lineas = limpio
    .split(/\r?\n/)
    .map((l) => l.replace(/\r/g, '').trimEnd())
    .filter((l) => l.trim() !== '');

  if (lineas.length < 2) {
    throw new Error('El archivo CSV está vacío o no tiene lecturas.');
  }

  const dispositivo = detectarDispositivo(nombreArchivo, lineas[0]);
  let inicioDatos = 0;

  // Saltar línea MAC / metadatos iniciales
  if (/^MAC:/i.test(lineas[0]) || !/date|fecha/i.test(lineas[0])) {
    inicioDatos = 1;
  }

  const headerLine = lineas[inicioDatos] || '';
  const separador = headerLine.includes('\t') ? '\t' : (headerLine.includes(';') ? ';' : ',');
  const headers = headerLine.split(separador).map((h) => h.trim().toLowerCase());

  const idxFecha = headers.findIndex((h) => h.includes('date') || h.includes('fecha'));
  const idxTemp = headers.findIndex((h) => h.includes('temp'));
  const idxHum = headers.findIndex((h) => h.includes('hum'));

  if (idxFecha < 0 || idxTemp < 0) {
    throw new Error('No se reconocieron las columnas Date / Temperature del datalogger.');
  }

  const lecturas = [];
  for (let i = inicioDatos + 1; i < lineas.length; i++) {
    const partes = lineas[i].split(separador);
    if (partes.length < 2) continue;

    const fechaTexto = (partes[idxFecha] || '').trim();
    const temperatura = parsearNumero(partes[idxTemp]);
    const humedad = idxHum >= 0 ? parsearNumero(partes[idxHum]) : null;
    const fecha = parsearFechaDatalogger(fechaTexto);

    if (!fecha || temperatura === null) continue;

    lecturas.push({
      fechaTexto,
      timestamp: fecha.toISOString(),
      temperatura,
      humedad
    });
  }

  if (!lecturas.length) {
    throw new Error('No se encontraron lecturas válidas en el CSV.');
  }

  const temps = lecturas.map((l) => l.temperatura);
  const hums = lecturas.map((l) => l.humedad).filter((h) => h !== null && h !== undefined);
  const tempMin = Math.min(...temps);
  const tempMax = Math.max(...temps);
  const tempPromedio = temps.reduce((a, b) => a + b, 0) / temps.length;
  const humedadMin = hums.length ? Math.min(...hums) : null;
  const humedadMax = hums.length ? Math.max(...hums) : null;
  const humedadPromedio = hums.length
    ? hums.reduce((a, b) => a + b, 0) / hums.length
    : null;

  return {
    dispositivo,
    cantidadLecturas: lecturas.length,
    fechaInicio: lecturas[0].fechaTexto,
    fechaFin: lecturas[lecturas.length - 1].fechaTexto,
    timestampInicio: lecturas[0].timestamp,
    timestampFin: lecturas[lecturas.length - 1].timestamp,
    tempMin: Number(tempMin.toFixed(2)),
    tempMax: Number(tempMax.toFixed(2)),
    tempPromedio: Number(tempPromedio.toFixed(2)),
    humedadMin: humedadMin === null ? null : Number(humedadMin.toFixed(2)),
    humedadMax: humedadMax === null ? null : Number(humedadMax.toFixed(2)),
    humedadPromedio: humedadPromedio === null ? null : Number(humedadPromedio.toFixed(2)),
    lecturas
  };
};

const TransportistaDashboard = ({ user, onLogout }) => {
  const [clientes, setClientes] = useState([]);
  const [clienteId, setClienteId] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [archivoNombre, setArchivoNombre] = useState('');
  const [parseado, setParseado] = useState(null);
  const [loadingClientes, setLoadingClientes] = useState(true);
  const [subiendo, setSubiendo] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [misCargas, setMisCargas] = useState([]);

  const cargarClientes = async () => {
    setLoadingClientes(true);
    try {
      const users = await userService.getUsers(false);
      const lista = users
        .filter((u) => u.role === 'cliente' && u.activo !== false && !u.eliminado)
        .sort((a, b) => nombreCliente(a).localeCompare(nombreCliente(b), 'es'));
      setClientes(lista);
    } catch (err) {
      console.error(err);
      setError('No se pudieron cargar los clientes.');
    } finally {
      setLoadingClientes(false);
    }
  };

  const cargarMisRegistros = async () => {
    try {
      const todos = await dataloggerService.getRegistros({ limitCount: 30 });
      const propios = (todos || []).filter(
        (r) => r.transportistaId === user?.id || r.transportistaUsername === user?.username
      );
      setMisCargas(propios.slice(0, 10));
    } catch (err) {
      console.error('Error cargando historial transportista:', err);
    }
  };

  useEffect(() => {
    cargarClientes();
    cargarMisRegistros();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clientesFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return clientes;
    return clientes.filter((c) => {
      const texto = [
        nombreCliente(c),
        c.username,
        c.cuit,
        c.ciudad,
        c.contactoNombre
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return texto.includes(q);
    });
  }, [clientes, busqueda]);

  const clienteSeleccionado = useMemo(
    () => clientes.find((c) => c.id === clienteId) || null,
    [clientes, clienteId]
  );

  const handleArchivo = async (e) => {
    const file = e.target.files?.[0];
    setError('');
    setMessage('');
    setParseado(null);
    setArchivoNombre('');

    if (!file) return;

    if (!/\.csv$/i.test(file.name)) {
      setError('Seleccioná un archivo .csv del datalogger.');
      e.target.value = '';
      return;
    }

    try {
      const texto = await decodificarArchivoDatalogger(file);
      const data = parsearCsvDatalogger(texto, file.name);
      setArchivoNombre(file.name);
      setParseado(data);
      setMessage(`Archivo leído: ${data.cantidadLecturas} lecturas de ${data.dispositivo}.`);
    } catch (err) {
      console.error(err);
      setError(err.message || 'No se pudo leer el CSV.');
      e.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!clienteSeleccionado) {
      setError('Seleccioná el cliente de destino.');
      return;
    }
    if (!parseado) {
      setError('Cargá el archivo CSV del datalogger.');
      return;
    }

    setSubiendo(true);
    try {
      const registro = {
        clienteId: clienteSeleccionado.id,
        clienteNombre: nombreCliente(clienteSeleccionado),
        clienteUsername: clienteSeleccionado.username || '',
        transportistaId: user?.id || '',
        transportistaUsername: user?.username || 'herman',
        transportistaNombre: user?.nombre || user?.username || 'Herman',
        archivoNombre,
        dispositivo: parseado.dispositivo,
        cantidadLecturas: parseado.cantidadLecturas,
        fechaInicio: parseado.fechaInicio,
        fechaFin: parseado.fechaFin,
        timestampInicio: parseado.timestampInicio,
        timestampFin: parseado.timestampFin,
        tempMin: parseado.tempMin,
        tempMax: parseado.tempMax,
        tempPromedio: parseado.tempPromedio,
        humedadMin: parseado.humedadMin,
        humedadMax: parseado.humedadMax,
        humedadPromedio: parseado.humedadPromedio,
        lecturas: parseado.lecturas,
        estado: 'cargado'
      };

      const id = await dataloggerService.createRegistro(registro);
      setMessage(`Carga guardada correctamente (ID: ${id.slice(0, 8)}…). Cliente: ${nombreCliente(clienteSeleccionado)}.`);
      setParseado(null);
      setArchivoNombre('');
      setClienteId('');
      setBusqueda('');
      const input = document.getElementById('datalogger-csv-input');
      if (input) input.value = '';
      await cargarMisRegistros();
    } catch (err) {
      console.error(err);
      setError(err.message || 'Error al guardar la carga.');
    } finally {
      setSubiendo(false);
    }
  };

  return (
    <div className="dashboard transportista-dashboard">
      <header className="dashboard-header">
        <div className="header-left">
          <img src="/logo-web.jpg" alt="GPDAN" className="header-logo" />
          <div>
            <h1>Transportista</h1>
            <p className="header-subtitle">
              {user?.nombre || 'Herman'} · Carga de datalogger
            </p>
          </div>
        </div>
        <div className="header-right">
          <ConnectivityStatus />
          <button onClick={onLogout} className="logout-btn" type="button">
            Cerrar Sesión
          </button>
        </div>
      </header>

      <main className="transportista-main">
        <section className="transportista-card">
          <h2>Nueva carga de temperatura</h2>
          <p className="transportista-help">
            Conectá el pendrive del datalogger, elegí el cliente al que llevaste las dosis
            y subí el archivo CSV (ej. <code>ITH-11-B_....csv</code>).
          </p>

          {error && <div className="error-message">{error}</div>}
          {message && <div className="success-message">{message}</div>}

          <form className="transportista-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="busqueda-cliente">Buscar cliente</label>
              <input
                id="busqueda-cliente"
                type="search"
                placeholder="Nombre, ciudad o usuario..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                disabled={loadingClientes || subiendo}
              />
            </div>

            <div className="form-group">
              <label htmlFor="cliente-destino">Cliente de destino *</label>
              <select
                id="cliente-destino"
                value={clienteId}
                onChange={(e) => setClienteId(e.target.value)}
                required
                disabled={loadingClientes || subiendo}
              >
                <option value="">
                  {loadingClientes ? 'Cargando clientes...' : 'Seleccioná un cliente'}
                </option>
                {clientesFiltrados.map((c) => (
                  <option key={c.id} value={c.id}>
                    {nombreCliente(c)}
                    {c.ciudad ? ` · ${c.ciudad}` : ''}
                  </option>
                ))}
              </select>
              {!loadingClientes && clientesFiltrados.length === 0 && (
                <small className="field-hint">No hay clientes con ese filtro.</small>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="datalogger-csv-input">Archivo CSV del datalogger *</label>
              <input
                id="datalogger-csv-input"
                type="file"
                accept=".csv,text/csv"
                onChange={handleArchivo}
                disabled={subiendo}
              />
              {archivoNombre && (
                <small className="field-hint">Archivo: {archivoNombre}</small>
              )}
            </div>

            {parseado && (
              <div className="datalogger-preview">
                <h3>Resumen del archivo</h3>
                <ul>
                  <li><strong>Dispositivo:</strong> {parseado.dispositivo}</li>
                  <li><strong>Lecturas:</strong> {parseado.cantidadLecturas}</li>
                  <li><strong>Desde:</strong> {parseado.fechaInicio}</li>
                  <li><strong>Hasta:</strong> {parseado.fechaFin}</li>
                  <li>
                    <strong>Temperatura:</strong> {parseado.tempMin}°C · {parseado.tempMax}°C
                    (prom. {parseado.tempPromedio}°C)
                  </li>
                  {parseado.humedadMin !== null && (
                    <li>
                      <strong>Humedad:</strong> {parseado.humedadMin}% · {parseado.humedadMax}%
                      (prom. {parseado.humedadPromedio}%)
                    </li>
                  )}
                </ul>
              </div>
            )}

            <button
              type="submit"
              className="btn-primary transportista-submit"
              disabled={subiendo || !clienteId || !parseado}
            >
              {subiendo ? 'Guardando...' : 'Cargar datalogger + cliente'}
            </button>
          </form>
        </section>

        <section className="transportista-card">
          <h2>Últimas cargas</h2>
          {misCargas.length === 0 ? (
            <p className="transportista-empty">Todavía no hay cargas registradas.</p>
          ) : (
            <div className="transportista-historial">
              {misCargas.map((r) => (
                <article key={r.id} className="transportista-historial-item">
                  <div>
                    <strong>{r.clienteNombre}</strong>
                    <span>{r.archivoNombre || r.dispositivo}</span>
                  </div>
                  <div className="transportista-historial-meta">
                    <span>{r.fechaInicio} → {r.fechaFin}</span>
                    <span>
                      {r.tempMin}°C / {r.tempMax}°C · {r.cantidadLecturas} lecturas
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default TransportistaDashboard;
