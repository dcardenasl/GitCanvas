# Informe de QA de tarea

## Veredicto: FAIL

**Tarea:** EL-1  
**Revisión:** 1  
**Baseline revisado:** `646fc0361397fa782fb775c136fb0ae0af639607..4cc1d84eb1628098b19f72cfd917f70e2aeae6f2`  
**Alcance:** Revisión del diff y de las salidas adjuntas para los criterios C1–C9.

### Contexto recibido

- Plan y aceptación: EL-1, plan v0.11; matriz de nueve criterios.
- Diff y baseline: diff entregado contra el baseline indicado; SHA revisado `4cc1d84eb1628098b19f72cfd917f70e2aeae6f2`.
- Contexto adicional del entorno QA: ninguno.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | Descartar o eliminar guarda una entrada con tipo, SHA, nombre o mensaje y fecha. | `crates/gitcanvas-core/tests/recovery.rs`, `records_entry_with_kind_sha_name_and_date`: aserciones sobre `entry.kind`, `entry.sha`, `entry.name` y `recorded_at`. La prueba llama directamente a `store.record`; el diff no conecta esa API con una operación de descarte o eliminación. `src-tauri/src/data_dir.rs:45` documenta que la conexión se hará en tareas posteriores. | FAIL | sí |
| C2 | Con más de 20 entradas se retira la más antigua. | `crates/gitcanvas-core/tests/recovery.rs`, `keeps_only_the_latest_twenty`: `assert_eq!(list.entries.len(), MAX_ENTRIES)` y `assert_eq!(list.entries[0].name, "b1")`. | PASS | no |
| C3 | Una entrada cuyo objeto ya no existe queda marcada no recuperable. | `crates/gitcanvas-core/tests/recovery.rs`, `marks_collected_object_as_unrecoverable`: `assert_eq!(flags, vec![("lost", false), ("kept", true)])`. | PASS | no |
| C4 | Un archivo ilegible se aparta, se informa y se empieza uno nuevo. | `crates/gitcanvas-core/tests/recovery.rs`, `ignores_an_unreadable_record`: comprueba lista vacía y aviso, que el contenido ilegible fue apartado y que un registro nuevo funciona. | PASS | no |
| C5 | Repositorios distintos tienen registros aislados y los worktrees de uno los comparten. | `crates/gitcanvas-core/tests/recovery.rs`, `isolates_records_by_common_directory`: comprueba que el worktree comparte ruta y entrada; el otro repositorio tiene una ruta distinta y lista vacía. | PASS | no |
| C6 | Cada entrada crea una referencia en `refs/gitcanvas/recovery/` y su objeto sobrevive a un `gc`. | `crates/gitcanvas-core/tests/recovery.rs`, `recovery_ref_keeps_the_object_through_gc`: comprueba prefijo de referencia, existencia del commit protegido tras `gc` y que el objeto de control sin referencia desapareció. | PASS | no |
| C7 | Al salir del registro o deshacerse, la referencia se borra. | `crates/gitcanvas-core/tests/recovery.rs`, `evicted_and_undone_entries_drop_their_ref`: comprueba la eliminación tras expulsión y tras `remove`. Sin embargo, `crates/gitcanvas-core/src/recovery.rs:203` ignora el error de borrar la referencia expulsada, así que el código no garantiza el criterio cuando esa eliminación falla. | FAIL | sí |
| C8 | Si no se puede escribir la referencia o la entrada, se devuelve un error que impide la operación. | `crates/gitcanvas-core/tests/recovery.rs`, `refuses_when_the_record_cannot_be_written`: comprueba error al fallar la escritura del registro y ausencia de referencia; también comprueba SHA inválido u objeto inexistente. En el código, el error de `repo.reference` se propaga y un fallo de `write_atomic` elimina la referencia recién creada antes de devolver error. | PASS | no |
| C9 | Las referencias de recuperación no aparecen en el gráfico ni en los listados. | `crates/gitcanvas-core/tests/recovery.rs`, `recovery_refs_are_hidden_from_history_and_lists`: comprueba exclusión de ramas, raíces, commits y referencias; además verifica que pedir explícitamente una referencia de recuperación devuelve `InvalidInput`. | PASS | no |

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
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | El runner informa código 0 para el perfil completo. |

### Hallazgos

- **Bloqueante, C1.** Evidencia: `src-tauri/src/data_dir.rs:45` indica que el registro se conectará en tareas futuras; la prueba de aceptación solo llama a `RecoveryStore::record` directamente. Impacto: descartar o eliminar no guarda una entrada mediante una operación integrada en el diff. **Siguiente acción: el Constructor debe conectar el registro a las operaciones de descarte/eliminación cubiertas por la tarea y probar esas rutas.**
- **Bloqueante, C7.** Evidencia: `crates/gitcanvas-core/src/recovery.rs:203` descarta el resultado de `delete_ref` para entradas expulsadas. Impacto: si falla el borrado, la referencia queda aunque la entrada ya salió del registro. **Siguiente acción: el Constructor debe manejar el error de borrado para que la expulsión no incumpla el criterio.**

## Observaciones no bloqueantes

- Ninguna.

## Límites y gates pendientes

- No ejecuté comandos. Las suites y el perfil completo se registran según las salidas adjuntas por el runner.
- No quedan puntos sin verificar que requieran un gate `Vxx-VERIFY`.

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
{"dcl":"qa/1","veredicto":"FAIL","criterios":[{"id":"C1","resultado":"FAIL","responsable":"constructor","evidencia":"src-tauri/src/data_dir.rs:45 indica que la conexión se hará en tareas futuras; la prueba records_entry_with_kind_sha_name_and_date solo llama directamente a RecoveryStore::record.","accion":"Conectar el registro con las operaciones de descarte/eliminación de la tarea y probar esas rutas."},{"id":"C2","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/recovery.rs, keeps_only_the_latest_twenty: comprueba MAX_ENTRIES y que la primera entrada conservada sea b1.","accion":"ninguno"},{"id":"C3","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/recovery.rs, marks_collected_object_as_unrecoverable: assert_eq!(flags, vec![(\"lost\", false), (\"kept\", true)]).","accion":"ninguno"},{"id":"C4","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/recovery.rs, ignores_an_unreadable_record: comprueba aviso, archivo apartado y creación de un registro nuevo.","accion":"ninguno"},{"id":"C5","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/recovery.rs, isolates_records_by_common_directory: comprueba ruta y registro compartidos por worktree y aislamiento del otro repositorio.","accion":"ninguno"},{"id":"C6","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/recovery.rs, recovery_ref_keeps_the_object_through_gc: comprueba prefijo de referencia y objeto conservado tras gc.","accion":"ninguno"},{"id":"C7","resultado":"FAIL","responsable":"constructor","evidencia":"crates/gitcanvas-core/src/recovery.rs:203 ignora el error de delete_ref al expulsar entradas; la referencia puede quedar tras salir la entrada del registro.","accion":"Manejar el error de borrado para que la expulsión no deje referencias de entradas retiradas."},{"id":"C8","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/recovery.rs, refuses_when_the_record_cannot_be_written; además recovery.rs propaga el fallo de crear referencia y limpia la referencia si falla write_atomic.","accion":"ninguno"},{"id":"C9","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/recovery.rs, recovery_refs_are_hidden_from_history_and_lists: comprueba exclusión de gráfico/listados y rechazo de referencia explícita.","accion":"ninguno"}],"hallazgos":[{"id":"H1","criterio":"C1","bloqueante":true,"responsable":"constructor","detalle":"El diff añade una API de registro, pero no la conecta con las operaciones de descarte o eliminación; la prueba solo registra directamente."},{"id":"H2","criterio":"C7","bloqueante":true,"responsable":"constructor","detalle":"La eliminación de referencias de entradas expulsadas ignora el error y puede dejar una referencia persistente."}]}
```
