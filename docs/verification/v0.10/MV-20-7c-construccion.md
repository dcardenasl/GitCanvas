# MV-20-7c — evidencia de construcción

Fecha: 2026-12-01. Rol: Constructor. Rama: `tarea/MV-20-7c`.

Este informe registra las comprobaciones del Constructor sobre los cambios de
MV-20-7c. No es el informe de QA ni un veredicto de aceptación independiente.

## Matriz de aceptación

| Criterio | Evidencia | Resultado |
|---|---|---|
| C1 — MV20-T1, `.md`/`.markdown` con mayúsculas mixtas en ambos lados, controles Render/Código, contenido y petición de stash exactos | Regresión `vista_previa_markdown_en_stash_por_lado` en `src/components/StashView/StashView.test.tsx`; verifica `README.MD` y `guide.MARKDOWN`, los dos lados, modo Render/Código y argumentos IPC con `stash_id`, `file_key`, `side` y `expand: false`. | Pasó en la prueba enfocada y en la suite completa. |
| C2 — MV19-D04, aviso de omisión sin región interna ni texto residual; expansión `TooLarge` | Regresión `stash_omitido_muestra_aviso_sin_render`; recorre Binary, Conflict, IntentToAdd y NoPrevious tras un archivo válido, comprueba ausencia de grupo Markdown, región anidada, encabezados y texto anterior; verifica aviso de límite y expansión `TooLarge`. | Pasó en la prueba enfocada y en la suite completa. |
| C3 — MV20-T3, sin consultas al worktree durante lectura Markdown en ambos lados | Regresión `stash_lado_seleccionado_sin_worktree_vivo`; recorre `notes.markdown` en Render/Código para Versión anterior y guardada, y mantiene las aserciones separadas `getWorktreeSnapshot` y `getWorktreeFileDiff` no llamadas. | Pasó en la prueba enfocada y en la suite completa. |

## Comandos ejecutados

- `npm test -- src/components/StashView/StashView.test.tsx` — salida: 1 archivo y 12 tests aprobados.
- `npm run typecheck` — completó con código 0 (`tsc --noEmit`).
- `npm run format:check` — completó con código 0: `All matched files use Prettier code style!`.
- `npm test && npm run lint` — completó con código 0: 109 archivos y 1.037 tests aprobados; `eslint . --max-warnings=0` sin errores.
- `python3 .dcl/dcl.py doc-check` — salida: `doc-check: todo en orden` (código 0).

## Cambios verificados

- La región de Render identifica la ruta y el lado de la versión leída.
- Los contenidos Markdown omitidos o mayores a 2 MiB no se renderizan; se muestra el aviso de límite y el código mantiene el flujo de expansión de `TooLarge`.
- Los catálogos inglés y español incluyen las etiquetas de región y límite.

