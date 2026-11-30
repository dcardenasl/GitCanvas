## Veredicto: PARTIAL

**Tarea:** MV-2  
**Revisión:** r2  
**Baseline revisado:** `3ec992645f54a253644c8f481c3ffb3a0e74ef77..830f7a6ad77e276b93eebbea7f9d7207b71687e2`  
**Alcance:** Host GitLab.com, validación de rutas, selección de fuente, consumidores de `ReleaseSource` y bindings generados.

### Contexto recibido

- Plan y aceptación: MV-2 del plan v0.10 actualizado; criterios C1–C7 recibidos en el paquete.
- Diff y baseline: diff de la implementación entre los SHA indicados. El checkout estaba en `fba185e7efe80223e15ecc6d302b6c2dfb1a46d5`, como se requería; el árbol de trabajo estaba limpio. El diff del baseline contiene los cambios de implementación y documentación de alcance indicados.
- Contexto adicional del entorno QA: `npm test` no pudo iniciar porque Vite recibió `EPERM` al escribir en `node_modules/.vite-temp`. El perfil completo adjunto por el runner se registró sin volver a ejecutarlo.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado |
|---|---|---|---|
| C1 | `https://gitlab.com/Grupo/Sub/Proyecto.git` se reconoce como GitLab y conserva exactamente el case en tres segmentos | `cargo test --workspace`, código 0 en el perfil completo adjunto. `manual:` inspección de `source.rs` y `path.rs`: se construye `ReleaseSource::Gitlab` con la ruta validada, preservando `Grupo/Sub/Proyecto`; la prueba `recognizes_gitlab_and_prefers_gitlab_upstream_to_github_origin` espera esa ruta exacta. | PASS |
| C2 | upstream GitLab prevalece sobre origin GitHub | `cargo test --workspace`, código 0 en el perfil completo adjunto. `manual:` inspección de la prueba `recognizes_gitlab_and_prefers_gitlab_upstream_to_github_origin`, que configura origin GitHub y upstream GitLab y espera la fuente GitLab. | PASS |
| C3 | userinfo, puertos, subdominios, SSH y self-managed son `unsupported_source` | `cargo test --workspace`, código 0 en el perfil completo adjunto. `manual:` `host.rs` exige HTTPS y autoridad exactamente `gitlab.com`; las pruebas cubren userinfo, puerto, subdominio, SSH y host self-managed. | PASS |
| C4 | rutas de 1 o más de 20 segmentos, vacías, `.` / `..`, segmentos con prefijo `-`, `.git`/`.atom` y más de 255 bytes se rechazan | `cargo test --workspace`, código 0 en el perfil completo adjunto. `manual:` `path.rs` limita a 2–20 segmentos, rechaza ruta vacía, segmentos vacíos, `.`/`..`, prefijo `-`, `.atom` y longitud superior a 255 bytes; su prueba cubre esos casos y acepta 20 segmentos. | PASS |
| C5 | `url.*.insteadOf` efectiva produce fuente GitLab válida | `cargo test --workspace`, código 0 en el perfil completo adjunto. `manual:` la prueba `instead_of_rewrites_to_gitlab_and_invalid_hosts_are_rejected` configura `url.https://gitlab.com/.insteadOf` para `gl:` y espera la fuente GitLab con la ruta exacta. | PASS |
| C6 | los consumidores Rust de `ReleaseSource` en cache/list/assets manejan ambos proveedores exhaustivamente y las pruebas de GitHub conservan comportamiento | `cargo test --workspace`, código 0 en el perfil completo adjunto. `manual:` inspeccioné los matches de proveedor en `cache.rs`, `list.rs` y `assets.rs`: cada uno contempla GitHub y GitLab; GitLab devuelve `UnsupportedSource` para estos consumidores GitHub. Las pruebas existentes de esos módulos usan fuentes GitHub. | PASS |
| C7 | `src/bindings.ts` corresponde al tipo generado, no tiene deriva y TypeScript compila | `npm run typecheck`, código 0. `git diff --exit-code -- src/bindings.ts`, código 0. `manual:` inspección del binding muestra la variante GitLab `{ path: string }` junto a GitHub. | PASS |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test && cargo test --workspace` | 0 | Perfil completo ejecutado por el runner en `fba185e7efe80223e15ecc6d302b6c2dfb1a46d5`; salida adjunta muestra el inicio de las suites Rust y finalización de doc-tests. |
| `npm test` | 1 | No pudo cargar `vitest.config.ts`: Vite recibió `EPERM` al abrir un archivo temporal bajo `node_modules/.vite-temp`. |
| `npm run typecheck` | 0 | `tsc --noEmit` terminó sin errores. |
| `git diff --exit-code -- src/bindings.ts` | 0 | Sin diferencias reportadas. |

### Hallazgos

- **Limitación de entorno:** la ejecución independiente de `npm test` en esta revisión no llegó a ejecutar Vitest por el error `EPERM` al escribir el archivo temporal. El perfil completo adjunto por el runner tiene código 0, pero esta revisión no pudo reproducir esa suite. Impacto: queda una discrepancia entre la salida recibida y la ejecución local; siguiente acción: confirmar `npm test` en un entorno donde Vite pueda escribir su temporal.

### Límites y gates pendientes

- `npm test` no verificable en esta ejecución por el error de permisos descrito. Gate propuesto: `V10-VERIFY` para repetir `npm test` y registrar su salida en un entorno funcional.
