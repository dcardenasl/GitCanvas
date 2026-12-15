## Veredicto: PARTIAL

**Tarea:** MV-18  
**Revisión:** r5  
**Baseline revisado:** `4747c70..2bafb2a99a636ecbe20613f2320e3f757fa8261c`  
**Alcance:** Corrección del parser GitLab, sus pruebas y las comprobaciones de aceptación. El checkout estaba en `9eb8a8724b7b4f074b5dca1de3d97fd20ab61213`, el SHA exacto indicado para esta revisión. El endpoint del diff es ancestro de ese HEAD.

### Contexto recibido

- Plan y aceptación: paquete DCL de MV-18; criterios C1–C4 reproducidos abajo.
- Diff y baseline: diff `4747c70..2bafb2a99a636ecbe20613f2320e3f757fa8261c`; HEAD revisado `9eb8a8724b7b4f074b5dca1de3d97fd20ab61213`.
- Contexto adicional del entorno QA: el archivo de evidencia de `cargo test -p gitcanvas-core` registra una ejecución exitosa en `e063f03f24e5bea1efa65ad75087e878c6d5f30e`, no en el SHA revisado. En la ejecución actual, varios tests que requieren loopback fallaron con `PermissionDenied`.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado |
|---|---|---|---|
| C1 | `parse` declara `#[must_use]` y la comprobación de `.atom` sigue sensible a mayúsculas, sin los dos lints | `cargo clippy --all-targets --all-features -- -D warnings && cargo fmt --all --check && python3 .dcl/dcl.py doc-check`: código 0. `manual:` [path.rs](/Users/davidcardenas/Developer/Tauri/GitCanvas-worktrees/MV-18/crates/gitcanvas-core/src/gitlab/path.rs:9) declara `#[must_use]`; la comprobación usa `ends_with(b".atom")` en la línea 15. | PASS |
| C2 | las pruebas preservan case, quitan un único `.git` exacto, rechazan `.atom` efectivo y aceptan intactos `.ATOM`/`.GIT` | `manual:` `gitlab::path::tests::preserves_case_and_validates_gitlab_path_bounds` pasó en la ejecución de `cargo test -p gitcanvas-core`; el test comprueba `.GIT`, `.ATOM`, `.atom`, `.git.atom`, `.atom.git` y `.git.git` en [path.rs](/Users/davidcardenas/Developer/Tauri/GitCanvas-worktrees/MV-18/crates/gitcanvas-core/src/gitlab/path.rs:45). | PASS |
| C3 | las pruebas conservan 2–20 segmentos, 255 bytes antes de quitar `.git` y todos los rechazos existentes de segmentos/caracteres inválidos | `manual:` el mismo test pasó; comprueba los límites de 20/21 segmentos, longitud antes de quitar `.git` y los rechazos de segmentos, barra invertida, `?` y `#` en [path.rs](/Users/davidcardenas/Developer/Tauri/GitCanvas-worktrees/MV-18/crates/gitcanvas-core/src/gitlab/path.rs:67). | PASS |
| C4 | ambas suites Rust indicadas pasan con código 0 y resultados registrados, sin debilitar ni suprimir lints/warnings, antes de volver a QA de MV-3. | `cargo clippy --all-targets --all-features -- -D warnings && cargo fmt --all --check && python3 .dcl/dcl.py doc-check`: código 0. El perfil completo adjunto `npm test && cargo test --workspace`: código 0. `cargo test -p gitcanvas-core` en esta revisión: código 101; 118 pasaron, 27 fallaron y 1 fue ignorado. Los fallos observados son `PermissionDenied` al crear servidores loopback. [El archivo de evidencia recibido](</Users/davidcardenas/Developer/Tauri/GitCanvas-worktrees/MV-18/docs/verification/v0.10/MV-18-core-test-evidence.md>) registra 368 aprobados, 0 fallidos y 4 ignorados en otro HEAD, así que no atribuyo ese resultado al SHA revisado. | NO VERIFICADO |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test && cargo test --workspace` (perfil completo adjunto por el runner, en el SHA revisado) | 0 | Perfil completo de integración DCL; salida adjunta indica ejecución terminada correctamente. No se repitió. |
| `cargo clippy --all-targets --all-features -- -D warnings && cargo fmt --all --check && python3 .dcl/dcl.py doc-check` | 0 | Clippy y formato finalizaron sin error; `doc-check: todo en orden`. |
| `cargo test -p gitcanvas-core` | 101 | 118 aprobados, 27 fallidos y 1 ignorado. Los fallos mostrados ocurren al iniciar servidores de loopback y reportan `PermissionDenied` / `Operation not permitted`. El test de path GitLab pasó. |

### Hallazgos

- **Control incompleto:** no se pudo verificar `cargo test -p gitcanvas-core` con código 0 en el SHA revisado. En esta ejecución, fallaron tests que intentan crear servidores loopback por `PermissionDenied`. Impacto: C4 no queda demostrado para este checkout. Siguiente acción: repetir la suite en un entorno donde los tests puedan crear loopback y registrar el resultado vinculado al SHA revisado.

### Límites y gates pendientes

- La evidencia exitosa recibida para `cargo test -p gitcanvas-core` corresponde al HEAD `e063f03f24e5bea1efa65ad75087e878c6d5f30e`; no se usa para afirmar el resultado en `9eb8a8724b7b4f074b5dca1de3d97fd20ab61213`.
- Gate propuesto: `V10-VERIFY` para repetir `cargo test -p gitcanvas-core` en el SHA revisado en un entorno con loopback disponible y registrar su salida.
