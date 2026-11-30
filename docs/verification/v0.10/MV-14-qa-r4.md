## Veredicto: PASS

**Tarea:** MV-14  
**Revisión:** 4  
**Baseline revisado:** `f95614a5876e28f88099c11bc819b5e62911aff2..de6ce654b0b6991b45473385f50beb598db97226`  
**Alcance:** Vista previa Markdown en commits e historial; criterios 34–38, 48 y 59, presupuesto MV-D33 y lectura de `commit.id` en «Archivo completo».

### Contexto recibido

- Plan y aceptación: paquete DCL de MV-14, con casos 34–38, 48 y 59.
- Diff y baseline: merge-base `f95614a5876e28f88099c11bc819b5e62911aff2`; HEAD `de6ce654b0b6991b45473385f50beb598db97226`. El diff contiene 15 archivos y 994 inserciones. El árbol estaba limpio al inicio y quedó limpio tras las comprobaciones.
- Contexto adicional del entorno QA: no se adjuntaron salidas de comandos. Ejecuté los tres comandos entregados. El benchmark notificó que `sysctl` fue denegado y no pudo identificar `hwModel`; reportó CPU, núcleos y memoria.

### Criterios de aceptación

| Criterio | Evidencia directa | Resultado |
|---|---|---|
| 34: `README.MD` y `notas.Markdown` ofrecen Vista previa | `npm test` pasó. Incluye los casos parametrizados `offers preview for %s`. | PASS |
| 35: `readme.mdx`, `md.txt` y archivos Markdown binarios rechazan Vista previa | `npm test` pasó. Incluye los casos parametrizados `does not offer preview for %s`. | PASS |
| 36: Anterior/Guardada y Código/Render cambian independientemente y muestran el contenido de cada lado | `npm test` pasó. El test del commit renombrado alterna los lados y formatos, y verifica el contenido anterior y guardado. | PASS |
| 37: archivos añadidos y borrados muestran solo el lado existente | `npm test` pasó. Los tests específicos comprueban el selector Guardada para añadidos y Anterior para borrados. | PASS |
| 38: el lado anterior de un renombrado lee `previous_path` del primer padre | `npm test` pasó. El test verifica `commit_id` del primer padre y la ruta previa `README.md`. | PASS |
| 48: archivo >2 MiB muestra aviso; expandido a 5 MiB queda en Código, conserva el aviso y deshabilita Render | `npm test` pasó. El test de expansión comprueba el aviso antes y después de cargar 5 MiB y que Render permanece deshabilitado. | PASS |
| 59 / MV-D33: fixture patológico dentro de 2 MiB y render SSR de producción dentro de 500 ms | `npm run benchmark:markdown:ssr` terminó con código 0. Midió 2.097.151 bytes y 11,25 ms; el reporte indica `withinBudget: true`, profundidad 63 y texto profundo presente. | PASS |
| «Archivo completo» lee `commit.id` del commit objetivo | `npm test` pasó. La aserción comprueba `commit_id: COMMIT.id`. | PASS |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | 109/109 archivos y 1.027/1.027 pruebas pasaron. |
| `npm run lint` | 0 | ESLint terminó sin errores ni avisos. |
| `npm run benchmark:markdown:ssr` | 0 | Fixture de 2.097.151 bytes; render SSR de producción en 11,25 ms, bajo el presupuesto de 500 ms. `sysctl` fue denegado al consultar `hw.model`; el benchmark continuó y reportó CPU Apple M1 Pro, 8 núcleos y 16 GiB. |

### Hallazgos

- Ninguno.

## Límites y gates pendientes

- No propongo gates pendientes: los criterios del paquete se verificaron con las pruebas y el benchmark ejecutados.
