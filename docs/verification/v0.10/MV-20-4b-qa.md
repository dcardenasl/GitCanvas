## Veredicto: PASS

**Tarea:** MV-20-4b
**Revisión:** 1 (primera revisión; el paquete no incluye `revision_previa`)
**Baseline revisado:** `f4ff2235c669f293450f9e99a9a3c37f80a5a913..4a30a05d8c952e10259be9d17dbd80e08d7a5a93`
**Alcance:** criterios C1 (MV20-T3 / C3) y C2 (MV20-T4 / C4) del plan MV-20-4b, sus pruebas nuevas, la prueba de sensibilidad solicitada, la regresión recuperada y la comprobación documental.

### Contexto recibido

- Plan y aceptación: paquete DCL de MV-20-4b, con dos criterios (C1, C2) y sus pruebas.
- Diff y baseline: HEAD verificado en `4a30a05d8c952e10259be9d17dbd80e08d7a5a93`, rama `tarea/MV-20-4b`, árbol limpio. `f4ff223` es ancestro de HEAD. Diff del tarea: 3 archivos (`FileDiffView.test.tsx`, `FileDiffView.tsx`, `StashView.test.tsx`), 118 inserciones y 2 eliminaciones. `TASKS.md` no cambia dentro de la tarea.
- Contexto adicional del entorno QA:
  - El alias de shell `npm` apunta a `pnpm`, y pnpm rechaza el proyecto porque declara `packageManager: npm@10.9.8`. Por eso `npm test` y `npm run lint`, tal como se escriben, salen con código 1. Los volví a ejecutar con el binario real `/opt/homebrew/bin/npm` (10.9.8). Es un problema del entorno, no del producto.
  - Leí `/tmp/gitcanvas-mv20-4b-sensitivity.py` antes de ejecutarlo. Trabaja en un clon temporal en `/tmp`, no en este worktree.
  - No modifiqué ningún archivo del worktree ni hice commits.
- Trazabilidad de la recuperación: `72eb596` existe, pero pertenece a la rama archivada `MV-20-4` y no es ancestro de HEAD. Contra HEAD, `FileDiffView.tsx` y `FileDiffView.test.tsx` son idénticos. La única diferencia es que HEAD añade 4 líneas de aserción en `StashView.test.tsx`. `6516da3` no está en HEAD. El directorio `dcl-archives/MV-20-4/20261201T093314.904438Z/` existe, pero no inspeccioné el contenido del `rama.bundle`.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | MV20-T3 / C3: en el flujo de stash, Anterior y Guardada piden y muestran el lado seleccionado sin invocar `getWorktreeSnapshot` ni `getWorktreeFileDiff`. La prueba intercepta ambas funciones en el mock de `../../lib/ipc` y, tras abrir el archivo y mostrar los dos lados, afirma por separado `not.toHaveBeenCalled()` para cada una; debe fallar si se llama cualquiera. Comprobar su sensibilidad con una llamada temporal a cada función, una cada vez, en el flujo de stash: registrar las dos salidas fallidas en la evidencia de construcción y retirar las llamadas antes del commit. Prueba nueva: `stash_lado_seleccionado_sin_worktree_vivo`. Pruebas: `npm test` | (1) `npx vitest run src/components/StashView/StashView.test.tsx -t stash_lado_seleccionado_sin_worktree_vivo`: exit 0, "1 passed \| 7 skipped". (2) `npm test` con `/opt/homebrew/bin/npm`: exit 0, 109 archivos y 1031 tests pasan, incluida la regresión "reads it again under the new revision instead of closing". (3) Sensibilidad, script `/tmp/gitcanvas-mv20-4b-sensitivity.py`, exit 0: en el clon, la llamada inyectada a `getWorktreeSnapshot` produce `exit=1`, `assertion_caught=True`, con `AssertionError: expected "vi.fn()" to not be called at all, but actually been called 6 times`. La llamada a `getWorktreeFileDiff` produce `exit=1`, `assertion_caught=True`, en `StashView.test.tsx:317:41`. Log: `/tmp/gitcanvas-MV-20-4b-sensitivity.log`. (4) HEAD no contiene llamadas temporales: `git grep` de `getWorktree` en `StashFileView.tsx` da 0 coincidencias. | PASS | no |
| C2 | MV20-T4 / C4: WorktreeChanged oculta el contenido hasta una nueva revisión y relectura; conservar sin debilitar la regresión recuperada. Prueba nueva: `worktree_changed_oculta_contenido_hasta_relectura`. Pruebas: `npm test`. Comprobación documental: `python3 .dcl/dcl.py doc-check` | (1) `npx vitest run src/components/FileDiffView/FileDiffView.test.tsx -t worktree_changed_oculta_contenido_hasta_relectura`: exit 0, "1 passed \| 32 skipped". (2) `npm test` con `/opt/homebrew/bin/npm`: exit 0, 1031 tests pasan, incluida la regresión recuperada "reads it again under the new revision instead of closing", que el diff no modifica. (3) Sensibilidad adicional, en clon temporal con `FileDiffView.tsx` del baseline `f4ff223` y el test nuevo de HEAD: exit 1, falla con `expected <span class="diff-line__text"></span> to be null`. La prueba detecta la ausencia de la corrección. (4) `python3 .dcl/dcl.py doc-check`: exit 0, "doc-check: todo en orden". | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test && cargo test --workspace` (perfil completo, registrado desde `salidas`, no re-ejecutado por QA) | 0 | Registrado por el runner antes de esta sesión. QA no lo volvió a ejecutar. |
| `npm test` (shell, alias `npm`→`pnpm`) | 1 | `[ERROR] This project is configured to use npm`. Fallo del wrapper, no de los tests. |
| `/opt/homebrew/bin/npm test` | 0 | Test Files 109 passed (109). Tests 1031 passed (1031). |
| `npm run lint` (shell, alias `npm`→`pnpm`) | 1 | Mismo error del wrapper de pnpm. |
| `/opt/homebrew/bin/npm run lint` | 0 | `eslint . --max-warnings=0` sin errores ni avisos. |
| `python3 .dcl/dcl.py doc-check` | 0 | `doc-check: todo en orden` |
| `/Users/davidcardenas/.cargo/bin/cargo test --workspace` | 0 | 24 bloques `test result: ok`, ninguno con fallos. Ejecutado dos veces con resultado idéntico. |
| `python3 /tmp/gitcanvas-mv20-4b-sensitivity.py` | 0 | `PASS: each injected worktree call independently failed the stash test; evidence /tmp/gitcanvas-MV-20-4b-sensitivity.log` |
| `npx vitest run …StashView.test.tsx -t stash_lado_seleccionado_sin_worktree_vivo` | 0 | 1 passed, 7 skipped |
| `npx vitest run …FileDiffView.test.tsx -t worktree_changed_oculta_contenido_hasta_relectura` | 0 | 1 passed, 32 skipped |
| Clon temporal con `FileDiffView.tsx` de `f4ff223` y el test nuevo | 1 (esperado) | Falla `worktree_changed_oculta_contenido_hasta_relectura` con `expected <span class="diff-line__text"></span> to be null`. |

### Hallazgos

- **Ninguno bloqueante.**
- Observación no bloqueante, entorno: el alias `npm`→`pnpm` del shell hace que `npm test` y `npm run lint` fallen tal como están escritos en `comandos`. No afecta al veredicto, porque los mismos comandos pasan con `/opt/homebrew/bin/npm`. Siguiente acción: ejecutar el perfil con el binario npm real, o quitar el alias en el entorno de verificación.
- Observación no bloqueante, evidencia: la sensibilidad de C1 queda registrada en `/tmp/gitcanvas-MV-20-4b-sensitivity.log`, fuera del repositorio. Si la evidencia de construcción debe quedar versionada, el Constructor debe copiarla a `docs/verification/`. QA reprodujo ambos fallos.
- Observación no bloqueante, trazabilidad: `72eb596` no es ancestro de HEAD y difiere solo por las 4 líneas de aserción en `StashView.test.tsx`, como indica el plan. El contenido del `rama.bundle` no fue inspeccionado (ver Límites).

## Límites y gates pendientes

- No verificado: el contenido del `rama.bundle` archivado y que contiene `72eb596`. Solo confirmé que el directorio existe. Gate propuesto: `V10-VERIFY` (MV-20-4b): reproducir desde el checkout principal `git fetch <bundle> refs/heads/tarea/MV-20-4` y `git cherry-pick --no-commit 72eb596`, y confirmar que el resultado coincide con los tres archivos de HEAD. El identificador de versión es una propuesta para que el Mantenedor lo confirme.
- No ejecutado en esta revisión: e2e/WDIO y `cargo clippy`. No están en `comandos` de aceptación, así que no son requisitos de este criterio.
- El perfil completo del runner se registra desde `salidas` y no fue re-ejecutado por QA, como indica el procedimiento. Las ejecuciones individuales de esta tabla son propias de QA.

C1: PASS
C2: PASS
