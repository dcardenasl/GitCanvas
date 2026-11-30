## Veredicto: FAIL

**Tarea:** MV-18  
**Revisión:** 1  
**Baseline revisado:** `4747c70..2bafb2a99a636ecbe20613f2320e3f757fa8261c`  
**Alcance:** Corrección de Clippy para el parser de rutas GitLab, sus pruebas y cierre de tarea en `TASKS.md`.

### Contexto recibido

- Plan y aceptación: MV-18, casos MV18-1–MV18-4 y decisiones MV-D12/MV-D35 en `docs/plan/2026-11-29-v0.10-implementacion.md`.
- Diff y baseline: checkout confirmado en `2bafb2a99a636ecbe20613f2320e3f757fa8261c`; cambios relativos a `4747c70` limitados a `crates/gitcanvas-core/src/gitlab/path.rs` y `TASKS.md`. La tarea aparece marcada `[x]`.
- Contexto adicional del entorno QA: ninguno.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado |
|---|---|---|---|
| C1 | `parse` declara `#[must_use]` y la comprobación de `.atom` sigue sensible a mayúsculas, sin los dos lints | `cargo clippy --all-targets --all-features -- -D warnings` — código 0. `manual:` revisión de `crates/gitcanvas-core/src/gitlab/path.rs` en el SHA revisado: `parse` declara `#[must_use]` y comprueba el sufijo mediante `path.as_bytes().ends_with(b".atom")`; no observé supresiones ni relajaciones de lint en el diff revisado. | PASS |
| C2 | Las pruebas preservan case, quitan un único `.git` exacto, rechazan `.atom` efectivo y aceptan intactos `.ATOM`/`.GIT` | `cargo test -p gitcanvas-core` — la salida muestra `gitlab::path::tests::preserves_case_and_validates_gitlab_path_bounds ... ok`, aunque la suite global termina con código 101. `manual:` revisión de esa prueba confirma aserciones para preservación de case, `.GIT`, `.ATOM`, los tres casos `.atom` efectivo y `a/b.git.git` → `a/b.git`. | PASS |
| C3 | Las pruebas conservan 2–20 segmentos, 255 bytes antes de quitar `.git` y todos los rechazos existentes de segmentos/caracteres inválidos | `cargo test -p gitcanvas-core` — la prueba local de rutas aparece como `ok`, pero la suite global termina con código 101. `manual:` revisión de `path.rs` confirma límites de 20/21 segmentos, longitud de entrada antes de quitar `.git` y rechazos de segmentos/caracteres inválidos. | PASS |
| C4 | Ambas suites Rust indicadas pasan con código 0 y resultados registrados, sin debilitar ni suprimir lints/warnings, antes de volver a QA de MV-3 | `cargo test -p gitcanvas-core` — código 101; resultado: 118 pasaron, 27 fallaron y 1 quedó ignorada. Los fallos mostrados reportan `PermissionDenied` al iniciar servidores locales de prueba. `cargo clippy --all-targets --all-features -- -D warnings` — código 0. El perfil completo recibido, `npm test && cargo test --workspace`, registra código 0, pero no sustituye el comando fallido de `gitcanvas-core`. | FAIL |

### Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test && cargo test --workspace` | 0 | Salida adjunta por el runner: compilación, pruebas del workspace y doc-tests registrados; no se repitió. |
| `npm run lint` | 0 | ESLint terminó con `--max-warnings=0`. |
| `cargo test -p gitcanvas-core` | 101 | 118 pasaron, 27 fallaron, 1 ignorada. Los fallos observados reportan `PermissionDenied` al iniciar servidores locales de prueba; la prueba local `gitlab::path::tests::preserves_case_and_validates_gitlab_path_bounds` pasó. |
| `cargo clippy --all-targets --all-features -- -D warnings` | 0 | Clippy terminó sin errores ni warnings. |
| `cargo fmt --all --check` | 0 | Terminó sin salida. |
| `python3 .dcl/dcl.py doc-check` | 0 | `doc-check: todo en orden`. |

### Hallazgos

- **Bloqueante para aceptación — suite `gitcanvas-core` fallida.** Evidencia: `cargo test -p gitcanvas-core` devolvió 101; 27 pruebas fallaron al recibir `PermissionDenied` al iniciar servidores locales. Impacto: no se cumple el criterio C4 ni queda confirmada la suite completa en este entorno. Siguiente acción: repetir el comando en un entorno donde las pruebas puedan iniciar esos servidores y registrar el resultado; si persiste, investigar los fallos antes de repetir QA de MV-3.

- **Búsqueda documental/contractual:** busqué `MV18-1`–`MV18-4`, `must_use_candidate`, `case_sensitive_file_extension_comparisons`, `.atom`, los límites de ruta y `MV-18` en el plan, `TASKS.md` y `docs/adr/`. La sección MV-18 del plan y la fila de tarea están alineadas en alcance y aceptación. `docs/adr/0016-provider-capabilities-credentials-and-caches.md` contiene el contrato general de rutas, pero no encontré allí referencias a MV-18 ni a sus lints. No observé contradicción documental relacionada con este cambio.

### Límites y gates pendientes

- La prueba completa del paquete `gitcanvas-core` no pudo confirmarse debido a los fallos observados en el entorno. Gate propuesto: `V10-VERIFY` para repetir `cargo test -p gitcanvas-core`, registrar el resultado y confirmar el cierre antes de reanudar QA de MV-3.
