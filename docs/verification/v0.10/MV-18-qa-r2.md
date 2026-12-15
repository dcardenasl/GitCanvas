## Veredicto: PARTIAL

**Tarea:** MV-18  
**Revisión:** r2  
**Baseline revisado:** `4747c70..2b15a20f48e50371b28dac01211e84b13e7f44b3`  
**Alcance:** Revisión del cambio en el parser de rutas GitLab, sus pruebas locales y los comandos de aceptación de MV-18.

### Contexto recibido

- Plan y aceptación: MV-18, sección correspondiente de `docs/plan/2026-11-29-v0.10-implementacion.md`; decisiones MV-D12 y MV-D35.
- Diff y baseline: diff `4747c70..2b15a20f48e50371b28dac01211e84b13e7f44b3`; el checkout está en el SHA exacto `2b15a20f48e50371b28dac01211e84b13e7f44b3`. `git status --short` no mostró cambios.
- Contexto adicional del entorno QA: el paquete declara que el coordinador obtuvo código 0 para `cargo test -p gitcanvas-core` en el mismo commit tras QA r1, pero no incluye esa salida exacta. En esta revisión, el comando falló con errores `PermissionDenied` al crear archivos temporales de pruebas.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado |
|---|---|---|---|
| C1 | `parse` declara `#[must_use]` y la comprobación de `.atom` sigue sensible a mayúsculas, sin los dos lints | `manual: crates/gitcanvas-core/src/gitlab/path.rs` muestra `#[must_use]` sobre `parse` y `path.as_bytes().ends_with(b".atom")`; `cargo clippy --all-targets --all-features -- -D warnings` — código 0. | PASS |
| C2 | Las pruebas preservan case, quitan un único `.git` exacto, rechazan `.atom` efectivo y aceptan intactos `.ATOM`/`.GIT` | `manual: crates/gitcanvas-core/src/gitlab/path.rs`, prueba `preserves_case_and_validates_gitlab_path_bounds`, comprueba preservación de `.GIT`/`.ATOM`, rechazo de `.atom`, `.git.atom` y `.atom.git`, y que `a/b.git.git` conserva un `.git`. El perfil recibido `npm test && cargo test --workspace` — código 0; no ejecutado de nuevo. | PASS |
| C3 | Las pruebas conservan 2–20 segmentos, 255 bytes antes de quitar `.git` y todos los rechazos existentes de segmentos/caracteres inválidos | `manual: crates/gitcanvas-core/src/gitlab/path.rs`, la prueba cubre 20 y 21 segmentos, límite de 255 bytes antes de quitar `.git` y conserva los casos inválidos previos. El perfil recibido `npm test && cargo test --workspace` — código 0; no ejecutado de nuevo. | PASS |
| C4 | Ambas suites Rust indicadas pasan con código 0 y resultados registrados, sin debilitar ni suprimir lints/warnings, antes de volver a QA de MV-3 | `cargo clippy --all-targets --all-features -- -D warnings` — código 0. `cargo test -p gitcanvas-core` — código 101 en esta revisión: 118 pasaron, 27 fallaron y 1 fue ignorada; los fallos mostraron `PermissionDenied` al crear archivos temporales. El paquete atribuye un código 0 a la ejecución del coordinador, pero no aporta su salida exacta. `manual: crates/gitcanvas-core/src/gitlab/path.rs` no muestra supresiones de lint ni cambios a warnings. | NO VERIFICADO |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `cargo clippy --all-targets --all-features -- -D warnings` | 0 | Terminó correctamente. |
| `cargo fmt --all --check` | 0 | Terminó correctamente. |
| `python3 .dcl/dcl.py doc-check` | 0 | `doc-check: todo en orden`. |
| `cargo test -p gitcanvas-core` | 101 | 118 pasaron, 27 fallaron y 1 fue ignorada. Los fallos reportaron `PermissionDenied` al crear archivos temporales; no atribuyo ese resultado a un defecto del parser. |
| `npm test && cargo test --workspace` | 0 | Perfil completo de integración ejecutado antes de esta revisión, según el paquete recibido; no se volvió a ejecutar. La salida adjunta incluye las suites del workspace y doc tests. |

### Hallazgos

- **Control de integración pendiente:** la ejecución local de `cargo test -p gitcanvas-core` no pudo completar las pruebas que requieren archivos temporales por `PermissionDenied`. El paquete informa otra ejecución con código 0, pero no incluye su salida exacta para contrastarla. Impacto: C4 carece de evidencia directa verificable en esta revisión. Siguiente acción: aportar la salida registrada de esa ejecución o repetir el comando en un entorno donde las pruebas puedan crear sus temporales.

### Límites y gates pendientes

- No se repitió `npm test && cargo test --workspace`, porque el paquete adjuntó el perfil completo con código 0.
- `V10-VERIFY-MV18-CORE-TEST` propuesto para confirmar y registrar el resultado de `cargo test -p gitcanvas-core` con código 0 en un entorno apto para crear los archivos temporales.
