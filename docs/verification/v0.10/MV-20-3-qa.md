## Veredicto: PASS

**Tarea:** MV-20-3
**Revisión:** 1
**Baseline revisado:** `57bd44f..65d29b7`
**Alcance:** Criterios C1 y C2 del plan MV-20-3 (vista previa Markdown en diff local y lados preparado/no preparado), con los comandos de aceptación y el perfil completo entregado. Revisado el SHA `65d29b7e14046de6c71586d315fa04533ed87e70`, árbol limpio.

### Contexto recibido

- Plan y aceptación: MV-20-3, criterios C1 y C2 de la matriz del runner.
- Diff y baseline: `57bd44f..65d29b7`. El diff toca `FileDiffView.tsx` y `FileDiffView.test.tsx` (158 inserciones, 18 eliminaciones). Coincide con el paquete.
- Contexto adicional del entorno QA: en el shell del entorno, `npm` es un alias de `pnpm` y el primer `npm test` no ejecutó nada (código 1, «This project is configured to use npm»). Para no cambiar el gestor del proyecto (`packageManager: npm@10.9.8`, `package-lock.json`), ejecuté el binario npm 10.9.8 por ruta absoluta. Las pruebas de aceptación se ejecutaron con ese binario.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | .md y .markdown ofrecen Vista previa en preparados y no preparados; Código y Render independientes. Prueba: `vista_previa_md_y_markdown_en_diff_local` | `npm test` (ejecución 1 y 2): 109 archivos, 1029 tests, código 0. `npm test -- src/components/FileDiffView/FileDiffView.test.tsx`: `✓ vista_previa_md_y_markdown_en_diff_local 191ms`, 32/32 pasan. El test recorre `staged` y `unstaged` con `README.md` y `docs/NOTAS.MARKDOWN`, comprueba el botón «Vista previa» y la región «Vista previa de … (Guardada)», y comprueba `aria-pressed` de «Código» y «Render» tras pulsar cada uno. | PASS | no |
| C2 | Preparado: Anterior=HEAD, Guardada=índice. No preparado: Anterior=índice, Guardada=disco. Prueba: `lados_de_diff_preparado_y_no_preparado` | `npm test` (ejecución 1 y 2): código 0. Targeted: `✓ lados_de_diff_preparado_y_no_preparado 55ms`. El test verifica los parámetros enviados a `getWorktreeFileContent` por lado (`side`, `version` saved/previous, `path`, `previous_path`, `expected_revision`). El mapeo HEAD/índice/disco lo fija el backend en `crates/gitcanvas-core/tests/worktree.rs:420-424`: Staged/Previous=`head`, Staged/Saved=`index`, Unstaged/Previous=`index`, Unstaged/Saved=`disk`. Ese test forma parte de `cargo test --workspace` del perfil del runner (código 0, no re-ejecutado por mí). | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test && cargo test --workspace` (perfil completo de integración, ejecutado por el runner antes de QA; no re-ejecutado) | 0 | Según la salida adjunta, `cargo test` compiló y ejecutó los tests de `gitcanvas_lib`, `gitcanvas` y `gitcanvas_core`, incluido `tests/worktree.rs`. La salida termina en Doc-tests sin errores visibles. |
| `npm test` (primer intento, alias `npm`→`pnpm` del shell) | 1 | No ejecutó pruebas: «This project is configured to use npm». Descartado; no es un resultado de las pruebas. |
| `/Users/…/node/v22.22.3/bin/npm test` (npm 10.9.8, ejecución 1) | 0 | Test Files 109 passed (109); Tests 1029 passed (1029). |
| `/Users/…/node/v22.22.3/bin/npm run lint` (`eslint . --max-warnings=0`) | 0 | Sin salida de error; lint limpio. |
| `/Users/…/node/v22.22.3/bin/npm test` (npm 10.9.8, ejecución 2, tercer paso de la cadena de aceptación) | 0 | Test Files 109 passed (109); Tests 1029 passed (1029). |
| `npm test -- src/components/FileDiffView/FileDiffView.test.tsx --reporter=verbose` (targeted) | No capturado | El código se perdió al usar `grep` en pipe. La salida muestra Test Files 1 passed y Tests 32 passed, con ambos tests nuevos en verde. Sin FAIL. |

### Hallazgos

- **Severidad baja, no bloqueante:** `src/i18n/locales/en/files.json` y `src/i18n/locales/es/files.json` figuran en `archivos` y `alcance` del paquete, pero el diff no los modifica. Las etiquetas que usa el test (Vista previa, Código, Render, Anterior, Guardada) ya existen y el test las resuelve, así que no afecta a la aceptación. Siguiente acción: ninguna para la aceptación; el Mantenedor puede confirmar que esos archivos no requerían cambio.
- **Límite de evidencia, no hallazgo:** los tests de C2 comprueban los parámetros de la petición, no el texto renderizado en pantalla. El mapeo de contenido por lado queda cubierto por el test de backend, que no fue re-ejecutado en esta sesión.
- **Negativos y recursos:** el plan de MV-20-3 no enumera casos negativos ni de recursos propios; sus dos criterios son los dos tests de arriba. No se amplió el alcance.

## Límites y gates pendientes

- No verificado: renderizado real de la vista previa en la app nativa (Tauri/WebView) y en el flujo E2E WDIO. Las pruebas de C1 y C2 son unitarias sobre jsdom con mocks del cliente IPC. Gate propuesto: `V10-VERIFY` — «Comprobar en la app nativa (WDIO) que Vista previa aparece para .md/.markdown en preparados y no preparados, y que Anterior/Guardada muestran HEAD/índice o índice/disco respectivamente». Es opcional para este veredicto y no bloquea PASS.
- No re-ejecutado por QA: `cargo test --workspace` (adjunto por el runner, código 0).
- Código de salida no capturado: targeted run de `FileDiffView.test.tsx` (salida inspeccionada, 32/32 pasan).
- Ningún criterio aplicable queda sin evidencia directa.

C1: PASS
C2: PASS
