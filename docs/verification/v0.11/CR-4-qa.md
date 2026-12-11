# Informe de QA de tarea

## Veredicto: PASS

**Tarea:** CR-4  
**Revisión:** 1  
**Baseline revisado:** `5d852ac677c6e3a020c8b7132261171fef2d6e17..5654c7158627c180411ac65d8ba86db31a7b3c0e`  
**Alcance:** Evitar crear repositorios con nombres ya existentes, volver a comprobar tras una respuesta 422 y no reintentar ante errores 401/403.

### Contexto recibido

- Plan y aceptación: CR-4 del plan v0.11; criterios C1–C3.
- Diff y baseline: archivos `crates/gitcanvas-core/src/github/create.rs` y `crates/gitcanvas-core/tests/github_create.rs`; baseline y SHA final indicados arriba.
- Contexto adicional del entorno QA: paquete DCL recibido; no se ejecutaron comandos.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | Si la comprobación previa responde 200, no se envía POST y el resultado es `Exists`. | `crates/gitcanvas-core/tests/github_create.rs`, `existing_name_is_not_created_again`: `assert_eq!(create(&client).unwrap(), exists())` y `assert_eq!(lines(&requests), ["GET /user", "GET /repos/someone/demo"])` verifican el resultado y la ausencia de POST. El runner reporta la prueba con código 0. | PASS | no |
| C2 | Un 422 al crear vuelve a comprobar una vez y, si el repositorio existe, devuelve `Exists` después de un solo POST. | `crates/gitcanvas-core/tests/github_create.rs`, `conflict_rechecks_once`: `assert_eq!(create(&client).unwrap(), exists())` y `assert_eq!(lines(&requests), ["GET /user", "GET /repos/someone/demo", "POST /user/repos", "GET /user", "GET /repos/someone/demo"])` verifican el resultado y el orden de solicitudes. El caso adicional comprueba que, si sigue libre, se devuelve `InvalidInput` tras cinco solicitudes, incluido un solo POST. El runner reporta la prueba con código 0. | PASS | no |
| C3 | 401 y 403 se informan como token inválido y permiso insuficiente tras un solo POST. | `crates/gitcanvas-core/tests/github_create.rs`, `auth_errors_are_not_retried`: la aserción sobre `AppError::Auth(message)` comprueba el mensaje esperado para cada estado y `assert_eq!(lines(&requests), ["GET /user", "GET /repos/someone/demo", "POST /user/repos"])` confirma un solo POST. El runner reporta la prueba con código 0. | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | PASS; 110 archivos y 1058 pruebas aprobados. |
| `npm run lint` | 0 | PASS; ESLint terminó sin advertencias. |
| `cargo test -p gitcanvas-core --test github_create -- --exact existing_name_is_not_created_again` | 0 | PASS; 1 prueba aprobada. |
| `cargo test -p gitcanvas-core --test github_create -- --exact conflict_rechecks_once` | 0 | PASS; 1 prueba aprobada. |
| `cargo test -p gitcanvas-core --test github_create -- --exact auth_errors_are_not_retried` | 0 | PASS; 1 prueba aprobada. |
| `npm test && cargo test --workspace` | 0 | El paquete informa que el perfil completo de integración terminó correctamente; no adjunta un resumen adicional de esa ejecución. |

### Hallazgos

Ninguno.

## Observaciones no bloqueantes

Ninguna.

## Límites y gates pendientes

- No se ejecutaron comandos en esta revisión. Los códigos y resultados de Suites son los que adjuntó el runner; no se atribuyen a una ejecución de QA.
- No se proponen gates `Vxx-VERIFY`: los tres criterios de aceptación tienen evidencia directa en las pruebas adjuntas y el código revisado no muestra defectos visibles dentro de esos criterios.

C1: PASS  
C2: PASS  
C3: PASS

```dcl.qa/1
{"dcl":"qa/1","veredicto":"PASS","criterios":[{"id":"C1","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/github_create.rs, existing_name_is_not_created_again: las aserciones verifican Exists y que no haya POST; salida adjunta: código 0.","accion":"ninguno"},{"id":"C2","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/github_create.rs, conflict_rechecks_once: las aserciones verifican Exists tras un POST y una comprobación posterior; salida adjunta: código 0.","accion":"ninguno"},{"id":"C3","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/github_create.rs, auth_errors_are_not_retried: las aserciones verifican los errores esperados y un solo POST para 401/403; salida adjunta: código 0.","accion":"ninguno"}],"hallazgos":[]}
```
