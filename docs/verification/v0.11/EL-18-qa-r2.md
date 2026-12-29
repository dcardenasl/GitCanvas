## Veredicto: PASS

**Tarea:** EL-18
**Revisión:** 2 (nombre de salida del runner; el paquete no incluye `revision_previa`, así que se revisa todo desde cero)
**Baseline revisado:** `d537d9c4584235e354232c1031ad0cb16e998815..69260c7f0abe003275e2b196cfb1957ae2becf72`
**Alcance:** los dos criterios de aceptación de EL-18 (C1, C2) contra el diff y las salidas del runner. No cubre verificación de versión ni comprobaciones visuales.

### Contexto recibido

- Plan y aceptación: texto literal del paquete (EL-18, carril S, v0.11). Aceptación: (1) estilo segmentado común que marca la opción elegida; (2) prueba de que el grupo de filtros usa `segmented` y `aria-pressed`.
- Diff y baseline: diff del paquete, baseline `d537d9c`, commit revisado `69260c7`. Los SHA se toman tal como los entrega el paquete.
- Contexto adicional del entorno QA: lectura de archivos del worktree con la herramienta de lectura para citar `ruta:línea`. No se ejecutó ningún comando. Las líneas citadas son las del worktree en el momento de la revisión.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | el estilo segmentado es común y marca la opción elegida; Pruebas: `grep -Eq '^\.segmented__option\[aria-pressed="true"\]' src/styles/primitives.css && npm test`. | Salida del runner: el `grep` sale con código 0 y `npm test` da 119 archivos y 1163 pruebas pasadas. La regla existe en `src/styles/primitives.css:102` (`.segmented__option[aria-pressed="true"] { background: var(--surface-selected); ... }`) y el archivo se importa de forma global en `src/main.tsx:7`. El diff mueve la base desde `src/components/FileDiffView/FileDiffView.css` (bloque eliminado) a `primitives.css:75-114`. El grep sólo prueba la presencia del selector, no su aplicación en pantalla (ver Hallazgos). | PASS | no |
| C2 | una prueba comprueba que el grupo de filtros usa `segmented` y que la opción elegida tiene `aria-pressed`; Pruebas: `npm test && npm run typecheck && npm run lint`. | Prueba `renders the comparison filters as a segmented group with the chosen option pressed` en `src/components/StashView/StashView.test.tsx:210`. Aserciones: `:228` `expect(group.classList.contains("segmented")).toBe(true)`; `:232` `expect(option.classList.contains("segmented__option")).toBe(true)` para las 4 opciones; `:234-237` exactamente una opción con `aria-pressed="true"`; `:243` tras el clic, la otra opción pasa a `aria-pressed="true"`. El código de producción está en `src/components/StashView/StashDetailPanel.tsx:127` (`className="segmented stash-detail__modes"`), `:134` (`segmented__option`) y `:136` (`aria-pressed={mode === view.mode}`). La salida del runner muestra `npm test` 1163 pasadas, `tsc --noEmit` sin errores y `eslint . --max-warnings=0` sin errores. | PASS | no |

### Suites

Ninguna suite la ejecutó QA. Todas las filas vienen de `salidas` del runner, con los códigos que él adjuntó.

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` (perfil completo, `comandos.completo`) | 0 | Lo adjunta el runner. La salida muestra `Running tests/...` por cada suite y `Doc-tests`, pero no las líneas de resumen `test result:` de cargo. El resultado es el código 0 que reporta el runner. |
| `grep -Eq '^\.segmented__option\[aria-pressed="true"\]' src/styles/primitives.css` | 0 | Sin salida. |
| `npm test` | 0 | 119 archivos pasados, 1163 pruebas pasadas. |
| `npm run typecheck` | 0 | `tsc --noEmit` sin errores. |
| `npm run lint` | 0 | `eslint . --max-warnings=0` sin errores. |
| `grep -Eq '^\.segmented__option\[aria-pressed="true"\]' src/styles/primitives.css && npm test` | 0 | Grep y `npm test` pasados (1163). |
| `npm test && npm run typecheck && npm run lint` | 0 | `npm test` 1163 pasadas; typecheck y lint sin errores. |

### Hallazgos

- Ninguno bloqueante. Los criterios C1 y C2 se cumplen con la prueba y las aserciones citadas.
- Observaciones no bloqueantes (fuera de aceptación; no se convierten en bloqueos):
  - **Efecto en otros consumidores del mismo control.** Según la búsqueda en `src/`, antes de este diff ningún CSS definía `.segmented` fuera de `FileDiffView.css` y `StashView.css`. Ahora `primitives.css` lo aplica también a `src/components/ImageCompare/ImageCompare.tsx:231,257` y `src/components/StashView/StashFileView.tsx:138` (y sus opciones). Puede ser el resultado buscado por el diseño, pero no lo cubre el plan ni ninguna prueba. Conviene verlo en pantalla.
  - **Sin verificación visual de la vista de diff.** El plan dice «la vista de diff se ve igual». Ninguna prueba lo comprueba. Se comprobó por lectura que las propiedades movidas son las mismas y que `FileDiffView.css:50` (`.file-diff__head .segmented__option`, sólo tamaño y fuente) no choca con ellas.
  - **Foco sin prueba.** El plan incluye el foco en la base común. La regla `:focus-visible` existe en `primitives.css:108`, pero ninguna prueba la cubre: C1 sólo busca `aria-pressed`.
  - **Legibilidad en el ancho mínimo.** El plan pide «las cuatro opciones legibles en el ancho mínimo del inspector». Ninguna prueba ni salida lo verifica (`StashView.css:128-134` sólo fija `font-size: 11px` y `overflow-wrap`).
- Siguiente acción: el Mantenedor decide si incorpora los gates de abajo. No se pide otra ronda de Constructor.

## Límites y gates pendientes

- **No ejecutado por QA:** ningún comando, por el rol de QA de tarea. Todas las suites salen de `salidas` del runner.
- **No verificado por ninguna salida:** la apariencia real de la vista de diff, de `ImageCompare` y de `StashFileView`, y la legibilidad de las cuatro opciones en el ancho mínimo del inspector.
- **Gate propuesto (Vxx-VERIFY, el Mantenedor asigna el número):** comprobación visual en la app de la vista de diff sin cambios, del grupo de filtros del stash en ancho mínimo, y de los dos consumidores nuevos de `.segmented` (`ImageCompare`, `StashFileView`).
- **Gate propuesto (Vxx-VERIFY):** prueba o comprobación manual de `:focus-visible` en `.segmented__option` (`src/styles/primitives.css:108`).
- **Salida de cargo incompleta:** la salida adjunta del perfil completo no incluye las líneas `test result:` de cargo. Sólo consta el código 0. Si el Mantenedor necesita el conteo de pruebas de Rust, debe rerunnearlo en verificación de versión, no aquí.

C1: PASS
C2: PASS

```json
{"dcl": "qa/1", "veredicto": "PASS", "criterios": [{"id": "C1", "resultado": "PASS", "responsable": "ninguno", "evidencia": "src/styles/primitives.css:102 define `.segmented__option[aria-pressed=\"true\"]`; src/main.tsx:7 importa primitives.css de forma global. Salida del runner: grep código 0 y npm test 1163 pasadas.", "accion": "ninguna"}, {"id": "C2", "resultado": "PASS", "responsable": "ninguno", "evidencia": "src/components/StashView/StashView.test.tsx:228 (group.classList.contains(\"segmented\")), :232 (segmented__option en las 4 opciones), :234-237 (una opción con aria-pressed=\"true\"), :243 (tras el clic la otra queda pressed). Producción: src/components/StashView/StashDetailPanel.tsx:127,134,136. Salida del runner: npm test 1163 pasadas, typecheck y lint código 0.", "accion": "ninguna"}], "hallazgos": []}
```
