## Veredicto: PARTIAL
**Tarea:** MV-2  
**Revisión:** r4  
**Baseline revisado:** `3ec992645f54a253644c8f481c3ffb3a0e74ef77..830f7a6ad77e276b93eebbea7f9d7207b71687e2`  
**Alcance:** Revisión del diff de MV-2 y de los criterios C1–C7 en el checkout solicitado.

### Contexto recibido

- Plan y aceptación: MV-2 del plan v0.10 actualizado; criterios C1–C7 según el paquete DCL.
- Diff y baseline: cambios entre `3ec992645f54a253644c8f481c3ffb3a0e74ef77` y `830f7a6ad77e276b93eebbea7f9d7207b71687e2`.
- Contexto adicional del entorno QA: checkout en `6fd5818f086b11fe6c63283eb9989318d474d528`, igual al SHA requerido. El diff inspeccionado corresponde al baseline entregado; el estado de trabajo no mostró cambios locales.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado |
|---|---|---|---|
| C1 | `https://gitlab.com/Grupo/Sub/Proyecto.git` se reconoce como GitLab y conserva exactamente el case en tres segmentos | `npm test && cargo test --workspace` — código 0, según salida recibida. Inspección manual del diff: `recognizes_gitlab_and_prefers_gitlab_upstream_to_github_origin` verifica la selección y el path `"Grupo/Sub/Proyecto"`; `preserves_case_and_validates_gitlab_path_bounds` verifica la conservación del case al parsear la ruta. | PASS |
| C2 | upstream GitLab prevalece sobre origin GitHub | `npm test && cargo test --workspace` — código 0, según salida recibida. Inspección manual del diff: `recognizes_gitlab_and_prefers_gitlab_upstream_to_github_origin` configura origin GitHub y upstream GitLab y comprueba que se selecciona GitLab. | PASS |
| C3 | userinfo, puertos, subdominios, SSH y self-managed son `unsupported_source` | `npm test && cargo test --workspace` — código 0, según salida recibida. Inspección manual del diff: `is_gitlab_com_https` exige HTTPS y autoridad exactamente igual a `gitlab.com`; sus casos negativos incluyen userinfo, puerto, subdominio, URL SSH y `https://gitlab.example/a/b`. La prueba de selección también comprueba que esas URLs producen `None`. | PASS |
| C4 | rutas de 1 o más de 20 segmentos, vacías, `.`, `..`, segmentos con prefijo `-`, `.git`/`.atom` y más de 255 bytes se rechazan | `npm test && cargo test --workspace` — código 0, según salida recibida. Inspección manual del diff: `preserves_case_and_validates_gitlab_path_bounds` comprueba rutas vacías por segmento, `.`, `..`, prefijo `-`, `.atom`, un segmento, 21 segmentos y una ruta superior a 255 bytes; también comprueba que 20 segmentos son válidos. | PASS |
| C5 | `url.*.insteadOf` efectiva produce fuente GitLab válida | `npm test && cargo test --workspace` — código 0, según salida recibida. Inspección manual del diff: `instead_of_rewrites_to_gitlab_and_invalid_hosts_are_rejected` configura `url.https://gitlab.com/.insteadOf = gl:` y comprueba que `gl:Grupo/Sub/Proyecto.git` se resuelve al path GitLab esperado. | PASS |
| C6 | los consumidores Rust de `ReleaseSource` en cache/list/assets manejan ambos proveedores exhaustivamente y las pruebas de GitHub conservan comportamiento | `npm test && cargo test --workspace` — código 0, según salida recibida. Inspección manual: `cache.rs`, `list.rs` y `assets.rs` manejan explícitamente ambas variantes; la búsqueda de `ReleaseSource` en `crates/gitcanvas-core/src/releases` no encontró matches adicionales en esos consumidores. El perfil completo ejecutó las pruebas existentes de GitHub y terminó con código 0. | PASS |
| C7 | `src/bindings.ts` corresponde al tipo generado, no tiene deriva y TypeScript compila | `cargo test -p gitcanvas --lib typescript_bindings_are_up_to_date && npm run typecheck && git diff --exit-code -- src/bindings.ts` — código 0. El test de bindings pasó (1/1), `tsc --noEmit` terminó sin errores y el diff de `src/bindings.ts` no reportó diferencias. | PASS |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test && cargo test --workspace` | 0 | Perfil completo recibido del runner; no se repitió. Ejecutó `npm test` y las pruebas de workspace Cargo, incluidas las pruebas de releases y bindings. |
| `cargo test -p gitcanvas --lib typescript_bindings_are_up_to_date && npm run typecheck && git diff --exit-code -- src/bindings.ts` | 0 | Test de bindings: 1 aprobado, 0 fallidos. TypeScript ejecutó `tsc --noEmit` sin errores. El comando final no reportó deriva. |
| `git diff --check 3ec992645f54a253644c8f481c3ffb3a0e74ef77 830f7a6ad77e276b93eebbea7f9d7207b71687e2` | 0 | Sin salida; no se observaron errores de whitespace en el diff. |

### Hallazgos

- Ninguno.

### Límites y gates pendientes

- Ninguno.

### Control automático de cobertura criterio a evidencia

El runner limita el PASS a `PARTIAL` porque la matriz no quedó completa:
- C1 no conserva el texto del criterio de aceptación
- C3 no conserva el texto del criterio de aceptación
- C4 no conserva el texto del criterio de aceptación
- C5 no conserva el texto del criterio de aceptación
- C6 no conserva el texto del criterio de aceptación
- C7 no conserva el texto del criterio de aceptación
