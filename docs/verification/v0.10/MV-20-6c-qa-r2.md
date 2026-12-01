## Veredicto: PASS

**Tarea:** MV-20-6c
**Revisión:** r2 (`docs/verification/v0.10/MV-20-6c-qa-r2.md`)
**Baseline revisado:** `6fb87399bf8a4fd2b05c290b987d29a19ecde80d..1abec6072232dd46c628803957e55baada6c9592`
**Alcance:** Criterios C1–C3 del plan MV-20-6c (avisos tipados de omisión en Render/Código/Archivo completo, cambio entre lado válido/omitido y entre archivos, y TooLarge/>2 MiB), más las suites de aceptación aplicables.

### Contexto recibido

- Plan y aceptación: MV-20-6c, criterios (1)–(3) y pruebas nuevas `omision_tipada_en_render_y_codigo_por_estado`, `cambiar_de_lado_valido_a_omitido_no_deja_texto_residual`, `too_large_conserva_expansion_y_bloquea_render`.
- Diff y baseline: SHA revisado `1abec6072232dd46c628803957e55baada6c9592` (coincide con HEAD; árbol limpio, 0 cambios sin confirmar). Baseline `6fb87399bf8a4fd2b05c290b987d29a19ecde80d`.
- Contexto adicional del entorno QA: en esta shell `npm` está aliasado a `pnpm`, y el script de proyecto rechaza la invocación («configured to use npm»). Ejecuté el binario real `/Users/davidcardenas/.nvm/versions/node/v22.22.3/bin/npm` (10.9.8, igual que `packageManager`). No modifiqué el proyecto. Los logs están en el directorio scratchpad de la sesión.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | `Binary`, `Conflict`, `IntentToAdd` y `NoPrevious` muestran aviso propio en Render, Código y Archivo completo, con Render deshabilitado y sin región ni líneas (`omision_tipada_en_render_y_codigo_por_estado`) | `npm test -- src/components/FileDiffView/FileDiffView.test.tsx` → exit 0, 35/35. Verbose: `✓ … omision_tipada_en_render_y_codigo_por_estado 152ms`. El test recorre los 4 estados y comprueba texto de aviso en Render, Código y Archivo completo, `Render` con `disabled=true`, sin `region` «Vista previa de» y sin `.diff-line`. Lógica: `previewBlocked` en `FileDiffView.tsx` (~l. 279–284) y ramas de `WholeFilePreview.tsx` (~l. 33–40). | PASS | no |
| C2 | Cambiar entre lado válido y omitido, y entre archivos, no deja texto residual; el lado válido vuelve a Render (`cambiar_de_lado_valido_a_omitido_no_deja_texto_residual`) | Mismo comando, exit 0. Verbose: `✓ … cambiar_de_lado_valido_a_omitido_no_deja_texto_residual 86ms`. El test cambia README↔other.md, comprueba ausencia de «contenido guardado» tras cambiar de archivo y de lado, y que la región de Render vuelve con el lado válido. | PASS | no |
| C3 | `TooLarge` conserva aviso y expansión; más de 2 MiB queda en Código con Render deshabilitado; sin regresiones en commit e historial (`too_large_conserva_expansion_y_bloquea_render`) | `npm test -- …FileDiffView.test.tsx` exit 0, 35/35; verbose: `✓ … too_large_conserva_expansion_y_bloquea_render 87ms`, y `✓ opens the file's history…`, `✓ shows the version before the deletion…` en el mismo archivo. El test usa 5 MiB: aviso `diff.previewLimit` visible, `Render` deshabilitado, botón «Ver archivo completo» y, tras expandir, «expanded source» con `Render` aún deshabilitado; para 42 bytes/9000 líneas, `Render` queda habilitado tras expandir. Que el estado sea Código se infiere del botón «Ver archivo completo», que solo renderiza `WholeFilePreview` en la rama `showPreviewCode` (`FileDiffView.tsx` ~l. 640–660; `WholeFilePreview.tsx` `loadWhole`). Regresiones: suite de commit/historial del mismo archivo en verde; `npm test` del perfil completo del runner, exit 0 (ver Suites). | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test && npm run lint && npm test -- src/components/FileDiffView/FileDiffView.test.tsx && npm run typecheck && npm run format:check && npm test && cargo test --workspace && python3 .dcl/dcl.py doc-check && git diff --check` | n/a | Cadena de aceptación no ejecutada de una vez; cada parte se registra abajo por separado. |
| `npm test && cargo test --workspace` (perfil completo del runner, ejecutado antes de QA en `1abec60`; **no repetido**) | 0 | Adjunto del runner: cargo test del workspace en verde (`tests/*` de gitcanvas-core y gitcanvas-lib), 0 fallos; código de salida de la cadena 0. |
| `npm test -- src/components/FileDiffView/FileDiffView.test.tsx` | 0 | 1 archivo, 35/35 pasan, 3.92 s. Incluye C1, C2 y C3. Stderr: aviso de React Query «Query data cannot be undefined» en la prueba de omisión (ver Hallazgos, no bloqueante). |
| `npm run lint` (`eslint . --max-warnings=0`) | 0 | Sin salida de error. |
| `npm run typecheck` (`tsc --noEmit`) | 0 | Sin errores. |
| `npm run format:check` (`prettier --check .`) | 0 | «All matched files use Prettier code style!» |
| `python3 .dcl/dcl.py doc-check` | 0 | «doc-check: todo en orden» |
| `git diff --check 6fb87399bf8a4fd2b05c290b987d29a19ecde80d HEAD` | 0 | Sin salida (sin errores de espacios). Se ejecutó sobre el rango baseline..HEAD; el árbol de trabajo está limpio. |
| `npm test` (standalone) y `cargo test --workspace` (standalone) | — | No ejecutados por separado: están cubiertos por el perfil completo del runner (exit 0), que no repetí según el procedimiento. |

### Hallazgos

- **Ninguno bloqueante.** Todos los criterios de aceptación de C1–C3 tienen evidencia directa y pasan.
- **No bloqueante (observación 1, C1 y C3):** la prueba `omision_tipada_en_render_y_codigo_por_estado` imprime en stderr dos avisos de React Query «Query data cannot be undefined» (claves `image … previous` y `image … saved`). Viene del mock de `getImage` en el test, no de la lógica de la tarea; el test pasa. Siguiente acción opcional: devolver un valor en el mock para silenciarlo.
- **No bloqueante (observación 2, C3):** el test no afirma `aria-pressed=true` sobre el botón Código en el caso >2 MiB. «Queda en Código» queda cubierto de forma indirecta por la presencia de «Ver archivo completo», que solo existe en la vista Código. Siguiente acción opcional: añadir esa aserción en un cambio posterior.
- **No bloqueante (observación 3, fuera de aceptación):** la lista de «Archivos» del plan incluye `docs/verification/v0.10/MV-20-6c-qa.md`, que no existe en `HEAD`. El criterio no lo exige; registro la discrepancia por si el Constructor debe incluirlo.

## Límites y gates pendientes

- Verificación visual de la app (Tauri) no realizada; no aplica a los criterios, que son de comportamiento de componente.
- Gate opcional propuesto, no bloqueante: `V10-VERIFY-MV-20-6c-codigo-aria`. Añadir en `FileDiffView.test.tsx` una aserción de que el botón Código tiene `aria-pressed=true` cuando el tamaño supera 2 MiB, para que C3 no dependa de inferencia.
- Gate opcional propuesto, no bloqueante: `V10-VERIFY-MV-20-6c-stderr`. Eliminar el aviso de React Query del test de omisión.

C1: PASS
C2: PASS
C3: PASS
