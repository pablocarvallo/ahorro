# Ahorro

App de las apps domésticas para el ahorro de Piti y Emi (UF 100 para cada una a los 18 años) en un depósito a plazo en
pesos. Ver README.md; el catálogo y el plan están en pablocarvallo/casa (ecosistema.json y plan/plan-5-apps.md). App
independiente, fuera de las 5 apps.

- Una sola página (`index.html`) más `calculos.js` (reglas, sin pantalla y con pruebas). Sin dependencias externas.
- Datos en `ahorro.json` de pablocarvallo/datos, a través de domesticas-api (`/api/datos`, repositorio pablocarvallo/api).
  Nunca escribir llaves en el código. La UF diaria viene de findic.cl, con mindicador.cl de respaldo.
- Diseño Domésticas 27, acento esmeralda (`--ahorro-*` y `[data-app="ahorro"]` en el bloque APP, porque aún no están en
  `casa/diseno27/tokens.css`). Los bloques `D27:TOKENS`, `D27:COMP` y `D27:SKINS` se copian con
  `casa/herramientas/aplicar-diseno27.py index.html`; lo propio va entre `/*APP:START*/` y `/*APP:END*/`. Los skins
  (Ajustes → Apariencia) solo cambian el aspecto.
- Zoom con los dedos bloqueado.
- Montos: pesos sin decimales; tasas en % en base a 30 días, como las informa el banco; metas y cuotas en UF.
- Todo cambio de reglas va con su prueba en `pruebas/` (`TZ=America/Santiago node --test pruebas/*.test.js`).
- Al publicar, subir `VERSION` en `calculos.js` y `CACHE` en `sw.js`.
- Textos y mensajes de commit en español latino neutro.
