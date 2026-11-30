// Simulación de punta a punta: aportes en pesos en cada renovación (los sugeridos por la app, redondeados a miles), el
// depósito al 0,30 % cada 30 días y la UF subiendo todos los días. Comprueba que cada hija llega a UF 100 el día que
// cumple 18 años, es decir, que recibe lo mismo en términos reales aunque en pesos reciban montos distintos.
// Correr con: TZ=America/Santiago node --test pruebas/*.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../calculos.js';

const UF0 = C.UF_INICIO, DIA0 = '2026-11-30';

function simular({ inflacionReal, supuesto, tasa = 0.3, aporte = (x, u) => C.sugerido(x.cuota, u) }) {
  const ufEn = (f) => UF0 * Math.pow(1 + inflacionReal / 100, C.dias(DIA0, f) / 365);
  const ufs = (f) => ({ hoy: ufEn(f), antes: ufEn(C.sumarAnios(f, -1)) });
  let d = C.normalizar(null);
  if (supuesto) d = C.aplicar(d, { tipo: 'supuestos', supuestos: supuesto });
  const metas = Object.fromEntries(d.hijas.map((h) => [h.id, C.fechaMeta(h)]));
  const alCumplir = {}, recibido = {};
  for (let paso = 0; paso < 120; paso++) {
    const e = C.estado(d, DIA0, null);
    const r = C.sumarDias(e.actual.desde, e.actual.dias);   // se renueva el día que vence
    // Antes de renovar, revisa si alguna cumplió 18 en el periodo: lo que tiene ese día en pesos y en UF
    for (const h of d.hijas) {
      const t = metas[h.id];
      if (!alCumplir[h.id] && t <= r) {
        const x = C.estado(d, t).hijas[h.id];
        alCumplir[h.id] = { fecha: t, pesos: x.saldo, uf: x.saldo / ufEn(t), ufDia: ufEn(t) };
      }
    }
    const R = C.resumen(d, r, ufEn(r), ufs(r));
    const aportes = {}, retiros = {}, traspasos = [];
    for (const x of R.hijas) if (!x.cumplida && x.cuota > 0) aportes[x.hija.id] = aporte(x, ufEn(r));
    // Las que ya cumplieron retiran exactamente UF 100 con la UF del día; si les falta, se completa, y lo que sobra pasa
    // a la que sigue ahorrando
    for (const [id, x] of Object.entries(C.retiroSugerido(d, r, ufEn(r)))) {
      retiros[id] = x.corresponde;
      if (x.completar) aportes[id] = (aportes[id] || 0) + x.completar;
      traspasos.push(id);
      recibido[id] = { fecha: r, pesos: x.corresponde, ufDia: ufEn(r) };
    }
    d = C.aplicar(d, { tipo: 'guardarMovimiento', movimiento: { id: 'r' + paso, tipo: 'renovacion', fecha: r, dias: 30, tasa, uf: ufEn(r), saldo: null, aportes, retiros, traspasos, nota: '' } });
    if (Object.keys(recibido).length === d.hijas.length) break;
  }
  return { alCumplir, recibido, d };
}

test('Con la inflación supuesta igual a la real, cada una llega a UF 100 al cumplir 18', () => {
  const { alCumplir: a } = simular({ inflacionReal: 4 });
  for (const id of ['piti', 'emi']) {
    assert.ok(Math.abs(a[id].uf - 100) < 0.05, id + ': UF ' + a[id].uf);
    // Lo mismo en términos reales: en pesos, 100 veces la UF de su cumpleaños
    assert.ok(Math.abs(a[id].pesos - 100 * a[id].ufDia) < 0.05 * a[id].ufDia, id);
  }
  // En pesos reciben distinto, en la proporción de la UF de cada fecha
  const razonPesos = a.emi.pesos / a.piti.pesos, razonUF = a.emi.ufDia / a.piti.ufDia;
  assert.ok(Math.abs(razonPesos / razonUF - 1) < 0.001, razonPesos + ' vs ' + razonUF);
  assert.equal(a.piti.fecha, '2029-03-03');
  assert.equal(a.emi.fecha, '2032-08-28');
});

// Con una inflación supuesta equivocada, cada mes la cuota se recalcula con el saldo real y corrige la diferencia. Solo
// queda el error de los días entre el último aporte y el cumpleaños (14 días para Piti, 28 para Emi) y, si la inflación
// fue menor que la supuesta, lo que el depósito siguió ganando cuando ya no hacía falta aportar. Con 4 puntos de
// diferencia en la inflación, menos de UF 1; el retiro lo deja exacto (prueba anterior).
test('Si la inflación real es mayor que la supuesta, llegan a UF 100 (± UF 1)', () => {
  const { alCumplir: a } = simular({ inflacionReal: 7, supuesto: { inflacion: 'meta' } });
  for (const id of ['piti', 'emi']) assert.ok(Math.abs(a[id].uf - 100) < 1, id + ': UF ' + a[id].uf);
});

test('Si la inflación real es menor que la supuesta, llegan a UF 100 (± UF 1)', () => {
  const { alCumplir: a } = simular({ inflacionReal: 1.5, supuesto: { inflacion: 'fija', fija: 5 } });
  for (const id of ['piti', 'emi']) assert.ok(Math.abs(a[id].uf - 100) < 1, id + ': UF ' + a[id].uf);
});

test('Si un mes se aporta menos, las cuotas siguientes lo recuperan', () => {
  let mes = 0;
  const { alCumplir: a } = simular({ inflacionReal: 4, aporte: (x, u) => (mes++ % 10 === 3 ? 0 : C.sugerido(x.cuota, u)) });
  for (const id of ['piti', 'emi']) assert.ok(Math.abs(a[id].uf - 100) < 0.1, id + ': UF ' + a[id].uf);
});

test('Lo que recibirá cada una se proyecta con la UF estimada a su cumpleaños', () => {
  const ufs = { hoy: 41439.89, antes: 39643.59 };
  const r = C.resumen(C.normalizar(null), DIA0, ufs.hoy, ufs);
  const pi = r.inflacion.valor;
  const piti = r.hijas[0];
  const esperada = 41439.89 * Math.pow(1 + pi / 100, C.dias(DIA0, '2029-03-03') / 365);
  assert.ok(Math.abs(piti.ufMeta - esperada) < 1e-6);
  assert.ok(Math.abs(piti.pesosMeta - 100 * esperada) < 1e-4);
  assert.ok(r.hijas[1].pesosMeta > piti.pesosMeta);
});
