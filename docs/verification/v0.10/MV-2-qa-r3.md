## Veredicto: PARTIAL

**Tarea:** MV-2  
**Revisión:** r3  
**Baseline revisado:** `3ec992645f54a253644c8f481c3ffb3a0e74ef77..830f7a6ad77e276b93eebbea7f9d7207b71687e2`  
**Alcance:** Revisión del diff de MV-2 y de los criterios C1–C7. El checkout está en `37d634aa39ec102e8ea5e2da53b68a04f7f86c9c`, el SHA de revisión indicado en el paquete; el diff evaluado es el baseline exacto especificado.

### Contexto recibido

- Plan y aceptación: MV-2 del plan v0.10, con los siete criterios incluidos en el paquete.
- Diff y baseline: diff entre los SHA indicados, con cambios en parser de rutas y host GitLab, selección de fuente upstream, consumidores de `ReleaseSource` y bindings.
- Contexto adicional del entorno QA: salida del perfil completo adjunta por el runner para el SHA revisado. No se volvió a ejecutar. También se ejecutaron `npm run typecheck` y `git diff --exit-code -- src/bindings.ts`.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado |
|---|---|---|---|
| C1 | `https://gitlab.com/Grupo/Sub/Proyecto.git` se reconoce como GitLab y conserva exactamente el case en tres segmentos | `npm test && cargo test --workspace` — salida adjunta, código 0. `manual:` inspección de `source.rs` y la prueba `recognizes_gitlab_and_prefers_gitlab_upstream_to_github_origin`, que espera `Gitlab { path: "Grupo/Sub/Proyecto" }`; inspección de `path.rs`, que conserva el case y retira el sufijo `.git`. | PASS |
| C2 | upstream GitLab prevalece sobre origin GitHub | `npm test && cargo test --workspace` — salida adjunta, código 0. `manual:` inspección de la prueba `recognizes_gitlab_and_prefers_gitlab_upstream_to_github_origin` y de `select_source_remote`, que busca primero el remoto upstream y luego `origin`. | PASS |
| C3 | userinfo, puertos, subdominios, SSH y self-managed son `unsupported_source` | `npm test && cargo test --workspace` — salida adjunta, código 0. `manual:` inspección de `is_gitlab_com_https` y `source_from_url`; las pruebas enumeran userinfo, puerto, subdominio, SSH y host self-managed como rechazados. Las fuentes no válidas no entran en `candidates`; si no hay otra fuente elegible, `select_source_remote` devuelve `AppError::UnsupportedSource`. | PASS |
| C4 | rutas de 1 o más de 20 segmentos, vacías, `.`, `..`, segmentos con prefijo `-`, `.git`/`.atom` y más de 255 bytes se rechazan | `npm test && cargo test --workspace` — salida adjunta, código 0. `manual:` inspección de `GitLabProjectPath::parse` y `preserves_case_and_validates_gitlab_path_bounds`: rechaza ruta de un segmento, vacía, segmentos vacíos, `.`/`..`, prefijo `-`, `.atom`, más de 20 segmentos y longitud superior a 255 bytes; prueba 20 segmentos válidos. | PASS |
| C5 | `url.*.insteadOf` efectiva produce fuente GitLab válida | `npm test && cargo test --workspace` — salida adjunta, código 0. `manual:` inspección de `instead_of_rewrites_to_gitlab_and_invalid_hosts_are_rejected` y `effective_url`, que aplica la reescritura antes de `source_from_url`. | PASS |
| C6 | los consumidores Rust de `ReleaseSource` en cache/list/assets manejan ambos proveedores exhaustivamente y las pruebas de GitHub conservan comportamiento | `npm test && cargo test --workspace` — salida adjunta, código 0; el resumen registra la suite `github_api`. `manual:` inspección de los match de `ReleaseSource` en `cache.rs`, `list.rs` y `assets.rs`: contemplan `Github` y `Gitlab`; GitLab devuelve `UnsupportedSource` en esos flujos de GitHub. | PASS |
| C7 | `src/bindings.ts` corresponde al tipo generado, no tiene deriva y TypeScript compila | `npm run typecheck` — código 0 (`tsc --noEmit`). `git diff --exit-code -- src/bindings.ts` — código 0, sin salida. `manual:` el diff del baseline muestra la representación discriminada de `github`/`gitlab` y los campos documentados. No se ejecutó una regeneración de bindings para comparar el resultado generado. | NO VERIFICADO |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test && cargo test --workspace` | 0 | Perfil completo adjunto por el runner, ejecutado en `37d634aa39ec102e8ea5e2da53b68a04f7f86c9c`; salida resumida registra las suites Rust y los doc-tests. |
| `npm run typecheck` | 0 | `tsc --noEmit` terminó sin errores. |
| `git diff --exit-code -- src/bindings.ts` | 0 | Sin salida; no detectó diferencias locales en `src/bindings.ts`. |

### Hallazgos

- **Pendiente de verificación — C7:** los comandos disponibles prueban que TypeScript compila y que el archivo no tiene cambios locales sin registrar. No prueban por sí mismos que el archivo coincida con una regeneración del tipo. El siguiente paso es ejecutar una comprobación de generación y comparar el resultado.

### Límites y gates pendientes

- No se ejecutó regeneración de bindings; C7 queda sin verificar en cuanto a correspondencia con el tipo generado. Gate propuesto: `V10-VERIFY`.
- El perfil completo no se repitió: se usó la salida adjunta del runner, con código 0.
