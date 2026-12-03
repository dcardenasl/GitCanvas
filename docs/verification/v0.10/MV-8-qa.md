# MV-8 QA — adjuntos y descargas GitLab

**Veredicto:** PASS  
**Revisión independiente:** 2026-12-03  
**Commits revisados:** `aeb8ffc`, `dad21f1`, `a8e6e8b`, `ad6bb67`  
**Plan:** MV-8, MV-D22 y casos 26–30, 52, 54–56 en `docs/plan/2026-11-29-v0.10-implementacion.md`.

## Evidencia de aceptación

| Criterio | Resultado | Evidencia |
|---|---|---|
| Fuentes GitLab, tamaño opcional y progreso indeterminado | PASS | `lists_and_resolves_only_current_project_assets_and_source_archives`; `gitlab_download_handles_missing_content_length_as_indeterminate`. |
| Enlaces del proyecto descargables; enlaces externos solo abren en el navegador | PASS | `lists_and_resolves_only_current_project_assets_and_source_archives`. |
| Redirects limitados, PAT solo en petición inicial, destinos hostiles rechazados | PASS | Pruebas de redirect del descargador, límite de saltos, redirect GitLab externo no seguido y validación de rutas incluyendo `%2F` y doble codificación. |
| Límite de streaming, temporal eliminado y destino existente preservado | PASS | `oversized_gitlab_stream_removes_partial_and_preserves_confirmed_destination`. |
| IDs y tags no canónicos se rechazan antes de REST | PASS | `invalid_asset_key_is_rejected_before_a_provider_request`; `github_ipc_ids_must_be_canonical_before_any_api_request`. |
| GitHub exige tamaño; GitLab permite tamaño ausente | PASS | `github_download_rejects_unknown_size_before_requesting` y pruebas GitLab con `size: None`. |
| Allowlist de GitHub conservada y política GitLab estricta | PASS | `only_documented_github_hosts_and_https_port_443_are_accepted`; pruebas de redirect GitLab hostil. |

## Comandos y límites

El Constructor informó estas salidas exitosas: `cargo test -p gitcanvas-core gitlab::assets::tests`, `cargo test -p gitcanvas-core releases::download::tests`, `cargo test -p gitcanvas-core oversized_gitlab_stream_removes_partial_and_preserves_confirmed_destination`, `cargo test -p gitcanvas-core github_ipc_ids_must_be_canonical_before_any_api_request` y `cargo clippy -p gitcanvas-core --all-targets --all-features -- -D warnings`.

QA contrastó el diff y esas evidencias, pero su propio entorno no tenía `cargo`; no volvió a ejecutar las suites.
