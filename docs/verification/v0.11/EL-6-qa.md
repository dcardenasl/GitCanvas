# Informe de QA de tarea

## Veredicto: PASS

**Tarea:** EL-6  
**Revisión:** 1  
**Baseline revisado:** `5a4ef4b744c01a16d4dc4fb1f81ebc60573d3283..9207f611a5aca6acccf4619a5aa0ab4445909312`  
**Alcance:** Crear y renombrar ramas locales en `crates/gitcanvas-core/src/branches.rs`, su exportación en `crates/gitcanvas-core/src/lib.rs` y las pruebas en `crates/gitcanvas-core/tests/branches.rs`.

### Contexto recibido

- Plan y aceptación: EL-6, plan v0.11; seis criterios C1..C6.
- Diff y baseline: diff del paquete DCL, desde `5a4ef4b744c01a16d4dc4fb1f81ebc60573d3283`, con SHA revisado `9207f611a5aca6acccf4619a5aa0ab4445909312`.
- Contexto adicional del entorno QA: ninguno.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | Crear desde HEAD deja la rama sin checkout y sin upstream. | `crates/gitcanvas-core/tests/branches.rs`, `create_from_head_without_checkout`: `assert_eq!(branch.get().target(), Some(base))`, `assert_eq!(fixture.repo.head().unwrap().shorthand().unwrap(), "main")`, `assert!(branch.upstream().is_err(), "no upstream")` y aserciones de ausencia de configuración `branch.feature.remote` y `branch.feature.merge`. | PASS | no |
| C2 | Crear desde un commit seleccionado apunta a ese commit. | `crates/gitcanvas-core/tests/branches.rs`, `create_from_a_selected_commit`: `assert_eq!(target, side.to_string())`, `assert_eq!(branch.get().target(), Some(side))` y `assert_eq!(fixture.repo.head().unwrap().shorthand().unwrap(), "main")`. | PASS | no |
| C3 | Un nombre inválido o duplicado se rechaza sin escribir. | `crates/gitcanvas-core/tests/branches.rs`, `create_refuses_invalid_or_existing_names`: verifica errores `AppError::InvalidInput` para nombres inválidos y commit inexistente, `AppError::Conflict` para rama existente, y `assert_eq!(branch_names(&fixture), before, "nothing was written")`. | PASS | no |
| C4 | Crear y cambiar con un árbol incompatible deja la rama creada y el checkout rechazado. | `crates/gitcanvas-core/tests/branches.rs`, `create_and_switch_reports_a_blocked_checkout`: comprueba `CreatedCheckoutBlocked`, el destino de la rama creada, que HEAD sigue en `main` y que el contenido local se conserva. También comprueba que con árbol limpio el cambio sí ocurre. | PASS | no |
| C5 | Renombrar conserva el upstream y no toca el remoto. | `crates/gitcanvas-core/tests/branches.rs`, `rename_keeps_the_upstream`: `assert_eq!(upstream.name().unwrap(), Some("origin/side"))`, verifica configuración upstream, conserva `refs/remotes/origin/side` y comprueba que `refs/remotes/origin/renamed` no existe. | PASS | no |
| C6 | Renombrar a un nombre existente o inválido se rechaza sin escribir. | `crates/gitcanvas-core/tests/branches.rs`, `rename_refuses_invalid_or_existing_names`: comprueba `AppError::InvalidInput` para nombres inválidos o rama fuente ausente, `AppError::Conflict` para destinos existentes, y `assert_eq!(branch_names(&fixture), before, "nothing was written")`. | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | PASS; 113 archivos y 1097 pruebas pasaron. |
| `npm run lint` | 0 | PASS; ESLint se ejecutó con `--max-warnings=0`. |
| `cargo test -p gitcanvas-core --test branches -- --exact create_from_head_without_checkout` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test branches -- --exact create_from_a_selected_commit` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test branches -- --exact create_refuses_invalid_or_existing_names` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test branches -- --exact create_and_switch_reports_a_blocked_checkout` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test branches -- --exact rename_keeps_the_upstream` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test branches -- --exact rename_refuses_invalid_or_existing_names` | 0 | PASS; 1 prueba pasó. |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | PASS; perfil completo adjunto por el runner, sin resumen adicional de salida. |

### Hallazgos

- Ninguno.

## Observaciones no bloqueantes

- Ninguna.

## Límites y gates pendientes

- QA no ejecutó comandos. Los comandos y códigos de salida de la tabla son los adjuntos por el runner.
- No quedan puntos de aceptación sin verificar; no se propone gate `Vxx-VERIFY`.

C1: PASS  
C2: PASS  
C3: PASS  
C4: PASS  
C5: PASS  
C6: PASS

```dcl.qa/1
{"dcl":"qa/1","veredicto":"PASS","criterios":[{"id":"C1","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/branches.rs: prueba create_from_head_without_checkout; aserciones verifican destino, HEAD sin cambio y ausencia de upstream/configuración.","accion":"ninguna"},{"id":"C2","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/branches.rs: prueba create_from_a_selected_commit; aserciones verifican que la rama apunte a side y HEAD siga en main.","accion":"ninguna"},{"id":"C3","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/branches.rs: prueba create_refuses_invalid_or_existing_names; comprueba errores esperados y que la lista de ramas no cambie.","accion":"ninguna"},{"id":"C4","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/branches.rs: prueba create_and_switch_reports_a_blocked_checkout; comprueba rechazo, rama creada, HEAD y contenido local conservados.","accion":"ninguna"},{"id":"C5","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/branches.rs: prueba rename_keeps_the_upstream; verifica upstream conservado y refs remotas sin cambios.","accion":"ninguna"},{"id":"C6","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/branches.rs: prueba rename_refuses_invalid_or_existing_names; verifica rechazos y que la lista de ramas no cambie.","accion":"ninguna"}],"hallazgos":[]}
```
