// Ahorro · cálculos y cambios de los datos. Sin pantalla: lo usan la app (index.html) y las pruebas
// (TZ=America/Santiago node --test pruebas/*.test.js). Los datos viven en ahorro.json de pablocarvallo/datos.
//
// El ahorro está en un depósito a plazo en pesos que se renueva (por omisión cada 30 días) a una tasa expresada en base
// a 30 días. En cada renovación se cobran los intereses del periodo, se agrega el aporte del mes de cada hija y, si
// corresponde, se retira dinero. La meta de cada hija está en UF: el saldo en pesos se convierte con la UF del día.
//
// Principio: cada hija recibe lo mismo en términos reales. La meta es UF 100 y se paga en pesos con la UF del día en
// que se retira: si a Piti le toca con la UF a $ 45.000, recibe $ 4.500.000; si a Emi le toca con la UF a $ 60.000,
// recibe $ 6.000.000. Al retirar se sugiere exactamente la meta por la UF del día; si a la hija le falta algo, se
// completa con un aporte en esa misma renovación, y si le sobra, el sobrante pasa a la que aún no cumple la edad.

export const VERSION = '1.1.0';

/* ---------- Fechas: claves «AAAA-MM-DD» en la hora del iPhone (Chile) ---------- */
const pad = (n) => (n < 10 ? '0' : '') + n;
const utc = (k) => { const p = String(k).split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); };
export function diaDe(d) { const x = new Date(d); return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); }
export function sumarDias(k, n) { const d = new Date(utc(k) + n * 86400000); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
export function esFecha(k) { return /^\d{4}-\d{2}-\d{2}$/.test(String(k)) && sumarDias(k, 0) === k; }
export function dias(a, b) { return Math.round((utc(b) - utc(a)) / 86400000); }
const ultimoDia = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();   // m de 1 a 12
// Mismo día y mes, n años después (29 de febrero → 28 en años no bisiestos)
export function sumarAnios(k, n) {
  const [y, m, d] = k.split('-').map(Number);
  return (y + n) + '-' + pad(m) + '-' + pad(Math.min(d, ultimoDia(y + n, m)));
}
export const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const nombreDia = (k) => DIAS[new Date(utc(k)).getUTCDay()];
export const fechaCorta = (k, conAnio) => { const p = k.split('-'); return (+p[2]) + ' ' + MES[+p[1] - 1] + (conAnio ? ' ' + p[0] : ''); };
export const fechaLarga = (k, hoy) => { const p = k.split('-'); return (+p[2]) + ' de ' + MESES[+p[1] - 1] + (hoy && hoy.slice(0, 4) === p[0] ? '' : ' de ' + p[0]); };
export const mesAnio = (k) => MES[+k.split('-')[1] - 1] + ' ' + k.slice(0, 4);
export const cap1 = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1);
export const plural = (n, uno, varios) => (n === 1 ? uno : varios);
const copiar = (o) => JSON.parse(JSON.stringify(o));
export function nuevoId(letra) { return letra + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
// Años y meses entre dos fechas («2 años y 3 meses»)
export function duracion(a, b) {
  if (b <= a) return '0 meses';
  let meses = (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7));
  if (+b.slice(8) < +a.slice(8)) meses--;
  const an = Math.floor(meses / 12), me = meses % 12;
  if (meses <= 0) { const d = dias(a, b); return d + ' ' + plural(d, 'día', 'días'); }
  return [an ? an + ' ' + plural(an, 'año', 'años') : '', me ? me + ' ' + plural(me, 'mes', 'meses') : ''].filter(Boolean).join(' y ');
}

/* ---------- Números a la chilena: punto de miles y coma decimal ---------- */
const NB = ' ';   // espacio que no se corta
export function nf(v, d = 0) {
  const s = Math.abs(v || 0).toFixed(d), neg = v < 0 && +s !== 0, p = s.split('.');
  return (neg ? '−' : '') + p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (d ? ',' + p[1] : '');
}
export const pesos = (n) => '$' + NB + nf(Math.round(n || 0));
export const uf = (n, d = 2) => 'UF' + NB + nf(n, d);
export const pct = (n, d = 2) => nf(n, d) + NB + '%';
// Montos escritos a mano: pesos sin decimales («24.990», «$ 1.200.000») y números con coma decimal («0,30», «81,51»)
export function pesosDe(v) { const s = String(v == null ? '' : v).replace(/[.\s$]/g, ''); return /^\d+$/.test(s) ? +s : null; }
export function numeroDe(v) {
  let s = String(v == null ? '' : v).trim().replace(/\s|%/g, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  return /^-?\d+(\.\d+)?$/.test(s) ? +s : null;
}
export const pesosTexto = (n) => (n ? String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '');
export const numeroTexto = (n, d = 2) => (n == null || n === '' ? '' : nf(n, d).replace('−', '-'));

/* ---------- Plantilla ---------- */
// hijas: { id, nombre, nacimiento: 'AAAA-MM-DD', meta: UF, edad: años }
// movimientos (en orden de fecha):
//   inicio:     { id, tipo: 'inicio', fecha, dias, tasa, uf, capital: { hija: pesos }, nota }
//   renovacion: { id, tipo: 'renovacion', fecha, dias, tasa, uf, saldo: pesos | null, aportes: { hija: pesos }, retiros: { hija: pesos },
//                 traspasos: [hija], nota }
//   «traspasos»: hijas cuyo saldo, después del retiro, pasa a las que aún no cumplen la edad de la meta.
//   «tasa» es el % del banco en base a 30 días (0,30 = 0,30 % cada 30 días); «uf», el valor de la UF de esa fecha;
//   «saldo», lo que el banco informó al vencer (capital más intereses) antes del aporte, si se anotó.
// supuestos: inflación para proyectar en UF: 'uf12' (variación de la UF en 12 meses), 'meta' (3 % del Banco Central)
//   o 'fija' (el valor de «fija», en % anual).
// Al empezar: UF 81,51 al 30 de noviembre de 2026 (UF $ 41.439,89), mitad para cada una; tasa de ejemplo 0,30 %.
export const UF_INICIO = 41439.89;
export const PLANTILLA = {
  version: 1,
  hijas: [
    { id: 'piti', nombre: 'Piti', nacimiento: '2011-03-03', meta: 100, edad: 18 },
    { id: 'emi', nombre: 'Emi', nacimiento: '2014-08-28', meta: 100, edad: 18 },
  ],
  supuestos: { inflacion: 'uf12', fija: 3 },
  movimientos: [
    { id: 'm-inicio', tipo: 'inicio', fecha: '2026-11-30', dias: 30, tasa: 0.3, uf: UF_INICIO, capital: { piti: 1688883, emi: 1688882 }, nota: 'UF 81,51, mitad para cada una' },
  ],
};
export const META_BC = 3;   // meta de inflación del Banco Central, % anual
export const INFLACIONES = { uf12: 'Variación de la UF en 12 meses', meta: 'Meta del Banco Central (3 %)', fija: 'Fija' };

export function normalizar(d) {
  const x = copiar(d && typeof d === 'object' ? d : PLANTILLA);
  x.hijas = Array.isArray(x.hijas) && x.hijas.length ? x.hijas : copiar(PLANTILLA.hijas);
  x.supuestos = Object.assign({ inflacion: 'uf12', fija: 3 }, x.supuestos || {});
  if (!INFLACIONES[x.supuestos.inflacion]) x.supuestos.inflacion = 'uf12';
  x.movimientos = Array.isArray(x.movimientos) ? x.movimientos : [];
  x.movimientos.sort(ordenMov);
  return x;
}
// El inicio va primero; después, por fecha
const ordenMov = (a, b) => (a.tipo === 'inicio') !== (b.tipo === 'inicio') ? (a.tipo === 'inicio' ? -1 : 1) : String(a.fecha).localeCompare(String(b.fecha)) || String(a.id).localeCompare(String(b.id));
export const hija = (d, id) => (d.hijas || []).find((h) => h.id === id) || null;
export const fechaMeta = (h) => sumarAnios(h.nacimiento, h.edad || 18);
export const inicioDe = (d) => (d.movimientos || []).find((m) => m.tipo === 'inicio') || null;
const monto = (o, id) => Math.max(0, Math.round(+((o || {})[id]) || 0));

/* ---------- Tasas ---------- */
// Tasa de 30 días (en %) a tasa anual compuesta (en %), renovando cada 30 días
export const anualDe = (tasa30) => (Math.pow(1 + tasa30 / 100, 365 / 30) - 1) * 100;
// Tasa real anual (en %) dada la nominal anual y la inflación anual
export const realDe = (anual, inflacion) => ((1 + anual / 100) / (1 + inflacion / 100) - 1) * 100;
// Inflación anual (en %) que usa la proyección. ufHace12: { hoy, antes } valores de la UF hoy y un año antes
export function inflacion(d, ufs) {
  const s = (d && d.supuestos) || {};
  if (s.inflacion === 'fija' && isFinite(+s.fija)) return { valor: +s.fija, fuente: 'fija' };
  if (s.inflacion === 'uf12' && ufs && ufs.hoy > 0 && ufs.antes > 0) return { valor: (ufs.hoy / ufs.antes - 1) * 100, fuente: 'uf12' };
  return { valor: META_BC, fuente: s.inflacion === 'uf12' ? 'meta-respaldo' : 'meta' };
}

/* ---------- Saldo del depósito ---------- */
// Recorre los movimientos y devuelve el estado de hoy. ufEn(fecha) entrega la UF de una fecha (o null); cada movimiento
// trae además la UF de su fecha. Los intereses de cada periodo se reparten según el capital de cada hija al comenzar.
export function estado(d, hoy, ufEn) {
  const D = normalizar(d);
  const ids = D.hijas.map((h) => h.id);
  const metas = Object.fromEntries(D.hijas.map((h) => [h.id, fechaMeta(h)]));
  const ufDe = (m) => (m.uf > 0 ? m.uf : (ufEn && ufEn(m.fecha)) || null);
  const por = {};
  ids.forEach((id) => { por[id] = { capital: 0, aportado: 0, aportadoUF: 0, intereses: 0, retirado: 0, traspaso: 0, puntos: [] }; });
  const periodos = [];
  let actual = null;           // periodo en curso: { fecha, dias, tasa, capital: { id: pesos }, total, mov }
  const total = (o) => ids.reduce((s, id) => s + o[id], 0);
  const punto = (fecha, u) => ids.forEach((id) => por[id].puntos.push({ fecha, pesos: por[id].capital, uf: u > 0 ? por[id].capital / u : null }));
  for (const m of D.movimientos) {
    if (actual && m.fecha < actual.fecha) continue;   // movimiento anterior al periodo en curso: no corresponde
    if (m.tipo === 'inicio') {
      ids.forEach((id) => { por[id].capital = monto(m.capital, id); });
      const u = ufDe(m);
      ids.forEach((id) => { por[id].aportado += por[id].capital; if (u) por[id].aportadoUF += por[id].capital / u; });
      actual = { fecha: m.fecha, dias: +m.dias || 30, tasa: +m.tasa || 0, capital: Object.fromEntries(ids.map((id) => [id, por[id].capital])), mov: m };
      actual.total = total(actual.capital);
      punto(m.fecha, u);
      continue;
    }
    if (m.tipo !== 'renovacion' || !actual) continue;
    // 1. Vence el periodo anterior: intereses estimados (o los que informó el banco)
    const diasEf = Math.max(0, Math.min(actual.dias, dias(actual.fecha, m.fecha)));
    const estimado = Math.round(actual.total * actual.tasa / 100 * diasEf / 30);
    const banco = m.saldo != null && m.saldo !== '' && isFinite(+m.saldo) ? Math.round(+m.saldo) : null;
    const interes = banco != null ? banco - actual.total : estimado;
    // Reparto de los intereses según el capital de cada una; lo que queda por redondeo va a la de más capital
    let repartido = 0;
    const partes = {};
    ids.forEach((id) => { partes[id] = actual.total > 0 ? Math.round(interes * actual.capital[id] / actual.total) : 0; repartido += partes[id]; });
    if (actual.total > 0 && repartido !== interes) { const mayor = ids.slice().sort((a, b) => actual.capital[b] - actual.capital[a])[0]; partes[mayor] += interes - repartido; }
    ids.forEach((id) => { por[id].capital += partes[id]; por[id].intereses += partes[id]; });
    periodos.push({ id: actual.mov.id, desde: actual.fecha, hasta: m.fecha, vence: sumarDias(actual.fecha, actual.dias), dias: actual.dias, diasEf, tasa: actual.tasa, capital: actual.total, interes, estimado, fuente: banco != null ? 'banco' : 'estimado', partes });
    // 2. Aportes del mes (antes del retiro, para poder completar la meta de quien la retira)
    const u = ufDe(m);
    ids.forEach((id) => {
      const a = monto(m.aportes, id);
      por[id].capital += a; por[id].aportado += a;
      if (u && a) por[id].aportadoUF += a / u;
    });
    // 3. Retiros, sin pasar de lo que tiene cada una
    ids.forEach((id) => {
      const r = Math.min(monto(m.retiros, id), por[id].capital);
      por[id].capital -= r; por[id].retirado += r;
    });
    // 4. Traspasos: lo que queda a las indicadas pasa a las que aún no cumplen la edad, según su capital
    const dan = (Array.isArray(m.traspasos) ? m.traspasos : []).filter((id) => ids.includes(id) && por[id].capital > 0);
    const reciben = ids.filter((id) => !dan.includes(id) && metas[id] > m.fecha);
    if (dan.length && reciben.length) {
      const pasa = dan.reduce((s, id) => s + por[id].capital, 0);
      const base = reciben.reduce((s, id) => s + por[id].capital, 0);
      let dado = 0;
      reciben.forEach((id, i) => {
        const parte = i === reciben.length - 1 ? pasa - dado : Math.round(pasa * (base > 0 ? por[id].capital / base : 1 / reciben.length));
        por[id].capital += parte; por[id].traspaso += parte; dado += parte;
      });
      dan.forEach((id) => { por[id].traspaso -= por[id].capital; por[id].capital = 0; });
    }
    // 5. Empieza el periodo nuevo
    actual = { fecha: m.fecha, dias: +m.dias || 30, tasa: +m.tasa || 0, capital: Object.fromEntries(ids.map((id) => [id, por[id].capital])), mov: m };
    actual.total = total(actual.capital);
    punto(m.fecha, u);
  }
  // Intereses devengados del periodo en curso hasta hoy (se pagan al vencer)
  const res = { hijas: {}, periodos, actual: null, total: { pesos: 0, devengado: 0 } };
  if (actual) {
    const transcurridos = Math.max(0, Math.min(actual.dias, dias(actual.fecha, hoy)));
    const vence = sumarDias(actual.fecha, actual.dias);
    const alVencer = Math.round(actual.total * actual.tasa / 100 * actual.dias / 30);
    res.actual = { desde: actual.fecha, dias: actual.dias, tasa: actual.tasa, vence, faltan: dias(hoy, vence), capital: actual.total, interesAlVencer: alVencer, saldoAlVencer: actual.total + alVencer, id: actual.mov.id };
    ids.forEach((id) => {
      const dev = actual.total > 0 ? actual.capital[id] * actual.tasa / 100 * transcurridos / 30 : 0;
      const p = por[id];
      res.hijas[id] = { capital: p.capital, devengado: dev, saldo: p.capital + dev, aportado: p.aportado, aportadoUF: p.aportadoUF, intereses: p.intereses + dev, retirado: p.retirado, traspaso: p.traspaso, puntos: p.puntos,
        alVencer: actual.total > 0 ? Math.round(alVencer * actual.capital[id] / actual.total) : 0 };
      res.total.pesos += p.capital + dev; res.total.devengado += dev;
    });
  } else ids.forEach((id) => { res.hijas[id] = { capital: 0, devengado: 0, saldo: 0, aportado: 0, aportadoUF: 0, intereses: 0, retirado: 0, traspaso: 0, puntos: [], alVencer: 0 }; });
  return res;
}

/* ---------- Proyección y cuota ---------- */
// Cuánto aportar (en UF) en cada renovación para llegar a la meta el día que la hija cumple la edad de la meta.
// Supone que el depósito sigue renovándose cada «dias» a la tasa de 30 días vigente y que la UF sube según la
// inflación anual dada: el saldo en UF crece cada día en ((1 + tasa)^(1/dias)) / ((1 + inflación)^(1/365)).
// Los aportes van en cada renovación anterior al cumpleaños; si el depósito ya venció, el primero es hoy.
export function proyeccion({ hoy, saldoUF, meta, fecha, proxima, dias: largo = 30, tasa = 0, inflacion: pi = 0 }) {
  const i = (tasa / 100) * largo / 30;
  const factor = (d) => Math.pow(1 + i, d / largo) / Math.pow(1 + pi / 100, d / 365);
  const fechas = [];
  let r = proxima < hoy ? hoy : proxima;
  while (r < fecha && fechas.length < 400) { fechas.push(r); r = sumarDias(r, largo); }
  const crecido = saldoUF * factor(Math.max(0, dias(hoy, fecha)));
  const suma = fechas.reduce((s, f) => s + factor(dias(f, fecha)), 0);
  const falta = meta - crecido;
  const cuota = falta <= 0 ? 0 : suma > 0 ? falta / suma : null;   // null: ya no quedan renovaciones antes de la fecha
  // Trayectoria en UF de hoy hasta la meta, con la cuota calculada (para el gráfico)
  const camino = [{ fecha: hoy, uf: saldoUF }];
  let s = saldoUF, prev = hoy;
  for (const f of fechas) { s = s * factor(dias(prev, f)) + (cuota || 0); camino.push({ fecha: f, uf: s }); prev = f; }
  camino.push({ fecha, uf: s * factor(dias(prev, fecha)) });
  return { cuota, fechas, aportes: fechas.length, crecido, falta: Math.max(0, falta), cubierta: falta <= 0, camino, factorDia: factor(1) };
}

// Resumen de cada hija para la pantalla: saldo en pesos y UF, avance, fecha de la meta y cuota del mes
export function resumen(d, hoy, ufHoy, ufs, ufEn) {
  const D = normalizar(d);
  const e = estado(D, hoy, ufEn);
  const inf = inflacion(D, ufs);
  const act = e.actual;
  const hijas = D.hijas.map((h) => {
    const x = e.hijas[h.id];
    const fecha = fechaMeta(h);
    const saldoUF = ufHoy > 0 ? x.saldo / ufHoy : null;
    // UF estimada para el cumpleaños (con la inflación supuesta) y lo que recibiría en pesos ese día
    const ufMeta = ufHoy > 0 ? (fecha <= hoy ? ufHoy : ufHoy * Math.pow(1 + inf.valor / 100, dias(hoy, fecha) / 365)) : null;
    const r = { hija: h, fecha, faltanDias: dias(hoy, fecha), cumplida: fecha <= hoy, saldo: x.saldo, saldoUF, capital: x.capital, devengado: x.devengado, aportado: x.aportado, aportadoUF: x.aportadoUF,
      intereses: x.intereses, retirado: x.retirado, traspaso: x.traspaso, puntos: x.puntos, alVencer: x.alVencer, avance: saldoUF != null && h.meta > 0 ? saldoUF / h.meta : 0,
      ufMeta, pesosMeta: ufMeta ? h.meta * ufMeta : null };
    if (!r.cumplida && saldoUF != null && act) {
      const p = proyeccion({ hoy, saldoUF, meta: h.meta, fecha, proxima: act.vence, dias: act.dias, tasa: act.tasa, inflacion: inf.valor });
      Object.assign(r, { cuota: p.cuota, aportes: p.aportes, fechas: p.fechas, falta: p.falta, cubierta: p.cubierta, camino: p.camino, cuotaPesos: p.cuota != null ? p.cuota * ufHoy : null });
    }
    return r;
  });
  const activas = hijas.filter((h) => !h.cumplida && h.cuota != null);
  const cuota = activas.reduce((s, h) => s + h.cuota, 0);
  const anual = act ? anualDe(act.tasa) : 0;
  return { estado: e, hijas, inflacion: inf, cuota, cuotaPesos: ufHoy > 0 ? cuota * ufHoy : null, tasaAnual: anual, tasaReal: realDe(anual, inf.valor), saldo: e.total.pesos, saldoUF: ufHoy > 0 ? e.total.pesos / ufHoy : null };
}

// Aporte sugerido en pesos para una fecha: la cuota en UF por la UF de ese día, redondeada hacia arriba a miles
export const sugerido = (cuotaUF, ufDia) => (cuotaUF > 0 && ufDia > 0 ? Math.ceil(cuotaUF * ufDia / 1000) * 1000 : 0);

// Retiro de una hija que ya cumplió la edad, en una renovación con fecha «fecha» y UF «ufDia»: le corresponde la meta
// por la UF de ese día (en pesos, sin decimales). Si su parte estimada al renovar no alcanza, «completar» es el aporte
// que falta (redondeado hacia arriba a miles); lo que le sobre después del retiro pasa a las demás (traspaso).
export function retiroSugerido(d, fecha, ufDia) {
  const D = normalizar(d);
  const e = estado(D, fecha);
  const out = {};
  for (const h of D.hijas) {
    const x = e.hijas[h.id];
    if (fechaMeta(h) > fecha || !(x.capital > 0) || !(ufDia > 0)) continue;
    const corresponde = Math.round(h.meta * ufDia);
    const parte = Math.round(x.saldo);
    out[h.id] = { corresponde, parte, completar: parte < corresponde ? Math.ceil((corresponde - parte) / 1000) * 1000 : 0, sobra: Math.max(0, parte - corresponde) };
  }
  return out;
}

/* ---------- Cambios ---------- */
// Cada cambio es { id, tipo, …datos }. aplicar() lo aplica sobre el contenido del archivo y devuelve una copia.
// Si el guardado choca con el de otro dispositivo, la app vuelve a leer el archivo y aplica de nuevo los cambios
// pendientes. Los últimos ids aplicados quedan en «ultimos_cambios» para no aplicar dos veces el mismo.
const MAX_IDS = 40;
export function aplicar(contenido, cambio) {
  const d = normalizar(contenido);
  d.ultimos_cambios = Array.isArray(d.ultimos_cambios) ? d.ultimos_cambios : [];
  if (cambio.id && d.ultimos_cambios.includes(cambio.id)) return d;
  const f = CAMBIOS[cambio.tipo];
  if (!f) throw new Error('Cambio desconocido: ' + cambio.tipo);
  f(d, cambio);
  d.movimientos.sort(ordenMov);
  if (cambio.id) d.ultimos_cambios = d.ultimos_cambios.concat(cambio.id).slice(-MAX_IDS);
  return d;
}
function reemplazarPorId(lista, x) { const i = lista.findIndex((y) => y.id === x.id); if (i >= 0) lista[i] = x; else lista.push(x); }
const CAMBIOS = {
  guardarMovimiento(d, { movimiento: m }) {
    if (m.tipo === 'inicio') d.movimientos = d.movimientos.filter((x) => x.tipo !== 'inicio' || x.id === m.id);
    reemplazarPorId(d.movimientos, m);
  },
  borrarMovimiento(d, { movimientoId }) { d.movimientos = d.movimientos.filter((m) => m.id !== movimientoId || m.tipo === 'inicio'); },
  guardarHija(d, { hija: h }) { reemplazarPorId(d.hijas, h); },
  supuestos(d, { supuestos }) { d.supuestos = Object.assign({}, d.supuestos, supuestos); },
  reemplazar(d, { datos }) { const n = normalizar(datos); d.hijas = n.hijas; d.supuestos = n.supuestos; d.movimientos = n.movimientos; },
};

/* ---------- Revisión antes de guardar ---------- */
export function revisarMovimiento(d, m, hoy) {
  const D = normalizar(d);
  if (!esFecha(m.fecha)) return 'Indica la fecha.';
  if (m.fecha > hoy) return 'La fecha no puede ser futura: anota la renovación el día que vence o después.';
  if (!(Number.isInteger(m.dias) && m.dias >= 7 && m.dias <= 1100)) return 'El plazo va de 7 a 1.100 días.';
  if (!(isFinite(m.tasa) && m.tasa >= 0 && m.tasa < 5)) return 'Revisa la tasa: es el % en base a 30 días que informa el banco (por ejemplo, 0,30).';
  if (m.tipo === 'inicio') {
    const t = D.hijas.reduce((s, h) => s + monto(m.capital, h.id), 0);
    if (!(t > 0)) return 'Indica el capital del depósito.';
    const despues = D.movimientos.find((x) => x.tipo === 'renovacion' && x.fecha < m.fecha);
    if (despues) return 'El inicio debe ser anterior a la primera renovación (' + fechaCorta(despues.fecha, true) + ').';
    return null;
  }
  const ini = inicioDe(D);
  if (!ini) return 'Primero anota el depósito inicial.';
  if (m.fecha <= ini.fecha) return 'La renovación debe ser posterior al inicio del depósito (' + fechaCorta(ini.fecha, true) + ').';
  if (D.movimientos.some((x) => x.id !== m.id && x.tipo === 'renovacion' && x.fecha === m.fecha)) return 'Ya hay una renovación ese día.';
  if (m.saldo != null && !(Number.isInteger(m.saldo) && m.saldo > 0)) return 'Revisa el saldo que informó el banco.';
  if (m.traspasos != null && !(Array.isArray(m.traspasos) && m.traspasos.every((id) => hija(D, id)))) return 'Revisa el traspaso.';
  for (const h of D.hijas) {
    for (const k of ['aportes', 'retiros']) {
      const v = (m[k] || {})[h.id];
      if (v != null && !(Number.isInteger(v) && v >= 0 && v < 1e10)) return 'Revisa el monto de ' + h.nombre + '.';
    }
  }
  return null;
}
export function revisarHija(d, h) {
  if (!String(h.nombre || '').trim()) return 'Escribe el nombre.';
  if (!esFecha(h.nacimiento)) return 'Indica la fecha de nacimiento.';
  if (!(isFinite(h.meta) && h.meta > 0 && h.meta < 100000)) return 'Revisa la meta en UF.';
  if (!(Number.isInteger(h.edad) && h.edad >= 1 && h.edad <= 40)) return 'Revisa la edad de la meta.';
  return null;
}

/* ---------- Respaldo ---------- */
export function respaldo(d) { const x = normalizar(d); delete x.ultimos_cambios; return JSON.stringify({ app: 'ahorro', version: 1, fecha: new Date().toISOString(), datos: x }); }
export function leerRespaldo(texto) {
  let r;
  try { r = JSON.parse(String(texto || '').trim()); } catch (e) { return { error: 'El texto no es un respaldo de Ahorro. Cópialo de nuevo.' }; }
  const datos = r && r.app === 'ahorro' ? r.datos : r;
  if (!datos || !Array.isArray(datos.hijas) || !Array.isArray(datos.movimientos)) return { error: 'El texto no es un respaldo de Ahorro. Cópialo de nuevo.' };
  const n = normalizar(datos);
  return { datos: n, resumen: n.movimientos.length + ' ' + plural(n.movimientos.length, 'movimiento', 'movimientos') + ' y ' + n.hijas.length + ' ' + plural(n.hijas.length, 'hija', 'hijas') };
}

/* ---------- UF ---------- */
// findic.cl y mindicador.cl: la serie viene de la más nueva a la más antigua; la fecha, como «2026-11-03» o con hora UTC
export function leerSerieUF(j) {
  if (!j || !Array.isArray(j.serie)) throw new Error('formato');
  return j.serie.map((p) => [String(p.fecha).slice(0, 10), +p.valor]).filter((p) => esFecha(p[0]) && p[1] > 0).sort((a, b) => (a[0] < b[0] ? -1 : 1));
}
// Valor de la UF de una fecha en una serie ordenada [[fecha, valor]]; el último conocido hasta esa fecha si falta el día
export function ufEnSerie(serie, fecha, exacta) {
  let r = null;
  for (const p of serie) { if (p[0] > fecha) break; r = p; }
  if (!r) return null;
  return exacta && r[0] !== fecha ? null : r[1];
}
