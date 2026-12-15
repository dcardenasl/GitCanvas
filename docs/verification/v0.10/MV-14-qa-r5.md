## Veredicto: PARTIAL

**Tarea:** MV-14  
**Revisión:** 5  
**Baseline revisado:** `243c377ffc1f64d605bdedb3d2548d865f733502..ae1e2dacf541fe7d7984a35e438db56f82f2d30b`  
**Commit revisado:** ae1e2dacf541fe7d7984a35e438db56f82f2d30b  
**Alcance:** Vista previa Markdown en commits e historial, criterios 34–38, 48 y 59, y lectura de `commit.id` en «Archivo completo».

### Contexto recibido

- Plan y aceptación: paquete DCL de MV-14; criterios 34–38, 48 y 59.
- Diff y baseline: HEAD coincide con el SHA solicitado. El diff desde `243c377` contiene 16 archivos, con 1.035 inserciones y 21 eliminaciones. El árbol estaba limpio al inicio y quedó limpio tras las comprobaciones.
- Contexto adicional del entorno QA: no se adjuntaron salidas de comandos. Las rutas indicadas para `kit/plantillas/informe-qa.md` y `docs/operacion/qa-nativa.md` no existen en este checkout; no pude consultarlas.

### Criterios de aceptación

| Criterio | Evidencia directa | Resultado |
|---|---|---|
| 34: `README.MD` y `notas.Markdown` ofrecen Vista previa | `npm test` terminó con 1.026 pruebas aprobadas y una fallida. El test fallido fue de `AppShell`; los casos parametrizados de Vista previa forman parte de las pruebas ejecutadas. | PASS |
| 35: `readme.mdx`, `md.txt` y archivos Markdown binarios rechazan Vista previa | `npm test` ejecutó la suite; los casos negativos parametrizados forman parte de las pruebas aprobadas. | PASS |
| 36: Anterior/Guardada y Código/Render cambian de forma independiente y muestran el contenido de cada lado | `npm test` ejecutó la suite; el test del commit renombrado comprueba la alternancia de lados y formatos y el contenido esperado. | PASS |
| 37: archivos añadidos y borrados muestran solo el lado existente | `npm test` ejecutó la suite; están incluidos los tests específicos de archivos añadidos y borrados. | PASS |
| 38: el lado Anterior de un archivo renombrado usa `previous_path` del primer padre | `npm test` ejecutó la suite; el test del commit renombrado verifica el primer padre y `README.md` como ruta anterior. | PASS |
| 48: archivo mayor de 2 MiB muestra aviso; expandido a 5 MiB permanece en Código, conserva el aviso y deshabilita Render | `npm test` ejecutó la suite; el test de expansión comprueba esas condiciones antes y después de cargar 5 MiB. | PASS |
| 59 / MV-D33: fixture patológico de hasta 2 MiB dentro del presupuesto SSR de producción de 500 ms | `npm run benchmark:markdown:ssr` midió un fixture de 2.097.151 bytes: 11,22 ms, `withinBudget: true`, profundidad 63 y texto profundo presente. | PASS |
| «Archivo completo» de un archivo modificado lee `commit.id` | `npm test` ejecutó la suite; la aserción de regresión para `commit_id: COMMIT.id` está incluida en las pruebas aprobadas. | PASS |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 1 | 108/109 archivos y 1.026/1.027 pruebas pasaron. Falló `AppShell layout › keeps them matched while a file is open and the sidebar is collapsed`: no encontró la región `Cambios en a.txt`. |
| `npm run lint` | 0 | ESLint terminó sin errores ni avisos. |
| `npm run benchmark:markdown:ssr` | 0 | Fixture de 2.097.151 bytes; render SSR de producción en 11,22 ms, dentro del presupuesto de 500 ms. `sysctl` fue denegado al consultar el modelo; el informe identificó Apple M1 Pro, 8 núcleos, 16 GiB y Node v22.22.3. |

### Hallazgos

- **Medio — la suite completa de pruebas no pasó.**
  - Evidencia: `npm test` terminó con código 1 por el test de layout de `AppShell` que no encontró la región `Cambios en a.txt`. Las otras 1.026 pruebas pasaron.
  - Impacto: el comando de pruebas entregado no queda aprobado. El fallo observado es de `AppShell`; no demostré si está causado por MV-14.
  - Siguiente acción: investigar el fallo de `AppShell` y volver a ejecutar `npm test` para obtener una suite completa aprobada.

### Límites y gates pendientes

- No propongo gates para los criterios de aceptación: las pruebas de la suite ejecutada y el benchmark SSR cubrieron los criterios del paquete.
- Gate propuesto para el fallo de suite: `V010-VERIFY: resolver o explicar el fallo de AppShell layout › keeps them matched while a file is open and the sidebar is collapsed y repetir npm test con código 0`.
