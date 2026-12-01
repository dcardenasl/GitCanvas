## Veredicto: PASS

**Tarea:** MV-20-7c
**Revisión:** 1 (primera revisión)
**Baseline revisado:** `bb18251..8caac6dc0bbc7830832df453f90edf2a7dfd387c`
**Alcance:** Criterios C1–C3 de MV20-T1, MV19-D04 y MV20-T3 sobre el diff `bb18251..8caac6d` (5 archivos, +92/−9). Incluye los casos negativos y de límite que el plan nombra para estos criterios (`TooLarge`, estados omitidos, lado no disponible). El checkout está en el SHA entregado y sin cambios locales.

### Contexto recibido

- Plan y aceptación: `docs/plan/2026-12-01-v0.10-mv-20-recuperacion-preview.md` (casos R-04 a R-06) y el paquete DCL de MV-20-7c con la matriz C1–C3.
- Diff y baseline: `bb18251..8caac6dc0bbc7830832df453f90edf2a7dfd387c`. Verificado con `git rev-parse HEAD`, igual al `commit_revisado` del paquete.
- Contexto adicional del entorno QA:
  - En esta shell, `npm` es un alias a pnpm, y el proyecto declara `packageManager: npm@10.9.8`. Por eso ejecuté el CLI de npm 10.9.8 directamente con Node 22.22.3 (`node <nvm-v22>/lib/node_modules/npm/bin/npm-cli.js <script>`). El comando y el resultado son los mismos que `npm <script>`; solo cambia el invocador.
  - `docs/verification/v0.10/MV-20-7b-qa.md` fue retirado en `bb18251`, que es la baseline. No aparece en `8caac6d` y está fuera del rango revisado.
  - No edité nada ni mutué código para medir la sensibilidad de las pruebas.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | MV20-T1: `.md` y `.markdown` sin distinguir mayúsculas ofrecen Render/Código en Versión anterior y guardada, sin perder el lado y con el contenido y la petición exactos. Regresión: `vista_previa_markdown_en_stash_por_lado`. | `npm test -- src/components/StashView/StashView.test.tsx` → 1 archivo, 12/12 tests pasados, código 0. La regresión es un `it.each` en `src/components/StashView/StashView.test.tsx` (líneas 272–365) con `README.MD` y `guide.MARKDOWN`. Comprueba el grupo Render/Código y la región en ambos lados, el contenido en modo Código, y los argumentos IPC `stash_id`, `file_key`, `side` y `expand: false` en ambos lados. Comprueba que `getWorktreeSnapshot` y `getWorktreeFileDiff` no se llaman. | PASS | no |
| C2 | MV19-D04: en estado omitido no hay `role="region"` interno ni texto residual, y `TooLarge` conserva expansión. Regresión: `stash_omitido_muestra_aviso_sin_render`. | Misma suite, 12/12 pasados, código 0. La prueba (líneas 437–522) recorre `Binary`, `Conflict`, `IntentToAdd` y `NoPrevious` tras un archivo válido `guide.md`. Comprueba que no hay grupo Markdown, que no hay región anidada dentro de la sección `README.md`, que no hay encabezado de README y que no aparece el texto residual `# residual content`. El caso `TooLarge` (líneas 524–581) comprueba el aviso de límite, la expansión con «Ver archivo completo» y `expand: true` en la última petición. | PASS | no |
| C3 | MV20-T3: el recorrido Markdown de ambos lados no llama a `getWorktreeSnapshot` ni `getWorktreeFileDiff`. Regresión: `stash_lado_seleccionado_sin_worktree_vivo`. | Misma suite, 12/12 pasados, código 0. La prueba (líneas 367–436) recorre `notes.markdown` en Versión anterior y guardada, alterna Código y Render, y termina con `not.toHaveBeenCalled()` separado para `getWorktreeSnapshot` y `getWorktreeFileDiff`. `beforeEach` ejecuta `vi.clearAllMocks()` (línea 54), así que la aserción es propia de cada prueba. | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test && cargo test --workspace` (perfil completo de integración, adjunto por el runner; no re-ejecutado por QA) | 0 | Adjunto por el runner. El extracto muestra la compilación de `gitcanvas-core` y el listado de binarios de prueba. El extracto no incluye las líneas `test result`, así que QA no puede confirmar los conteos. |
| `npm test -- src/components/StashView/StashView.test.tsx` | 0 | 1 archivo y 12/12 tests pasados. |
| `npm run lint` (`eslint . --max-warnings=0`) | 0 | Sin errores ni advertencias. |
| `npm run typecheck` (`tsc --noEmit`) | 0 | Sin errores. |
| `npm run format:check` (`prettier --check .`) | 0 | `All matched files use Prettier code style!` |
| `python3 .dcl/dcl.py doc-check` | 0 | `doc-check: todo en orden` |
| `npm test` (parte de `npm test && npm run lint`) | — | No re-ejecutado por QA. Cubierto por el perfil completo adjunto por el runner. |

### Hallazgos

- **Severidad: media. No bloqueante (fuera de la aceptación literal).** El caso negativo de R-04, «un no Markdown no ofrece control», no tiene cobertura.
  - Evidencia: las aserciones de ausencia del grupo «Formato de vista previa Markdown» están en los casos omitido (`src/components/StashView/StashView.test.tsx`, líneas 511 y 575), no Markdown (línea 615, `previous: null`) y de lado no disponible. Ninguna prueba recorre un `.txt` en Versión anterior o guardada, ni comprueba que el grupo no aparezca.
  - Impacto: una regresión que muestre Render/Código en archivos no Markdown no se detectaría. C1 no se ve afectado porque su texto no incluye este caso.
  - Siguiente acción: el Constructor añade una aserción de ausencia del grupo para `notes.txt` en ambos lados, dentro de la regresión existente. No bloquea el cierre de C1–C3.
- **Severidad: baja. Observación, no bloqueante.** En el `it.each` de C1, la etiqueta de región esperada es «Vista previa de notes.txt (…)» para `README.MD` y `guide.MARKDOWN` (líneas 314–317 y 343–346). La etiqueta toma `version.path` del fixture (`notes.txt`, línea 74), no `file.path`. La aserción pasa, pero no comprueba que la etiqueta identifique el archivo leído. Siguiente acción: alinear el fixture de versión con el path del archivo.

## Límites y gates pendientes

- Caso negativo de R-04 (no Markdown sin controles) no verificado. Gate propuesto: `V10-VERIFY-MV-20-7c-negativo-no-markdown`: comprobar en Versión anterior y guardada de un `.txt` que no aparece el grupo de formato Markdown.
- Sensibilidad de las pruebas C2 y C3 no medida. No hay mutación temporal que demuestre que las aserciones fallan ante una regresión. Gate propuesto: `V10-VERIFY-MV-20-7c-sensibilidad`: inyectar una llamada a `getWorktreeSnapshot` en el recorrido Markdown y confirmar que C3 falla.
- El perfil completo `npm test && cargo test --workspace` no fue re-ejecutado por QA. Su código 0 se toma del runner; el extracto no permite verificar los conteos de `test result`.
- Este informe no es independiente del Constructor. La evidencia de `docs/verification/v0.10/MV-20-7c-construccion.md` no se usó como fuente de verdad: todos los resultados provienen de comandos ejecutados en esta revisión.

C1: PASS
C2: PASS
C3: PASS
