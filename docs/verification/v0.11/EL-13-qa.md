## Veredicto: PASS

**Tarea:** EL-13  
**Revisión:** 1  
**Baseline revisado:** `282bee354adfac3ddb4e5286cd2689a0ff4bb942..81349963d8e749a0c1b178464bd8cd1515527ed1`  
**Alcance:** Revisión del cambio para crear una rama desde un stash, incluyendo los seis criterios y sus casos negativos.

### Contexto recibido

- Plan y aceptación: EL-13, núcleo para crear una rama desde un stash; seis criterios de aceptación.
- Diff y baseline: cambios en `crates/gitcanvas-core/src/stash_write.rs` y `crates/gitcanvas-core/tests/stash_write.rs`; baseline inicial `282bee354adfac3ddb4e5286cd2689a0ff4bb942`, SHA revisado `81349963d8e749a0c1b178464bd8cd1515527ed1`.
- Contexto adicional del entorno QA: paquete limpio y salidas adjuntas por el runner. No ejecuté comandos.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | La rama nace en el commit base del stash, queda activa y recupera los cambios y lo preparado. | `branch_from_stash_applies_on_the_base_commit`: aserciones de `target == base`, HEAD en `rescue`, tip de la rama igual a `base`, contenido recuperado y estados `INDEX_MODIFIED` / `WT_MODIFIED` (`crates/gitcanvas-core/tests/stash_write.rs`, prueba del criterio). El flujo obtiene el padre del stash como base, crea y activa la rama y aplica el stash (`crates/gitcanvas-core/src/stash_write.rs`, `branch_from_stash`). Salida adjunta: código 0, prueba PASS. | PASS | no |
| C2 | Originada en aplicar, el stash se conserva. | `branch_from_apply_keeps_the_stash`: aserción de resultado `Applied` y comparación `newest_id(&fixture) == id` (`crates/gitcanvas-core/tests/stash_write.rs`). La ruta `BranchFromStashOrigin::Apply` aplica sin quitar el stash (`crates/gitcanvas-core/src/stash_write.rs`, `apply_on_branch`). Salida adjunta: código 0, prueba PASS. | PASS | no |
| C3 | Originada en aplicar y quitar, el stash se elimina y queda para deshacer. | `branch_from_pop_removes_and_records_the_stash`: comprueba resultado `Popped`, stash list vacío, entrada de recuperación con el SHA esperado y restauración mediante `undo_drop_stash` (`crates/gitcanvas-core/tests/stash_write.rs`). Salida adjunta: código 0, prueba PASS. | PASS | no |
| C4 | Con cambios sin commit se guardan antes en otro stash y no se reaplican. | `branch_from_stash_saves_local_changes_first`: comprueba `saved_local`, que la rama está activa, que el archivo aplicado contiene el cambio del stash, que el archivo sin seguimiento no reaparece, que quedan dos stashes y que el más nuevo es el guardado local (`crates/gitcanvas-core/tests/stash_write.rs`). La implementación guarda con `include_untracked: true` y pasa el índice desplazado al aplicar (`crates/gitcanvas-core/src/stash_write.rs`, `branch_from_stash`). Salida adjunta: código 0, prueba PASS. | PASS | no |
| C5 | Un nombre inválido o existente se rechaza sin escribir. | `branch_from_stash_refuses_invalid_names`: recorre `""`, `"bad name"`, `"a..b"` y `"main"`; comprueba error `InvalidInput` o `Conflict`, snapshot idéntico, HEAD sin cambio y stash/recovery sin cambios (`crates/gitcanvas-core/tests/stash_write.rs`). La validación y detección de rama existente ocurren antes de guardar cambios locales (`crates/gitcanvas-core/src/stash_write.rs`, `branch_from_stash`). Salida adjunta: código 0, prueba PASS. | PASS | no |
| C6 | Si falla a mitad, se informa y el stash se conserva. | `branch_from_stash_keeps_the_stash_on_failure`: comprueba resultado `Failed` con detalle, stash conservado y lock intacto; además, ante fallo de recuperación comprueba `NotRemoved`, cambios aplicados y stash conservado (`crates/gitcanvas-core/tests/stash_write.rs`). Las rutas de error devuelven un resultado descriptivo y no eliminan el stash antes de verificar la aplicación (`crates/gitcanvas-core/src/stash_write.rs`, `branch_from_stash` y `apply_on_branch`). Salida adjunta: código 0, prueba PASS. | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | PASS; 113 archivos y 1097 pruebas aprobadas. |
| `npm run lint` | 0 | PASS; ESLint terminó sin advertencias. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact branch_from_stash_applies_on_the_base_commit` | 0 | PASS; 1 prueba aprobada. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact branch_from_apply_keeps_the_stash` | 0 | PASS; 1 prueba aprobada. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact branch_from_pop_removes_and_records_the_stash` | 0 | PASS; 1 prueba aprobada. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact branch_from_stash_saves_local_changes_first` | 0 | PASS; 1 prueba aprobada. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact branch_from_stash_refuses_invalid_names` | 0 | PASS; 1 prueba aprobada. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact branch_from_stash_keeps_the_stash_on_failure` | 0 | PASS; 1 prueba aprobada. |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | PASS; el perfil completo adjunto terminó con código 0. |

### Hallazgos

Ninguno.

## Observaciones no bloqueantes

Ninguna.

## Límites y gates pendientes

- No ejecuté comandos; las suites y el perfil completo se registran según las salidas adjuntas del runner.
- No quedan puntos de aceptación sin verificar; no se propone ningún gate `Vxx-VERIFY`.

C1: PASS  
C2: PASS  
C3: PASS  
C4: PASS  
C5: PASS  
C6: PASS

```dcl.qa/1
{"dcl":"qa/1","veredicto":"PASS","criterios":[{"id":"C1","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs: branch_from_stash_applies_on_the_base_commit; comprueba base, rama activa, contenido y estados staged/unstaged. Salida adjunta: código 0.","accion":"ninguno"},{"id":"C2","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs: branch_from_apply_keeps_the_stash; comprueba resultado Applied y newest_id igual al id inicial. Salida adjunta: código 0.","accion":"ninguno"},{"id":"C3","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs: branch_from_pop_removes_and_records_the_stash; comprueba stash eliminado, recuperación registrada y undo restaurado. Salida adjunta: código 0.","accion":"ninguno"},{"id":"C4","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs: branch_from_stash_saves_local_changes_first; comprueba saved_local, archivo sin seguimiento ausente y dos stashes con el guardado local más reciente. Salida adjunta: código 0.","accion":"ninguno"},{"id":"C5","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs: branch_from_stash_refuses_invalid_names; comprueba errores para nombres inválidos/existente y snapshot, HEAD, stash y recovery sin cambios. Salida adjunta: código 0.","accion":"ninguno"},{"id":"C6","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs: branch_from_stash_keeps_the_stash_on_failure; comprueba detalle de error y stash conservado en fallos de checkout y recuperación. Salida adjunta: código 0.","accion":"ninguno"}],"hallazgos":[]}
```
