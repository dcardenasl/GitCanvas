## Veredicto: PASS

**Tarea:** EL-3  
**Revisión:** 1  
**Baseline revisado:** `dedc6c4a481248feda47617d1f95cd636009487e..d08fe0b0b1706dfab882c64a35954be72938146a`  
**Alcance:** Revisión del diff de `crates/gitcanvas-core/src/stash_write.rs` y `crates/gitcanvas-core/tests/stash_write.rs` frente a los ocho criterios de EL-3.

### Contexto recibido

- Plan y aceptación: EL-3 del plan `docs/plan/2026-12-16-v0.11-implementacion.md`; matriz C1–C8.
- Diff y baseline: diff literal del paquete, desde el baseline indicado hasta el SHA revisado `d08fe0b0b1706dfab882c64a35954be72938146a`.
- Contexto adicional del entorno QA: ninguno.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | Aplicar sin solapes aplica los cambios y conserva el stash. | `crates/gitcanvas-core/tests/stash_write.rs`, `apply_without_overlap_keeps_the_stash`: asserts de resultado `Applied`, contenidos de `a.txt` y `b.txt`, y stash conservado (`assert_eq!(stash_messages(...).len(), 1)` y `assert_eq!(newest_id(...), id)`, aprox. líneas 266–271). Runner: prueba exacta, código 0, PASS. | PASS | no |
| C2 | Un conflicto de contenido se rechaza con sus rutas y el árbol queda idéntico. | `crates/gitcanvas-core/tests/stash_write.rs`, `apply_refuses_a_content_conflict_without_touching_the_tree`: aserciones de `ContentConflict`, ruta `a.txt` y snapshot idéntico (aprox. líneas 286–290). | PASS | no |
| C3 | Cambios locales que se pisarían se rechazan con sus rutas y el árbol queda idéntico. | `crates/gitcanvas-core/tests/stash_write.rs`, `apply_refuses_overlapping_local_changes`: aserciones de `LocalChanges`, ruta `a.txt` y snapshot idéntico (aprox. líneas 306–310). | PASS | no |
| C4 | Archivos no rastreados que colisionan se rechazan y el árbol queda idéntico. | `crates/gitcanvas-core/tests/stash_write.rs`, `apply_refuses_untracked_collisions`: aserciones de `UntrackedCollision`, ruta `new.txt` y snapshot idéntico (aprox. líneas 328–332). | PASS | no |
| C5 | Un SHA que ya no está en esa posición devuelve `Changed` y no escribe. | `crates/gitcanvas-core/tests/stash_write.rs`, `apply_refuses_a_stale_sha`: aserción `matches!(outcome, ApplyStashOutcome::Changed)`, snapshot idéntico y dos stashes conservados (aprox. líneas 349–352). | PASS | no |
| C6 | Desde un worktree vinculado se aplica en el worktree activo. | `crates/gitcanvas-core/tests/stash_write.rs`, `apply_targets_the_active_worktree`: aserciones de resultado `Applied`, contenido de `linked/a.txt`, contenido original de `a.txt` y stash conservado (aprox. líneas 369–378). | PASS | no |
| C7 | Lo preparado y lo sin preparar vuelven separados. | `crates/gitcanvas-core/tests/stash_write.rs`, `apply_restores_the_staged_selection`: asserts de `Status::INDEX_MODIFIED` para `a.txt` y `Status::WT_MODIFIED` para `b.txt`, además de sus contenidos (aprox. líneas 394–400). | PASS | no |
| C8 | Si lo preparado no se puede reconstruir, se rechaza sin tocar árbol ni índice. | `crates/gitcanvas-core/tests/stash_write.rs`, `apply_refuses_when_the_index_cannot_be_restored`: aserciones de `IndexNotRestorable`, ruta `a.txt` y snapshot idéntico, que incluye el índice (aprox. líneas 423–427). | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | PASS; 113 archivos de pruebas y 1097 pruebas pasaron. |
| `npm run lint` | 0 | PASS. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact apply_without_overlap_keeps_the_stash` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact apply_refuses_a_content_conflict_without_touching_the_tree` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact apply_refuses_overlapping_local_changes` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact apply_refuses_untracked_collisions` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact apply_refuses_a_stale_sha` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact apply_targets_the_active_worktree` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact apply_restores_the_staged_selection` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact apply_refuses_when_the_index_cannot_be_restored` | 0 | PASS; 1 prueba pasó. |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | PASS según el perfil completo adjunto por el runner. |

### Hallazgos

- Ninguno.

## Observaciones no bloqueantes

- Ninguna.

## Límites y gates pendientes

- No ejecuté comandos. Los códigos y resultados de Suites son los adjuntos por el runner.
- No queda ningún punto de aceptación sin verificar; no propongo gates `Vxx-VERIFY`.

C1: PASS  
C2: PASS  
C3: PASS  
C4: PASS  
C5: PASS  
C6: PASS  
C7: PASS  
C8: PASS

```json
{
  "dcl": "qa/1",
  "veredicto": "PASS",
  "criterios": [
    {
      "id": "C1",
      "resultado": "PASS",
      "responsable": "ninguno",
      "evidencia": "crates/gitcanvas-core/tests/stash_write.rs:266 — apply_without_overlap_keeps_the_stash comprueba Applied, los cambios en ambos archivos y que el stash siga en la lista.",
      "accion": "ninguna"
    },
    {
      "id": "C2",
      "resultado": "PASS",
      "responsable": "ninguno",
      "evidencia": "crates/gitcanvas-core/tests/stash_write.rs:286 — apply_refuses_a_content_conflict_without_touching_the_tree comprueba ContentConflict, la ruta a.txt y el snapshot idéntico.",
      "accion": "ninguna"
    },
    {
      "id": "C3",
      "resultado": "PASS",
      "responsable": "ninguno",
      "evidencia": "crates/gitcanvas-core/tests/stash_write.rs:306 — apply_refuses_overlapping_local_changes comprueba LocalChanges, la ruta a.txt y el snapshot idéntico.",
      "accion": "ninguna"
    },
    {
      "id": "C4",
      "resultado": "PASS",
      "responsable": "ninguno",
      "evidencia": "crates/gitcanvas-core/tests/stash_write.rs:328 — apply_refuses_untracked_collisions comprueba UntrackedCollision, la ruta new.txt y el snapshot idéntico.",
      "accion": "ninguna"
    },
    {
      "id": "C5",
      "resultado": "PASS",
      "responsable": "ninguno",
      "evidencia": "crates/gitcanvas-core/tests/stash_write.rs:349 — apply_refuses_a_stale_sha comprueba Changed, snapshot idéntico y conservación de ambos stashes.",
      "accion": "ninguna"
    },
    {
      "id": "C6",
      "resultado": "PASS",
      "responsable": "ninguno",
      "evidencia": "crates/gitcanvas-core/tests/stash_write.rs:369 — apply_targets_the_active_worktree comprueba que el cambio aparece en el worktree vinculado y que el original queda igual.",
      "accion": "ninguna"
    },
    {
      "id": "C7",
      "resultado": "PASS",
      "responsable": "ninguno",
      "evidencia": "crates/gitcanvas-core/tests/stash_write.rs:394 — apply_restores_the_staged_selection comprueba INDEX_MODIFIED para a.txt y WT_MODIFIED para b.txt.",
      "accion": "ninguna"
    },
    {
      "id": "C8",
      "resultado": "PASS",
      "responsable": "ninguno",
      "evidencia": "crates/gitcanvas-core/tests/stash_write.rs:423 — apply_refuses_when_the_index_cannot_be_restored comprueba IndexNotRestorable, a.txt y snapshot idéntico del árbol e índice.",
      "accion": "ninguna"
    }
  ],
  "hallazgos": []
}
```
