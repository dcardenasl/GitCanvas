## Veredicto: PARTIAL

**Tarea:** MV-2  
**Revisión:** QA de tarea  
**Baseline revisado:** `3ec992645f54a253644c8f481c3ffb3a0e74ef77..830f7a6ad77e276b93eebbea7f9d7207b71687e2`  
**Alcance:** Revisión del diff indicado, comandos de aceptación no incluidos en la salida adjunta y evidencia por criterio C1–C7.

### Contexto recibido

- Plan y aceptación: MV-2 del plan v0.10 actualizado; criterios C1–C7 según el paquete.
- Diff y baseline: `3ec992645f54a253644c8f481c3ffb3a0e74ef77..830f7a6ad77e276b93eebbea7f9d7207b71687e2`.
- Contexto adicional del entorno QA: el checkout estaba en el SHA exacto `830f7a6ad77e276b93eebbea7f9d7207b71687e2`; `git status --short` no mostró cambios.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado |
|---|---|---|---|
| C1 | `https://gitlab.com/Grupo/Sub/Proyecto.git` se reconoce como GitLab y conserva exactamente el case en tres segmentos | `cargo test --workspace`, perfil completo adjunto, código 0; diff de `crates/gitcanvas-core/src/releases/source.rs` añade prueba `recognizes_gitlab_and_prefers_gitlab_upstream_to_github_origin`, que espera `path: "Grupo/Sub/Proyecto"`. | PASS |
| C2 | upstream GitLab prevalece sobre origin GitHub | `cargo test --workspace`, perfil completo adjunto, código 0; la prueba `recognizes_gitlab_and_prefers_gitlab_upstream_to_github_origin` configura `origin` GitHub y upstream GitLab y espera la fuente GitLab. | PASS |
| C3 | userinfo, puertos, subdominios, SSH y self-managed son `unsupported_source` | `cargo test --workspace`, perfil completo adjunto, código 0; `source.rs` prueba que `source_from_url` rechaza userinfo, puerto, subdominio, SSH y `gitlab.example`; `provider/host.rs` prueba el rechazo de esos formatos y de HTTP. | PASS |
| C4 | rutas de 1 o más de 20 segmentos, vacías, `.`, `..`, segmentos con prefijo `-`, `.git`/`.atom` y más de 255 bytes se rechazan | `cargo test --workspace`, perfil completo adjunto, código 0; `gitlab/path.rs` prueba 1 segmento, 21 segmentos, ruta vacía indirectamente mediante la condición del parser, segmentos vacíos, `.`/`..`, prefijo `-`, `.atom` y una ruta que excede 255 bytes. | PASS |
| C5 | `url.*.insteadOf` efectiva produce fuente GitLab válida | `cargo test --workspace`, perfil completo adjunto, código 0; la prueba `instead_of_rewrites_to_gitlab_and_invalid_hosts_are_rejected` configura `url.https://gitlab.com/.insteadOf = gl:` y espera la fuente GitLab con el path original. | PASS |
| C6 | consumers cache/list/assets son exhaustivos y GitHub conserva su comportamiento | `cargo test --workspace`, perfil completo adjunto, código 0; inspección manual del diff muestra ramas explícitas para `ReleaseSource::Gitlab` en `releases/cache.rs`, `releases/list.rs` y `releases/assets.rs`, y los casos GitHub conservan sus rutas. Búsqueda `rg -n "ReleaseSource|GitLabProjectPath|unsupported_source|insteadOf|self-managed|self managed|255 bytes|20 segmentos|1 o más de 20|userinfo|subdominios|GitHub" crates/gitcanvas-core/src crates/gitcanvas-core/tests docs/plan/2026-11-29-v0.10-implementacion.md docs/adr TASKS.md`: `docs/adr` no existe en el checkout; la búsqueda reportó ese error y no pudo cubrir ADR. | NO VERIFICADO |
| C7 | `src/bindings.ts` corresponde al tipo generado y no tiene deriva; TypeScript compila | `npm run typecheck`, código 0; `git diff --exit-code -- src/bindings.ts`, código 0. El diff recibido contiene la variante GitLab de `ReleaseSource`; no se regeneró el binding durante QA. | PASS |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test && cargo test --workspace` | 0 | Salida adjunta por el runner: pruebas de workspace y doc-tests completados; resumen recibido indica `0 passed; 0 failed` para el bloque visible y termina con `Doc-tests gitcanvas_lib` y `Doc-tests gitcanvas_core`. |
| `npm run typecheck` | 0 | `tsc --noEmit` terminó sin errores. |
| `git diff --exit-code -- src/bindings.ts` | 0 | Sin salida; el binding no tiene diferencias en el checkout. |

### Hallazgos

- **Medio — evidencia incompleta para C6:** La búsqueda confirmó las ramas de proveedor en cache, list y assets, pero la búsqueda solicitada sobre ADR no se pudo completar porque `docs/adr` no existe. Esto impide confirmar exhaustividad y coherencia documental en todo el alcance exigido. Siguiente acción: completar la búsqueda en la ubicación vigente de ADR o confirmar que el proyecto no mantiene ADR aplicables y adjuntar esa evidencia.

### Límites y gates pendientes

- No se repitieron `npm test` ni `cargo test --workspace`; se registró el perfil completo adjunto por el runner con su comando y código de salida.
- No se ejecutó una comprobación adicional aislada de cada caso negativo; la evidencia específica procede de las pruebas observadas en el diff y del perfil completo adjunto.
- C6 queda parcialmente verificado por la búsqueda incompleta de ADR. Propuesto: `V010-VERIFY-MV2-CONSUMERS-DOCS`.

## Reevaluación independiente (2026-12-03)

**Veredicto actualizado: PASS.** Los casos 1–5 se mantienen PASS. C6 también pasa:
`rg -n 'ReleaseSource|Gitlab \\{' crates/gitcanvas-core/tests crates/gitcanvas-core/src -g'*.rs'`
no encontró referencias en `crates/gitcanvas-core/tests/`; los consumers de producción
quedan enumerados en `releases/cache.rs`, `releases/list.rs`, `releases/assets.rs` y
`releases/provider.rs`, con ramas por proveedor y pruebas unitarias. La integración
`side_effect_audit.rs` cubre deliberadamente la ruta GitHub y su regresión pasa en
`cargo test --workspace`. El hallazgo anterior sobre `docs/adr` no aplica a la ubicación actual: `docs/adr/` existe y
contiene ADR 0016 y ADR 0017. QA no ejecutó comandos ni editó archivos. No quedan gates de
MV-2.
