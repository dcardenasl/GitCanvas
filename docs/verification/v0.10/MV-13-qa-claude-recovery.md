## Veredicto: PASS

**Tarea:** MV-13
**Revisión:** recuperación standalone (el paquete no indica ronda)
**Baseline revisado:** `79472beadd1c96272bd5e0e48afce11b278e4880..7071dabd753bc0d02e227fb504463de7e20c5b68`
**Commit revisado:** `7071dabd753bc0d02e227fb504463de7e20c5b68`
**Alcance:** Lado anterior de cambios locales de texto: núcleo `gitcanvas-core` (worktree.rs, diff.rs), pruebas de crate, pruebas IPC en `src-tauri/src/repository_tests.rs`, bindings Specta y wrapper TS. Casos 39, 41, 57 y 58 y criterios (1)–(6) de la aceptación entregada. Comandos del paquete: `npm test && npm run lint && cargo test --workspace`.

### Contexto recibido

- Plan y aceptación: el campo `aceptacion` del paquete, completo. No leí el plan del repositorio, the paquete indica contexto limpio.
- Diff y baseline: `git diff --stat 79472be..7071dab`, 14 archivos, +1255/−44. Incluye los commits de MV-13 (`30febb5`, `a8773e7`, `f46cf0a`, `298b56a`) y los informes QA previos. El checkout está en `7071dab` y el árbol estaba limpio antes y después de la revisión (`git status --short` vacío).
- Contexto adicional del entorno QA:
  - `npm` está interceptado por un guard que exige pnpm. El primer `npm test` terminó con código 1 sin ejecutar la suite. Repetí con `command npm`, sin cambios de código.
  - `cargo` no estaba en el PATH de la shell. Lo ejecuté como `~/.cargo/bin/cargo` (cargo 1.98.1).
  - Las salidas de los comandos se guardaron en `/tmp/qa-mv13-*.log`, fuera del worktree.

### Criterios de aceptación

| Criterio | Evidencia directa | Resultado |
|---|---|---|
| (1) Preparado: Anterior=HEAD, Guardada=índice; no preparado: Anterior=índice, Guardada=disco. Crate | `reads_previous_and_saved_text_versions_for_staged_and_unstaged_changes` (`crates/gitcanvas-core/tests/worktree.rs:400`) comprueba las cuatro combinaciones. Pasa | PASS |
| (1) Preparado en IPC (Anterior=HEAD, Guardada=índice) | `worktree_content_command_accepts_previous_and_defaults_to_saved` (`src-tauri/src/repository_tests.rs:139`): `"HEAD version\n"` con `version: previous` e `"INDEX version\n"` sin `version`. Pasa | PASS |
| (1) No preparado en IPC (Anterior=índice, Guardada=disco) | `worktree_content_ipc_reads_unstaged_previous_from_index` (`repository_tests.rs:309`) y `worktree_content_ipc_rejects_stale_revision_then_reads_updated_content`. Pasan | PASS |
| (2) Renombrado preparado: HEAD desde `previous_path`, índice desde `path` | Crate, `reads_previous_and_saved_text_versions…` con `previous_path: "old.md"`, `path: "new.md"`: `"head\n"` y `"index\n"`. Pasa | PASS |
| (3) Omitir `version` conserva Guardada | `old_content_requests_default_to_saved_version` (`tests/worktree.rs:288`) comprueba la deserialización por defecto y la lectura. IPC sin `version` en `repository_tests.rs:139`. Pasan | PASS |
| (3) IPC acepta y propaga `version` y `previous_path` | `worktree_content_command_accepts_previous_and_defaults_to_saved`. Pasa | PASS |
| (3) Bindings sin deriva | `typescript_bindings_are_up_to_date` pasa (regenera antes de comparar). Tras `cargo test`, `git diff --exit-code src/bindings.ts` sale con 0 | PASS |
| (4) Revisión obsoleta devuelve `WorktreeChanged` (crate) | `stale_revision_is_rejected_for_worktree_content` (`tests/worktree.rs:313`). Pasa | PASS |
| (4) Releer con revisión vigente devuelve contenido actual (crate) | `stale_content_revision_can_be_retried_with_the_updated_revision` (`tests/worktree.rs:339`): edita el disco y lee `"updated\n"`. Pasa | PASS |
| (4) Lo mismo por IPC | `worktree_content_ipc_rejects_stale_revision_then_reads_updated_content` (`repository_tests.rs:191`): `kind == "WorktreeChanged"`, luego `"updated\n"`. Pasa | PASS |
| (5) Conflicto en el lado guardado y en el anterior (crate), incluido no preparado | `rejects_unresolved_index_conflicts` (`tests/worktree.rs:881`). Con `side: Unstaged` recorre `Saved` y `Previous` y espera `Conflict` (líneas 950–968) | PASS |
| (5) Conflicto solo en `previous_path` | `previous_rename_reports_conflict_on_previous_path_before_reading_head` (`tests/worktree.rs:1062`). Las etapas 1–3 están en `old.txt` (líneas 1077–1091) y `new.txt` está limpio. Pasa | PASS |
| (5) Intent-to-add (crate e IPC) | `returns_typed_intent_to_add_without_reading_its_placeholder_blob` (`tests/worktree.rs:972`) y `worktree_content_ipc_returns_previous_intent_to_add_and_binary_statuses` (`repository_tests.rs:359`). Pasan | PASS |
| (5) Binario / UTF-8 inválido (crate e IPC) | `reports_binary_invalid_utf8_and_resource_limits_consistently` (`tests/worktree.rs:756`) y `repository_tests.rs:359`. Pasan | PASS |
| (5) TooLarge en el lado anterior (crate e IPC) | `staged_blob_limits_are_checked_before_reading_the_content` (`tests/worktree.rs:443`) y `worktree_content_ipc_returns_previous_conflict_and_too_large_statuses` (`repository_tests.rs:229`). Pasan | PASS |
| (5) «Sin texto ni lectura del lado incorrecto» | Verificado por resultado observable: estado tipado y `text` nulo en todos los casos anteriores. En el código, el conflicto y el intent-to-add retornan antes de leer ningún blob (`src/worktree.rs:334`, `index_content_state`). No hay instrumentación que pruebe que no se lee el blob | PASS (ver límites) |
| (6) Pruebas de crate e IPC cubren los casos, incluido `previous_path` ≠ `path` | Crate `tests/worktree.rs:400` e IPC `repository_tests.rs:139` (`old.md` / `new.md`). Pasan | PASS |

Controles negativos y de recursos: rechazo de rutas y symlinks externos (`rejects_traversal_absolute_paths_and_external_symlinks`), revisión obsoleta, binario, UTF-8 inválido y TooLarge. Todos dentro de las suites que pasan.

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` (tal como figura en el paquete) | 1 | Guard de pnpm: «This project is configured to use npm. For help, run: pnpm help run». No ejecutó la suite |
| `command npm test` | 0 | `Test Files 109 passed (109)`, `Tests 1027 passed (1027)` |
| `command npm run lint` | 0 | `eslint . --max-warnings=0` sin errores ni avisos |
| `cargo test --workspace` | 0 | gitcanvas lib: 85 passed. gitcanvas-core lib: 141 passed, 1 ignored. Integración: worktree 20 passed; stash 30 passed, 2 ignored; stash_inspection 24 passed, 1 ignored; actions 18; authors 17; watch 10; workspace 27; el resto sin fallos. 0 failed en todo el workspace |
| `cargo test -p gitcanvas --lib -- worktree_content_` | 0 | 5 passed (las pruebas IPC de MV-13) |
| `cargo test -p gitcanvas-core --test worktree -- …` (pruebas MV-13 nombradas) | 0 | 10 passed |
| `cargo test -p gitcanvas --lib -- typescript_bindings_are_up_to_date` | 0 | 1 passed |
| `git diff --exit-code src/bindings.ts` | 0 | Sin deriva |

### Hallazgos

- **Ninguno bloqueante.**
- **Informativo. Los hallazgos de r3 (2 y 1) no aplican al SHA `7071dab`.** r3 afirmaba que faltaban pruebas IPC de no preparado con `Previous` ni de intent-to-add/binario por IPC, y que no había prueba de conflicto en `previous_path` ni en el lado no preparado. Estas pruebas existen en el HEAD revisado: `repository_tests.rs:309` y `:359`, `tests/worktree.rs:950–968` y `:1077–1091`. Todas pasan en esta ejecución.
- **Informativo. Cambio de contrato sin observación previa.** Con `side: unstaged` y ruta en conflicto, `version: saved` ahora devuelve `Conflict` en lugar de leer el disco, como hacía el baseline. Está cubierto por `tests/worktree.rs:950–968`. Es coherente con la criterio (5), pero la decisión queda registrada aquí.
- **Bajo. El renombrado se construye a mano en el índice.** `reads_previous_and_saved…` y `worktree_content_command_accepts_previous…` quitan `old` y añaden `new` directamente. No pasan por la detección de renombres de git del snapshot. El criterio (2) se cumple sobre el estado del índice, pero no sobre la detección real.
- **Informativo. Cifras distintas de r3.** En `7071dab` hay 109 archivos / 1027 tests de TS y 85 tests en gitcanvas lib, frente a 108 / 1000 y 83 en r3. La diferencia se debe al merge de `dev` incluido en el baseline, no a un cambio de MV-13.

## Límites y gates pendientes

- **Ejecutado y verificado:** los tres comandos del paquete en `7071dab` (tabla Suites) y las pruebas dirigidas nombradas en la tabla de criterios. Árbol limpio antes y después.
- **Ejecutado con fallo de entorno:** `npm test` sin `command` devolvió 1 por el guard de pnpm. El código de salida real es 1, pero la suite se ejecutó correctamente con `command npm test` (código 0).
- **No ejecutado:**
  - `cargo test -p gitcanvas-core --features e2e --test side_effect_audit`. No forma parte del paquete y no comparé con el baseline `93b4d96`.
  - `cargo fmt --all --check` y `cargo clippy --workspace --all-targets -- -D warnings` sobre `7071dab`. No forman parte del paquete; los informes previos los ejecutaron sobre commits anteriores.
  - No leí el plan completo, los ADR ni CLAUDE.md.
- **Límite de la criterio (5):** «sin lectura del lado incorrecto» se verifica por resultado observable (estado tipado y `text` nulo) y por lectura del código. No hay instrumentación que demuestre que el blob no se leyó.
- **Gates `Vxx-VERIFY` propuestos** (el número `Vxx` lo asigna el Mantenedor):
  - `Vxx-VERIFY` (MV-13, e2e): `side_effect_audit` con `--features e2e` en un entorno con loopback, comparado con el baseline `93b4d96`.
  - `Vxx-VERIFY` (MV-13, estilo): `cargo fmt --all --check` y `cargo clippy --workspace --all-targets -- -D warnings` sobre `7071dab`.
  - `Vxx-VERIFY` (MV-13, opcional): prueba de renombre real con detección de git en el snapshot, en lugar de índice construido a mano.
- **Modelo o agente efectivo:** no declarado en el paquete ni observable desde la herramienta.
