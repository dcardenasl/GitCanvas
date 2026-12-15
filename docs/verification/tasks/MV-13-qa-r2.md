## Veredicto: PARTIAL

**Tarea:** MV-13
**Revisión:** 2 (sucede a `docs/verification/tasks/MV-13-qa.md`, FAIL)
**Baseline revisado:** `93b4d96..a8773e7`
**Alcance:** Lado anterior de cambios locales de texto: núcleo `gitcanvas-core` (worktree.rs, diff.rs), pruebas de crate, prueba IPC en `src-tauri/src/repository_tests.rs`, bindings Specta y wrapper TS. Casos 39, 41, 57 y 58 de la aceptación. Sin revisión de vista previa (MV-15). Árbol limpio antes y después de la revisión (`git status` vacío).

### Contexto recibido

- Plan y aceptación: el campo `aceptacion` del paquete DCL y su bloque de reanudación (r1). No leí el plan completo `docs/plan/2026-11-29-v0.10-implementacion.md` ni los ADR ni CLAUDE.md; los criterios de esta revisión son los del paquete.
- Diff y baseline: commit `a8773e7` sobre `93b4d96`. El paquete incluye el diff de 30febb5 y los commits posteriores (5c71db7 y a8773e7 aplican los fixes de r1: campo `status` en `serialization_tests`, `index_content_state` sin `Result`, pruebas IPC, estados Previous, intent-to-add, `NoPrevious`).
- Contexto adicional del entorno QA: ninguno. El paquete trae instrucciones de Constructor (commit, fixes, marcado en TASKS.md); no las ejecuté, solo verifiqué. `npm` se invocó como `command npm run …`.

### Criterios de aceptación

| Criterio | Evidencia directa | Resultado |
|---|---|---|
| Caso 39 (crate): preparado anterior=HEAD y guardado=índice; no preparado anterior=índice y guardado=disco | `reads_previous_and_saved_text_versions_for_staged_and_unstaged_changes` (`tests/worktree.rs`) comprueba las cuatro combinaciones. `cargo test -p gitcanvas-core --test worktree …`: 8 seleccionadas, 8 passed, exit 0 | PASS |
| Caso 39 en IPC | `repository_tests.rs:139` cubre anterior preparado (HEAD) y guardado no preparado (disco). No cubre guardado preparado (índice) | NO VERIFICADO (parcial) |
| Caso 41: `WorktreeChanged` con revisión caducada (crate) | `stale_revision_is_rejected_for_worktree_content` (`tests/worktree.rs:313`) pasa | PASS |
| Caso 41: relectura como hoy | Ningún test relee tras una edición real con `get_worktree_file_content` | NO VERIFICADO |
| Caso 41 en IPC | No hay prueba IPC de revisión caducada | NO VERIFICADO |
| Caso 57, lado guardado: conflicto, intent-to-add, binario y TooLarge con estado tipado | `rejects_unresolved_index_conflicts`, `returns_typed_intent_to_add_without_reading_its_placeholder_blob`, `reports_binary_invalid_utf8_and_resource_limits_consistently`, `staged_blob_limits_are_checked_before_reading_the_content`. Pasan | PASS |
| Caso 57, lado anterior (`version: Previous`): estado tipado sin leer el lado equivocado | Conflicto: `rejects_unresolved_index_conflicts` (~línea 876). Binario: `assert_previous_binary_status` (~806). TooLarge: `staged_blob_limits…` (~434). Intent-to-add → `NoPrevious` (~931). Pasan. "Sin leer el lado equivocado" se comprueba por estado y `text` ausente, no por observación directa del lado no leído | PASS (crate) |
| Caso 57 en IPC | No hay pruebas IPC de estados tipados | NO VERIFICADO |
| Caso 58 (crate): renombrado preparado; anterior lee HEAD en `previous_path`, guardado lee índice en `path` | `reads_previous_and_saved_text_versions…` con `previous_path: "old.md"`, `path: "new.md"`: `"head\n"` y `"index\n"`. Pasa | PASS |
| Caso 58 en IPC (renombre con `previous_path` distinto de `path`) | `repository_tests.rs:139` usa `previous_path == path`; el renombre real no se ejerce por IPC | NO VERIFICADO |
| IPC `get_worktree_file_content` acepta `version` y `previous_path` | `repository_tests.rs:139` (`worktree_content_command_accepts_previous_and_defaults_to_saved`) pasa | PASS |
| Llamadas existentes sin `version` devuelven el lado guardado | IPC sin `version` (no preparado → disco). Crate: `old_content_requests_default_to_saved_version` (staged, deserialización y lectura) | PASS |
| Archivo nuevo preparado con `version: Previous` → estado tipado, no error (decisión del director) | `returns_typed_intent_to_add…` pide `Previous` sobre un archivo nuevo y devuelve `NoPrevious`. No hay prueba dedicada de archivo nuevo regular | PASS (indirecto) |
| Bindings sin deriva tras regenerar | `typescript_bindings_are_up_to_date` (`src-tauri/src/lib.rs:485`) regenera `src/bindings.ts` antes de comparar. Pasa, y `git diff --exit-code src/bindings.ts` da 0 después | PASS |
| Gates del paquete | Todos con exit 0 (ver Suites) | PASS |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `cargo fmt --all --check` | 0 | Sin diferencias |
| `cargo clippy --workspace --all-targets -- -D warnings` | 0 | Sin warnings ni errores |
| `cargo test --workspace` | 0 | gitcanvas (lib): 81 passed. gitcanvas-core (lib): 141 passed, 1 ignored. Pruebas de integración: todas ok (worktree 17 passed; stash 30 passed, 2 ignored; side_effect_audit 0 tests sin feature `e2e`) |
| `command npm run typecheck` | 0 | Sin errores |
| `command npm run lint` | 0 | Sin errores |
| `command npm run format:check` | 0 | Sin diferencias |
| `command npm test` | 0 | Test Files 108 passed (108); Tests 1000 passed (1000) |
| `python3 .dcl/dcl.py doc-check` | 0 | Sin errores |
| `git diff --exit-code src/bindings.ts` | 0 | Sin deriva tras la regeneración de `cargo test --workspace` |
| `cargo test -p gitcanvas --lib -- worktree_content_command_accepts_previous typescript_bindings_are_up_to_date` | 0 | 2 passed |
| `cargo test -p gitcanvas-core --test worktree -- staged_blob old_content stale_revision reads_previous rejects_unresolved returns_typed reads_the_index a_staged_file` | 0 | 8 passed |

### Hallazgos

1. **Alto. Cobertura IPC incompleta frente a la aceptación.** Evidencia: la aceptación pide pruebas "en el crate … y en IPC" para los casos 39, 41, 57 y 58. Solo existe `repository_tests.rs:139`, que cubre anterior preparado (HEAD) y guardado no preparado (disco). Faltan por IPC: revisión caducada (41), estados tipados de Previous (57) y renombre con `previous_path` distinto de `path` (58). Impacto: el criterio de IPC no está demostrado para tres casos; el comportamiento sí está probado en el crate. Siguiente acción (Constructor): añadir pruebas IPC para revisión caducada, un estado Previous (p. ej. conflicto o TooLarge) y un renombre real.
2. **Medio. Caso 41: relectura no probada.** Evidencia: `stale_revision_is_rejected_for_worktree_content` solo prueba el rechazo. Impacto: "relectura como hoy" no está verificada. Siguiente acción: prueba que edite el archivo, relea con la revisión nueva y reciba el contenido actualizado.
3. **Bajo. Archivo nuevo regular con `version: Previous`.** Evidencia: `NoPrevious` se ejerce solo a través del intent-to-add. Impacto: la decisión del director está cubierta de forma indirecta. Siguiente acción: prueba dedicada con un archivo nuevo preparado que no existe en HEAD.
4. **Bajo, para decisión del Arquitecto. Renombre con conflicto.** Evidencia: en `get_worktree_file_content`, la comprobación de conflicto usa `content_path` (el `previous_path` en el lado anterior), no `path`. Impacto: si el conflicto está en el nuevo path, el lado anterior devuelve el texto de HEAD en lugar de `Conflict`. Puede ser correcto (HEAD no está en conflicto) o no; no hay prueba que lo fije. Siguiente acción: decidir y, si procede, cubrirlo con una prueba.
5. **Informativo. Baseline de `side_effect_audit` (hallazgo de TASKS.md).** El Constructor afirma que `cargo test -p gitcanvas-core --features e2e --test side_effect_audit` falla en `93b4d96` por `PermissionDenied`. No lo ejecuté; está fuera del paquete. Queda como límite.

## Límites y gates pendientes

- **Ejecutado y verificado:** todos los comandos del paquete (tabla Suites, exit 0), más las pruebas dirigidas listadas arriba. Árbol limpio después de la revisión.
- **No ejecutado:** `side_effect_audit` con feature `e2e` y la comparación con el baseline `93b4d96` (hallazgo 5). No leí el plan completo, los ADR ni CLAUDE.md; los criterios vienen del paquete.
- **No verificado, con gate propuesto** (el número `Vxx` lo asigna el Mantenedor):
  - `Vxx-VERIFY` (MV-13, IPC caso 41): `get_worktree_file_content` por IPC con `expected_revision` caducada devuelve `WorktreeChanged`.
  - `Vxx-VERIFY` (MV-13, caso 41 relectura): tras una edición real, la relectura devuelve el contenido nuevo.
  - `Vxx-VERIFY` (MV-13, IPC caso 57): estados tipados con `version: Previous` (conflicto, binario o TooLarge) por IPC, sin leer el lado equivocado.
  - `Vxx-VERIFY` (MV-13, IPC caso 58): renombre preparado por IPC con `previous_path` distinto de `path`.
  - `Vxx-VERIFY` (MV-13, e2e): `side_effect_audit` con `--features e2e` en un entorno con loopback, comparado con el baseline `93b4d96`.
- **Modelo o agente efectivo:** no declarado en el paquete ni observable desde la herramienta.
