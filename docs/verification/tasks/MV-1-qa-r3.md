## Veredicto: PARTIAL

**Tarea:** MV-1
**Revisión:** r3
**Baseline revisado:** `3f7665c..3ec1345` (sobre rango base `7bf16e5..3ec1345`, excluyendo el cambio preparatorio `3f7665c`)
**Alcance:** Confirmación documental del contrato de la API de GitLab para v0.10, cierre del gate técnico `MV-G3` y alineación entre `docs/plan/2026-11-29-v0.10-implementacion.md`, `docs/adr/0016-provider-capabilities-credentials-and-caches.md` y `TASKS.md`, sin cambios de código.

### Contexto recibido

- Plan y aceptación: Tarea `MV-1` del plan v0.10 («Hallazgos de MV-1» y cierre documental de `MV-G3`) con criterio de aceptación para confirmar con evidencia oficial primaria PAT/scopes, autenticación HTTPS Git, endpoints releases/tags/archives, paginación, límites, enlaces/redirects y reglas de seguridad, sin ampliar permisos o red in-app ni introducir cambios fuera de alcance.
- Diff y baseline: Commit `3ec1345` (`docs(plan): confirm the gitlab api contract for v0.10 [MV-1]`), diff revisado `3f7665c..3ec1345` en `TASKS.md`, `docs/adr/0016-provider-capabilities-credentials-and-caches.md` y `docs/plan/2026-11-29-v0.10-implementacion.md`.
- Contexto adicional del entorno QA: Modo de solo lectura sin ejecución de comandos en QA (restricción de sesión headless). No se ejecutaron comandos ni se consultaron archivos o fuentes externas fuera del paquete recibido; toda validación de comandos y contraste con documentación oficial primaria proviene de las salidas entregadas por el orquestador.

### Criterios de aceptación

| Criterio | Evidencia directa | Resultado |
|---|---|---|
| Cierre documental de `MV-G3` con referencias oficiales primarias (Releases, Tags, Repositories, REST/paginación, PAT scopes, Git over HTTPS, Release fields/links, rate limits) | Inspección del diff en `docs/plan/2026-11-29-v0.10-implementacion.md` («Hallazgos de MV-1» y sección de gates `MV-G3`) y `docs/adr/0016-provider-capabilities-credentials-and-caches.md` (`Status`), junto con las referencias documentadas en `salidas` del paquete | PASS |
| PAT, scopes mínimos (`read_api` para REST, `read_repository` solo para `fetch_tag` explícito), prohibición de `api`, `write_repository` y `read_user`, sin invocar `/user` ni revelar username | Inspección del diff en `docs/adr/0016-provider-capabilities-credentials-and-caches.md` (sección `Credentials`), `docs/plan/2026-11-29-v0.10-implementacion.md` (`MV-D14`, `MV-D24`, caso 33, `MV-4`, «Hallazgos de MV-1»): la UI muestra «credencial guardada» y las peticiones al recurso acotado distinguen token inválido de scope insuficiente | PASS |
| Autenticación Git over HTTPS con username no vacío y PAT como password | Inspección del diff en `docs/adr/0016-provider-capabilities-credentials-and-caches.md` (`Credentials`) y `docs/plan/2026-11-29-v0.10-implementacion.md` («Hallazgos de MV-1») | PASS |
| Contrato de endpoints Releases, Tags y Archive (`GET /projects/:id/releases`, `GET /projects/:id/releases/:tag_name`, `GET /projects/:id/repository/tags`, `GET /projects/:id/repository/tags/:tag_name`, `GET /projects/:id/repository/archive[.format]` con `sha`) | Inspección del diff en `docs/plan/2026-11-29-v0.10-implementacion.md` («Hallazgos de MV-1» y `MV-D22`), detallando campos utilizados y formatos de `assets.sources` (`zip`, `tar.gz`, `tar.bz2`, `tar`) | PASS |
| Reglas de ruta de proyecto, paginación y rate limits (preservar case, 2–20 segmentos, `:id` codificado una sola vez, `per_page` ≤ 100, cabeceras de paginación opcionales, 5 req/min en archive, `Retry-After` en HTTP 429 sin giro automático ni cuotas no documentadas) | Inspección del diff en `docs/adr/0016-provider-capabilities-credentials-and-caches.md` (`Sources`) y `docs/plan/2026-11-29-v0.10-implementacion.md` (`MV-D12`, `MV-D16`, `MV-D23`, «Hallazgos de MV-1») | PASS |
| Enlaces, redirects y reglas de seguridad de descarga (`direct_asset_url` con path exacto `/:namespace/:project/-/releases/:tag/downloads/:filepath` del mismo proyecto, sin presunción de Generic Package, sin envío de PAT en redirects, máximo 5 redirects, opener externo si el host final no cumple la política estricta, sin lista CDN confirmada) | Inspección del diff en `docs/adr/0016-provider-capabilities-credentials-and-caches.md` (`HTTP`) y `docs/plan/2026-11-29-v0.10-implementacion.md` (`MV-D22`, `MV-G3`, «Hallazgos de MV-1») | PASS |
| Coherencia entre plan, ADR 0016 y `TASKS.md`, sin cambios fuera de alcance ni código | Inspección del diff completo `3f7665c..3ec1345`: solo modifica `TASKS.md` (marca `MV-1` como `[x]` y actualiza el ancla a `#hallazgos-de-mv-1`), `docs/adr/0016-provider-capabilities-credentials-and-caches.md` y `docs/plan/2026-11-29-v0.10-implementacion.md` | PASS |
| Verificación independiente de comandos de validación documental (`doc-check`, `git diff --check`, `git status`) | No ejecutado por QA debido a la restricción del procedimiento para sesiones headless; solo consta la salida reportada por el orquestador en el paquete | NO VERIFICADO |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `python3 .dcl/dcl.py doc-check` (reportado por el orquestador; no ejecutado por QA) | 0 | `doc-check: todo en orden` |
| `git diff --check 3f7665c..3ec1345` (reportado por el orquestador; no ejecutado por QA) | 0 | Sin salida |
| `git status --short` (reportado por el orquestador; no ejecutado por QA) | 0 | Árbol limpio (sin salida) |

### Hallazgos

- **Observación menor (consistencia de URL citada para PAT scopes):** En `docs/plan/2026-11-29-v0.10-implementacion.md` («Hallazgos de MV-1») el enlace de scopes se cita como `https://docs.gitlab.com/user/profile/personal_access_tokens/#personal-access-token-scopes`, mientras que en el bloque `salidas` del paquete del orquestador figura `https://docs.gitlab.com/security/tokens/access_token_scopes/` (y además se cita `https://docs.gitlab.com/api/releases/links/` en `salidas`). No contradice el contrato técnico ni los scopes acordados (`read_api`, `read_repository`), pero conviene mantener presente la ruta canónica vigente si la documentación de GitLab redirige entre ambas.

## Límites y gates pendientes

- Por instrucción explícita del procedimiento de QA en entorno headless, no se ejecutaron comandos (`python3 .dcl/dcl.py doc-check`, `git diff --check 3f7665c..3ec1345`, `git status --short`) ni se verificó de forma independiente el árbol git o las URLs externas; esos resultados provienen exclusivamente de las salidas suministradas por el orquestador en el paquete. Se propone el gate `V010-VERIFY` para revalidar `python3 .dcl/dcl.py doc-check` y la integridad del árbol de trabajo durante la verificación independiente de cierre de versión (`verify-version`).
