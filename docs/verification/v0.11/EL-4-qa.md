## Veredicto: PASS

**Tarea:** EL-4  
**Revisión:** 1  
**Baseline revisado:** `8945f0b6723a1b0fb3217288ed6d5356d52cb35f..0304290713d0bf22753a43a4025904bfd7d32e7a`  
**Alcance:** Aplicar y quitar stashes, conservarlos ante rechazo o fallo al quitarlos, manejar `index.lock` ajeno y registrar el stash quitado para poder deshacerlo.

### Contexto recibido

- Plan y aceptación: EL-4 de `docs/plan/2026-12-16-v0.11-implementacion.md`; cinco criterios de aceptación C1–C5.
- Diff y baseline: `stash_write.rs` y `tests/stash_write.rs`; baseline asignado automáticamente por DCL. El diff recibido cubre esos archivos.
- Contexto adicional del entorno QA: ninguno.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | Aplicar y quitar con éxito retira el stash de la lista. | `crates/gitcanvas-core/tests/stash_write.rs`, prueba `pop_removes_the_stash_after_applying`: `assert!(matches!(... PopStashOutcome::Popped ...))`, `assert_eq!(read(&fixture, "a.txt"), "popped\n")` y `assert!(stash_messages(&fixture).is_empty())`. El flujo `pop_stash` aplica, verifica el árbol y llama a `drop_stash`. | PASS | no |
| C2 | Si la aplicación se rechaza, el stash no se quita. | `crates/gitcanvas-core/tests/stash_write.rs`, prueba `pop_keeps_the_stash_when_refused`: comprueba `PopStashOutcome::Refused`, el motivo `ApplyRefusal::LocalChanges`, el contenido local intacto, `assert_eq!(newest_id(&fixture), id)` y que no se creó una entrada de recuperación. | PASS | no |
| C3 | Si quitar falla tras aplicar bien, el stash queda y se informa. | `crates/gitcanvas-core/tests/stash_write.rs`, prueba `pop_reports_a_failed_removal`: comprueba `PopStashOutcome::NotRemoved`, el ID conservado, detalle no vacío, cambios aplicados y `assert_eq!(newest_id(&fixture), id)`. | PASS | no |
| C4 | Un `index.lock` ajeno se informa como operación en curso y no se borra. | `crates/gitcanvas-core/tests/stash_write.rs`, prueba `foreign_index_lock_is_reported_and_kept`: comprueba que `pop_stash` y `apply_stash` devuelven `AppError::RepositoryBusy`, que el contenido del lock sigue siendo `held by another process` y que el stash y el archivo de trabajo permanecen intactos. | PASS | no |
| C5 | El stash quitado queda registrado y se puede deshacer. | `crates/gitcanvas-core/tests/stash_write.rs`, prueba `pop_records_the_removed_stash`: comprueba el mensaje, la entrada de recuperación y su SHA; después llama a `undo_drop_stash` y verifica `UndoDropOutcome::Restored` con el ID original y que el stash vuelve a la lista. | PASS | no |

## Suites

Los comandos y resultados siguientes son salidas adjuntas del runner; no se ejecutaron durante esta revisión.

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | PASS; 113 archivos y 1097 pruebas pasaron. |
| `npm run lint` | 0 | PASS; lint terminó sin errores. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact pop_removes_the_stash_after_applying` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact pop_keeps_the_stash_when_refused` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact pop_reports_a_failed_removal` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact foreign_index_lock_is_reported_and_kept` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact pop_records_the_removed_stash` | 0 | PASS; 1 prueba pasó. |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | PASS; el perfil completo adjunto terminó con código 0. |

### Hallazgos

Ninguno.

## Observaciones no bloqueantes

Ninguna.

## Límites y gates pendientes

No se ejecutaron comandos en esta revisión. Se revisaron el diff, el código y las salidas adjuntas del runner; las pruebas citadas y el perfil completo constan allí con código de salida 0. No quedan puntos de aceptación sin verificar ni gates `Vxx-VERIFY` pendientes.

C1: PASS  
C2: PASS  
C3: PASS  
C4: PASS  
C5: PASS

```dcl.qa/1
{"dcl":"qa/1","veredicto":"PASS","criterios":[{"id":"C1","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs, pop_removes_the_stash_after_applying: asserts Popped, contenido aplicado y lista vacía; salida adjunta del comando exacto, código 0.","accion":"ninguno"},{"id":"C2","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs, pop_keeps_the_stash_when_refused: asserts Refused, motivo y rutas, archivo local intacto, stash conservado y sin entrada de recuperación; salida adjunta del comando exacto, código 0.","accion":"ninguno"},{"id":"C3","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs, pop_reports_a_failed_removal: asserts NotRemoved, ID y detalle, cambios aplicados y stash conservado; salida adjunta del comando exacto, código 0.","accion":"ninguno"},{"id":"C4","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs, foreign_index_lock_is_reported_and_kept: asserts RepositoryBusy en pop y apply, contenido del lock intacto y stash conservado; salida adjunta del comando exacto, código 0.","accion":"ninguno"},{"id":"C5","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs, pop_records_the_removed_stash: asserts entrada de recuperación con SHA original y restauración mediante undo_drop_stash; salida adjunta del comando exacto, código 0.","accion":"ninguno"}],"hallazgos":[]}
```
