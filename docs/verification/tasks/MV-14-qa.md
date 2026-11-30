## Veredicto: FAIL

**Tarea:** MV-14
**Revisión:** 1 (primera revisión recibida; no consta ronda previa)
**Baseline revisado:** `f95614a..bc6d409` (HEAD de `tarea/MV-14`)
**Alcance:** Vista previa Markdown en commit e historial por archivo (FileDiffView, SafeMarkdown, i18n EN/ES) frente a la matriz de aceptación 34–38, 48 y 59 y a los comandos entregados.

### Contexto recibido

- Plan y aceptación: resumen del paquete DCL (sección MV-14, casos 34–38, 48, 59, presupuesto MV-D33).
- Diff y baseline: 10 archivos, +535/−21, desde `f95614a`. El árbol de trabajo estaba limpio al inicio.
- Contexto adicional del entorno QA: ninguno. Los comandos se ejecutaron uno a uno con `command npm`, no encadenados con `&&`. El `npm test` se repitió sin pipe para capturar su código de salida.

### Criterios de aceptación

| Criterio | Evidencia directa | Resultado |
|---|---|---|
| 34: opción presente para README.MD y notas.Markdown | `FileDiffView.test.tsx` › "offers preview for %s" (2 casos) pasa | PASS |
| 35: ausente para readme.mdx, md.txt y binario | "does not offer preview for %s" (3 casos) pasa | PASS |
| 36: commit que modifica muestra Anterior/Guardada y Código/Render por lado | "previews Markdown by side using the first parent and renamed path" cubre selector Anterior/Guardada y Render por defecto. Código por lado no tiene prueba; Código solo se ejercita en el caso >2 MiB | NO VERIFICADO (parcial) |
| 37: añadido solo Guardada; borrado solo Anterior | "offers only the saved side for added Markdown files" y "offers only the previous side for deleted Markdown files" pasan | PASS |
| 38: renombrado lee `previous_path` del primer padre | Mismo test de merge: aserta `commit_id = parents[0]` y `path = README.md` | PASS |
| 48: >2 MiB sin expandir muestra aviso; expandido a 5 MiB solo Código con aviso | "keeps expanded Markdown over two MiB in source mode" pasa (aviso, Render deshabilitado, Código, carga completa) | PASS |
| 59: anidamiento patológico respeta el presupuesto documentado | `Markdown.test.tsx` › "bounds pathological blockquote nesting" pasa, pero solo aserta estructura. Su fixture son 4000 `"> "` (≈12 KB), no un fixture dentro de 2 MiB, y no mide tiempo. La medida de 268,85 ms citada en TASKS.md es sobre un fixture de 8.027 bytes y no es reproducible desde el repo | NO VERIFICADO |
| Regresión en vista de archivo completo de commits modificados (control negativo) | Lectura de código: ver hallazgo 1 | FAIL |

Requisitos transversales revisados por inspección, sin prueba específica: claves EN/ES presentes y emparejadas en `files.json` y `releases.json`; `aria-pressed` en los segmentados; región con `aria-label`; `dir="auto"` heredado del wrapper de SafeMarkdown.

### Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `command npm run typecheck` (`tsc --noEmit`) | 0 | Sin errores |
| `command npm run lint` (`eslint . --max-warnings=0`) | 0 | Sin errores ni avisos |
| `command npm run format:check` (`prettier --check .`) | 0 | "All matched files use Prettier code style!" |
| `command npm test` (`vitest run`) | 0 | 109/109 archivos y 1026/1026 tests pasan. Log en `/private/tmp/claude-501/-Users-davidcardenas-Developer-Tauri-GitCanvas-worktrees-MV-14/2487f35b-6ee3-49d9-bf14-2e02af517113/scratchpad/npm-test.log` |
| `python3 .dcl/dcl.py doc-check` | 0 | "doc-check: todo en orden" |
| `command npx vitest run src/components/FileDiffView src/components/Markdown --reporter=verbose` (complementario) | 0 | 47/47 tests pasan en ambos archivos |

### Hallazgos

1. **Bloqueante (alta). Regresión: «Archivo completo» de un archivo modificado en un commit lee la versión del padre.**
   - Evidencia: en `src/components/FileDiffView/FileDiffView.tsx:224-226`, `previousCommitId` pasó de `deleted ? parents[0] : null` (versión en `f95614a`) a `isWorktree || isSnapshot ? null : props.commit.parents[0] ?? null`. La query del modo `file` (líneas 277 y 289-290) usa `commit_id: previousCommitId ?? props.commit.id`. Para cualquier archivo modificado en un commit con padre, el resultado es `parents[0]` en lugar de `commit.id`.
   - Por qué no lo detecta la suite: el test "shows the whole file when asked, not only the change" (`FileDiffView.test.tsx:352-367`) no aserta `commit_id`, y `COMMIT` tiene padre (línea 45).
   - Estado de la evidencia: demostrado por lectura de código; no reproducido con una prueba ejecutada.
   - Impacto: la vista de archivo completo muestra contenido incorrecto (el del padre) para todo archivo modificado en vista de commit. Afecta a la funcionalidad existente, no solo a la nueva.
   - Siguiente acción (para el Constructor): restaurar `previousCommitId` para la rama de archivo completo, por ejemplo `deleted ? parents[0] : null`, y calcular el lado anterior de la vista previa por separado. Añadir `commit_id: COMMIT.id` a la aserción de "shows the whole file when asked".

2. **Medio. Criterio 59 sin evidencia del presupuesto MV-D33.**
   - La prueba existente usa ≈12 KB y no mide tiempo. La medida de TASKS.md (268,85 ms) es sobre 8.027 bytes, no sobre un fixture dentro de 2 MiB. No pude reproducir la medida desde el repo.
   - Dato a considerar, sin concluir: esa prueba tarda 575 ms en jsdom con solo ≈12 KB. Es un entorno distinto al de la medida, pero no hay margen evidente frente a 500 ms a 2 MiB.
   - Siguiente acción: medir con un fixture ≈2 MiB, registrar tiempo, equipo y resultado frente a 500 ms, y reducir el umbral documentado si no cumple.

3. **Bajo. Código/Render por lado sin prueba de componente (criterio 36).**
   - Siguiente acción: añadir una prueba que alterne Código y Render en el lado Anterior y en el Guardado.

### Límites y gates pendientes

- **No verificado (criterio 59, presupuesto MV-D33):** QA no ejecutó una medida con fixture patológico de ≈2 MiB; estaba fuera de la lista de comandos entregada. Gate propuesto: `MV-14-VERIFY: medir parseo y render de SafeMarkdown (policy file) con fixture de anidamiento patológico ≤ 2 MiB; cumplir 500 ms o reducir el umbral y documentarlo`.
- **No verificado (criterio 36, Código por lado):** gate propuesto: `MV-14-VERIFY: prueba de componente que alterna Código/Render en los lados Anterior y Guardada`.
- **Regresión del hallazgo 1:** no es un gate sino un fallo de la tarea. Requiere corrección del Constructor y una nueva revisión QA; el test de `commit_id` debe quedar en la suite.
- No ejecuté la app en navegador, el build SSR ni la medida de la sección de rendimiento.
- La paridad de claves EN/ES y el `dir="auto"` se revisaron por inspección, no por un comando.
