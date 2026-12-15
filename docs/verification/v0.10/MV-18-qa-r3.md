## Veredicto: PARTIAL
**Tarea:** MV-18  
**Revisión:** r3  
**Baseline revisado:** `4747c70395406fb0b9d6355239c8ba760753d810..2bafb2a99a636ecbe20613f2320e3f757fa8261c`  
**Alcance:** Corrección de Clippy para el parser de rutas GitLab y sus pruebas; revisión del cierre documental de MV-18.

### Contexto recibido

- Plan y aceptación: `docs/plan/2026-11-29-v0.10-implementacion.md`, sección MV-18 y matriz C1–C4.
- Diff y baseline: diff del rango indicado en `crates/gitcanvas-core/src/gitlab/path.rs` y `TASKS.md`. El checkout coincide con el SHA requerido: `060e97cb5fb872c8519e916902f1aaa81186ff67`.
- Contexto adicional del entorno QA: el paquete adjunta el perfil completo `npm test && cargo test --workspace` con código 0 para el SHA revisado. La evidencia de `cargo test -p gitcanvas-core` registra código 0 en `e063f03f24e5bea1efa65ad75087e878c6d5f30e`; comprobé que `path.rs` no difiere de ese commit. La ruta `docs/operacion/qa-nativa.md` citada en las instrucciones no existe en este checkout.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado |
|---|---|---|---|
| C1 | `parse` declara `#[must_use]` y la comprobación de `.atom` sigue sensible a mayúsculas, sin los dos lints | `cargo clippy --all-targets --all-features -- -D warnings` — código 0. `manual:` inspección del diff confirma `#[must_use]` en `parse` y comparación de sufijo mediante bytes (`.atom` sensible a mayúsculas). | PASS |
| C2 | Las pruebas preservan case, quitan un único `.git` exacto, rechazan `.atom` efectivo y aceptan intactos `.ATOM`/`.GIT` | `manual:` diff de `path.rs` añade pruebas para preservar `.GIT`/`.ATOM`, rechazar `a/b.atom`, `a/b.git.atom` y `a/b.atom.git`, y quitar un único `.git` en `a/b.git.git`. `docs/verification/v0.10/MV-18-core-test-evidence.md` registra `cargo test -p gitcanvas-core`, código 0, con la prueba del parser aprobada; el archivo revisado es igual al del commit de esa evidencia. | PASS |
| C3 | Las pruebas conservan 2–20 segmentos, 255 bytes antes de quitar `.git` y todos los rechazos existentes de segmentos/caracteres inválidos | `manual:` diff de `path.rs` mantiene las comprobaciones de 20/21 segmentos, límite de bytes previo a quitar `.git`, y los casos negativos existentes; agrega casos de longitudes 254/255 del prefijo con `.git`. La evidencia adjunta de `cargo test -p gitcanvas-core` registra código 0. | PASS |
| C4 | Ambas suites Rust indicadas pasan con código 0 y resultados registrados, sin debilitar ni suprimir lints/warnings, antes de volver a QA de MV-3 | `docs/verification/v0.10/MV-18-core-test-evidence.md`: `cargo test -p gitcanvas-core`, código 0; 368 aprobados, 0 fallidos, 4 ignorados. `cargo clippy --all-targets --all-features -- -D warnings`, código 0. El perfil completo adjunto `npm test && cargo test --workspace` también terminó con código 0 en el SHA revisado. El diff no añade supresiones de lint. | PASS |

### Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `cargo clippy --all-targets --all-features -- -D warnings` | 0 | Finalizó correctamente. |
| `cargo fmt --all --check` | 0 | Finalizó sin salida. |
| `python3 .dcl/dcl.py doc-check` | 0 | `doc-check: todo en orden`. |
| `cargo test -p gitcanvas-core` | 0 | Resultado adjunto: 368 aprobados, 0 fallidos, 4 ignorados; no se repitió en este entorno según las instrucciones del paquete. |
| `npm test && cargo test --workspace` | 0 | Perfil completo adjunto por el runner para el SHA revisado; no se repitió. |

### Hallazgos

- Ninguno. Para comprobar coherencia documental busqué `MV-18`, `MV-D12`, `MV-D35`, `must_use_candidate` y `case_sensitive_file_extension_comparisons` en el plan, `docs/adr` y `TASKS.md`. Las referencias de MV-18 y los dos lints aparecen en el plan y `TASKS.md`; no encontré menciones relacionadas en los ADR revisados. El alcance y la decisión MV-D35 son coherentes entre los documentos encontrados.

### Límites y gates pendientes

- No se repitió `cargo test -p gitcanvas-core` ni el perfil completo, conforme a las instrucciones del paquete; se usó su salida adjunta.
- Ninguno.

### Control automático de cobertura criterio a evidencia

El runner limita el PASS a `PARTIAL` porque la matriz no quedó completa:
- C2 no enlaza evidencia con un comando disponible ni declara evidencia manual/externa
- C3 no enlaza evidencia con un comando disponible ni declara evidencia manual/externa
- C4 no conserva el texto del criterio de aceptación
