## Veredicto: FAIL

**Tarea:** EL-7  
**Revisión:** primera  
**Baseline revisado:** `1f8b9dd1c54c5335a2c4c3c1a6fdd5894d41f3d6..f5271761a85b572dad3988954912d6d7cfcf5fa3`  
**Alcance:** eliminación de ramas locales, confirmación de cambios sin fusionar, protección frente a puntas obsoletas y deshacer la eliminación.

### Contexto recibido

- Plan y aceptación: EL-7, según el plan v0.11 y la matriz C1..C7 entregada por el runner.
- Diff y baseline: `crates/gitcanvas-core/src/branches.rs` y `crates/gitcanvas-core/tests/branches.rs`; baseline inicial `1f8b9dd1c54c5335a2c4c3c1a6fdd5894d41f3d6`, SHA revisado `f5271761a85b572dad3988954912d6d7cfcf5fa3`.
- Contexto adicional del entorno QA: ninguno. No ejecuté comandos.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | Eliminar una rama ya alcanzable pide solo confirmación simple, la elimina y la registra. | `crates/gitcanvas-core/tests/branches.rs`, prueba `delete_a_reachable_branch`: `assert!(!preview.unmerged)`, la llamada a `delete_branch(... false)` devuelve `Deleted`; luego comprueba que `old` ya no aparece y que la entrada de recuperación conserva nombre, tipo y SHA. El runner reporta la prueba con código 0. | PASS | no |
| C2 | La rama actual y las ramas con checkout en otro worktree se rechazan nombrando el worktree. | `crates/gitcanvas-core/tests/branches.rs`, prueba `delete_refuses_current_and_checked_out_branches`: las aserciones comprueban `current branch` para `main`, `` `linked` `` para `side` y que la llamada desde el worktree enlazado también falla. Comprueba que no cambian las ramas ni se crea una entrada. El runner reporta la prueba con código 0. | PASS | no |
| C3 | Una rama sin fusionar exige confirmación con conteo y SHA de la punta. | `crates/gitcanvas-core/tests/branches.rs`, prueba `delete_an_unmerged_branch_needs_confirmation`: `assert_eq!(preview.tip, side.to_string())`, `assert_eq!(preview.unmerged_commits, 1)` y `assert!(preview.unmerged)`; sin confirmación devuelve `NeedsConfirmation` y no escribe, con confirmación elimina y registra. El runner reporta la prueba con código 0. | PASS | no |
| C4 | Al alcanzar el límite del cálculo se trata como sin fusionar y se avisa. | `crates/gitcanvas-core/src/branches.rs:278-282`: `count_unmerged` marca `limit_reached` solo cuando el recorrido entrega otro commit después de contar `limit` commits. `crates/gitcanvas-core/tests/branches.rs`, prueba `unmerged_check_is_conservative_at_its_limit`, afirma explícitamente que al contar exactamente 5 con límite 5 no se alcanza el límite (`assert!(!exact.limit_reached, "the limit is met, not exceeded")`). El código y la prueba contradicen el criterio, que pide tratar el límite alcanzado como sin fusionar y avisar. | FAIL | sí |
| C5 | Eliminar con un SHA de punta obsoleto se rechaza sin escribir. | `crates/gitcanvas-core/tests/branches.rs`, prueba `delete_refuses_a_stale_tip`: comprueba `AppError::Conflict`, conserva la punta original y verifica que no quedan entradas ni referencias de recuperación. El runner reporta la prueba con código 0. | PASS | no |
| C6 | Deshacer recrea la rama en su SHA y se rechaza si el nombre existe. | `crates/gitcanvas-core/tests/branches.rs`, prueba `undo_delete_recreates_the_branch`: comprueba el conflicto si `side` ya existe, luego que se restaura en `side` y en el SHA original; también verifica que se retira la entrada de recuperación. El runner reporta la prueba con código 0. | PASS | no |
| C7 | Las referencias de recuperación no cuentan para “sin fusionar”. | `crates/gitcanvas-core/tests/branches.rs`, prueba `unmerged_check_ignores_recovery_refs`: después de añadir referencias de recuperación y `refs/stash`, `assert!(preview.unmerged)` y `assert_eq!(preview.unmerged_commits, 1)`; al añadir una referencia remota, `assert!(!preview.unmerged)`. El runner reporta la prueba con código 0. | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test && npm run lint && cargo test -p gitcanvas-core --test branches -- --exact delete_a_reachable_branch && cargo test -p gitcanvas-core --test branches -- --exact delete_refuses_current_and_checked_out_branches && cargo test -p gitcanvas-core --test branches -- --exact delete_an_unmerged_branch_needs_confirmation && cargo test -p gitcanvas-core --test branches -- --exact unmerged_check_is_conservative_at_its_limit && cargo test -p gitcanvas-core --test branches -- --exact delete_refuses_a_stale_tip && cargo test -p gitcanvas-core --test branches -- --exact undo_delete_recreates_the_branch && cargo test -p gitcanvas-core --test branches -- --exact unmerged_check_ignores_recovery_refs` | 0 | PASS según el resultado mecánico adjunto. |
| `npm test` | 0 | PASS; 113 archivos y 1097 pruebas pasaron. |
| `npm run lint` | 0 | PASS; ESLint terminó sin errores. |
| `cargo test -p gitcanvas-core --test branches -- --exact delete_a_reachable_branch` | 0 | PASS; una prueba pasó. |
| `cargo test -p gitcanvas-core --test branches -- --exact delete_refuses_current_and_checked_out_branches` | 0 | PASS; una prueba pasó. |
| `cargo test -p gitcanvas-core --test branches -- --exact delete_an_unmerged_branch_needs_confirmation` | 0 | PASS; una prueba pasó. |
| `cargo test -p gitcanvas-core --test branches -- --exact unmerged_check_is_conservative_at_its_limit` | 0 | PASS; una prueba pasó. |
| `cargo test -p gitcanvas-core --test branches -- --exact delete_refuses_a_stale_tip` | 0 | PASS; una prueba pasó. |
| `cargo test -p gitcanvas-core --test branches -- --exact undo_delete_recreates_the_branch` | 0 | PASS; una prueba pasó. |
| `cargo test -p gitcanvas-core --test branches -- --exact unmerged_check_ignores_recovery_refs` | 0 | PASS; una prueba pasó. |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | PASS según el perfil completo adjunto por el runner. |

### Hallazgos

- **Bloqueante — C4.** Evidencia: `crates/gitcanvas-core/src/branches.rs:278-282`; el límite se marca únicamente cuando hay más commits que el límite. La prueba `unmerged_check_is_conservative_at_its_limit` refuerza este comportamiento al esperar que alcanzar exactamente el límite no active `limit_reached`. Impacto: una rama cuyo conteo llega justo al límite no recibe la advertencia exigida por el criterio. **Siguiente acción: el Constructor debe ajustar el cálculo y la prueba para que alcanzar el límite se trate como sin fusionar y se avise, conforme a C4.**

## Observaciones no bloqueantes

- Ninguna.

## Límites y gates pendientes

- No propongo gates `Vxx-VERIFY`: el punto no aprobado pertenece a C4 y requiere corrección del Constructor dentro de la aceptación, no una comprobación pendiente de versión.
- No ejecuté comandos; los códigos y resultados de Suites son los adjuntos por el runner.
- No revisé el checkout ni verifiqué el SHA del checkout, el origen o el destino del commit.

C1: PASS  
C2: PASS  
C3: PASS  
C4: FAIL  
C5: PASS  
C6: PASS  
C7: PASS

```dcl.qa/1
{"dcl":"qa/1","veredicto":"FAIL","criterios":[{"id":"C1","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/branches.rs, delete_a_reachable_branch: aserciones de preview, eliminación, ausencia de la rama y registro de recuperación; prueba adjunta con código 0.","accion":"ninguna"},{"id":"C2","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/branches.rs, delete_refuses_current_and_checked_out_branches: aserciones de conflicto para rama actual y worktree linked, sin escrituras; prueba adjunta con código 0.","accion":"ninguna"},{"id":"C3","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/branches.rs, delete_an_unmerged_branch_needs_confirmation: aserciones de conteo, SHA, confirmación requerida y ausencia de escrituras antes de confirmar; prueba adjunta con código 0.","accion":"ninguna"},{"id":"C4","resultado":"FAIL","responsable":"constructor","evidencia":"crates/gitcanvas-core/src/branches.rs:278-282: limit_reached se activa solo si hay más commits que el límite; la prueba unmerged_check_is_conservative_at_its_limit espera que alcanzar exactamente el límite no active el aviso.","accion":"Cambiar el cálculo y la prueba para que alcanzar el límite se trate como sin fusionar y se avise."},{"id":"C5","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/branches.rs, delete_refuses_a_stale_tip: aserciones de conflicto, punta conservada y ausencia de entradas y referencias de recuperación; prueba adjunta con código 0.","accion":"ninguna"},{"id":"C6","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/branches.rs, undo_delete_recreates_the_branch: aserciones de conflicto por nombre existente, restauración en el SHA original y retirada de la entrada; prueba adjunta con código 0.","accion":"ninguna"},{"id":"C7","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/branches.rs, unmerged_check_ignores_recovery_refs: aserciones de que refs de recuperación y stash no fusionan la rama y que una referencia remota sí cuenta; prueba adjunta con código 0.","accion":"ninguna"}],"hallazgos":[{"id":"H1","criterio":"C4","bloqueante":true,"responsable":"constructor","detalle":"crates/gitcanvas-core/src/branches.rs:278-282 solo marca el límite cuando el recorrido excede el número configurado. C4 exige aviso y trato conservador al alcanzar el límite; la prueba actual codifica el comportamiento contrario y debe actualizarse junto con el cálculo."}],"contexto_adicional":"Ninguno.","comandos_no_ejecutados":"No ejecuté comandos; registré las salidas adjuntas por el runner.","limites":"No verifiqué el checkout ni el origen o destino del commit. No hay puntos no verificados que requieran gate Vxx-VERIFY."}
```
