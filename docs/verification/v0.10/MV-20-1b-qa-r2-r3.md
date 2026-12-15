## Veredicto: PASS

**Tarea:** MV-20-1b
**Revisión:** r2-r3 (nombre de salida del runner: `MV-20-1b-qa-r2-r3.md`)
**Baseline revisado:** `e2ea78a..5609d3a7d683e3832eb6946dd380fa9d01c05221`
**Alcance:** criterios de aceptación C1–C4 del paquete, pruebas negativas nombradas en el plan (UTF-8 inválido por lado, límite duro, conflictos de índice 1/2/3, renombrado preparado) y suites de aceptación. No se revisaron cambios fuera del diff entregado.

### Contexto recibido

- Plan y aceptación: MV-20-1b, cuatro criterios (C1–C4) con sus pruebas nuevas, según el paquete DCL.
- Diff y baseline: diff entregado de `blob.rs`, `tests/blob.rs`, `tests/stash_inspection.rs` y `tests/worktree.rs`. Commit revisado `5609d3a7d683e3832eb6946dd380fa9d01c05221`, verificado con `git rev-parse HEAD`. El árbol estaba limpio.
- Perfil completo del runner: `npm test && cargo test --workspace`, código 0. Se registra tal como lo entregó el runner y no se volvió a ejecutar. La salida adjunta está truncada.
- Revisión previa (`revision_previa`): no incluida en el paquete.
- Contexto adicional del entorno QA: en esta shell, `npm` está aliasado a `pnpm`. Por eso el comando literal `npm test` devuelve 1 aunque la suite pase. Para la suite de npm usé el binario real `/opt/homebrew/bin/npm` (10.9.8, igual que `packageManager` del proyecto).

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | MV19-T1: UTF-8 inválido es Binary sin texto ni U+FFFD; expand dentro del presupuesto | `cargo test -p gitcanvas-core --test blob` → exit 0, 7 passed. Incluye `invalid_utf8_is_binary_without_replacement_text_even_when_expanded ... ok` (expand false y true; continuación, truncado y overlong) e `invalid_utf8_does_not_expand_into_replacement_text_or_bypass_byte_limits ... ok` (1 MiB sin expandir/expandido → Binary sin texto; 32 MiB+1 expandido → `ResourceLimitExceeded`). | PASS | no |
| C2 | MV19-T2: origen inválido por lado devuelve binary y text null | `cargo test -p gitcanvas-core --test stash_inspection` → exit 0, 26 passed, 1 ignored. `invalid_utf8_on_each_stash_side_is_binary_without_text ... ok` cubre Staged/Unstaged × Previous/Saved; comprueba `omitted == Binary`, `text == None` en el lado inválido y texto válido en el otro. | PASS | no |
| C3 | MV19-T3: índice con etapas 1/2/3 y lecturas locales en conflicto sin texto | `cargo test -p gitcanvas-core --test worktree` → exit 0, 20 passed. `rejects_unresolved_index_conflicts ... ok`. Construye las entradas de índice en etapas 1, 2 y 3 (`worktree.rs` ~l.904) y comprueba `omitted == Conflict` y `text == None` para Saved y Previous. | PASS | no |
| C4 | MV20-T5: renombrado preparado toma previous_path desde HEAD y la ruta del índice para Guardada | `cargo test -p gitcanvas-core --test stash_inspection` → exit 0. `prepared_rename_takes_previous_path_from_head_and_saved_path_from_the_index ... ok`. Comprueba `previous.path == "old.txt"`, `saved.path == "new.txt"`, y el texto de HEAD/índice en cada lado. | PASS | no |

Negativos del plan: todos están cubiertos por las pruebas anteriores (entradas hostiles de UTF-8, límite duro, conflictos de índice y lecturas locales). Ninguno quedó sin prueba.

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test && cargo test --workspace` (perfil del runner) | 0 | Registrado tal como lo entregó el runner; no re-ejecutado. La salida adjunta está truncada (empieza en `ltered out; finished in 0.00s`); solo se toma el código 0. |
| `npm test` (literal, alias a pnpm) | 1 | `[ERROR] This project is configured to use npm`. No ejecutó vitest. |
| `npm run lint` (literal, alias a pnpm) | 1 | Mismo error de gestor de paquetes. No ejecutó eslint. |
| `/opt/homebrew/bin/npm test` | 0 | vitest: 109 archivos, 1027 tests passed. |
| `/opt/homebrew/bin/npm run lint` | 0 | `eslint . --max-warnings=0` sin errores ni avisos. |
| `cargo test -p gitcanvas-core --test blob` | 0 | 7 passed, 0 failed. |
| `cargo test -p gitcanvas-core --test stash_inspection` | 0 | 26 passed, 0 failed, 1 ignored (`five_thousand_files_benchmark`, benchmark en release). |
| `cargo test -p gitcanvas-core --test worktree` | 0 | 20 passed, 0 failed. |

### Hallazgos

- **Media, no bloqueante (entorno):** el comando de aceptación literal `npm test && npm run lint` falla en esta shell con código 1, porque `npm` está aliasado a `pnpm`. Las mismas suites pasan con el binario npm real. Impacto: el runner no puede reproducir la suite npm tal como está escrita en este entorno. No es un fallo de código. Siguiente acción: fijar el binario npm en el entorno de QA o documentar el comando.
- **Baja, no bloqueante:** la salida adjunta del perfil completo del runner está truncada. Solo se acepta su código 0, no su resultado detallado. Siguiente acción: adjuntar la salida completa en la verificación de versión.
- **Baja, no bloqueante:** el diff no modifica código fuente de renombrado ni de conflictos (solo `blob.rs`). Las pruebas de C3 y C4 pasan, pero no comprobé que fallen en el baseline `e2ea78a`, así que no demuestro que sean regresiones detectadas por rojo. Siguiente acción opcional: ejecutarlas contra el baseline.
- **Info:** en stash, la respuesta de binario se expresa como `omitted = Binary` y no como un campo `status`. C2 se cumple con esa representación, que es la misma que usan las pruebas existentes de contenido binario.

Ninguno de los hallazgos es un incumplimiento dentro de la aceptación. No hay bloqueantes.

## Límites y gates pendientes

- No ejecuté el perfil completo del runner (`npm test && cargo test --workspace`). Su código 0 se toma de `salidas`, con salida truncada. Gate propuesto: **V10-VERIFY-a**, ejecutar `npm test && cargo test --workspace` completo en el commit de cierre con binario npm real y adjuntar la salida íntegra.
- El comando literal `npm test && npm run lint` devolvió 1 en este entorno por el alias a pnpm. La suite npm pasó con `/opt/homebrew/bin/npm`. Gate propuesto: **V10-VERIFY-b**, confirmar que el entorno de cierre resuelve `npm` al binario declarado (npm 10.9.8) antes de ejecutar `npm test` y `npm run lint`.
- No comprobé que C3 y C4 fallen en el baseline `e2ea78a`. Gate propuesto (opcional): **V10-VERIFY-c**, ejecutar `rejects_unresolved_index_conflicts` y `prepared_rename_takes_previous_path_from_head_and_saved_path_from_the_index` contra el baseline para confirmar que detectan la conducta anterior.
- No ejecuté `five_thousand_files_benchmark` (ignorado; requiere release y medición de tiempo/RSS).
- No hay revisión previa en el paquete, así que no se contrastó ninguna lista consolidada.

C1: PASS
C2: PASS
C3: PASS
C4: PASS
