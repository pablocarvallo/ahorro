// Pruebas de los cálculos de Ahorro. Correr con: TZ=America/Santiago node --test pruebas/*.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../calculos.js';

const base = () => C.normalizar(null);
const cerca = (a, b, tol = 1e-4) => assert.ok(Math.abs(a - b) <= tol, `${a} no es ${b}`);
const renov = (x) => Object.assign({ id: C.nuevoId('m'), tipo: 'renovacion', fecha: '2026-12-30', dias: 30, tasa: 0.3, uf: 41600, saldo: null, aportes: {}, retiros: {}, nota: '' }, x);
const con = (...ms) => { let d = base(); for (const m of ms) d = C.aplicar(d, { id: C.nuevoId('k'), tipo: 'guardarMovimiento', movimiento: renov(m) }); return d; };
const UF12 = { hoy: 41439.89, antes: 39643.59 };   // UF del 30 nov 2026 y del 30 nov 2025

test('La plantilla trae a Piti y Emi con UF 81,51 en partes iguales', () => {
  const d = base();
  assert.deepEqual(d.hijas.map((h) => h.nombre), ['Piti', 'Emi']);
  assert.equal(C.fechaMeta(C.hija(d, 'piti')), '2029-03-03');
  assert.equal(C.fechaMeta(C.hija(d, 'emi')), '2032-08-28');
  const ini = C.inicioDe(d);
  const total = ini.capital.piti + ini.capital.emi;
  assert.equal(total, Math.round(81.51 * C.UF_INICIO));
  assert.ok(Math.abs(ini.capital.piti - ini.capital.emi) <= 1);
});

test('Fechas: años con 29 de febrero, duración y formatos', () => {
  assert.equal(C.sumarAnios('2012-02-29', 18), '2030-02-28');
  assert.equal(C.sumarAnios('2012-02-29', 20), '2032-02-29');
  assert.equal(C.duracion('2026-11-30', '2029-03-03'), '2 años y 3 meses');
  assert.equal(C.duracion('2026-11-30', '2026-12-30'), '1 mes');
  assert.equal(C.duracion('2026-11-30', '2026-12-10'), '10 días');
  assert.equal(C.uf(81.51), 'UF 81,51');
  assert.equal(C.pesos(3377765), '$ 3.377.765');
  assert.equal(C.numeroDe('0,30'), 0.3);
  assert.equal(C.numeroDe('0.3 %'), 0.3);
  assert.equal(C.numeroDe('81,51'), 81.51);
  assert.equal(C.numeroDe('abc'), null);
  assert.equal(C.pesosDe('$ 1.200.000'), 1200000);
  assert.equal(C.pesosDe('12,5'), null);
});

test('Saldo de hoy: capital más intereses devengados del periodo en curso', () => {
  const d = base();
  const e0 = C.estado(d, '2026-11-30');
  assert.equal(e0.hijas.piti.saldo, 1688883);
  assert.equal(e0.actual.vence, '2026-12-30');
  assert.equal(e0.actual.faltan, 30);
  const e = C.estado(d, '2026-12-15');
  cerca(e.hijas.piti.devengado, 1688883 * 0.003 * 15 / 30, 1e-6);
  cerca(e.total.pesos, 3377765 * (1 + 0.003 * 0.5), 1e-6);
  // Después del vencimiento ya no suma más intereses hasta que se renueva
  const v = C.estado(d, '2027-01-20');
  cerca(v.hijas.emi.devengado, 1688882 * 0.003, 1e-6);
  assert.equal(v.actual.faltan, -21);
});

test('Renovación con intereses estimados, aportes del mes y reparto de los intereses', () => {
  const d = con({ fecha: '2026-12-30', aportes: { piti: 93000, emi: 38000 }, tasa: 0.32 });
  const e = C.estado(d, '2026-12-30');
  const p = e.periodos[0];
  assert.equal(p.interes, Math.round(3377765 * 0.003));
  assert.equal(p.fuente, 'estimado');
  assert.equal(p.partes.piti + p.partes.emi, p.interes);
  assert.equal(e.hijas.piti.capital, 1688883 + p.partes.piti + 93000);
  assert.equal(e.hijas.emi.capital, 1688882 + p.partes.emi + 38000);
  assert.equal(e.actual.tasa, 0.32);
  assert.equal(e.actual.vence, '2027-01-29');
  assert.equal(e.hijas.piti.aportado, 1688883 + 93000);
  cerca(e.hijas.piti.aportadoUF, 1688883 / C.UF_INICIO + 93000 / 41600, 1e-9);
  assert.equal(e.hijas.piti.puntos.length, 2);
});

test('El saldo que informa el banco reemplaza la estimación', () => {
  const d = con({ fecha: '2026-12-30', saldo: 3388000, aportes: { piti: 100000 } });
  const e = C.estado(d, '2026-12-30');
  assert.equal(e.periodos[0].interes, 3388000 - 3377765);
  assert.equal(e.periodos[0].fuente, 'banco');
  assert.equal(e.hijas.piti.capital + e.hijas.emi.capital, 3388000 + 100000);
});

test('Renovación anticipada: intereses solo por los días transcurridos; retiro de una hija', () => {
  const d = con({ fecha: '2026-12-15', retiros: { piti: 5000000 } });
  const e = C.estado(d, '2026-12-15');
  assert.equal(e.periodos[0].diasEf, 15);
  assert.equal(e.periodos[0].interes, Math.round(3377765 * 0.003 * 15 / 30));
  assert.equal(e.hijas.piti.capital, 0);   // no se retira más de lo que tiene
  assert.equal(e.hijas.piti.retirado, 1688883 + e.periodos[0].partes.piti);
  assert.ok(e.hijas.emi.capital > 1688882);
});

test('Tasas: anual equivalente y real', () => {
  cerca(C.anualDe(0.3), 3.7121, 1e-3);
  cerca(C.realDe(3.7121, 4.5311), -0.7836, 1e-3);
  assert.equal(C.inflacion(base(), UF12).fuente, 'uf12');
  cerca(C.inflacion(base(), UF12).valor, 4.5311, 1e-3);
  assert.equal(C.inflacion(base(), null).fuente, 'meta-respaldo');
  const d = C.aplicar(base(), { tipo: 'supuestos', supuestos: { inflacion: 'fija', fija: 3.5 } });
  assert.deepEqual(C.inflacion(d, UF12), { valor: 3.5, fuente: 'fija' });
});

test('Cuota sin interés real: lo que falta dividido en las renovaciones que quedan', () => {
  const p = C.proyeccion({ hoy: '2026-11-30', saldoUF: 40, meta: 100, fecha: '2027-11-30', proxima: '2026-12-30', dias: 30, tasa: 0, inflacion: 0 });
  assert.equal(p.aportes, 12);   // 30 dic 2026 … 25 nov 2027
  assert.equal(p.fechas[11], '2027-11-25');
  cerca(p.cuota, 60 / 12, 1e-9);
  cerca(p.camino[p.camino.length - 1].uf, 100, 1e-9);
  const cubierta = C.proyeccion({ hoy: '2026-11-30', saldoUF: 120, meta: 100, fecha: '2027-11-30', proxima: '2026-12-30', dias: 30, tasa: 0, inflacion: 0 });
  assert.equal(cubierta.cuota, 0);
  assert.ok(cubierta.cubierta);
  // Depósito vencido: el primer aporte es hoy
  const vencido = C.proyeccion({ hoy: '2027-01-05', saldoUF: 40, meta: 100, fecha: '2027-03-01', proxima: '2026-12-30', dias: 30, tasa: 0, inflacion: 0 });
  assert.deepEqual(vencido.fechas, ['2027-01-05', '2027-02-04']);
  // Sin renovaciones antes de la fecha: no hay cuota posible
  assert.equal(C.proyeccion({ hoy: '2027-02-28', saldoUF: 40, meta: 100, fecha: '2027-03-01', proxima: '2027-03-05', dias: 30, tasa: 0, inflacion: 0 }).cuota, null);
});

test('Cuota con el depósito al 0,30 % y la UF de 12 meses (4,53 %): Piti ≈ UF 2,24 y Emi ≈ UF 0,90', () => {
  const r = C.resumen(base(), '2026-11-30', UF12.hoy, UF12);
  const [piti, emi] = r.hijas;
  cerca(piti.saldoUF, 40.755, 1e-3);
  assert.equal(piti.aportes, 27);
  assert.equal(piti.fechas[26], '2029-02-17');
  assert.equal(emi.aportes, 69);
  cerca(piti.cuota, 2.2402, 1e-3);
  cerca(emi.cuota, 0.9049, 1e-3);
  cerca(r.cuota, piti.cuota + emi.cuota, 1e-12);
  // La trayectoria termina en la meta
  cerca(piti.camino[piti.camino.length - 1].uf, 100, 1e-6);
  cerca(emi.camino[emi.camino.length - 1].uf, 100, 1e-6);
  // Con la meta del Banco Central (3 %) la cuota baja
  const m = C.resumen(C.aplicar(base(), { tipo: 'supuestos', supuestos: { inflacion: 'meta' } }), '2026-11-30', UF12.hoy, UF12);
  cerca(m.hijas[0].cuota, 2.1541, 1e-3);
  cerca(m.hijas[1].cuota, 0.8184, 1e-3);
  assert.equal(C.sugerido(piti.cuota, UF12.hoy), 93000);
});

test('Una hija que ya cumplió la edad de la meta no tiene cuota', () => {
  const r = C.resumen(base(), '2029-03-03', 45000, null);
  assert.ok(r.hijas[0].cumplida);
  assert.equal(r.hijas[0].cuota, undefined);
  assert.ok(r.hijas[1].cuota > 0);
  cerca(r.cuota, r.hijas[1].cuota, 1e-12);
});

test('Cambios: guardar, editar y borrar renovaciones; el inicio no se borra', () => {
  let d = con({ id: 'r1', fecha: '2026-12-30', aportes: { piti: 1000 } });
  d = C.aplicar(d, { tipo: 'guardarMovimiento', movimiento: renov({ id: 'r1', fecha: '2026-12-30', aportes: { piti: 2000 } }) });
  assert.equal(d.movimientos.length, 2);
  assert.equal(d.movimientos[1].aportes.piti, 2000);
  d = C.aplicar(d, { tipo: 'borrarMovimiento', movimientoId: 'r1' });
  d = C.aplicar(d, { tipo: 'borrarMovimiento', movimientoId: 'm-inicio' });
  assert.equal(d.movimientos.length, 1);
  assert.equal(d.movimientos[0].tipo, 'inicio');
  // Un mismo cambio no se aplica dos veces
  const c = { id: 'k1', tipo: 'guardarMovimiento', movimiento: renov({ id: 'r2', fecha: '2027-01-29' }) };
  d = C.aplicar(C.aplicar(d, c), c);
  assert.equal(d.movimientos.length, 2);
});

test('Revisión de una renovación', () => {
  const d = con({ id: 'r1', fecha: '2026-12-30' });
  const hoy = '2027-02-01';
  assert.equal(C.revisarMovimiento(d, renov({ fecha: '2027-01-29' }), hoy), null);
  assert.match(C.revisarMovimiento(d, renov({ fecha: '2027-02-02' }), hoy), /futura/);
  assert.match(C.revisarMovimiento(d, renov({ fecha: '2026-12-30' }), hoy), /Ya hay/);
  assert.match(C.revisarMovimiento(d, renov({ fecha: '2026-11-01' }), hoy), /posterior al inicio/);
  assert.match(C.revisarMovimiento(d, renov({ fecha: '2026-11-30' }), hoy), /posterior al inicio/);
  assert.match(C.revisarMovimiento(d, renov({ fecha: '2027-01-29', tasa: 30 }), hoy), /tasa/);
  assert.match(C.revisarMovimiento(d, renov({ fecha: '2027-01-29', aportes: { piti: -5 } }), hoy), /Piti/);
  assert.match(C.revisarMovimiento(d, Object.assign({}, C.inicioDe(d), { fecha: '2027-01-02' }), hoy), /anterior a la primera renovación/);
});

test('Respaldo de ida y vuelta', () => {
  const d = con({ fecha: '2026-12-30', aportes: { piti: 93000 } });
  const r = C.leerRespaldo(C.respaldo(d));
  assert.equal(r.datos.movimientos.length, 2);
  assert.match(r.resumen, /2 movimientos y 2 hijas/);
  assert.ok(C.leerRespaldo('hola').error);
});

test('Serie de la UF de findic.cl', () => {
  const s = C.leerSerieUF({ serie: [{ fecha: '2026-11-30T03:00:00.000Z', valor: 41439.89 }, { fecha: '2026-11-28', valor: 41426.11 }] });
  assert.deepEqual(s.map((p) => p[0]), ['2026-11-28', '2026-11-30']);
  assert.equal(C.ufEnSerie(s, '2026-11-29'), 41426.11);
  assert.equal(C.ufEnSerie(s, '2026-11-29', true), null);
  assert.equal(C.ufEnSerie(s, '2026-11-01'), null);
});

test('Retiro al cumplir la edad: meta exacta con la UF del día, aporte para completar y traspaso del sobrante', () => {
  let d = base();
  d = C.aplicar(d, { tipo: 'guardarHija', hija: Object.assign({}, C.hija(d, 'piti'), { nacimiento: '2008-12-01' }) });   // cumple 18 el 1 dic 2026
  const uf = 41600;
  const s = C.retiroSugerido(d, '2026-12-30', uf);
  assert.deepEqual(Object.keys(s), ['piti']);
  assert.equal(s.piti.corresponde, 4160000);
  const parte = 1688883 + Math.round(Math.round(3377765 * 0.003) * 1688883 / 3377765);
  assert.equal(s.piti.parte, parte);
  assert.equal(s.piti.completar, Math.ceil((4160000 - parte) / 1000) * 1000);
  d = C.aplicar(d, { tipo: 'guardarMovimiento', movimiento: renov({ fecha: '2026-12-30', uf, aportes: { piti: s.piti.completar, emi: 38000 }, retiros: { piti: s.piti.corresponde }, traspasos: ['piti'] }) });
  const e = C.estado(d, '2026-12-30');
  assert.equal(e.hijas.piti.retirado, 4160000);
  assert.equal(e.hijas.piti.capital, 0);
  const sobra = parte + s.piti.completar - 4160000;
  assert.ok(sobra >= 0 && sobra < 1000);
  assert.equal(e.hijas.emi.traspaso, sobra);
  assert.equal(e.hijas.piti.traspaso, -sobra);
  assert.equal(e.hijas.emi.capital, 1688882 + Math.round(3377765 * 0.003) - (parte - 1688883) + 38000 + sobra);
  // Sin traspaso, el sobrante se queda con ella
  const sin = C.estado(C.aplicar(d, { tipo: 'guardarMovimiento', movimiento: Object.assign({}, d.movimientos[1], { traspasos: [] }) }), '2026-12-30');
  assert.equal(sin.hijas.piti.capital, sobra);
  assert.match(C.revisarMovimiento(d, renov({ fecha: '2027-01-29', traspasos: ['otra'] }), '2027-02-01'), /traspaso/);
});
