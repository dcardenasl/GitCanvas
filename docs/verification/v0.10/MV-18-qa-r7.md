## Veredicto: FAIL

**Tarea:** MV-18  
**Revisión:** r7  
**Baseline revisado:** `4747c70..51c27dc38ec3514ca67e3b771e934cce8dd3d484`  
**Alcance:** Corrección de Clippy para el parser de rutas GitLab, sus pruebas y comprobaciones de aceptación.

### Contexto recibido

- Plan y aceptación: MV-18, decisiones MV-D12 y MV-D35, criterios C1–C4 del paquete.
- Diff y baseline: el checkout coincide con `51c27dc38ec3514ca67e3b771e934cce8dd3d484`; `git status --short` estaba vacío al iniciar. El diff desde `4747c70` incluye `path.rs`, `TASKS.md`, el plan y documentos de verificación.
- Contexto adicional del entorno QA: el runner adjuntó el perfil `npm test && cargo test --workspace` con código 0 para el SHA revisado. Además, ejecuté `cargo test --workspace` según los comandos de aceptación; devolvió 101.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado |
|---|---|---|---|
| C1 | (1) `parse` declara `#[must_use]` y la comprobación de `.atom` sigue sensible a mayúsculas, sin los dos lints | `cargo clippy --all-targets --all-features -- -D warnings` — código 0. `manual: crates/gitcanvas-core/src/gitlab/path.rs` muestra `#[must_use]` en `parse` y la comprobación `path.as_bytes().ends_with(b".atom")`. | PASS |
| C2 | (2) las pruebas preservan case, quitan un único `.git` exacto, rechazan `.atom` efectivo y aceptan intactos `.ATOM`/`.GIT` | `cargo test -p gitcanvas-core gitlab::path::tests::preserves_case_and_validates_gitlab_path_bounds` — código 0; 1 aprobada. La prueba comprueba `.GIT`, `.ATOM`, los tres casos `.atom` efectivo y que `a/b.git.git` conserva un `.git`. | PASS |
| C3 | (3) las pruebas conservan 2–20 segmentos, 255 bytes antes de quitar `.git` y todos los rechazos existentes de segmentos/caracteres inválidos | `cargo test -p gitcanvas-core gitlab::path::tests::preserves_case_and_validates_gitlab_path_bounds` — código 0; 1 aprobada. `manual: crates/gitcanvas-core/src/gitlab/path.rs` confirma los límites de segmentos y bytes, además de los casos inválidos existentes. | PASS |
| C4 | (4) `cargo test --workspace`, Clippy estricto (`cargo clippy --all-targets --all-features -- -D warnings`), `cargo fmt --all --check` y `python3 .dcl/dcl.py doc-check` pasan con código 0 y resultados registrados, sin debilitar ni suprimir lints/warnings, antes de volver a QA de MV-3. | `cargo test --workspace` — código 101: 118 aprobadas, 27 fallidas y 1 ignorada. La salida incluye errores `PermissionDenied` al crear servidores loopback y fallos en `releases::list`. Clippy — código 0; formato — código 0; `doc-check` — código 0. El diff no muestra supresiones o relajaciones de lint. | FAIL |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `cargo test --workspace` | 101 | 118 aprobadas, 27 fallidas y 1 ignorada; los fallos incluyeron errores `PermissionDenied` de loopback y dos fallos en `releases::list`. |
| `cargo clippy --all-targets --all-features -- -D warnings` | 0 | Finalizó correctamente. |
| `cargo fmt --all --check` | 0 | Finalizó sin salida. |
| `python3 .dcl/dcl.py doc-check` | 0 | `doc-check: todo en orden`. |
| `cargo test -p gitcanvas-core gitlab::path::tests::preserves_case_and_validates_gitlab_path_bounds` | 0 | 1 aprobada; 145 filtradas. |
| `npm test && cargo test --workspace` (perfil completo adjunto por el runner) | 0 | Salida recibida para el SHA revisado; no la repetí como perfil completo. |

### Hallazgos

- **Bloqueante para aceptación — suite del workspace fallida.** Evidencia: `cargo test --workspace` devolvió 101, con 27 fallos. La salida señala `PermissionDenied` al iniciar pruebas loopback y también fallos en `releases::list`. Impacto: C4 exige que la suite termine con código 0, así que no se puede aceptar la tarea todavía. Siguiente acción: repetir la suite en un entorno que permita loopback y revisar los fallos de `releases::list` si persisten.

- **Búsqueda documental/contractual:** busqué `MV-18`, `MV18-1`–`MV18-4`, `MV-D35`, `must_use_candidate`, `case_sensitive_file_extension_comparisons`, `.atom` y los límites de ruta en el plan, `docs/adr/` y `TASKS.md`. El plan y la fila MV-18 de `TASKS.md` coinciden en alcance y aceptación; los ADR revisados no contienen referencias específicas a MV-18 ni a esos lints.

## Límites y gates pendientes

- No se verificó una ejecución exitosa de `cargo test --workspace` en este entorno. Gate propuesto: `V10-VERIFY-MV18-WORKSPACE`, para repetir la suite en un entorno con loopback disponible, investigar fallos persistentes y registrar el resultado antes de reanudar QA de MV-3.
