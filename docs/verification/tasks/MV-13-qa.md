## Veredicto: FAIL

**Tarea:** MV-13
**Revisión:** 1 (la ronda no viene en el paquete)
**Baseline revisado:** `93b4d96..30febb5`
**Alcance:** Lado anterior de cambios locales de texto: núcleo `gitcanvas-core` (worktree.rs, diff.rs), pruebas de crate, bindings Specta, wrapper TS de IPC y casos 39, 41, 57 y 58 de la matriz. Sin revisión de vista previa (MV-15) ni de src-tauri más allá de lo que compila y ejecuta.

### Contexto recibido

- Plan y aceptación: `docs/plan/2026-11-29-v0.10-implementacion.md`, sección MV-13 y filas 39, 41, 57 y 58 de la matriz, entregadas en el paquete.
- Diff y baseline: commit `30febb5` sobre `93b4d96`. Archivos del commit: `TASKS.md`, `diff.rs`, `worktree.rs`, `tests/side_effect_audit.rs`, `tests/worktree.rs`, `src/bindings.ts`, `src/lib/ipc/index.test.ts`. El commit no toca `src-tauri`.
- Asunto del commit: coincide con la flecha de MV-13 en `TASKS.md`. La marca `[x]` está en el mismo commit.
- Contexto adicional del entorno QA: ninguno. Árbol de trabajo limpio antes y después de la revisión (`git status` vacío). Las compilaciones generaron artefactos en `target/`, ignorados por git.

### Criterios de aceptación

| Criterio | Evidencia directa | Resultado |
|---|---|---|
| Caso 39: preparado anterior=HEAD y guardado=índice; no preparado anterior=índice y guardado=disco | `reads_previous_and_saved_text_versions_for_staged_and_unstaged_changes` (`tests/worktree.rs`) comprueba las cuatro combinaciones. `cargo test -p gitcanvas-core --test worktree`: 16 passed, exit 0 | PASS |
| Caso 41: `WorktreeChanged` y relectura como hoy | La única aserción de `WorktreeChanged` del archivo (`tests/worktree.rs:880`) es sobre `get_worktree_file_diff`, no sobre `get_worktree_file_content`. Ningún test ejecutado cubre `get_worktree_file_content` con revisión caducada ni con edición real | NO VERIFICADO |
| Caso 57, lado guardado: conflicto, intent-to-add, binario y TooLarge devuelven estado tipado | `rejects_unresolved_index_conflicts` (Conflict), `returns_typed_intent_to_add_without_reading_its_placeholder_blob` (IntentToAdd), `reports_binary_invalid_utf8_and_resource_limits_consistently` (Binary), `staged_blob_limits_are_checked_before_reading_the_content` (TooLarge). Todos pasan | PASS (lado guardado) |
| Caso 57, lado anterior: estado tipado sin leer el lado equivocado | No hay pruebas de conflicto, intent-to-add, binario ni TooLarge con `version: Previous` | NO VERIFICADO |
| Caso 58: renombrado preparado; anterior lee HEAD en `previous_path`, guardado lee índice en `path` | `reads_previous_and_saved_text_versions...` usa `previous_path: "old.md"` y comprueba `"head\n"` (anterior) y `"index\n"` (guardado). Pasa | PASS |
| Llamadas sin `version` siguen devolviendo el lado guardado | `old_content_requests_default_to_saved_version` comprueba solo la deserialización por defecto. Las pruebas existentes pasan ahora `version: Saved` explícito, así que la ruta sin `version` a nivel de función no se ejerce | PASS (parcial) |
| Comando IPC `get_worktree_file_content` acepta `version` y `previous_path` con pruebas en IPC | `src-tauri/src/commands/diff.rs` no cambia. No hay pruebas de src-tauri para este comando (`repository_tests.rs` no lo menciona). `cargo test -p gitcanvas --lib`: 80 passed, exit 0, sin cobertura de este comando. El wrapper TS sí tiene prueba de reenvío (`src/lib/ipc/index.test.ts:273`, dentro de los 1000 tests de `npm test`) | NO VERIFICADO (IPC Rust) |
| Bindings sin deriva tras regenerar | `git diff --exit-code src/bindings.ts` compara el árbol con HEAD. No regeneré los bindings. Según `src-tauri/src/lib.rs:362`, la regeneración ocurre al arrancar la app en debug, así que esta comprobación no lo demuestra | NO VERIFICADO |
| Gates del paquete en verde (`cargo clippy -D warnings`, `cargo test --workspace`) | Ambos terminan con código 101 (ver Suites y Hallazgos 1 y 2) | FAIL |

### Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `cargo fmt --all --check` | 0 | Sin diferencias de formato |
| `cargo clippy --workspace --all-targets -- -D warnings` | 101 | `error[E0063]`: falta el campo `status` en `WorktreeFileContent` (`crates/gitcanvas-core/src/worktree.rs:905`, test `serialization_tests`). Además, `clippy::unnecessary_wraps` en `worktree.rs:402` (`index_content_state` nunca devuelve `Err`). |
| `cargo test --workspace` | 101 | `could not compile gitcanvas-core (lib test)` por el mismo E0063 de `worktree.rs:905`. Ningún test unitario de `gitcanvas-core` se ejecutó y el resto del workspace no llegó a correr |
| `command npm run typecheck` | 0 | Sin errores de tipos |
| `command npm run lint` | 0 | Sin errores |
| `command npm run format:check` | 0 | Sin diferencias |
| `command npm test` | 0 | `Test Files 108 passed (108)`, `Tests 1000 passed (1000)` |
| `python3 .dcl/dcl.py doc-check` | 0 | Sin errores |
| `git diff --exit-code src/bindings.ts` | 0 | Árbol igual a HEAD. No prueba regeneración (ver criterios) |

Notas sobre la ejecución:
- El paquete encadena los comandos con `&&`. Los ejecuté uno a uno para registrar cada código de salida. Los códigos reflejan la ejecución real.
- Mi primer intento de los comandos npm devolvió 127. `npm` está aliasado a `pnpm` y zsh no separa palabras en `$c`. Lo repetí con `command npm run …` directo, sin cambios de código. Ese 127 no es fallo del entregable.

Comprobaciones adicionales (fuera del paquete, para acotar el fallo):

| Comando | Código | Resultado |
|---|---:|---|
| `cargo test -p gitcanvas-core --test worktree --test side_effect_audit` | 0 | `worktree`: 16 passed. `side_effect_audit` compila sin ejecutar tests (no hay tests activos sin feature) |
| `cargo test -p gitcanvas --lib` | 0 | 80 passed |
| `cargo test -p gitcanvas-core --features e2e --test side_effect_audit` | 101 | Panic en `side_effect_audit.rs:127` (`WouldBlock` en socket loopback) y en `:457` (`Offline`), en la inspección de releases. Fuera del alcance de MV-13; no comparé con el baseline |

### Hallazgos

1. **Bloqueante. El test target de `gitcanvas-core` no compila.** `cargo test --workspace` sale con 101 por E0063 en `crates/gitcanvas-core/src/worktree.rs:905`. Impacto: la suite del crate no corre y el gate del paquete está en rojo. Siguiente acción para el Constructor: añadir `status: WorktreeContentStatus::Available` al literal de `serialization_tests` y, si hace falta, incluir `"status"` en el JSON esperado. Volver a ejecutar `cargo test --workspace`.
2. **Bloqueante. Clippy con `-D warnings` falla.** `clippy::unnecessary_wraps` en `worktree.rs:402`: `index_content_state` devuelve `Result` sin errores posibles. Impacto: el gate de lint del paquete falla. Siguiente acción: cambiar el tipo de retorno a `IndexContentState` y quitar los `?` de los llamadores. Volver a ejecutar clippy.
3. **Alto. Faltan pruebas IPC.** El plan pide casos en IPC y el entregable incluye "src-tauri comando de contenido de worktree y pruebas". No hay cambios en `src-tauri` ni pruebas que ejerzan `version` o `previous_path` a través del comando. Siguiente acción: añadir una prueba en `src-tauri/src/repository_tests.rs` que invoque `get_worktree_file_content` con `version: "previous"` y `previous_path`, y otra sin `version`.
4. **Medio. Cobertura del lado anterior incompleta para el caso 57.** Solo el lado guardado tiene pruebas de estados tipados. Falta `version: Previous` para conflicto, intent-to-add, binario y TooLarge, y comprobar que no se lee el lado equivocado.
5. **Medio. Caso 41 sin prueba sobre el contenido.** Ningún test ejecutado comprueba `WorktreeChanged` en `get_worktree_file_content`. Siguiente acción: añadir una prueba con `expected_revision` caducado sobre este comando.
6. **Medio. Bindings no regenerados en la QA.** La comprobación `git diff --exit-code` no prueba deriva. Siguiente acción: regenerar con el build debug de la app y comprobar el diff.
7. **Bajo, decisión de contrato para MV-15.** Con `version: Previous` y `side: Staged`, un archivo nuevo (no está en HEAD) devuelve `AppError::WorktreeFileUnavailable` y no un estado tipado. El plan no pide un estado "sin anterior", pero la interfaz deberá tratarlo como error. Requiere decisión del Mantenedor o del Arquitecto.
8. **Bajo.** `old_content_requests_default_to_saved_version` prueba solo la deserialización. Las pruebas de función pasan `Saved` explícito, así que la ruta por defecto no se ejerce.
9. **Informativo.** `side_effect_audit.rs` solo corre con `--features e2e`. Con esa feature falla en la inspección de releases (ver tabla adicional). No concluyo si el fallo existe en el baseline.

Lo que sí funciona: formato, typecheck, lint, format, 1000 tests de TS, `doc-check`, la lógica de los cuatro casos del lado guardado y el caso 58 en el lado anterior (ver criterios).

### Límites y gates pendientes

- **Ejecutado y verificado:** comandos del paquete (tabla de Suites), `cargo test -p gitcanvas-core --test worktree` y `cargo test -p gitcanvas --lib`.
- **No verificado, con gate propuesto** (el número `Vxx` lo asigna el Mantenedor):
  - `Vxx-VERIFY` (MV-13, IPC): `get_worktree_file_content` con `version` y `previous_path` en src-tauri, y llamada sin `version` que devuelve el lado guardado.
  - `Vxx-VERIFY` (MV-13, bindings): tras regenerar en debug, `git diff --exit-code src/bindings.ts` sin cambios.
  - `Vxx-VERIFY` (MV-13, caso 57 lado anterior): conflicto, intent-to-add, binario y TooLarge con `version: Previous` devuelven estado tipado sin leer el lado equivocado.
  - `Vxx-VERIFY` (MV-13, caso 41): revisión caducada en `get_worktree_file_content` devuelve `WorktreeChanged`, y tras una edición real la relectura es correcta.
  - `Vxx-VERIFY` (MV-13, e2e): reejecutar `side_effect_audit` con `--features e2e` en un entorno con loopback y comparar con el baseline.
- **No ejecutado:** los tests unitarios de `gitcanvas-core` (lib test), porque no compilan (Hallazgo 1). Tampoco se ejecutó `cargo test --workspace` completo.
- **Modelo o agente efectivo:** no declarado en el paquete ni observable desde la herramienta.
