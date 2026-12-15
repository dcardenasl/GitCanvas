# Informe de QA de tarea

## Veredicto: PASS

**Tarea:** CR-5  
**Revisión:** 1  
**Baseline revisado:** `3aa53a2440a99dcf6b0a5bd013bcd684a620e64b..528f86478b85443f19cb85a16886b518b1a377a5`  
**Alcance:** Destinos disponibles al crear repositorios: cuenta del token y organizaciones propietarias de repositorios accesibles.

### Contexto recibido

- Plan y aceptación: CR-5 de v0.11; criterio C1 sobre la cuenta del token y las organizaciones propietarias de repositorios en `/user/repos`, sin llamar a `/user/orgs`.
- Diff y baseline: diff de `crates/gitcanvas-core/src/github/create.rs` y `crates/gitcanvas-core/tests/github_create.rs`, desde el baseline automático hasta el SHA revisado indicado arriba.
- Contexto adicional del entorno QA: ninguno.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | Los destinos son la cuenta del token y las organizaciones dueñas de repos en `/user/repos`, sin llamar a `/user/orgs`. | `crates/gitcanvas-core/tests/github_create.rs`, prueba `owners_come_from_account_and_repositories`: `assert_eq!` comprueba la cuenta y las organizaciones deduplicadas y ordenadas; el `assert_eq!(lines(&requests), ...)` comprueba las solicitudes a `GET /user`, página 1 y página 2 de `/user/repos`, sin solicitud a `/user/orgs`. El diff implementa la recopilación en `crates/gitcanvas-core/src/github/create.rs` mediante `verify()` y páginas de `/user/repos`. El runner reporta PASS para la prueba exacta. | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | PASS: 110 archivos de prueba y 1058 pruebas pasaron. |
| `npm run lint` | 0 | PASS: ESLint terminó sin advertencias. |
| `cargo test -p gitcanvas-core --test github_create -- --exact owners_come_from_account_and_repositories` | 0 | PASS: pasó la prueba exacta `owners_come_from_account_and_repositories`; 1 pasada, 0 fallidas. |
| `npm test && cargo test --workspace` | 0 | El runner adjunta código 0 para el perfil completo de integración. |

### Hallazgos

Ninguno.

## Observaciones no bloqueantes

- La prueba cubre una primera página completa, una segunda página parcial, la exclusión de propietarios tipo `User`, la deduplicación de organizaciones y que no se invoque `/user/orgs`. El código limita la lectura a 10 páginas y 8 MiB por página; esos límites no están ejercitados por la prueba adjunta.

## Límites y gates pendientes

- No se ejecutaron comandos durante esta revisión. Las suites y sus resultados se registran según las salidas adjuntas del runner.
- No se propone gate `Vxx-VERIFY`: no queda ningún punto de aceptación sin verificar.

C1: PASS

```dcl.qa/1
{"dcl":"qa/1","veredicto":"PASS","criterios":[{"id":"C1","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/github_create.rs, owners_come_from_account_and_repositories: los assert_eq! comprueban la cuenta, las organizaciones y las solicitudes a /user/repos sin /user/orgs; el runner reportó código 0 para la prueba exacta.","accion":"Ninguna."}],"hallazgos":[]}
```
