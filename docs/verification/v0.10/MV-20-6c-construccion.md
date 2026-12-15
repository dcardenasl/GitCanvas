# MV-20-6c — evidencia de construcción

Este registro conserva evidencia del Constructor. No emite veredicto QA.

## Criterios

| Criterio | Prueba | Evidencia observada |
|---|---|---|
| R-01 | `omision_tipada_en_render_y_codigo_por_estado` | La suite focal pasó; 1 archivo y 35 tests. El caso recorre Binary, Conflict, IntentToAdd y NoPrevious en Render, Código y Archivo completo. |
| R-02 | `cambiar_de_lado_valido_a_omitido_no_deja_texto_residual` | La suite focal pasó; el caso ahora cubre válido → otro archivo (contenido previo ausente), vuelve a README válido, recorre válido → omitido → válido y omitido → otro archivo. |
| R-03 | `too_large_conserva_expansion_y_bloquea_render` | La suite focal pasó; verifica expansión TooLarge, bloqueo de Render sobre 2 MiB y recuperación de Render para TooLarge por líneas tras expandir. |

## Comandos observados

| Comando | Resultado |
|---|---|
| `npm test -- src/components/FileDiffView/FileDiffView.test.tsx` | Código 0 en esta ejecución; 1 archivo y 35/35 tests pasaron. |
| `npm test && npm run lint` (`comandos.rapido`) | Código 0 en esta ejecución; 109 archivos y 1033 tests pasaron; ESLint terminó sin errores. |
| `npm run typecheck` | Código 0 en esta ejecución; `tsc --noEmit` terminó sin errores. |
| `npm run format:check` | Código 0 en esta ejecución; todos los archivos pasan Prettier. |
| `npm test && cargo test --workspace` | La ejecución final fuera del sandbox terminó con código 0; Vitest 109/109 archivos y 1033/1033 tests; Cargo terminó con 145 tests del core y 1 ignorado, 87 tests de `gitcanvas`, las suites de integración y doctests sin fallos. |
| `python3 .dcl/dcl.py doc-check` | Código 0 en esta ejecución; `doc-check: todo en orden`. |
| `git diff --check` | Código 0 en esta ejecución. |
| `git diff --exit-code a6592ab85c353ebb6c9ab271365f4f57a5a71569 -- src/components/FileDiffView/FileDiffView.tsx src/components/FileDiffView/WholeFilePreview.tsx src/i18n/locales/en/files.json src/i18n/locales/es/files.json` | Código 0; los cuatro archivos de implementación cotejados no difieren de ese commit. |

La ejecución de `npm test && cargo test --workspace` dentro del sandbox falló en 27 pruebas de GitHub que no pudieron abrir sockets locales (`Operation not permitted`). Se repitió el mismo comando fuera del sandbox; terminó con código 0. Esta tabla registra los resultados comprobados durante la construcción; no contiene veredicto QA.
