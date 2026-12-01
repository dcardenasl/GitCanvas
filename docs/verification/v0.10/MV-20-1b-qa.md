## Veredicto: PARTIAL

**Tarea:** MV-20-1b
**Revisión:** 1
**Baseline revisado:** `b94db14..d4042e0` (SHA revisado `d4042e062024ecf8cd26abfe99d2c5fe1ef99891`)
**Alcance:** Criterios C1–C4 del plan MV-20-1b y pruebas de acceptance `blob`, `stash_inspection` y `worktree`, más el perfil completo que el runner adjuntó. Los casos negativos y de recursos son los que el plan nombra. No se revisó nada fuera de esa aceptación.

### Contexto recibido

- Plan y aceptación: `docs/plan/2026-11-30-v0.10-mv-19-contenido-tipado.md`, sección MV-20-1b, con cuatro criterios (C1–C4).
- Diff y baseline: `git diff --name-only b94db14 HEAD` devuelve solo `crates/gitcanvas-core/tests/stash_inspection.rs`. HEAD coincide con el SHA entregado y el árbol de trabajo estaba limpio al inicio. Las pruebas de C1 y C3 están en `blob.rs` y `worktree.rs`, que este commit no modifica; su evidencia viene de pruebas ya existentes en HEAD.
- Contexto adicional del entorno QA: en la shell por defecto, `npm` es un alias de `pnpm`. Por eso el comando literal `npm test` falló con código 1 sin ejecutar tests (ver Suites). Para la verificación usé el binario real `/opt/homebrew/bin/npm` (10.9.8, igual que `packageManager` del proyecto). Los scripts no se modificaron.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | MV19-T1: UTF-8 inválido es Binary sin texto ni U+FFFD; expand dentro del presupuesto. Prueba `invalid_utf8_is_binary_without_replacement_text_even_when_expanded`. | `cargo test -p gitcanvas-core --test blob`, código 0: `invalid_utf8_is_binary_without_replacement_text_even_when_expanded ... ok`, 7 passed. Lectura de `blob.rs:148-167`: recorre continuación, truncado y overlong con `expand` falso y verdadero, y exige `omitted == Binary`, `text.is_none()` y `bytes == len`. Negativo de presupuesto: `invalid_utf8_does_not_expand_into_replacement_text_or_bypass_byte_limits ... ok` (límite 32 MiB+1). | PASS | no |
| C2 | MV19-T2: origen inválido por lado devuelve status binary y text null. Prueba `invalid_utf8_on_each_stash_side_is_binary_without_text`. | `cargo test -p gitcanvas-core --test stash_inspection`, código 0: `invalid_utf8_on_each_stash_side_is_binary_without_text ... ok`. Leído en el diff: la prueba recorre los cuatro casos (Staged/Unstaged × Previous/Saved). En el lado inválido exige `omitted == Binary` y `text.is_none()`; en el lado válido exige texto. | PASS | no |
| C3 | MV19-T3: índice con etapas 1/2/3 y lecturas locales en conflicto sin texto. Prueba `rejects_unresolved_index_conflicts`. | `cargo test -p gitcanvas-core --test worktree`, código 0: `rejects_unresolved_index_conflicts ... ok`, 20 passed. Lectura de `worktree.rs:889-982`: crea las etapas 1/2/3. Staged/Previous exige `Conflict`, `omitted == Conflict` y `text.is_none()`. Unstaged/Saved y Unstaged/Previous exigen `Conflict` y `text.is_none()`. Staged/Saved solo afirma `status == Conflict`; no afirma que `text` sea nulo. | PARTIAL | no |
| C4 | MV20-T5: renombrado preparado toma previous_path desde HEAD y la ruta del índice para Guardada. Prueba `prepared_rename_takes_previous_path_from_head_and_saved_path_from_the_index`. | `cargo test -p gitcanvas-core --test stash_inspection`, código 0: `prepared_rename_takes_previous_path_from_head_and_saved_path_from_the_index ... ok`. Leído en el diff: `saved.path == "new.txt"`; el lado Anterior devuelve `"rename me\nHEAD version\n"` (HEAD) y el lado Guardado `"rename me\nINDEX version\n"` (índice). Los contenidos distintos por lado hacen que la prueba distinga las dos fuentes. | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` (invocado literalmente en la shell por defecto) | 1 | `[ERROR] This project is configured to use npm`. `npm` es alias de `pnpm`; no se ejecutó ningún test. Registrado como límite de entorno, no como fallo de código. |
| `/opt/homebrew/bin/npm test` (binario npm real) | 0 | `vitest run`: 109 files passed, 1027 tests passed. |
| `/opt/homebrew/bin/npm run lint` | 0 | `eslint . --max-warnings=0` sin errores ni avisos. |
| `cargo test -p gitcanvas-core --test blob` | 0 | 7 passed, 0 failed. |
| `cargo test -p gitcanvas-core --test stash_inspection` | 0 | 26 passed, 0 failed, 1 ignored (`five_thousand_files_benchmark`, benchmark de release marcado `#[ignore]`; no es criterio de aceptación y no se ejecutó). |
| `cargo test -p gitcanvas-core --test worktree` | 0 | 20 passed, 0 failed. |
| `npm test && cargo test --workspace` (perfil completo del runner, adjuntado; no repetido) | 0 | Adjuntado por el runner antes de esta sesión: Finished test profile; todas las pruebas de los test targets listados, incluidos `blob`, `stash_inspection` y `worktree`, terminaron correctamente. |

### Hallazgos

- **Media, no bloqueante (C3):** en `rejects_unresolved_index_conflicts`, la lectura Staged/Saved en conflicto (`worktree.rs:889` en adelante) solo afirma `status == Conflict`. No afirma `text.is_none()`, así que el criterio «sin texto» no está demostrado para ese lado. Evidencia: lectura del test; el resto del test y el `cargo test` en verde no cubren esa aserción. Impacto: la cobertura de C3 es incompleta. No hay evidencia de que el código devuelva texto en ese caso, pero tampoco la hay de que no lo haga. Siguiente acción: el Constructor añade `assert!(content.text.is_none())` sobre la lectura Staged/Saved en esa prueba y reejecuta `cargo test -p gitcanvas-core --test worktree`.
- **Baja, entorno (no del código):** `npm` está aliasado a `pnpm` en la shell de QA, así que el comando literal `npm test` sale con código 1 sin ejecutar tests. Impacto: si el runner usa esa shell, la suite npm falla por el entorno y no por la tarea. Siguiente acción: fijar el binario de npm de `packageManager` (npm 10.9.8) en el entorno de QA o usar la ruta absoluta, y reejecutar el comando literal.

## Límites y gates pendientes

- **Gate propuesto `V10-VERIFY-MV-20-1b-C3`:** añadir y verificar que la lectura Staged/Saved en conflicto de `rejects_unresolved_index_conflicts` devuelve `text == None`, para cerrar la cobertura de C3.
- No ejecuté `cargo test --workspace`; ya lo ejecutó el runner y lo registro según su salida adjunta.
- No ejecuté el benchmark ignorado `five_thousand_files_benchmark`; no forma parte de la aceptación.
- No hubo comprobaciones manuales ni externas. No ejecuté `verify-version`, porque la versión no tiene todas sus tareas cerradas.
- Los contenidos del diff revisados se contrastaron solo con `git diff` y la lectura de los archivos de prueba. No revisé la implementación de `blob.rs` ni de `worktree.rs`: C1 y C3 dependen de pruebas que este commit no modifica.

C1: PASS
C2: PASS
C3: PARTIAL
C4: PASS
