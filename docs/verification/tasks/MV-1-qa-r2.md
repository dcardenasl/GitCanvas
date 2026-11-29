## Veredicto: PARTIAL

**Tarea:** MV-1
**Revisión:** r2
**Baseline revisado:** `3f7665c..3ec1345` (sobre rango del paquete `7bf16e5..3ec1345`, excluyendo el cambio preparatorio de flechas `3f7665c`)
**Alcance:** Revisión documental de la confirmación del contrato de API de GitLab para v0.10, cierre del gate `MV-G3` y coherencia entre `TASKS.md`, `docs/plan/2026-11-29-v0.10-implementacion.md` y `docs/adr/0016-provider-capabilities-credentials-and-caches.md`. Sin código en alcance.

### Contexto recibido

- Plan y aceptación: Confirmar documentalmente el contrato de GitLab en la sección «Hallazgos de MV-1», actualizar decisiones/contrato del plan v0.10 y ADR 0016, alinear `TASKS.md` y cerrar `MV-G3` con evidencia oficial primaria sin ampliar permisos PAT ni alcance de red in-app.
- Diff y baseline: Commit `3ec1345` (`docs(plan): confirm the gitlab api contract for v0.10 [MV-1]`), diff revisado `3f7665c..3ec1345` sobre `TASKS.md`, `docs/adr/0016-provider-capabilities-credentials-and-caches.md` y `docs/plan/2026-11-29-v0.10-implementacion.md`.
- Contexto adicional del entorno QA: Ejecución en modo de solo lectura sin permiso para ejecutar comandos en QA ni consultar fuentes externas; el análisis se realiza exclusivamente sobre el paquete DCL entregado (diff y salidas reportadas por el orquestador).

### Criterios de aceptación

| Criterio | Evidencia directa | Resultado |
|---|---|---|
| `MV-G3` cerrado documentalmente con referencias oficiales primarias | En `docs/plan/2026-11-29-v0.10-implementacion.md` («Hallazgos de MV-1» y sección de gates) y `docs/adr/0016-provider-capabilities-credentials-and-caches.md` (`Status`), `MV-G3` pasa a cerrado citando documentación oficial de GitLab (Releases API, Tags API, Repositories API, REST API/paginación, PAT scopes, Git over HTTPS, Release fields, rate limits). | PASS |
| PAT/scopes mínimos y autenticación HTTPS Git (`read_api`, `read_repository`, sin `/user`) | Documentado en `ADR 0016` (`Status`, `Credentials`) y en el plan (`MV-D14`, `MV-D24`, caso 33, `MV-4`, «Hallazgos de MV-1»): cabecera `PRIVATE-TOKEN`, `read_api` para REST, `read_repository` solo para `fetch_tag` explícito, HTTPS Git con username no vacío y PAT como password, prohibición de `api`/`write_repository`/`read_user`, eliminación de `GET /user` y validación mediante llamadas al recurso acotado distinguiendo token inválido de scope insuficiente. | PASS |
| Endpoints y campos de releases, tags y archives | «Hallazgos de MV-1» documenta `GET /projects/:id/releases`, `GET /projects/:id/releases/:tag_name`, `GET /projects/:id/repository/tags`, `GET /projects/:id/repository/tags/:tag_name` y `GET /projects/:id/repository/archive[.format]` con parámetro `sha` y los campos utilizados. | PASS |
| Paginación, case sensitivity, codificación de ruta y límites (rate limits / 429) | En `ADR 0016` (`Sources`) y el plan (`MV-D12`, `MV-D16`, `MV-D23`, «Hallazgos de MV-1»): se preserva el case del path (2–20 segmentos), codificado una sola vez como `:id`; `per_page` ≤ 100 con cabeceras de paginación tratadas como opcionales; cuota documentada de 5 req/min para `archive` sin afirmar cuotas no documentadas para Releases/Tags; HTTP 429 respeta `Retry-After` sin reintento ni giro automático. | PASS |
| Enlaces, redirects y reglas de seguridad de descarga | En `ADR 0016` (`HTTP`) y el plan (`MV-D22`, «Hallazgos de MV-1»): `assets.sources` (`zip`, `tar.gz`, `tar.bz2`, `tar`) y `assets.links` (`direct_asset_url` con path permanente `/:namespace/:project/-/releases/:tag/downloads/:filepath`); se descarta presunción de patrón Generic Package; PAT enviado solo en la petición inicial y nunca en redirects; validación estricta de proyecto/componentes; opener externo si el host final no cumple la política estricta por falta de lista CDN confirmada. | PASS |
| Sin ampliación de permisos o red in-app y coherencia con límites aprobados | Tanto `ADR 0016` como `MV-G3` en el plan fijan explícitamente que no se amplían scopes PAT ni alcance de red in-app, que cualquier ampliación futura requiere gate de decisión de David, y que la ausencia de lista CDN acota solo descargas sin bloquear releases, tags ni Markdown. | PASS |
| Alineación de `TASKS.md` y ausencia de cambios fuera de alcance | El diff modifica únicamente `TASKS.md` (marca `MV-1` como `[x]` y apunta a `#hallazgos-de-mv-1`), `docs/adr/0016-provider-capabilities-credentials-and-caches.md` y `docs/plan/2026-11-29-v0.10-implementacion.md`. No hay código ni cambios fuera del alcance documental de `MV-1`. | PASS |
| Verificación independiente de checks documentales y estado del árbol | No ejecutado por QA debido a la restricción del entorno headless (sin ejecución de comandos). Se dispone únicamente de las salidas reportadas por el orquestador en el paquete (`doc-check`, `git diff --check`, `git status --short`). | NO VERIFICADO |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `python3 .dcl/dcl.py doc-check` (reportado por el orquestador; no ejecutado por QA) | 0 | `doc-check: todo en orden` |
| `git diff --check 3f7665c..3ec1345` (reportado por el orquestador; no ejecutado por QA) | 0 | Sin salida |
| `git status --short` (reportado por el orquestador; no ejecutado por QA) | 0 | Árbol limpio |

### Hallazgos

- Ninguno

## Límites y gates pendientes

- Limitación de entorno QA headless: no se permite ejecutar comandos en esta sesión (`python3 .dcl/dcl.py doc-check`, `git diff --check 3f7665c..3ec1345`, `git status --short`) ni contrastar en vivo las URLs externas de `docs.gitlab.com`; las salidas de consola provienen del paquete entregado por el orquestador y no se declaran como verificación propia. Gate propuesto: `V010-VERIFY` (confirmar en la verificación de versión la ejecución independiente de `python3 .dcl/dcl.py doc-check` y la integridad documental del cierre de `MV-1`).
