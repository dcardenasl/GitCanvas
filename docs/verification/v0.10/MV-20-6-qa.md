# MV-20-6 — evidencia de construcción

Este registro contiene evidencia del Constructor; no emite veredicto QA.

## Criterios

| Criterio | Prueba | Evidencia observada |
|---|---|---|
| R-01 | `omision_tipada_en_render_y_codigo_por_estado` | `npm test -- src/components/FileDiffView/FileDiffView.test.tsx`: suite objetivo pasó, 35/35 tests. Recorre Binary, Conflict, IntentToAdd y NoPrevious en Render inicial, Código y Archivo completo; comprueba aviso, Render deshabilitado y ausencia de región y líneas. |
| R-02 | `cambiar_de_lado_valido_a_omitido_no_deja_texto_residual` | Suite objetivo: 35/35 tests. Comprueba lado válido → omitido → válido y cambio de archivo, sin contenido residual. |
| R-03 | `too_large_conserva_expansion_y_bloquea_render` | Suite objetivo: 35/35 tests. Comprueba expansión sobre 2 MiB con Render bloqueado y TooLarge por líneas que recupera Render tras expandir. |

## Comandos observados

| Comando | Resultado |
|---|---|
| `npm test && npm run lint` (`comandos.rapido`) | Código 0. Vitest: 109 archivos, 1033 tests pasaron; ESLint sin errores. |
| `npm test -- src/components/FileDiffView/FileDiffView.test.tsx` | Código 0. 1 archivo y 35 tests pasaron. |
| `npm run typecheck` | Código 0. `tsc --noEmit` sin errores. |
| `npm run format:check` | Tras dos ejecuciones de corrección con Prettier, código 0: todos los archivos pasan. |
| `python3 .dcl/dcl.py doc-check` | Código 0: `doc-check: todo en orden`; repetir tras guardar este informe. |
| `git diff --check` | Código 0 sobre el diff final. |

El primer intento de pruebas no pudo arrancar porque faltaba `node_modules`.
`npm ci` instaló las dependencias fijadas por el lockfile; los resultados de la
tabla son de las ejecuciones posteriores. El commit inicial fue rechazado por el
hook de ESLint por el mismo motivo y no se omitió el hook.
