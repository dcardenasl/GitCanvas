## Veredicto: PARTIAL

**Tarea:** MV-20-6
**Revisión:** 2
**Baseline revisado:** `79eb8a26e3b60a8ff208e5773c854a733155cb08..760f6e5dd588e8b7b1d30319d831d8e1429f959c`
**Alcance:** Criterios C1–C3 de la aceptación de MV-20-6 y los comandos de aceptación. Verificación de la matriz generada por el runner; no se amplió a búsquedas documentales generales.

### Contexto recibido

- Plan y aceptación: aceptación MV-20-6 (tres criterios) y matriz C1–C3 del runner, con las tres pruebas nuevas nombradas en el paquete.
- Diff y baseline: diff `79eb8a2..760f6e5`, 6 archivos (FileDiffView.tsx, WholeFilePreview.tsx, FileDiffView.test.tsx, files.json es/en, MV-20-6-qa.md). Checkout verificado: `HEAD` = `760f6e5dd588e8b7b1d30319d831d8e1429f959c` = `commit_revisado`. Árbol de trabajo limpio.
- Contexto adicional del entorno QA: en esta shell `npm` es un alias a pnpm, y pnpm rechaza el proyecto porque declara `packageManager: npm@10.9.8`. Para ejecutar las pruebas usé el binario real de npm 10.9.8 por ruta absoluta (`/Users/davidcardenas/.nvm/versions/node/v22.22.3/bin/npm`). No modifiqué el repo ni la configuración del entorno. Los comandos de la tabla de Suites se ejecutaron con ese binario.
- Perfil de integración adjuntado en `salidas` (`npm test && cargo test --workspace`, código 0): no lo re-ejecuté, como indica el procedimiento. Su código de salida es el reportado por el runner; no verifiqué su contenido.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | `Binary`, `Conflict`, `IntentToAdd` y `NoPrevious` muestran aviso propio en Render, Código y Archivo completo, con Render deshabilitado y sin región ni líneas. Prueba nueva: `omision_tipada_en_render_y_codigo_por_estado`. Pruebas: `npm test -- src/components/FileDiffView/FileDiffView.test.tsx` | `npm test -- src/components/FileDiffView/FileDiffView.test.tsx` → código 0, 1 archivo, 35/35. Con `--reporter=verbose`, `omision_tipada_en_render_y_codigo_por_estado` aparece como ✓ (148 ms). Lectura del test: recorre los cuatro estados; en Render inicial, Código y Archivo completo comprueba el texto del aviso, que no existe `role=region` "Vista previa de", que no hay `.diff-line` y que el botón Render está `disabled=true`. | PASS | no |
| C2 | cambiar entre lado válido y omitido y entre archivos no deja texto residual y el lado válido vuelve a Render. Prueba nueva: `cambiar_de_lado_valido_a_omitido_no_deja_texto_residual`. Pruebas: `npm test -- src/components/FileDiffView/FileDiffView.test.tsx` | Suite objetivo → código 0; `cambiar_de_lado_valido_a_omitido_no_deja_texto_residual` ✓ (51 ms). El test recorre: lado válido → "Anterior" (aviso de Conflict visible) → sin "contenido guardado" → "Guardada" (región Render vuelve) → rerender a `other.md` (región de other.md, sin aviso de Conflict). **Huecos:** (a) no hay transición omitido → otro archivo; el cambio de archivo se hace solo desde el estado válido. (b) la comprobación negativa `queryByText("contenido guardado")` es null, pero el test nunca comprueba que ese texto aparezca antes de cambiar de lado; con esa precondición ausente, la negativa puede pasar en vacío. No hice una prueba de mutación para confirmar (b). | PARTIAL | no |
| C3 | `TooLarge` conserva aviso y expansión; más de 2 MiB queda en Código con Render deshabilitado, sin regresiones en commit e historial. Prueba nueva: `too_large_conserva_expansion_y_bloquea_render`. Pruebas: `npm test -- src/components/FileDiffView/FileDiffView.test.tsx`, `npm test && npm run lint`, `npm run typecheck`, `npm run format:check`, `python3 .dcl/dcl.py doc-check` | Suite objetivo → código 0; `too_large_conserva_expansion_y_bloquea_render` ✓ (79 ms). Caso 1 (5 MiB = 5242880 bytes > 2 MiB): aviso "El archivo supera el límite de renderizado…", Render `disabled=true`, botón "Ver archivo completo" presente; tras expandir aparece "expanded source" y Render sigue deshabilitado. Caso 2 (TooLarge por líneas, 42 bytes): tras expandir Render queda habilitado y la región se muestra. "Sin regresiones en commit e historial": `npm test` → código 0, 109 archivos y 1033/1033 tests, que incluyen esas suites. No comprobé `aria-pressed` del botón Código en el caso >2 MiB. | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test -- src/components/FileDiffView/FileDiffView.test.tsx` (npm 10.9.8 por ruta absoluta) | 0 | 1 archivo, 35/35 tests pasan; las 3 pruebas nuevas aparecen como ✓ en la salida verbose |
| `npm test` (npm 10.9.8 por ruta absoluta) | 0 | Test Files 109 passed (109); Tests 1033 passed (1033) |
| `npm run lint` | 0 | `eslint . --max-warnings=0` sin errores ni avisos |
| `npm run typecheck` | 0 | `tsc --noEmit` sin errores |
| `npm run format:check` | 0 | "All matched files use Prettier code style!" |
| `python3 .dcl/dcl.py doc-check` | 0 | `doc-check: todo en orden` |
| `npm test && cargo test --workspace` (perfil del runner, adjunto en `salidas`) | 0 (reportado por el runner) | No re-ejecutado por QA; no verificado por QA |

Nota: `npm test && npm run lint` se ejecutó como dos comandos separados (`npm test` y `npm run lint`), ambos con código 0.

### Hallazgos

- **Media, no bloqueante (C2): cobertura incompleta de cambio de archivo y de la negativa "sin texto residual".**
  - Evidencia: en `FileDiffView.test.tsx`, la prueba `cambiar_de_lado_valido_a_omitido_no_deja_texto_residual` cambia de archivo solo desde el estado válido, y no afirma la presencia previa de "contenido guardado".
  - Impacto: no hay evidencia de que, desde un lado omitido, al cambiar de archivo no quede texto del aviso anterior. La negativa puede pasar sin haber observado el texto que debía desaparecer.
  - Siguiente acción (Constructor): añadir una aserción positiva previa de "contenido guardado" y un caso omitido → otro archivo; volver a ejecutar la suite objetivo y `npm test`.
- **Informativa: el caso `binary.md` se eliminó de `does not offer preview for %s`.** Es coherente con la aceptación (1), que exige aviso propio y Render deshabilitado para `Binary`, y queda cubierto por C1. No requiere acción.
- **Informativa, entorno: alias de `npm` a pnpm en esta shell.** No afecta al código. Las ejecuciones se hicieron con npm 10.9.8 por ruta absoluta.

## Límites y gates pendientes

- **C2 (PARTIAL):** falta evidencia de omitido → otro archivo y de la precondición positiva. Gate propuesto: `V10-VERIFY-C2` (MV-20-6): añadir el caso omitido → otro archivo sin texto residual y la aserción positiva previa, y ejecutar `npm test -- src/components/FileDiffView/FileDiffView.test.tsx`.
- **Prueba de mutación de C2:** no ejecutada. No pude confirmar si la negativa de texto residual falla cuando el texto válido se muestra mal.
- **Perfil de integración adjuntado (`npm test && cargo test --workspace`):** no re-ejecutado ni inspeccionado en contenido; su código 0 es el reportado por el runner. El comando del paquete `comandos` es una cadena distinta; no la repetí.
- **`aria-pressed` del botón Código en el caso >2 MiB (C3):** no comprobado por la prueba.
- **Búsqueda documental en plan/ADR/TASKS:** no realizada; no hay hallazgos documentales en esta revisión.
- Ningún cambio de archivo, commit ni edición de `TASKS.md` por parte de QA.

C1: PASS
C2: PARTIAL
C3: PASS
