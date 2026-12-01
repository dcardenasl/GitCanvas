## Veredicto: PARTIAL

**Tarea:** MV-20-6
**Revisión:** 3
**Baseline revisado:** `79eb8a26e3b60a8ff208e5773c854a733155cb08..a6592ab85c353ebb6c9ab271365f4f57a5a71569`
**Alcance:** Criterios C1–C3 de la aceptación de MV-20-6 y los comandos de aceptación. Revisión correctiva de la ronda 2 (`revision_previa`): se contrastó su lista consolidada de hallazgos contra el diff `760f6e5..a6592ab`. No se hicieron búsquedas documentales ni exploratorias.

### Contexto recibido

- Plan y aceptación: aceptación MV-20-6 (tres criterios) y matriz C1–C3 del runner, con las tres pruebas nuevas nombradas en el paquete.
- Diff y baseline: diff `79eb8a2..a6592ab`. Checkout verificado: `HEAD` = `a6592ab85c353ebb6c9ab271365f4f57a5a71569` = `commit_revisado`. Árbol de trabajo limpio.
- Diff correctivo respecto a la ronda 2 (`760f6e5..a6592ab`): solo cambian `FileDiffView.test.tsx` (prueba `cambiar_de_lado_valido_a_omitido_no_deja_texto_residual`) y el informe r2. `FileDiffView.tsx` y `WholeFilePreview.tsx` no cambiaron, así que los PASS de C1 y C3 no se reabren por el diff; sus pruebas se volvieron a ejecutar en esta revisión.
- Contexto adicional del entorno QA: en esta shell `npm` es un alias a pnpm, y pnpm rechaza el proyecto porque declara `packageManager: npm@10.9.8`. Para ejecutar las pruebas usé el binario de npm 10.9.8 del gestor nvm, por ruta absoluta. No modifiqué el repo ni la configuración del entorno.
- Perfil de integración adjuntado en `salidas` (`npm test && cargo test --workspace`, código 0): no lo re-ejecuté, como indica el procedimiento. Su código de salida es el reportado por el runner; no verifiqué su contenido.

### Seguimiento de hallazgos de la ronda 2

| Hallazgo r2 | Estado en r3 |
|---|---|
| C2 (media): falta omitido → otro archivo | Cerrado. La prueba ahora pasa de `README.md` en estado `Conflict` a `other.md` y comprueba que el aviso ya no aparece y que se muestra «contenido de otro». |
| C2 (media): la negativa «sin contenido guardado» podía pasar en vacío | Cerrado. Hay una aserción positiva previa (`findByText(/contenido guardado/)`) antes de cambiar de lado. |
| Informativa: caso `binary.md` retirado de `does not offer preview for %s` | Sin cambios. Cubierto por C1. |
| Informativa: alias npm → pnpm | Sin cambios. Mismo tratamiento que en r2. |

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | `Binary`, `Conflict`, `IntentToAdd` y `NoPrevious` muestran aviso propio en Render, Código y Archivo completo, con Render deshabilitado y sin región ni líneas. Prueba nueva: `omision_tipada_en_render_y_codigo_por_estado`. Pruebas: `npm test -- src/components/FileDiffView/FileDiffView.test.tsx` | `npm test -- src/components/FileDiffView/FileDiffView.test.tsx` → código 0, 1 archivo, 35/35; `omision_tipada_en_render_y_codigo_por_estado` ✓ (148 ms). Lectura del test: recorre los cuatro estados; en Render inicial, Código y Archivo completo comprueba el texto del aviso, que no existe `role=region` «Vista previa de», que no hay `.diff-line` y que el botón Render está `disabled=true` (esta última aserción solo en el render inicial). Esta revisión no reabre el PASS de la ronda 2 porque el diff no toca su ruta ni su conducta (`archivo: docs/verification/v0.10/MV-20-6-qa-r2.md`, criterio C1). | PASS | no |
| C2 | cambiar entre lado válido y omitido y entre archivos no deja texto residual y el lado válido vuelve a Render. Prueba nueva: `cambiar_de_lado_valido_a_omitido_no_deja_texto_residual`. Pruebas: `npm test -- src/components/FileDiffView/FileDiffView.test.tsx` | `npm test -- src/components/FileDiffView/FileDiffView.test.tsx` → código 0; `cambiar_de_lado_valido_a_omitido_no_deja_texto_residual` ✓ (66 ms). Cubiertas las transiciones: válido → omitido (aviso de Conflict visible y «contenido guardado» ausente, tras comprobar que estaba presente); omitido → válido (región Render de vuelta y texto guardado visible); omitido → otro archivo (aviso ausente y «contenido de otro» visible). **No cubierta:** lado válido → otro archivo. Ese recorrido no se ejecuta en la prueba, y tras renderizar `other.md` no se afirma la ausencia de «contenido guardado». | PARTIAL | no |
| C3 | `TooLarge` conserva aviso y expansión; más de 2 MiB queda en Código con Render deshabilitado, sin regresiones en commit e historial. Prueba nueva: `too_large_conserva_expansion_y_bloquea_render`. Pruebas: `npm test -- src/components/FileDiffView/FileDiffView.test.tsx`, `npm test && npm run lint`, `npm run typecheck`, `npm run format:check`, `python3 .dcl/dcl.py doc-check` | Suite objetivo → código 0; `too_large_conserva_expansion_y_bloquea_render` ✓ (77 ms). Caso 5 MiB: aviso «El archivo supera el límite de renderizado…», Render `disabled=true`, botón «Ver archivo completo» presente; tras expandir aparece «expanded source» y Render sigue deshabilitado. Caso TooLarge por líneas (42 bytes): tras expandir, Render habilitado y región mostrada. «Sin regresiones en commit e historial»: `npm test` → código 0, 109/109 archivos y 1033/1033 tests. `npm run lint`, `npm run typecheck`, `npm run format:check` y `python3 .dcl/dcl.py doc-check` → código 0 (ver Suites). No se comprobó `aria-pressed` del botón Código en el caso >2 MiB; el «queda en Código» se infiere de que se muestra la fuente expandida. | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test -- src/components/FileDiffView/FileDiffView.test.tsx` (npm 10.9.8) | 0 | 1 archivo, 35/35 tests pasan; las 3 pruebas nuevas aparecen como ✓ en la salida verbose |
| `npm test` (npm 10.9.8) | 0 | Test Files 109 passed (109); Tests 1033 passed (1033) |
| `npm run lint` (npm 10.9.8) | 0 | `eslint . --max-warnings=0` sin errores ni avisos |
| `npm run typecheck` (npm 10.9.8) | 0 | `tsc --noEmit` sin errores |
| `npm run format:check` (npm 10.9.8) | 0 | «All matched files use Prettier code style!» |
| `python3 .dcl/dcl.py doc-check` | 0 | `doc-check: todo en orden` |
| `npm test && cargo test --workspace` (perfil del runner, adjunto en `salidas`) | 0 (reportado por el runner) | No re-ejecutado por QA; no verificado por QA |

Nota: `npm test && npm run lint` se ejecutó como dos comandos separados (`npm test` y `npm run lint`), ambos con código 0.

### Hallazgos

- **Media, no bloqueante (C2): recorrido «lado válido → otro archivo» sin cobertura.**
  - Evidencia: en `FileDiffView.test.tsx`, la prueba `cambiar_de_lado_valido_a_omitido_no_deja_texto_residual` cambia de archivo solo desde el estado omitido. La transición desde el lado válido no aparece, y tras renderizar `other.md` no se afirma que «contenido guardado» desaparezca.
  - Impacto: el criterio habla de cambiar «entre archivos» sin restringir el lado. El caso omitido → otro archivo está cubierto; el caso válido → otro archivo no tiene evidencia directa.
  - Siguiente acción (Constructor): añadir un paso válido → `other.md` con la aserción de ausencia de «contenido guardado» tras renderizar `other.md`; volver a ejecutar `npm test -- src/components/FileDiffView/FileDiffView.test.tsx` y `npm test`.
- **Informativa, no reabre C1: el aserto `disabled` de Render solo se comprueba en el render inicial.** En Código y Archivo completo, el botón Render sigue `disabled={previewBlocked}` según el código de `FileDiffView.tsx`, pero la prueba no lo afirma en esos modos. Como el diff no cambió esa ruta, se mantiene el PASS de la ronda 2 por la regla de revisión. Puede añadirse como endurecimiento junto al gate de C2.
- **Informativa, entorno: alias de `npm` a pnpm en esta shell.** No afecta al código. Las ejecuciones se hicieron con npm 10.9.8 del gestor nvm.

## Límites y gates pendientes

- **C2 (PARTIAL, no bloqueante):** falta evidencia de lado válido → otro archivo y de la ausencia de «contenido guardado» tras renderizar `other.md`. Gate propuesto: `V10-VERIFY-C2` (MV-20-6): ampliar `cambiar_de_lado_valido_a_omitido_no_deja_texto_residual` con el recorrido válido → otro archivo y la aserción negativa de «contenido guardado»; ejecutar `npm test -- src/components/FileDiffView/FileDiffView.test.tsx`.
- **C1 (observación, no reabre el PASS):** la aserción `disabled` de Render no se repite en Código ni en Archivo completo. Gate opcional propuesto: `V10-VERIFY-C1` (MV-20-6): afirmar `disabled=true` de Render en cada modo de la prueba `omision_tipada_en_render_y_codigo_por_estado`.
- **C3 (límite de evidencia):** no se comprobó `aria-pressed` del botón Código en el caso >2 MiB.
- **Prueba de mutación de C2:** no ejecutada. No se puede confirmar que la negativa de texto residual falle cuando el texto válido se muestra mal.
- **Perfil de integración adjuntado (`npm test && cargo test --workspace`):** no re-ejecutado ni inspeccionado en contenido; su código 0 es el reportado por el runner.
- **Búsqueda documental en plan/ADR/TASKS:** no realizada; no hay hallazgos documentales en esta revisión.
- Ningún cambio de archivo, commit ni edición de `TASKS.md` por parte de QA.

C1: PASS
C2: PARTIAL
C3: PASS
