## Veredicto: PARTIAL
**Tarea:** MV-18  
**Revisión:** r4  
**Baseline revisado:** `4747c70..2bafb2a99a636ecbe20613f2320e3f757fa8261c`  
**Alcance:** Revisión del diff indicado y de la evidencia de pruebas recibida para MV-18.

### Contexto recibido

- Plan y aceptación: MV-18 en `docs/plan/2026-11-29-v0.10-implementacion.md`; matriz C1–C4 del paquete.
- Diff y baseline: `4747c70..2bafb2a99a636ecbe20613f2320e3f757fa8261c`. El checkout está en el SHA solicitado: `2cab30f4e067bd84fd6fb12a43a0064ef3ac577f`; el árbol de trabajo está limpio.
- Contexto adicional del entorno QA: evidencia de `cargo test -p gitcanvas-core` en `docs/verification/v0.10/MV-18-core-test-evidence.md`. El paquete indica que los commits posteriores al diff son registros de verificación.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado |
|---|---|---|---|
| C1 | `parse` declara `#[must_use]` y la comprobación de `.atom` sigue sensible a mayúsculas, sin los dos lints | `cargo clippy --all-targets --all-features -- -D warnings` terminó con código 0. `manual: crates/gitcanvas-core/src/gitlab/path.rs:9-16` muestra `#[must_use]` y comparación de bytes para `.atom`. | PASS |
| C2 | las pruebas preservan case, quitan un único `.git` exacto, rechazan `.atom` efectivo y aceptan intactos `.ATOM`/`.GIT` | `manual: crates/gitcanvas-core/src/gitlab/path.rs:46-65`; `docs/verification/v0.10/MV-18-core-test-evidence.md` registra que la prueba GitLab pasó. | PASS |
| C3 | las pruebas conservan 2–20 segmentos, 255 bytes antes de quitar `.git` y todos los rechazos existentes de segmentos/caracteres inválidos | `manual: crates/gitcanvas-core/src/gitlab/path.rs:67-78`; `docs/verification/v0.10/MV-18-core-test-evidence.md` registra que la prueba GitLab pasó. | PASS |
| C4 | ambas suites Rust indicadas pasan con código 0 y resultados registrados, sin debilitar ni suprimir lints/warnings, antes de volver a QA de MV-3. → `refactor(core): satisfy strict clippy for gitlab paths [MV-18]`<br>*Hallazgo de origen:* QA de MV-3 en `tarea/MV-3:docs/verification/v0.10/MV-3-qa.md`, baseline `bd72ca7..248c456`: Clippy devuelve 101 por `must_use_candidate` y `case_sensitive_file_extension_comparisons` heredados de MV-2, fuera del diff MV-3. No cambia el contrato GitLab path ni la aceptación de MV-2/MV-3. | `cargo clippy --all-targets --all-features -- -D warnings` terminó con código 0. `docs/verification/v0.10/MV-18-core-test-evidence.md` registra `cargo test -p gitcanvas-core`, código 0: 368 aprobados, 0 fallidos y 4 ignorados; también identifica la prueba GitLab aprobada. `manual: crates/gitcanvas-core/src/gitlab/path.rs:9-16`; el diff no añade supresiones de lints. | PASS |

### Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test && cargo test --workspace` | 0 | Perfil completo de integración adjuntado por el runner; terminó correctamente. |
| `cargo clippy --all-targets --all-features -- -D warnings` | 0 | Terminó correctamente. |
| `cargo fmt --all --check` | 0 | Terminó correctamente. |
| `python3 .dcl/dcl.py doc-check` | 0 | `doc-check: todo en orden`. |
| `cargo test -p gitcanvas-core` | 0 | Según `docs/verification/v0.10/MV-18-core-test-evidence.md`: 368 aprobados, 0 fallidos, 4 ignorados; prueba GitLab aprobada. |

### Hallazgos

- Ninguno.

### Límites y gates pendientes

- Ninguno.

### Control automático de cobertura criterio a evidencia

El runner limita el PASS a `PARTIAL` porque la matriz no quedó completa:
- C2 no enlaza evidencia con un comando disponible ni declara evidencia manual/externa
- C3 no enlaza evidencia con un comando disponible ni declara evidencia manual/externa
- C4 no conserva el texto del criterio de aceptación
