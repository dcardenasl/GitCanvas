## Veredicto: PASS

**Tarea:** MV-2  
**Revisión:** r5  
**Baseline revisado:** `3ec992645f54a253644c8f481c3ffb3a0e74ef77..830f7a6ad77e276b93eebbea7f9d7207b71687e2`  
**Alcance:** Revisión final de MV-2 contra la aceptación entregada. El checkout estaba en `6a84135beff6f74ec96d50722082a4f4410f7e7a`, el SHA exacto solicitado. El estado de trabajo estaba limpio; el diff del baseline contiene los cambios revisados.

### Contexto recibido

- Plan y aceptación: paquete de tarea; plan `docs/plan/2026-11-29-v0.10-implementacion.md`, criterio de matriz reproducido literalmente.
- Diff y baseline: `3ec992645f54a253644c8f481c3ffb3a0e74ef77..830f7a6ad77e276b93eebbea7f9d7207b71687e2`; HEAD revisado `6a84135beff6f74ec96d50722082a4f4410f7e7a`.
- Contexto adicional del entorno QA: búsqueda manual de coincidencias `ReleaseSource::` y referencias GitLab en `crates/gitcanvas-core/src/releases`; búsqueda de `MV-2`, `insteadOf`, `unsupported_source`, `GitLab` y límites de ruta en el plan, `docs/adr` y `TASKS.md`. No se consultaron informes QA anteriores.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado |
|---|---|---|---|
| C1 | `https://gitlab.com/Grupo/Sub/Proyecto.git` se reconoce como fuente GitLab y preserva exactamente el case en los tres segmentos | `npm test && cargo test --workspace`, código 0 (perfil completo adjunto). `manual:` `crates/gitcanvas-core/src/releases/source.rs`, prueba `recognizes_gitlab_and_prefers_gitlab_upstream_to_github_origin` selecciona `https://gitlab.com/Grupo/Sub/Proyecto.git` y espera `Grupo/Sub/Proyecto`; `crates/gitcanvas-core/src/gitlab/path.rs`, prueba `preserves_case_and_validates_gitlab_path_bounds` comprueba la preservación de case. | PASS |
| C2 | si la rama tiene upstream GitLab y `origin` es GitHub, se selecciona el upstream | `npm test && cargo test --workspace`, código 0 (perfil completo adjunto). `manual:` `crates/gitcanvas-core/src/releases/source.rs`, prueba `recognizes_gitlab_and_prefers_gitlab_upstream_to_github_origin` configura `origin` GitHub y upstream GitLab; espera la fuente GitLab del upstream. | PASS |
| C3 | userinfo, puertos, subdominios, SSH y hosts self-managed se rechazan como `unsupported_source` | `npm test && cargo test --workspace`, código 0 (perfil completo adjunto). `manual:` `crates/gitcanvas-core/src/provider/host.rs`, prueba `accepts_only_exact_public_https_host` rechaza userinfo, puerto, subdominio, host self-managed y SSH; `crates/gitcanvas-core/src/releases/source.rs`, prueba `instead_of_rewrites_to_gitlab_and_invalid_hosts_are_rejected` comprueba que las entradas no admitidas producen `None`, que la selección trata como fuente no admitida. | PASS |
| C4 | rutas de 1 o más de 20 segmentos, segmentos vacíos, `.`/`..`, segmentos que empiezan con `-`, sufijos `.git`/`.atom` y rutas de más de 255 bytes se rechazan | `npm test && cargo test --workspace`, código 0 (perfil completo adjunto). `manual:` `crates/gitcanvas-core/src/gitlab/path.rs`, prueba `preserves_case_and_validates_gitlab_path_bounds` rechaza rutas de un segmento, más de 20 segmentos, segmentos vacíos, `.`/`..`, segmentos iniciados con `-`, `.atom` y una ruta superior a 255 bytes. El parser elimina el sufijo `.git` para reconocer la URL GitLab indicada en C1. | PASS |
| C5 | una regla `url.*.insteadOf` efectiva que reescribe el remoto a GitLab.com se respeta y produce la fuente GitLab válida | `npm test && cargo test --workspace`, código 0 (perfil completo adjunto). `manual:` `crates/gitcanvas-core/src/releases/source.rs`, prueba `instead_of_rewrites_to_gitlab_and_invalid_hosts_are_rejected` configura `url.https://gitlab.com/.insteadOf` para `gl:` y espera la fuente GitLab `Grupo/Sub/Proyecto`. | PASS |
| C6 | los matches de proveedor existentes en caché/lista/adjuntos son exhaustivos y mantienen igual el comportamiento GitHub; las pruebas existentes de GitHub permanecen verdes | `npm test && cargo test --workspace`, código 0 (perfil completo adjunto); la salida incluye `tests/github_api.rs` y los módulos de integración de releases/caché. `manual:` la búsqueda de `ReleaseSource::` en `crates/gitcanvas-core/src/releases` encontró los matches de proveedor en `cache.rs` (`repository_entry`), `list.rs` (listado) y `assets.rs` (`source_owner_name`); cada uno conserva la rama GitHub y rechaza GitLab con `UnsupportedSource`. La búsqueda cubrió los tres módulos solicitados; las pruebas GitHub del perfil completo terminaron con código 0. | PASS |
| C7 | `src/bindings.ts` queda regenerado sin deriva y TypeScript compila. | `cargo test -p gitcanvas --lib typescript_bindings_are_up_to_date && npm run typecheck && git diff --exit-code -- src/bindings.ts`, código 0. Salida observada: prueba de bindings `1 passed`; `tsc --noEmit` completó; `git diff --exit-code` no informó diferencias. | PASS |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test && cargo test --workspace` | 0 | Perfil completo de integración DCL adjunto por el runner para el SHA revisado. La salida enumera las suites de Rust, incluidas `tests/github_api.rs`, `tests/cache.rs` y las suites restantes; el comando terminó con código 0. No se repitió. |
| `cargo test -p gitcanvas --lib typescript_bindings_are_up_to_date && npm run typecheck && git diff --exit-code -- src/bindings.ts` | 0 | La prueba `typescript_bindings_are_up_to_date` pasó (1 pasada, 0 fallidas); `tsc --noEmit` terminó; no hubo deriva en `src/bindings.ts`. |

### Hallazgos

- Ninguno.

### Límites y gates pendientes

- Ninguno.
