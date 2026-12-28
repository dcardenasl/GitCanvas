# Informe de QA de tarea

## Veredicto: PASS

**Tarea:** EL-11  
**Revisión:** r2  
**Baseline revisado:** `3e4e65c5ad56aef6667e995e1745e73672abe32e..e78eeac7bf9f5f48d91621f4cb8486cc0f8a94cb`  
**Alcance:** Recorridos E2E nativos de stash y ramas, chequeo de tipos y regresión de lista vacía de stashes.

### Contexto recibido

- Plan y aceptación: EL-11, según la matriz C1–C8 entregada.
- Diff y baseline: diff de los archivos incluidos en el alcance; baseline asignado `3e4e65c5ad56aef6667e995e1745e73672abe32e`; commit revisado `e78eeac7bf9f5f48d91621f4cb8486cc0f8a94cb`.
- Contexto adicional del entorno QA: ninguno.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | El recorrido guardar, aplicar y aplicar y quitar pasa en el E2E nativo. | `e2e/stash-writes.spec.ts`, prueba `saves, applies and applies and removes`: verifica el stash guardado, la restauración del archivo y archivo no rastreado tras aplicar, y que el stash desaparece tras aplicar y quitar (`expectCount("0")`, `stashSubjects()` vacío). El runner adjunta `npm run test:e2e:writes` con código 0. | PASS | no |
| C2 | El recorrido descartar y deshacer pasa en el E2E nativo. | `e2e/stash-writes.spec.ts`, prueba `discards a stash and undoes it`: comprueba que cancelar conserva el stash, descartar vacía la lista y deshacer restaura el stash con el mismo commit (`rev-parse` igual a `saved`). El runner adjunta `npm run test:e2e:writes` con código 0. | PASS | no |
| C3 | El recorrido crear, renombrar, eliminar y deshacer una rama pasa en el E2E nativo. | `e2e/branch-writes.spec.ts`, prueba `creates, renames, deletes and undoes the deletion of a branch`: aserciones sobre existencia y nombre de ramas, SHA de la rama y restauración tras deshacer. El runner adjunta `npm run test:e2e:writes` con código 0. | PASS | no |
| C4 | El recorrido guardar y cambiar pasa en el E2E nativo. | `e2e/branch-writes.spec.ts`, prueba `saves local changes as a stash and switches when the switch would discard them`: verifica que el cambio no ocurre mientras el diálogo está abierto, que luego se cambia a `side`, que el árbol queda limpio y que el stash contiene el cambio rastreado y el archivo no rastreado. El runner adjunta `npm run test:e2e:writes` con código 0. | PASS | no |
| C5 | Un stash que no aplica ofrece la rama desde stash y esta queda con los cambios. | `e2e/stash-writes.spec.ts`, prueba `offers a branch for a stash that does not apply and keeps the changes there`: comprueba el conflicto, que el árbol no cambió antes de elegir la acción, y que la rama nueva parte del commit guardado y contiene los cambios del stash. El runner adjunta `npm run test:e2e:writes` con código 0. | PASS | no |
| C6 | `e2e/stash.spec.ts` ya no exige «Solo lectura». | El runner adjunta `! grep -q 'Solo lectura' e2e/stash.spec.ts` con código 0; el diff elimina la aserción que exigía ese texto. | PASS | no |
| C7 | Las pruebas nativas pasan el chequeo de tipos. | El runner adjunta `npm run typecheck:e2e` con código 0. | PASS | no |
| C8 | Quitar el último stash deja una lista vacía legible, incluso si queda un reflog vacío sin referencia, con prueba de regresión. | `crates/gitcanvas-core/tests/stash_write.rs`, prueba `dropping_the_last_stash_leaves_a_readable_empty_list`: tras descartar el stash y luego escribir un reflog vacío sin referencia, `get_stashes` devuelve una página vacía y `get_stash_anchors` no falla. El runner adjunta `PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` con código 0. | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | PASS; 119 archivos de prueba y 1161 pruebas pasaron. |
| `npm run lint` | 0 | PASS. |
| `npm run typecheck` | 0 | PASS. |
| `npm run test:e2e:writes` | 0 | PASS; el runner adjunta una advertencia de limpieza del mock store que no cambia el código de salida ni el resultado observado. |
| `! grep -q 'Solo lectura' e2e/stash.spec.ts` | 0 | PASS; sin salida. |
| `npm run typecheck:e2e` | 0 | PASS. |
| `PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | PASS; la salida adjunta incluye la suite `stash_write` y los doctests. |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | PASS; perfil completo adjunto por el runner. |

### Hallazgos

Ninguno.

## Observaciones no bloqueantes

Ninguna.

## Límites y gates pendientes

Ninguno. No ejecuté comandos; las suites y el perfil completo se registran según las salidas adjuntas por el runner. No se propone gate `Vxx-VERIFY` porque todos los criterios cuentan con evidencia adjunta.

C1: PASS  
C2: PASS  
C3: PASS  
C4: PASS  
C5: PASS  
C6: PASS  
C7: PASS  
C8: PASS

```dcl.qa/1
{"dcl":"qa/1","veredicto":"PASS","criterios":[{"id":"C1","resultado":"PASS","responsable":"ninguno","evidencia":"e2e/stash-writes.spec.ts, prueba saves, applies and applies and removes: aserciones sobre stash guardado, restauración y eliminación; npm run test:e2e:writes, código 0.","accion":"ninguna"},{"id":"C2","resultado":"PASS","responsable":"ninguno","evidencia":"e2e/stash-writes.spec.ts, prueba discards a stash and undoes it: aserciones sobre cancelación, descarte y restauración del mismo commit; npm run test:e2e:writes, código 0.","accion":"ninguna"},{"id":"C3","resultado":"PASS","responsable":"ninguno","evidencia":"e2e/branch-writes.spec.ts, prueba creates, renames, deletes and undoes the deletion of a branch: aserciones de creación, renombrado, eliminación y deshacer; npm run test:e2e:writes, código 0.","accion":"ninguna"},{"id":"C4","resultado":"PASS","responsable":"ninguno","evidencia":"e2e/branch-writes.spec.ts, prueba saves local changes as a stash and switches when the switch would discard them: aserciones de cambio de rama, árbol limpio y contenido del stash; npm run test:e2e:writes, código 0.","accion":"ninguna"},{"id":"C5","resultado":"PASS","responsable":"ninguno","evidencia":"e2e/stash-writes.spec.ts, prueba offers a branch for a stash that does not apply and keeps the changes there: aserciones de conflicto, rama creada y cambios restaurados; npm run test:e2e:writes, código 0.","accion":"ninguna"},{"id":"C6","resultado":"PASS","responsable":"ninguno","evidencia":"! grep -q 'Solo lectura' e2e/stash.spec.ts, código 0; diff elimina la aserción que exigía el rótulo.","accion":"ninguna"},{"id":"C7","resultado":"PASS","responsable":"ninguno","evidencia":"npm run typecheck:e2e, código 0.","accion":"ninguna"},{"id":"C8","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs, prueba dropping_the_last_stash_leaves_a_readable_empty_list: verifica lista vacía después de descartar el último stash y con reflog vacío sin referencia; cargo test --workspace, código 0.","accion":"ninguna"}],"hallazgos":[]}
```
