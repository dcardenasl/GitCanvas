## Veredicto: PASS

**Tarea:** MV-14  
**Revisión:** 6  
**Baseline revisado:** `243c377ffc1f64d605bdedb3d2548d865f733502..b1f689db65a87869e0dd8521ff4c9a9d305b037c`  
**Alcance:** Vista previa Markdown en commits e historial; criterios 34–38, 48 y 59, y lectura de `commit.id` en «Archivo completo».

### Contexto recibido

- Plan y aceptación: paquete DCL de MV-14, con casos 34–38, 48 y 59.
- Diff y baseline: HEAD solicitado `b1f689db65a87869e0dd8521ff4c9a9d305b037c`; `git merge-base` con el commit inicial recibido confirmó `243c377ffc1f64d605bdedb3d2548d865f733502`. El diff contiene 17 archivos, con 1.081 inserciones y 21 eliminaciones. El árbol estaba limpio al inicio y quedó limpio tras las comprobaciones.
- Contexto adicional del entorno QA: el paquete no adjuntó salidas; ejecuté el comando entregado. El benchmark informó que `sysctl` fue denegado y `hwModel` quedó como `null`; sí reportó CPU, núcleos, memoria y versión de macOS.

### Criterios de aceptación

| Criterio | Evidencia directa | Resultado |
|---|---|---|
| 34: `README.MD` y `notas.Markdown` ofrecen Vista previa | `npm test` pasó; incluye los casos parametrizados `offers preview for %s`. | PASS |
| 35: `readme.mdx`, `md.txt` y archivos Markdown binarios rechazan Vista previa | `npm test` pasó; incluye los casos negativos parametrizados `does not offer preview for %s`. | PASS |
| 36: Anterior/Guardada y Código/Render cambian independientemente y muestran el contenido de cada lado | `npm test` pasó; el test del commit renombrado alterna lados y formatos y comprueba el contenido anterior y guardado. | PASS |
| 37: archivos añadidos y borrados muestran solo el lado existente | `npm test` pasó; los tests específicos comprueban el lado ofrecido para cada caso. | PASS |
| 38: el lado anterior de un renombrado usa `previous_path` del primer padre | `npm test` pasó; el test verifica el primer padre y la ruta previa `README.md`. | PASS |
| 48: archivo >2 MiB muestra aviso; expandido a 5 MiB queda en Código, conserva el aviso y deshabilita Render | `npm test` pasó; el test de expansión comprueba esas condiciones antes y después de cargar 5 MiB. | PASS |
| 59 / MV-D33: fixture patológico dentro de 2 MiB y render SSR de producción dentro de 500 ms | `npm run benchmark:markdown:ssr` midió un fixture de 2.097.151 bytes: 11,01 ms, `withinBudget: true`, profundidad 63 y texto profundo presente. | PASS |
| «Archivo completo» lee `commit.id` del commit objetivo | `npm test` pasó; la prueba de regresión comprueba `commit_id: COMMIT.id`. | PASS |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test && npm run lint && npm run benchmark:markdown:ssr` | 0 | `npm test`: 109/109 archivos y 1.027/1.027 pruebas aprobadas. `npm run lint`: ESLint terminó sin errores ni avisos. El benchmark SSR midió 11,01 ms frente al presupuesto de 500 ms. |
| `npm run benchmark:markdown:ssr` (incluido en el comando encadenado) | 0 | Fixture de 2.097.151 bytes; `withinBudget: true`, profundidad 63 y texto profundo presente. Entorno reportado: Apple M1 Pro, 8 núcleos, 16 GiB, Node v22.22.3 y macOS 26.3. `sysctl` fue denegado al consultar el modelo de hardware. |

### Hallazgos

- Ninguno.

## Límites y gates pendientes

- Ninguno.
