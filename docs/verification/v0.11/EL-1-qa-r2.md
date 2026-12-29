## Veredicto: FAIL

**Tarea:** EL-1  
**Revisión:** 2  
**Baseline revisado:** `32dd177a7ccda02bfdbc16de04ef37e1b71b77bc..f10eecb4bff15bd64465920828dbf6d3a23418b9`  
**Alcance:** Revisión correctiva de C1–C9, incluidos los hallazgos H1 y H2 de la revisión anterior.

### Contexto recibido

- Plan y aceptación: tarea EL-1 del plan v0.11; criterios C1–C9.
- Diff y baseline: diff adjunto por el runner, revisado hasta `f10eecb4bff15bd64465920828dbf6d3a23418b9`.
- Contexto adicional del entorno QA: informe íntegro de la revisión previa, ronda 1. H1 (C1) sigue pendiente. La corrección de la expulsión de referencias resuelve H2; la ruta de `remove` aún puede dejar una referencia si falla el borrado.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | El registro acepta una entrada de descarte o eliminación con tipo, SHA, nombre o mensaje y fecha. | `crates/gitcanvas-core/tests/recovery.rs`, `records_entry_with_kind_sha_name_and_date`: invoca `RecoveryStore::record` directamente y comprueba tipo, SHA, nombre y fecha. No demuestra que las operaciones de descarte o eliminación llamen al registro. `src-tauri/src/data_dir.rs:45` indica que se conectará en tareas futuras. | FAIL | sí |
| C2 | Con más de 20 entradas se retira la más antigua. | `crates/gitcanvas-core/tests/recovery.rs`, `keeps_only_the_latest_twenty`: las aserciones comprueban `MAX_ENTRIES`, que la primera entrada conservada sea `b1` y que queden 20 referencias. El PASS previo no se reabrió: la corrección de C7 no cambia este comportamiento. | PASS | no |
| C3 | Una entrada cuyo objeto ya no existe queda marcada no recuperable. | `crates/gitcanvas-core/tests/recovery.rs`, `marks_collected_object_as_unrecoverable`: `assert_eq!(flags, vec![("lost", false), ("kept", true)])`. El PASS previo no se reabrió; no hay cambio de conducta en esta ruta. | PASS | no |
| C4 | Un archivo ilegible se aparta, se informa y se empieza uno nuevo. | `crates/gitcanvas-core/tests/recovery.rs`, `ignores_an_unreadable_record`: comprueba lista vacía y aviso, verifica que el contenido ilegible quedó apartado y después comprueba que se crea una entrada nueva. El PASS previo no se reabrió; no hay cambio de conducta en esta ruta. | PASS | no |
| C5 | Dos repositorios distintos tienen registros aislados y los worktrees de uno lo comparten. | `crates/gitcanvas-core/tests/recovery.rs`, `isolates_records_by_common_directory`: comprueba igualdad de ruta y registro entre worktree y repositorio principal, y rutas distintas para otro repositorio. El PASS previo no se reabrió; no hay cambio de conducta en esta ruta. | PASS | no |
| C6 | Cada entrada crea una referencia en `refs/gitcanvas/recovery/` y su objeto sobrevive a un `gc`. | `crates/gitcanvas-core/tests/recovery.rs`, `recovery_ref_keeps_the_object_through_gc`: comprueba el prefijo de la referencia y que el objeto registrado sobrevive al GC, mientras el objeto de control desaparece. El PASS previo no se reabrió; no hay cambio de conducta en esta ruta. | PASS | no |
| C7 | Al salir del registro o deshacerse, la referencia se borra. | `crates/gitcanvas-core/tests/recovery.rs`, `evicted_and_undone_entries_drop_their_ref`: verifica borrado normal al expulsar y al deshacer. En `crates/gitcanvas-core/src/recovery.rs:253`, `remove` persiste primero la entrada removida y luego propaga el posible error de `delete_ref`; si ese borrado falla, la referencia queda aunque la entrada ya no está en el registro. | FAIL | sí |
| C8 | Si no se puede escribir la referencia o la entrada, se devuelve un error que impide la operación. | `crates/gitcanvas-core/tests/recovery.rs`, `refuses_when_the_record_cannot_be_written`: comprueba error al no poder escribir el registro y ausencia de referencias. `record` también limpia la referencia nueva si falla `write_atomic`. El PASS previo no se reabrió; no hay regresión visible. | PASS | no |
| C9 | Las referencias de recuperación no aparecen en el gráfico ni en los listados. | `crates/gitcanvas-core/tests/recovery.rs`, `recovery_refs_are_hidden_from_history_and_lists`: comprueba exclusión de ramas, raíces, commits y referencias, y rechazo de una referencia explícita. El PASS previo no se reabrió; no hay cambio de conducta en esta ruta. | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | PASS; 113 archivos y 1097 pruebas pasaron. |
| `npm run lint` | 0 | PASS. |
| `cargo test -p gitcanvas-core --test recovery -- --exact records_entry_with_kind_sha_name_and_date` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test recovery -- --exact keeps_only_the_latest_twenty` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test recovery -- --exact marks_collected_object_as_unrecoverable` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test recovery -- --exact ignores_an_unreadable_record` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test recovery -- --exact isolates_records_by_common_directory` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test recovery -- --exact recovery_ref_keeps_the_object_through_gc` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test recovery -- --exact evicted_and_undone_entries_drop_their_ref` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test recovery -- --exact refuses_when_the_record_cannot_be_written` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test recovery -- --exact recovery_refs_are_hidden_from_history_and_lists` | 0 | PASS; 1 prueba pasó. |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | El runner registró código 0 para el perfil completo; no adjuntó un resumen de salida de ese perfil. |

### Hallazgos

- **Bloqueante, C1 (H1, persiste).** `src-tauri/src/data_dir.rs:45` deja la conexión del registro para tareas futuras; la prueba `records_entry_with_kind_sha_name_and_date` llama directamente a `RecoveryStore::record`. Impacto: el diff no demuestra que una operación de descarte o eliminación registre su entrada. **Siguiente acción: el Constructor debe conectar el registro con las operaciones de descarte/eliminación cubiertas por la tarea y probar esas rutas.**
- **Bloqueante, C7 (H2, resuelto).** La ruta de expulsión ahora comprueba el error de `delete_ref` y restaura las referencias ya borradas antes de devolverlo. **Siguiente acción:** ninguno para H2.
- **Bloqueante, C7 (H3, nuevo).** `crates/gitcanvas-core/src/recovery.rs:253` escribe el registro sin la entrada y luego propaga el fallo de `delete_ref`. Impacto: si falla el borrado, queda una referencia de recuperación para una entrada retirada. **Siguiente acción: el Constructor debe hacer que la retirada y el borrado de la referencia no dejen el registro y las referencias en estados discordantes ante un error.**

## Observaciones no bloqueantes

- Ninguna.

## Límites y gates pendientes

- No ejecuté comandos; códigos y resultados de Suites son los adjuntos por el runner.
- No propongo gates `Vxx-VERIFY`: los criterios pendientes tienen defectos corregibles dentro de la aceptación y corresponden al Constructor.

C1: FAIL  
C2: PASS  
C3: PASS  
C4: PASS  
C5: PASS  
C6: PASS  
C7: FAIL  
C8: PASS  
C9: PASS

```dcl.qa/1
{"dcl":"qa/1","veredicto":"FAIL","criterios":[{"id":"C1","resultado":"FAIL","responsable":"constructor","evidencia":"src-tauri/src/data_dir.rs:45 indica que la conexión se hará en tareas futuras; crates/gitcanvas-core/tests/recovery.rs, records_entry_with_kind_sha_name_and_date, solo llama directamente a RecoveryStore::record y no comprueba una operación de descarte o eliminación integrada.","accion":"Conectar el registro con las operaciones de descarte/eliminación de la tarea y probar esas rutas."},{"id":"C2","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/recovery.rs, keeps_only_the_latest_twenty: comprueba el límite MAX_ENTRIES, que la primera entrada conservada sea b1 y que queden MAX_ENTRIES referencias.","accion":"ninguno"},{"id":"C3","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/recovery.rs, marks_collected_object_as_unrecoverable: assert_eq!(flags, vec![(\"lost\", false), (\"kept\", true)]).","accion":"ninguno"},{"id":"C4","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/recovery.rs, ignores_an_unreadable_record: comprueba aviso, archivo apartado y creación de un registro nuevo.","accion":"ninguno"},{"id":"C5","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/recovery.rs, isolates_records_by_common_directory: comprueba ruta y registro compartidos por worktree y aislamiento del otro repositorio.","accion":"ninguno"},{"id":"C6","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/recovery.rs, recovery_ref_keeps_the_object_through_gc: comprueba prefijo de referencia y objeto conservado tras gc, con objeto de control que desaparece.","accion":"ninguno"},{"id":"C7","resultado":"FAIL","responsable":"constructor","evidencia":"crates/gitcanvas-core/src/recovery.rs:253 escribe el registro sin la entrada antes de llamar a delete_ref; si falla el borrado, la referencia queda aunque la entrada salió del registro.","accion":"Hacer que remove gestione el fallo del borrado sin dejar una referencia para una entrada retirada."},{"id":"C8","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/recovery.rs, refuses_when_the_record_cannot_be_written: comprueba que el fallo de escritura devuelve error y no deja referencia; record limpia la referencia nueva si falla write_atomic.","accion":"ninguno"},{"id":"C9","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/recovery.rs, recovery_refs_are_hidden_from_history_and_lists: comprueba exclusión del gráfico/listados y rechazo de referencia explícita.","accion":"ninguno"}],"hallazgos":[{"id":"H1","criterio":"C1","bloqueante":true,"responsable":"constructor","detalle":"El diff añade una API de registro, pero no la conecta con las operaciones de descarte o eliminación; la prueba solo registra directamente."},{"id":"H2","criterio":"C7","bloqueante":true,"responsable":"constructor","detalle":"Resuelto: la expulsión ahora maneja el fallo al borrar una referencia y restaura las referencias ya borradas antes de devolver el error.","estado":"resuelto"},{"id":"H3","criterio":"C7","bloqueante":true,"responsable":"constructor","detalle":"remove persiste la retirada de la entrada antes de borrar su referencia; si delete_ref falla, queda una referencia persistente para una entrada que ya no está en el registro."}]}
```
