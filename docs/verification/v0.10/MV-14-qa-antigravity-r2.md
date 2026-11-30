## Veredicto: PARTIAL

**Tarea:** MV-14
**Revisión:** 2
**Baseline revisado:** `f95614a5876e28f88099c11bc819b5e62911aff2..e272696`
**Alcance:** Vista previa Markdown en commit e historial por archivo (`FileDiffView`, `SafeMarkdown`, i18n EN/ES) frente a los criterios de aceptación 34–38, 48, 59, el presupuesto MV-D33 y la preservación del modo «Archivo completo» en archivos modificados.

### Contexto recibido

- Plan y aceptación: resumen del paquete DCL para `MV-14` (`docs/plan/2026-11-29-v0.10-implementacion.md`; criterios 34–38, 48, 59, presupuesto MV-D33 y control de regresión en archivo completo sobre `commit.id`).
- Diff y baseline: `tarea/MV-14` en `e272696` sobre `f95614a` (`MV-12` integrado); incluye el informe previo `docs/verification/tasks/MV-14-qa.md` (ronda 1, `FAIL`, commit `d9676da`) y los cambios en `TASKS.md`, `FileDiffView.css`, `FileDiffView.tsx`, `FileDiffView.test.tsx`, `Markdown/index.tsx`, `Markdown/Markdown.test.tsx` y `src/i18n/locales/{en,es}/{files,releases}.json`.
- Contexto adicional del entorno QA: ejecución en modo de solo lectura y sin permiso de ejecución de comandos en QA headless. El paquete entrega `"salidas": "No se adjuntan salidas de comandos..."`, por lo que ninguna suite ni verificación documental pudo ejecutarse ni contrastarse con salidas adjuntas en esta ronda.

### Criterios de aceptación

| Criterio | Evidencia directa | Resultado |
|---|---|---|
| 34: vista previa ofrecida para `README.MD` y `notas.Markdown` | Inspección del diff en `src/components/FileDiffView/FileDiffView.tsx` (`isMarkdownPath(path) && file.omitted !== "Binary"`) y test parametrizado `it.each(["README.MD", "notas.Markdown"])("offers preview for %s", ...)` en `src/components/FileDiffView/FileDiffView.test.tsx`. Sin ejecución de suite en esta ronda. | NO VERIFICADO |
| 35: no ofrecida para `readme.mdx`, `md.txt` o binario | Inspección de `FileDiffView.tsx` y test parametrizado `it.each(["readme.mdx", "md.txt", "binary.md"])("does not offer preview for %s", ...)` en `FileDiffView.test.tsx`. Sin ejecución de suite en esta ronda. | NO VERIFICADO |
| 36: commit modificado expone `Anterior`/`Guardada` y `Código`/`Render` independientemente en cada lado; prueba alternando ambos lados | Inspección de `FileDiffView.tsx` (controles segmentados de lado y formato; `WholeFilePreview` cuando `previewCode === true` y `SafeMarkdown` cuando `previewCode === false`) y test `"previews Markdown by side using the first parent and renamed path"` en `FileDiffView.test.tsx`, que ahora alterna `Guardada` → `Anterior` → `Código` → `Guardada` → `Anterior` → `Render` → `Guardada`. Sin ejecución de suite en esta ronda; además, en modo `Código` la prueba verifica `aria-pressed="true"` y las llamadas a `getFileContent`, pero no aserta el contenido renderizado por `WholeFilePreview` en cada lado. | NO VERIFICADO |
| 37: archivos añadidos/borrados muestran solo su lado existente | Inspección de `FileDiffView.tsx` (`hasPrevious` requiere `file.change !== "Added"`; `hasSaved` requiere `file.change !== "Deleted"`; `activePreviewSide = hasSaved ? previewSide : "previous"`) y tests `"offers only the saved side for added Markdown files"` y `"offers only the previous side for deleted Markdown files"` en `FileDiffView.test.tsx`. Sin ejecución de suite en esta ronda. | NO VERIFICADO |
| 38: lado anterior en renombrado lee el primer padre en `previous_path` | Inspección de `FileDiffView.tsx` (`previewPreviousCommitId = props.commit.parents[0] ?? null`, `previewPath = activePreviewSide === "previous" ? (previousPath ?? path) : path`) y aserción `toMatchObject({ commit_id: mergeCommit.parents[0], path: "README.md" })` en `FileDiffView.test.tsx`. Sin ejecución de suite en esta ronda. | NO VERIFICADO |
| 48: fuente >2 MiB muestra aviso; expandido a 5 MiB permanece solo en `Código` con aviso | Inspección de `FileDiffView.tsx` (`disabled` en botón `Render` cuando `BigInt(markdownPreview.data.bytes) > 2n * 1024n * 1024n`, aviso `diff.previewLimit` cuando `omitted === "TooLarge"`) y test `"keeps expanded Markdown over two MiB in source mode"` en `FileDiffView.test.tsx`. Nota por inspección: el aviso en el JSX depende de `omitted === "TooLarge"`, mientras que tras expandir en el mock de test `omitted` deja de ser `"TooLarge"` salvo que persista o se condicione también por tamaño (`bytes > 2 MiB`); sin salida de ejecución de `npm test` en esta ronda no se puede confirmar su resultado en runtime. | NO VERIFICADO |
| 59 / MV-D33: fixture de anidamiento patológico dentro de 2 MiB; build de producción en máquina de referencia mide parse+render <=500 ms o reduce el umbral documentado conservando `Código` | Inspección de `src/components/Markdown/index.tsx` (`MAX_MARKDOWN_NESTING = 64`, `boundedNestingPlugin`) y `Markdown.test.tsx` (`"> ".repeat(4_000)` ≈ 8 KB, sin aserción de tiempo ni fixture cercano al límite de 2 MiB). El propio `TASKS.md` en el diff declara: «La medición patológica reproducible bajo 2 MiB que solicita MV-D33 sigue pendiente; la medición previa de 8.027 bytes no se puede reproducir desde el repo ni demuestra ese caso». | NO VERIFICADO |
| Control de regresión: archivo modificado en modo «Archivo completo» solicita `commit.id`, no el padre, con aserción en test | Inspección de `FileDiffView.tsx:221` (`const previousCommitId = deleted ? (props.commit?.parents[0] ?? null) : null;` separado de `previewPreviousCommitId`) y `FileDiffView.test.tsx:363-367` (`commit_id: COMMIT.id` añadido a la aserción de `"shows the whole file when asked, not only the change"`). Corrige en código el hallazgo bloqueante 1 de la ronda 1; pendiente de confirmar mediante ejecución de `npm test`. | NO VERIFICADO |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `command npm run typecheck` | N/A | No ejecutado (restricción del entorno QA headless sin permiso de ejecución y paquete entregado sin salidas adjuntas). |
| `command npm run lint` | N/A | No ejecutado (restricción del entorno QA headless sin permiso de ejecución y paquete entregado sin salidas adjuntas). |
| `command npm run format:check` | N/A | No ejecutado (restricción del entorno QA headless sin permiso de ejecución y paquete entregado sin salidas adjuntas). |
| `command npm test` | N/A | No ejecutado (restricción del entorno QA headless sin permiso de ejecución y paquete entregado sin salidas adjuntas). |
| `command npm run build` | N/A | No ejecutado (restricción del entorno QA headless sin permiso de ejecución y paquete entregado sin salidas adjuntas). |
| `python3 .dcl/dcl.py doc-check` | N/A | No ejecutado (restricción del entorno QA headless sin permiso de ejecución y paquete entregado sin salidas adjuntas). |

### Hallazgos

- **Medio (criterio 59 / MV-D33 sin evidencia reproducible bajo 2 MiB).**
  - Evidencia: en `src/components/Markdown/Markdown.test.tsx:38-49`, la prueba `"bounds pathological blockquote nesting and preserves its deepest text"` solo construye `"> ".repeat(4_000) + "nested text"` (~8 KB) y verifica la estructura DOM (`blockquote < 64` y texto preservado), sin medir tiempo ni ejercitar un tamaño cercano al umbral de 2 MiB. En `TASKS.md:34`, el propio paquete reconoce que «La medición patológica reproducible bajo 2 MiB que solicita MV-D33 sigue pendiente; la medición previa de 8.027 bytes no se puede reproducir desde el repo ni demuestra ese caso».
  - Impacto: no está demostrado que el límite de renderizado de 2 MiB cumpla el presupuesto de `<= 500 ms` (parseo + render en build de producción sobre la máquina de referencia) ante entradas patológicas dentro del umbral permitido, ni se ha reducido el umbral documentado en caso de superar los 500 ms.
  - Siguiente acción: incorporar un script o benchmark reproducible en el repositorio con un fixture de anidamiento patológico dentro de 2 MiB (cercano al umbral), medir parseo + render en build de producción y, si supera 500 ms, reducir el umbral de renderizado documentado y en `FileDiffView.tsx` manteniendo el modo `Código`.

- **Bajo (criterio 48: visibilidad del aviso tras expandir un archivo > 2 MiB en modo `Código`).**
  - Evidencia: en `src/components/FileDiffView/FileDiffView.tsx:591-593`, el aviso `t("diff.previewLimit")` se renderiza únicamente cuando `markdownPreview.data?.omitted === "TooLarge"`. Sin embargo, cuando el usuario pulsa «Ver archivo completo» (`expand: true`), el backend (y el mock en `FileDiffView.test.tsx:526-530`) devuelve el contenido expandido con `bytes: "5242880"` y `omitted: null` (por defecto en `content(...)`). Al dejar de ser `omitted === "TooLarge"`, el `<p className="diff-viewer__notice">{t("diff.previewLimit")}</p>` deja de mostrarse tras la expansión, aunque `Render` siga deshabilitado por `BigInt(markdownPreview.data.bytes) > 2n * 1024n * 1024n`.
  - Impacto: el criterio 48 exige que el archivo expandido de 5 MiB permanezca solo en `Código` **con aviso** («expanded 5 MiB remains Code-only with notice»). Si el aviso depende solo de `omitted === "TooLarge"` y no de `BigInt(bytes) > 2 MiB`, el aviso desaparece al expandir el archivo.
  - Siguiente acción: mostrar `diff.previewLimit` también cuando `BigInt(markdownPreview.data.bytes) > 2n * 1024n * 1024n` (no solo cuando `omitted === "TooLarge"`), y añadir en `FileDiffView.test.tsx` una aserción de que el aviso `diff.previewLimit` sigue presente después de hacer clic en «Ver archivo completo» y cargar los 5 MiB.

- **Bajo (archivo de informe QA de ronda 1 incluido en el árbol versionado del diff).**
  - Evidencia: el diff incluye `docs/verification/tasks/MV-14-qa.md` como archivo nuevo junto con los cambios del entregable y las notas de hallazgo en `TASKS.md`.
  - Impacto: puede afectar la limpieza del commit de tarea o la validación documental (`doc-check`) según las reglas del repositorio para artefactos de verificación intermedia.
  - Siguiente acción: verificar con `python3 .dcl/dcl.py doc-check` si `docs/verification/tasks/MV-14-qa.md` debe conservarse en la rama o retirarse antes del cierre de la tarea.

## Límites y gates pendientes

- **Sin ejecución de comandos ni salidas adjuntas en el paquete:** por regla del procedimiento de QA en Antigravity headless, no se ejecutaron comandos (`typecheck`, `lint`, `format:check`, `test`, `build`, `doc-check`), y el campo `salidas` del paquete no incluyó logs verificados. Todo criterio cuya verificación depende de la ejecución de las suites queda como `NO VERIFICADO` y el veredicto global se fija en `PARTIAL`.
- **Gate propuesto (suites y regresión de archivo completo / criterio 48):** `V010-VERIFY: ejecutar typecheck, lint, format:check, test, build y doc-check para MV-14, confirmando en runtime la aserción de commit.id en Archivo completo, la alternancia Código/Render en ambos lados (criterio 36) y la persistencia del aviso de límite >2 MiB tras expandir a 5 MiB (criterio 48)`.
- **Gate propuesto (criterio 59 / MV-D33):** `V010-VERIFY: ejecutar medición reproducible en build de producción de SafeMarkdown (policy="file") con fixture patológico dentro de 2 MiB; verificar parse+render <= 500 ms en máquina de referencia o reducir el umbral de renderizado documentado conservando vista en Código`.
