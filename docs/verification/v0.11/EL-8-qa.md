## Veredicto: PASS

**Tarea:** EL-8  
**Revisión:** primera revisión  
**Baseline revisado:** `bc685b89f7c9d9d8b43a40a644b569aa00b4ff87..44708b6f1fd809f8b33b23baa6c2e020e750b523`  
**Alcance:** guardar y cambiar de rama, conservar el stash si falla el cambio, no reaplicarlo, serializar escrituras y mantener los bindings.

### Contexto recibido

- Plan y aceptación: tarea EL-8 del plan v0.11; cinco criterios C1–C5.
- Diff y baseline: diff recibido desde el baseline `bc685b89f7c9d9d8b43a40a644b569aa00b4ff87`; SHA revisado `44708b6f1fd809f8b33b23baa6c2e020e750b523`.
- Contexto adicional del entorno QA: ninguno.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | Guardar y cambiar crea el stash, cambia de rama y deja el árbol limpio. | `cargo test -p gitcanvas-core --test stash_write -- --exact save_and_switch_stashes_then_checks_out` — salida adjunta: código 0, prueba PASS. En `crates/gitcanvas-core/tests/stash_write.rs`, `save_and_switch_stashes_then_checks_out` comprueba rama (`assert_eq!(head_name(&fixture), "feature")`), id y mensaje del stash, árbol limpio (`assert!(dirty_paths(&fixture).is_empty(), ...)`) y que el stash sigue listado. | PASS | no |
| C2 | Si el cambio falla tras guardar, el stash se conserva y se informa. | `cargo test -p gitcanvas-core --test stash_write -- --exact save_and_switch_keeps_the_stash_on_failure` — salida adjunta: código 0, prueba PASS. En `crates/gitcanvas-core/tests/stash_write.rs`, `save_and_switch_keeps_the_stash_on_failure` comprueba `SwitchFailed`, detalle no vacío, id del stash conservado, rama original activa y stash listado; también comprueba que una rama inexistente se rechaza antes de guardar. | PASS | no |
| C3 | Después de guardar y cambiar no se reaplica nada en la rama destino. | `cargo test -p gitcanvas-core --test stash_write -- --exact save_and_switch_never_reapplies` — salida adjunta: código 0, prueba PASS. En `crates/gitcanvas-core/tests/stash_write.rs`, `save_and_switch_never_reapplies` verifica el contenido de la rama destino, que `new.txt` no reaparece, árbol limpio y stash aún listado. | PASS | no |
| C4 | Dos escrituras simultáneas de la app se serializan o la segunda se rechaza por tiempo. | `cargo test -p gitcanvas-core --test stash_write -- --exact concurrent_writes_are_serialized` — salida adjunta: código 0, prueba PASS. En `crates/gitcanvas-core/tests/stash_write.rs`, `concurrent_writes_are_serialized` comprueba que la segunda escritura no entra mientras la primera retiene el lock (`recv_timeout(...).is_err()`) y que `peak == 1` al terminar. | PASS | no |
| C5 | Los bindings están al día y los comandos nuevos pasan la prueba de invariantes. | `cargo test -p gitcanvas --lib -- --exact tests::typescript_bindings_are_up_to_date` — salida adjunta: código 0, prueba PASS. En el diff, `src-tauri/src/lib.rs` registra los comandos de stash y ramas en el builder de Specta; `src/bindings.ts` incluye sus wrappers y tipos. La prueba indicada pasó según la salida adjunta. | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test && npm run lint && cargo test -p gitcanvas-core --test stash_write -- --exact save_and_switch_stashes_then_checks_out && cargo test -p gitcanvas-core --test stash_write -- --exact save_and_switch_keeps_the_stash_on_failure && cargo test -p gitcanvas-core --test stash_write -- --exact save_and_switch_never_reapplies && cargo test -p gitcanvas-core --test stash_write -- --exact concurrent_writes_are_serialized && cargo test -p gitcanvas --lib -- --exact tests::typescript_bindings_are_up_to_date` | 0 | El runner adjunta PASS para los comandos de aceptación constituyentes. |
| `npm test` | 0 | PASS; 113 archivos y 1097 pruebas pasaron. |
| `npm run lint` | 0 | PASS. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact save_and_switch_stashes_then_checks_out` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact save_and_switch_keeps_the_stash_on_failure` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact save_and_switch_never_reapplies` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact concurrent_writes_are_serialized` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas --lib -- --exact tests::typescript_bindings_are_up_to_date` | 0 | PASS; 1 prueba pasó. |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | Perfil completo adjunto por el runner con código 0. |

### Hallazgos

- Ninguno.

## Observaciones no bloqueantes

- Ninguna.

## Límites y gates pendientes

- No ejecuté comandos en esta revisión. Los códigos y resultados de la tabla corresponden a las salidas adjuntas por el runner.
- No quedan puntos de aceptación sin verificar ni gates `Vxx-VERIFY` pendientes.

C1: PASS  
C2: PASS  
C3: PASS  
C4: PASS  
C5: PASS

```json
{"dcl":"qa/1","veredicto":"PASS","criterios":[{"id":"C1","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs, save_and_switch_stashes_then_checks_out: comprueba stash, rama destino y árbol limpio; salida adjunta del comando exacto, código 0.","accion":"ninguna"},{"id":"C2","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs, save_and_switch_keeps_the_stash_on_failure: comprueba SwitchFailed, detalle, stash conservado y rama original; salida adjunta del comando exacto, código 0.","accion":"ninguna"},{"id":"C3","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs, save_and_switch_never_reapplies: comprueba contenido de destino, ausencia del archivo guardado reaplicado, árbol limpio y stash listado; salida adjunta del comando exacto, código 0.","accion":"ninguna"},{"id":"C4","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs, concurrent_writes_are_serialized: verifica que la segunda escritura espera y que peak == 1; salida adjunta del comando exacto, código 0.","accion":"ninguna"},{"id":"C5","resultado":"PASS","responsable":"ninguno","evidencia":"src-tauri/src/lib.rs registra los comandos en Specta y src/bindings.ts contiene sus bindings; tests::typescript_bindings_are_up_to_date pasó según la salida adjunta, código 0.","accion":"ninguna"}],"hallazgos":[]}
```
