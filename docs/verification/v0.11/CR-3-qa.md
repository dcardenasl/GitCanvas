# Informe de QA de tarea

## Veredicto: PASS

**Tarea:** CR-3  
**Revisión:** 1  
**Baseline revisado:** `d34f8b2f86700d35143c7671364dbab85ec171d7..99a557a1ba866a9a394a651ff2d2f6e1d9626638`  
**Alcance:** Creación de repositorios GitHub en una cuenta u organización y rechazo local de entradas inválidas.

### Contexto recibido

- Plan y aceptación: CR-3, plan v0.11; criterios C1–C3 recibidos en la matriz del runner.
- Diff y baseline: diff de los cuatro archivos del alcance, desde el commit inicial `d34f8b2f86700d35143c7671364dbab85ec171d7`; SHA revisado `99a557a1ba866a9a394a651ff2d2f6e1d9626638`. No se recibió desglose de cambios previos.
- Contexto adicional del entorno QA: ninguno.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | Crear en la cuenta envía `POST /user/repos` con `private: true` y `auto_init: false`, y devuelve el `clone_url` de la respuesta. | `cargo test -p gitcanvas-core --test github_create -- --exact create_in_account_is_private_and_empty` — salida del runner: código 0, PASS. En `crates/gitcanvas-core/tests/github_create.rs`, `create_in_account_is_private_and_empty` comprueba `clone_url`, `full_name` y `name` (`assert_eq!`), la ruta POST (`assert!(request.head.starts_with(...))`) y el cuerpo JSON completo, incluidos `private: true` y `auto_init: false` (`assert_eq!(body, ...)`). | PASS | no |
| C2 | Crear en una organización usa `POST /orgs/{org}/repos`. | `cargo test -p gitcanvas-core --test github_create -- --exact create_in_organization_uses_org_endpoint` — salida del runner: código 0, PASS. En `crates/gitcanvas-core/tests/github_create.rs`, `create_in_organization_uses_org_endpoint` verifica que la solicitud comienza con `POST /orgs/CITTVM/repos HTTP/1.1` (`assert!(...starts_with(...))`). | PASS | no |
| C3 | Un nombre inválido se rechaza sin tráfico de red. | `cargo test -p gitcanvas-core --test github_create -- --exact invalid_name_sends_no_request` — salida del runner: código 0, PASS. En `crates/gitcanvas-core/tests/github_create.rs`, `invalid_name_sends_no_request` comprueba que los nombres inválidos devuelven `AppError::InvalidInput` y que `listener.accept()` termina con `WouldBlock`, sin conexión recibida (`assert!(matches!(...))`, `assert_eq!(...)`). También comprueba logins de organización inválidos. | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | PASS; 110 archivos y 1058 pruebas pasaron. |
| `npm run lint` | 0 | PASS; ESLint terminó con `--max-warnings=0`. |
| `cargo test -p gitcanvas-core --test github_create -- --exact create_in_account_is_private_and_empty` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test github_create -- --exact create_in_organization_uses_org_endpoint` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test github_create -- --exact invalid_name_sends_no_request` | 0 | PASS; 1 prueba pasó. |
| `npm test && cargo test --workspace` | 0 | El paquete informa que el runner ejecutó el perfil completo; código de salida 0. |

### Hallazgos

Ninguno.

## Observaciones no bloqueantes

Ninguna.

## Límites y gates pendientes

- No ejecuté comandos; la revisión se basa en el diff y las salidas adjuntas por el runner.
- No quedan puntos de aceptación sin verificar ni gates `Vxx-VERIFY` pendientes.

C1: PASS  
C2: PASS  
C3: PASS

```dcl.qa/1
{"dcl":"qa/1","veredicto":"PASS","criterios":[{"id":"C1","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/github_create.rs, prueba create_in_account_is_private_and_empty: las aserciones comprueban POST /user/repos, el JSON con private=true y auto_init=false, y los campos devueltos incluido clone_url. El runner adjunta código 0.","accion":"Ninguna."},{"id":"C2","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/github_create.rs, prueba create_in_organization_uses_org_endpoint: la aserción comprueba POST /orgs/CITTVM/repos. El runner adjunta código 0.","accion":"Ninguna."},{"id":"C3","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/github_create.rs, prueba invalid_name_sends_no_request: las aserciones comprueban InvalidInput para nombres inválidos y WouldBlock al aceptar conexiones. El runner adjunta código 0.","accion":"Ninguna."}],"hallazgos":[]}
```
