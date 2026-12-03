# MV-10 — verificación independiente

**Veredicto: PASS**  
**Baseline:** `56d83f3..e293f605e1c72615dd82a42883b632dc32416e8e`  
**Alcance:** casos 6, 7, 16 y 33; cuentas por proveedor y recuperación de acceso.

| Criterio | Resultado | Evidencia revisada |
|---|---|---|
| C1. Cuentas GitHub y GitLab coexisten separadas | PASS | `provider_tokens_are_isolated_and_deleted_independently` y pruebas de `AccountsControl`. |
| C2. Olvidar GitLab conserva GitHub | PASS | Prueba de `5d93628` comprueba borrado exclusivo y estado anónimo de GitLab; la prueba de storage mantiene legible GitHub. |
| C3. Errores 401/403 y 404 habilitan recuperación GitLab | PASS | Mapeo tipado del cliente GitLab y pruebas de acceso para `Auth` y `NotFound` en panel/detalle. |
| C4. No se expone username ni se consulta `/user`; errores son distintos | PASS | El estado de UI solo consulta presencia; cliente GitLab distingue `Auth`, `NotFound` y rate limit, sin endpoint `/user` en el diff. |

**Evidencia de suites recibida:** `cargo test --workspace`, Clippy estricto,
`cargo fmt --all --check`, `npm test` (1.049 pruebas/110 archivos), typecheck,
Prettier y `doc-check`, todos con código 0. Pruebas dirigidas de UI: 22 PASS.
QA no ejecutó comandos.

**Límite:** `npm run lint` completo incluye artefactos de `.dcl/respaldos` y produjo
13.828 errores; ESLint dirigido pasó. No quedan gates de aceptación para MV-10.
