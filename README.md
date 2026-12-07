# Ahorro

App de las apps domésticas para el **ahorro de Piti y Emi para sus 18 años**: la meta es tener **UF 100 para cada
una** el día que cumplen 18 (Piti el 3 de marzo de 2029 y Emi el 28 de agosto de 2032). El ahorro está en un depósito a
plazo en pesos. Diseño Domésticas 27 con acento esmeralda, skins Vidrio, Tinta electrónica y Blanco y negro. Publicada en
**https://pablocarvallo.github.io/ahorro/**.

## Principio: lo mismo para las dos

Cada una recibe lo mismo **en términos reales**: UF 100, pagadas en pesos con la UF del día en que se retiran. Si a
Piti le toca con la UF a $ 45.000, recibe $ 4.500.000; si cuando Emi cumple 18 la UF está a $ 60.000, ella recibe
$ 6.000.000. Los aportes se hacen en pesos mes a mes y la meta se sigue en UF.

## Pantallas

- **Ahorro**: lo ahorrado en UF y en pesos con la UF del día, cuánto falta para que venza el depósito, el **ahorro del
  mes** de cada hija (en UF y su equivalente en pesos) y una tarjeta por hija con su avance. Al tocar una hija: su saldo,
  el gráfico del camino a la meta (lo ahorrado y la trayectoria con la cuota sugerida), el plan (cuántos aportes quedan y
  de cuánto), lo aportado, los intereses y sus aportes.
- **Depósito**: saldo, tasa de 30 días, su equivalente anual y la tasa real; el periodo en curso (capital, intereses al
  vencer, fecha de vencimiento), el historial de tasas con la tasa real que se obtuvo en cada periodo y las renovaciones.
- **Ajustes**: conexión con GitHub, hijas (nombre, nacimiento, meta en UF y edad), depósito inicial, inflación para la
  proyección, UF del día, apariencia y respaldo.

El botón **+** anota una **renovación**: la fecha, el saldo al vencer que informa el banco (opcional), el aporte del
mes de cada hija en pesos (propone la cuota sugerida con la UF de ese día, redondeada a miles hacia arriba), un retiro si
corresponde, la tasa nueva en base a 30 días y el plazo.

## Reglas

- **Intereses**: en cada renovación se cobran los del periodo que vence: capital × tasa × días ÷ 30 (días hasta la
  renovación, como máximo el plazo). Si se anota el saldo que informó el banco, se usa ese. Se reparten entre las hijas
  según su capital al empezar el periodo. Hoy se muestran además los intereses devengados del periodo en curso.
- **Orden en una renovación**: intereses, retiros (sin pasar de lo que tiene cada una), aportes y periodo nuevo con la
  tasa y el plazo anotados. La fecha no puede ser futura ni igual o anterior al inicio.
- **Saldo en UF**: el saldo en pesos dividido por la UF de hoy. Lo aportado en UF usa la UF del día de cada aporte.
- **Cuota del mes**: lo que hay que aportar en UF en cada renovación (desde la próxima, o hoy si el depósito ya venció,
  hasta la última antes del cumpleaños) para llegar justo a la meta. Supone que el depósito sigue renovándose al plazo y
  la tasa vigentes y que la UF sube según la inflación elegida: el saldo en UF crece cada día
  ((1 + tasa × plazo ÷ 30)^(1 ÷ plazo)) ÷ ((1 + inflación)^(1 ÷ 365)). Se recalcula cada día con el saldo real.
- **Inflación** (Ajustes → Proyección): variación de la UF en 12 meses (por omisión; si falta la UF de hace un año, la
  meta), meta del Banco Central (3 %) o una fija.
- **Al cumplir la edad**: la hija deja de tener cuota. En la renovación siguiente se sugiere retirar exactamente su meta
  por la UF de ese día; si su parte no alcanza, un aporte para completarla, y lo que le sobre pasa a la que sigue
  ahorrando (traspaso, según el capital de cada una). En una renovación, el orden es: intereses, aportes, retiros y
  traspasos.
- **Precisión**: como la cuota se recalcula en cada renovación con el saldo real, una inflación distinta de la supuesta
  o un mes con menos aporte se corrigen solos. Solo queda el error de los días entre el último aporte y el cumpleaños
  (menos de UF 1 con 4 puntos de diferencia en la inflación), y el retiro lo deja exacto (`pruebas/simulacion.test.js`).

## Datos

`ahorro.json` en el repositorio privado pablocarvallo/datos, a través de domesticas-api (`/api/datos`) con la llave de
cada iPhone (ver `calculos.js` → `PLANTILLA`). Parte con UF 81,51 al 30 de noviembre de 2026 (UF $ 41.439,89), mitad
para cada una, y el depósito al 0,30 % a 30 días: se corrige en Ajustes → Depósito inicial.

- Cada cambio se aplica al tiro en pantalla y queda en una cola en el iPhone hasta que se guarda en GitHub
  (`calculos.js` → `aplicar`). Si otro dispositivo guardó antes (409), se vuelve a leer y se aplican de nuevo los
  pendientes. Sin conexión, los cambios esperan en el iPhone.
- La UF diaria viene de findic.cl (si no responde, de mindicador.cl), por año, y queda guardada en el iPhone
  (`aho.uf`). Cada renovación guarda la UF de su día; si no se conocía al anotarla, se completa después.

## Instalar en el iPhone

1. Activar GitHub Pages en el repositorio (Settings → Pages → rama `main`, carpeta raíz).
2. Abrir https://pablocarvallo.github.io/ahorro/ en Safari y tocar **Compartir → Agregar a inicio**.
3. Conectar el iPhone: en pablocarvallo/datos, **Actions → Llaves → Run workflow** (acción `crear`, tipo
   `dispositivo`); escribir el código en Ahorro → Ajustes → Conexión.

Las versiones nuevas llegan solas al abrir la app.

## Desarrollo

- Una sola página (`index.html`) más `calculos.js` (reglas, sin pantalla). Sin dependencias externas.
- Diseño: los bloques `D27:TOKENS`, `D27:COMP` y `D27:SKINS` se copian desde `casa/diseno27/` con
  `python3 casa/herramientas/aplicar-diseno27.py index.html`, incluido el acento esmeralda (`ahorro-*` y
  `[data-app="ahorro"]`); lo propio va entre `/*APP:START*/` y `/*APP:END*/`.
- Pruebas: `TZ=America/Santiago node --test pruebas/*.test.js`.
- Al publicar, subir `VERSION` en `calculos.js` y `CACHE` en `sw.js`.

## Versiones

- **1.2.1** (7 dic 2026): en el skin Blanco y negro, la tarjeta principal pasa a ser blanca como las demás, con un borde negro de 4 px (el doble que las otras) y su letra un paso más gruesa; en oscuro, negra con borde blanco. Solo cambia el aspecto.
- **1.2.0** (7 dic 2026): **Skin Blanco y negro** en Ajustes → Apariencia, junto a Vidrio y Tinta electrónica, que ahora se eligen en una lista con marca: solo blanco y negro, sin grises, bordes negros de 2 px con las esquinas de iOS 27, tarjeta principal negra, cifras grandes en SF Pro Display liviana, estados sin color (punto lleno, punto hueco, pieza invertida o negrita) y fotos en color; en oscuro, todo invertido. Solo cambia el aspecto.
- **1.1.0** (30 nov 2026): retiro exacto de la meta con la UF del día, aporte para completarla y traspaso del sobrante;
  lo que recibirá cada una en pesos; simulación de punta a punta en las pruebas.
- **1.0.0** (30 nov 2026): primera versión.
