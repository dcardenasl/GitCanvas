## Veredicto: PARTIAL

**Tarea:** MV-13
**Revisión:** 3 (sucede a `docs/verification/tasks/MV-13-qa-r2.md`, PARTIAL)
**Baseline revisado:** `93b4d96..f46cf0a`
**Alcance:** Lado anterior de cambios locales de texto: núcleo `gitcanvas-core` (worktree.rs, diff.rs), pruebas de crate, pruebas IPC en `src-tauri/src/repository_tests.rs`, bindings Specta y wrapper TS. Casos 39, 41, 57 y 58 de la aceptación, más los puntos (1)–(4) de la reanudación del paquete. Sin revisión de vista previa (MV-15).

### Contexto recibido

- Plan y aceptación: el campo `aceptacion` del paquete DCL y su bloque de reanudación. No leí el plan completo, los ADR ni CLAUDE.md; el paquete indica contexto limpio, así que los criterios son los entregados.
- Diff y baseline: commit `f46cf0a` sobre `e470ef2` (el último commit de código, con el mismo asunto que la flecha de MV-13 en `TASKS.md`). Desde `a8773e7` cambia `worktree.rs` (7 líneas), `tests/worktree.rs` (+149), `repository_tests.rs` (+130) y los docs de QA r2. Árbol limpio antes y después de la revisión (`git status` vacío).
- Contexto adicional del entorno QA: `npm` está aliasado a `pnpm`; ejecuté `command npm run …` y `command npm test`, sin cambios de código. No se modificó ningún archivo.

### Criterios de aceptación

| Criterio | Evidencia directa | Resultado |
|---|---|---|
| Caso 39 (crate): preparado anterior=HEAD y guardado=índice; no preparado anterior=índice y guardado=disco | `reads_previous_and_saved_text_versions_for_staged_and_unstaged_changes` (`tests/worktree.rs:400`) comprueba las cuatro combinaciones. Pasa | PASS |
| Caso 39 (IPC): preparado anterior=HEAD y guardado=índice | `worktree_content_command_accepts_previous_and_defaults_to_saved` (`repository_tests.rs:139`): `"HEAD version\n"` con `version: previous` y `"INDEX version\n"` sin `version`. Pasa | PASS |
| Caso 39 (IPC): no preparado anterior=índice | Ninguna prueba IPC pide `side: unstaged` con `version: previous`. Grep de `repository_tests.rs` lo confirma | NO VERIFICADO |
| Caso 39 (IPC): no preparado guardado=disco | `worktree_content_ipc_rejects_stale_revision_then_reads_updated_content` lee `version: saved` sobre `unstaged` y obtiene `"updated\n"` del disco. Pasa | PASS |
| Caso 41 (crate): `WorktreeChanged` con revisión caducada | `stale_revision_is_rejected_for_worktree_content` (`tests/worktree.rs:313`). Pasa | PASS |
| Caso 41 (crate): relectura con revisión nueva devuelve contenido actualizado | `stale_content_revision_can_be_retried_with_the_updated_revision` (`tests/worktree.rs:339`). Pasa | PASS |
| Caso 41 (IPC): `WorktreeChanged` y relectura | `worktree_content_ipc_rejects_stale_revision_then_reads_updated_content` (`repository_tests.rs:191`): `kind == "WorktreeChanged"`, luego `"updated\n"`. Pasa | PASS |
| Caso 57 lado guardado (crate): conflicto, intent-to-add, binario y TooLarge con estado tipado | `rejects_unresolved_index_conflicts`, `returns_typed_intent_to_add_without_reading_its_placeholder_blob`, `reports_binary_invalid_utf8_and_resource_limits_consistently`, `staged_blob_limits_are_checked_before_reading_the_content`. Pasan | PASS |
| Caso 57 lado anterior (crate): conflicto, binario, TooLarge, intent-to-add→`NoPrevious` | `rejects_unresolved_index_conflicts` (previous), `assert_previous_binary_status`, bloque previous de `staged_blob_limits…`, `returns_typed_intent_to_add…` (previous). Pasan. «Sin leer el lado equivocado» se verifica por estado tipado y `text` ausente, no por observación directa de la lectura | PASS (crate) |
| Caso 57 (IPC): conflicto y TooLarge con `version: previous` | `worktree_content_ipc_returns_previous_conflict_and_too_large_statuses` (`repository_tests.rs:229`): `status` `conflict` y `tooLarge`, `text` null. Pasa | PASS |
| Caso 57 (IPC): intent-to-add y binario | Sin prueba IPC para estos dos estados | NO VERIFICADO |
| Archivo nuevo preparado con `version: previous` → `NoPrevious` (punto 3 de la reanudación) | `staged_new_file_previous_version_is_no_previous` (`tests/worktree.rs:1008`). Pasa | PASS |
| Decisión del director (punto 4): conflicto en `path` **o** `previous_path` con `version: previous` → `Conflict` | El código lo implementa (`worktree.rs`: `path_conflicted \|\| previous_path_conflicted` antes del despacho por versión). La prueba `previous_rename_reports_conflict_on_current_index_path_before_reading_head` (`tests/worktree.rs:1042`) solo pone el conflicto en `new.txt`. `old.txt` no está en el índice, así que la rama `previous_path_conflicted` no tiene prueba | NO VERIFICADO (rama `previous_path`) |
| Caso 58 (crate): renombrado preparado: anterior lee HEAD en `previous_path`, guardado lee índice en `path` | `reads_previous_and_saved_text_versions_for_staged_and_unstaged_changes` con `previous_path: "old.md"`, `path: "new.md"`: `"head\n"` y `"index\n"`. Pasa | PASS |
| Caso 58 (IPC): renombre con `previous_path` distinto de `path` | `worktree_content_command_accepts_previous_and_defaults_to_saved` usa `previous_path: "old.md"` y `path: "new.md"` con estado de índice. Pasa. El índice se construye a mano (quitar `old.md`, añadir `new.md`); no pasa por la detección de renombres de git del snapshot | PASS (ver hallazgo 3) |
| Llamadas existentes sin `version` devuelven el lado guardado | IPC: `repository_tests.rs:50` (staged sin `version` → `"INDEX version\n"`). Crate: `old_content_requests_default_to_saved_version`. Pasan | PASS |
| Bindings sin deriva tras regenerar | `typescript_bindings_are_up_to_date` pasa (regenera antes de comparar). `git diff --exit-code src/bindings.ts` da 0 tras `cargo test --workspace` | PASS |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `cargo fmt --all --check` | 0 | Sin diferencias |
| `cargo clippy --workspace --all-targets -- -D warnings` | 0 | Sin warnings ni errores |
| `cargo test --workspace` | 0 | gitcanvas (lib): 83 passed, 0 failed. gitcanvas-core (lib): 141 passed, 0 failed, 1 ignored. Integración: worktree 20 passed; stash 30 passed, 2 ignored; stash_inspection 24 passed, 1 ignored; side_effect_audit 0 tests (sin feature `e2e`); el resto, 0 failed |
| `command npm run typecheck` | 0 | Sin errores |
| `command npm run lint` | 0 | Sin errores (`--max-warnings=0`) |
| `command npm run format:check` | 0 | «All matched files use Prettier code style!» |
| `command npm test` | 0 | Test Files 108 passed (108); Tests 1000 passed (1000) |
| `python3 .dcl/dcl.py doc-check` | 0 | «doc-check: todo en orden» |
| `git diff --exit-code src/bindings.ts` | 0 | Sin deriva tras la regeneración de `cargo test --workspace` |

### Hallazgos

1. **Medio. Cobertura IPC incompleta frente a la aceptación.** Evidencia: la aceptación pide pruebas «en el crate … y en IPC» para los casos 39 y 57. Faltan en `repository_tests.rs`: (a) caso 39 con `side: unstaged` y `version: previous` (índice); (b) caso 57 con `intent-to-add` y binario con `version: previous`. Impacto: esos comportamientos solo están probados en el crate. Siguiente acción (Constructor): añadir dos pruebas IPC, una para (a) y otra para (b).
2. **Medio. Decisión del director solo probada en el lado `path`.** Evidencia: `worktree.rs` comprueba `previous_path_conflicted`, pero ningún test pone el conflicto en `old.txt` (tests/worktree.rs:1042 solo conflictúa `new.txt`). Además, el conflicto en el lado no preparado (`side: unstaged`) devuelve ahora `Conflict` con `version: saved` y `version: previous`, y no hay prueba de ello (`rejects_unresolved_index_conflicts` solo usa `staged`). Impacto: ramas de código sin prueba; el punto (4) de la reanudación no está cerrado. Siguiente acción: añadir una prueba con conflicto solo en `previous_path` que espere `Conflict`, y otra con conflicto en `unstaged`; si el comportamiento de `unstaged` no es el deseado, decidirlo y documentarlo.
3. **Bajo, informativo. El renombre IPC no pasa por la detección de renombres.** Evidencia: `worktree_content_command_accepts_previous_and_defaults_to_saved` construye el estado de índice a mano (remove `old.md`, add `new.md`). Impacto: el test verifica el contrato de lectura con `previous_path`, no que el snapshot detecte el renombre. Siguiente acción: opcional; documentar en la prueba o añadir un caso con detección real.
4. **Informativo. Comportamiento que cambia respecto al baseline.** `get_worktree_file_content` con `side: unstaged` y `version: saved` sobre una ruta en conflicto devuelve `Conflict` en vez de leer el disco (el baseline leía el disco). Es coherente con «sin leer el lado equivocado», pero no hay prueba que lo fije (ver hallazgo 2).

## Límites y gates pendientes

- **Ejecutado y verificado:** todos los comandos del paquete (tabla Suites, código 0), más la lectura de los nombres y el contenido de las pruebas citadas en la tabla de criterios. No amplié a la suite completa más allá de `cargo test --workspace` que el paquete exige.
- **No ejecutado:** `cargo test -p gitcanvas-core --features e2e --test side_effect_audit`. Es el hallazgo previo ya anotado en TASKS.md; no lo toqué y no comparé con el baseline `93b4d96`.
- **No verificado, con gate propuesto** (el número `Vxx` lo asigna el Mantenedor):
  - `Vxx-VERIFY` (MV-13, IPC caso 39): `get_worktree_file_content` con `side: unstaged` y `version: previous` devuelve el contenido del índice; con `version: saved`, el del disco.
  - `Vxx-VERIFY` (MV-13, IPC caso 57): `intent-to-add` y binario con `version: previous` por IPC devuelven el estado tipado con `text` nulo.
  - `Vxx-VERIFY` (MV-13, caso 57 conflicto): conflicto solo en `previous_path` devuelve `Conflict` con `version: previous`; conflicto en `side: unstaged` devuelve `Conflict`, o la decisión documentada si no es el comportamiento deseado.
  - `Vxx-VERIFY` (MV-13, e2e): `side_effect_audit` con `--features e2e` en un entorno con loopback, comparado con el baseline `93b4d96`.
- **Modelo o agente efectivo:** no declarado en el paquete ni observable desde la herramienta.
