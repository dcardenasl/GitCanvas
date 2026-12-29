## Veredicto: PASS

**Tarea:** EL-5  
**Revisión:** 1  
**Baseline revisado:** `5fc7bab9adcc5c7ac44966473ab39d319762e3d1..74c564ff1ea864d6ad061dcc4c93313d88dabdcd`  
**Alcance:** Descartar un stash, registrarlo para recuperación y deshacer el descarte.

### Contexto recibido

- Plan y aceptación: EL-5, plan `docs/plan/2026-12-16-v0.11-implementacion.md`.
- Diff y baseline: cambios en `crates/gitcanvas-core/src/stash_write.rs` y `crates/gitcanvas-core/tests/stash_write.rs`; baseline inicial `5fc7bab9adcc5c7ac44966473ab39d319762e3d1`.
- Contexto adicional del entorno QA: paquete limpio del runner. No se ejecutaron comandos durante esta revisión.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | Descartar elimina el stash y lo registra con mensaje y SHA. | `crates/gitcanvas-core/tests/stash_write.rs`, `drop_removes_and_records_the_stash`: `assert_eq!(dropped, id)`, `assert!(message.contains("keep me"))`, `assert!(stash_messages(&fixture).is_empty())`, y aserciones de tipo, SHA y mensaje de la entrada de recuperación. El diff registra antes de descartar. | PASS | no |
| C2 | Con otros worktrees que lo ven se avisa que el stash es compartido. | `crates/gitcanvas-core/tests/stash_write.rs`, `drop_warns_about_other_worktrees`: `assert_eq!(shared_with.len(), 1, ...)` y `assert!(shared_with[0].contains("linked"), ...)`. | PASS | no |
| C3 | Descartar con un SHA obsoleto se rechaza sin escribir. | `crates/gitcanvas-core/tests/stash_write.rs`, `drop_refuses_a_stale_sha`: comprueba `DropStashOutcome::Changed`, que quedan dos stashes y que la lista y el archivo de recuperación no se escribieron. | PASS | no |
| C4 | Deshacer devuelve el stash como el más reciente. | `crates/gitcanvas-core/tests/stash_write.rs`, `undo_drop_restores_the_newest_stash`: comprueba `UndoDropOutcome::Restored`, `newest_id(&fixture) == newer`, el orden/mensaje y que la entrada de recuperación se eliminó. | PASS | no |
| C5 | Deshacer con el objeto ya recogido se rechaza como no recuperable. | `crates/gitcanvas-core/tests/stash_write.rs`, `undo_drop_refuses_a_collected_object`: elimina las referencias de recuperación, ejecuta `git reflog expire` y `git gc`, y comprueba `UndoDropOutcome::NotRecoverable` y que la lista de stashes sigue vacía. | PASS | no |
| C6 | Si no se puede registrar, el stash no se descarta. | `crates/gitcanvas-core/tests/stash_write.rs`, `drop_is_refused_without_a_recovery_entry`: comprueba error, stash y SHA conservados y cero referencias de recuperación. | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test && npm run lint && cargo test -p gitcanvas-core --test stash_write -- --exact drop_removes_and_records_the_stash && cargo test -p gitcanvas-core --test stash_write -- --exact drop_warns_about_other_worktrees && cargo test -p gitcanvas-core --test stash_write -- --exact drop_refuses_a_stale_sha && cargo test -p gitcanvas-core --test stash_write -- --exact undo_drop_restores_the_newest_stash && cargo test -p gitcanvas-core --test stash_write -- --exact undo_drop_refuses_a_collected_object && cargo test -p gitcanvas-core --test stash_write -- --exact drop_is_refused_without_a_recovery_entry` | No adjunto | La matriz lo identifica como comando de aceptación; no hay una salida individual adjunta para esta cadena. |
| `npm test` | 0 | PASS; 113 archivos de prueba y 1097 pruebas pasaron. |
| `npm run lint` | 0 | PASS; `eslint . --max-warnings=0`. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact drop_removes_and_records_the_stash` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact drop_warns_about_other_worktrees` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact drop_refuses_a_stale_sha` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact undo_drop_restores_the_newest_stash` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact undo_drop_refuses_a_collected_object` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact drop_is_refused_without_a_recovery_entry` | 0 | PASS; 1 prueba pasó. |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | PASS; el perfil completo adjunto terminó con código 0. |

### Hallazgos

Ninguno.

## Observaciones no bloqueantes

Ninguna.

## Límites y gates pendientes

- No se ejecutaron comandos durante esta revisión. Se registran las salidas adjuntas del runner; no se atribuyen a una ejecución propia.
- No quedan puntos de aceptación sin verificar; no se propone gate `Vxx-VERIFY`.

C1: PASS  
C2: PASS  
C3: PASS  
C4: PASS  
C5: PASS  
C6: PASS

```dcl.qa/1
{"dcl":"qa/1","veredicto":"PASS","criterios":[{"id":"C1","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs, drop_removes_and_records_the_stash: aserciones de ID, mensaje, eliminación del stash y registro de recuperación; salida adjunta del test, código 0.","accion":"ninguna"},{"id":"C2","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs, drop_warns_about_other_worktrees: aserciones de cantidad y raíz del worktree compartido; salida adjunta del test, código 0.","accion":"ninguna"},{"id":"C3","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs, drop_refuses_a_stale_sha: aserciones de Changed, stashes conservados y ausencia de registro; salida adjunta del test, código 0.","accion":"ninguna"},{"id":"C4","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs, undo_drop_restores_the_newest_stash: aserciones de Restored, stash más reciente y eliminación del registro; salida adjunta del test, código 0.","accion":"ninguna"},{"id":"C5","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs, undo_drop_refuses_a_collected_object: objeto recogido y aserciones de NotRecoverable y lista vacía; salida adjunta del test, código 0.","accion":"ninguna"},{"id":"C6","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs, drop_is_refused_without_a_recovery_entry: aserciones de error, stash conservado y cero referencias; salida adjunta del test, código 0.","accion":"ninguna"}],"hallazgos":[]}
```
