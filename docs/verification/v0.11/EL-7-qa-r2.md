## Veredicto: PASS

**Tarea:** EL-7  
**Revisión:** segunda (correctiva)  
**Baseline revisado:** `1f8b9dd1c54c5335a2c4c3c1a6fdd5894d41f3d6..b9fe54dd41c5cc8259d77cef88b60448ddb32627`  
**Alcance:** eliminación de ramas locales, confirmación de cambios sin fusionar, protecciones frente a puntas obsoletas y deshacer la eliminación.

### Contexto recibido

- Plan y aceptación: EL-7, plan v0.11; siete criterios C1–C7.
- Diff y baseline: `crates/gitcanvas-core/src/branches.rs` y `crates/gitcanvas-core/tests/branches.rs`; commit revisado `b9fe54dd41c5cc8259d77cef88b60448ddb32627`.
- Contexto adicional del entorno QA: revisión previa con hallazgo H1 bloqueante en C4. El diff actual cambia el cálculo y la prueba de ese criterio: el recorrido marca el límite al alcanzar el conteo configurado, y la prueba espera ese resultado.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | Eliminar una rama ya alcanzable pide solo confirmación simple, la elimina y la registra. | `crates/gitcanvas-core/tests/branches.rs`, `delete_a_reachable_branch`: `assert!(!preview.unmerged)`, la eliminación se invoca con `confirm_unmerged: false`, y las aserciones comprueban que la rama desaparece y que existe una entrada de recuperación con el nombre y SHA esperados. Prueba adjunta: código 0, PASS. | PASS | no |
| C2 | La rama actual y las ramas con checkout en otro worktree se rechazan nombrando el worktree. | `crates/gitcanvas-core/tests/branches.rs`, `delete_refuses_current_and_checked_out_branches`: aserciones comprueban conflicto para la rama actual, mensaje con `` `linked` `` para la rama en otro worktree y ausencia de escrituras. Prueba adjunta: código 0, PASS. | PASS | no |
| C3 | Una rama sin fusionar exige confirmación con conteo y SHA de la punta. | `crates/gitcanvas-core/tests/branches.rs`, `delete_an_unmerged_branch_needs_confirmation`: `assert_eq!(preview.tip, side.to_string())`, `assert_eq!(preview.unmerged_commits, 1)`, `assert!(preview.unmerged)` y aserciones de que no hay escrituras antes de confirmar. Prueba adjunta: código 0, PASS. | PASS | no |
| C4 | Al alcanzar el límite del cálculo se trata como sin fusionar y se avisa. | `crates/gitcanvas-core/src/branches.rs`, cálculo de límite: el recorrido devuelve `limit_reached: true` cuando `count >= limit`. `crates/gitcanvas-core/tests/branches.rs`, `unmerged_check_is_conservative_at_its_limit`: el caso exacto comprueba `exact.limit_reached` y `exact.unmerged`; el caso truncado también comprueba ambos. Prueba adjunta: código 0, PASS. | PASS | no |
| C5 | Eliminar con un SHA de punta obsoleto se rechaza sin escribir. | `crates/gitcanvas-core/tests/branches.rs`, `delete_refuses_a_stale_tip`: comprueba conflicto para la punta obsoleta, conserva la punta original y verifica que no hay entradas ni referencias de recuperación. Prueba adjunta: código 0, PASS. | PASS | no |
| C6 | Deshacer recrea la rama en su SHA y se rechaza si el nombre existe. | `crates/gitcanvas-core/tests/branches.rs`, `undo_delete_recreates_the_branch`: comprueba conflicto cuando el nombre ya existe, luego verifica que la rama restaurada apunta al SHA original y que se retira la entrada de recuperación. Prueba adjunta: código 0, PASS. | PASS | no |
| C7 | Las referencias de recuperación no cuentan para “sin fusionar”. | `crates/gitcanvas-core/tests/branches.rs`, `unmerged_check_ignores_recovery_refs`: comprueba que refs de recuperación y stash no hacen que la rama parezca fusionada, mientras que una referencia remota sí cuenta. Prueba adjunta: código 0, PASS. | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | PASS; 113 archivos de prueba y 1097 pruebas pasaron. |
| `npm run lint` | 0 | PASS. |
| `cargo test -p gitcanvas-core --test branches -- --exact delete_a_reachable_branch` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test branches -- --exact delete_refuses_current_and_checked_out_branches` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test branches -- --exact delete_an_unmerged_branch_needs_confirmation` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test branches -- --exact unmerged_check_is_conservative_at_its_limit` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test branches -- --exact delete_refuses_a_stale_tip` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test branches -- --exact undo_delete_recreates_the_branch` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test branches -- --exact unmerged_check_ignores_recovery_refs` | 0 | PASS; 1 prueba pasó. |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | PASS; perfil completo adjunto por el runner. |

### Hallazgos

- **H1 — C4, resuelto.** El diff actual marca el límite cuando el conteo llega al límite y la prueba cubre el caso exacto mediante `assert!(exact.limit_reached)` y `assert!(exact.unmerged)`. La corrección satisface el criterio previamente fallido.

## Observaciones no bloqueantes

- Ninguna.

## Límites y gates pendientes

- No ejecuté comandos; los códigos y resultados de Suites son los adjuntos por el runner.
- No revisé el checkout ni verifiqué el SHA del checkout, el origen o el destino del commit.
- No quedan puntos de aceptación sin verificar; no propongo gates `Vxx-VERIFY`.

C1: PASS  
C2: PASS  
C3: PASS  
C4: PASS  
C5: PASS  
C6: PASS  
C7: PASS

```dcl.qa/1
{"dcl":"qa/1","veredicto":"PASS","criterios":[{"id":"C1","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/branches.rs, delete_a_reachable_branch: aserciones de preview alcanzable, eliminación sin confirmación de cambios sin fusionar, ausencia de la rama y entrada de recuperación; prueba adjunta con código 0.","accion":"ninguna"},{"id":"C2","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/branches.rs, delete_refuses_current_and_checked_out_branches: aserciones de conflicto para rama actual y mensaje con `linked` para el worktree; comprueba ausencia de escrituras; prueba adjunta con código 0.","accion":"ninguna"},{"id":"C3","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/branches.rs, delete_an_unmerged_branch_needs_confirmation: aserciones del SHA, conteo, estado sin fusionar y ausencia de escrituras antes de confirmar; prueba adjunta con código 0.","accion":"ninguna"},{"id":"C4","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/src/branches.rs: el cálculo marca el límite con count >= limit. crates/gitcanvas-core/tests/branches.rs, unmerged_check_is_conservative_at_its_limit: assert!(exact.limit_reached) y assert!(exact.unmerged); prueba adjunta con código 0.","accion":"ninguna"},{"id":"C5","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/branches.rs, delete_refuses_a_stale_tip: aserciones de conflicto, punta conservada y ausencia de entradas y referencias de recuperación; prueba adjunta con código 0.","accion":"ninguna"},{"id":"C6","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/branches.rs, undo_delete_recreates_the_branch: aserciones de conflicto por nombre existente, restauración en el SHA original y retirada de la entrada; prueba adjunta con código 0.","accion":"ninguna"},{"id":"C7","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/branches.rs, unmerged_check_ignores_recovery_refs: aserciones de que recovery refs y stash no fusionan la rama y que una referencia remota sí cuenta; prueba adjunta con código 0.","accion":"ninguna"}],"hallazgos":[{"id":"H1","criterio":"C4","bloqueante":true,"responsable":"constructor","estado":"resuelto","detalle":"La revisión previa encontró que alcanzar exactamente el límite no activaba el aviso. El diff actual usa count >= limit y la prueba unmerged_check_is_conservative_at_its_limit comprueba limit_reached y unmerged en el caso exacto."}],"contexto_adicional":"Revisión correctiva: H1 de la revisión previa queda resuelto. Los criterios que ya estaban PASS se conservan; el diff correctivo aborda C4.","comandos_no_ejecutados":"No ejecuté comandos; registré las salidas adjuntas por el runner.","limites":"No revisé el checkout ni verifiqué el SHA del checkout, el origen o el destino del commit. No hay puntos no verificados que requieran gate Vxx-VERIFY."}
```
