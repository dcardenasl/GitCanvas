# MV-9 — verificación independiente

**Veredicto: PASS**  
**Baseline:** `56d83f3..e293f605e1c72615dd82a42883b632dc32416e8e`  
**Alcance:** casos 9, 16 y 52; IPC y bindings de cuentas y proveedor.

| Criterio | Resultado | Evidencia revisada |
|---|---|---|
| C1. IPC no devuelve secretos | PASS | Los comandos de cuenta devuelven `()` o presencia booleana; `provider_tokens_are_isolated_and_deleted_independently` verifica separación y borrado. |
| C2. 401/403 y 404 privados permiten recuperar acceso GitLab | PASS | `status_mapping_keeps_auth_not_found_and_rate_limit_typed`; `29517dc` y pruebas de panel/detalle cubren `Auth` y `NotFound`. |
| C3. Identidades malformadas se rechazan antes de REST | PASS | `github_ipc_ids_must_be_canonical_before_any_api_request`; `invalid_asset_key_is_rejected_before_a_provider_request` cubre `link:01`, prefijo desconocido y tag de 1.025 bytes. |

**Evidencia de suites recibida:** `cargo test --workspace`, Clippy estricto,
`cargo fmt --all --check`, `npm test` (1.049 pruebas/110 archivos), typecheck,
Prettier y `doc-check`, todos con código 0. Pruebas dirigidas de la revisión:
22 Vitest y el test Rust de identidad inválida, PASS. QA no ejecutó comandos.

**Límite:** `npm run lint` completo incluye artefactos de `.dcl/respaldos` y produjo
13.828 errores; ESLint dirigido a los archivos modificados pasó. No quedan gates
de aceptación para MV-9.
