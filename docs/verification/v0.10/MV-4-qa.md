# MV-4 — verificación independiente

**Veredicto funcional: PASS.** La integración y el cierre administrativo continúan
condicionados a la resolución de MV-21b y sus gates de procedencia.
**Baseline:** `8019de40426291d68c826e01fd9c9225ce8ddc16`.

| Criterio | Resultado | Evidencia revisada |
|---|---|---|
| Credenciales GitLab aisladas de GitHub | PASS | `prepared_rest_requests_use_only_the_matching_provider_secret`: solicitud GitLab sin token cuando la cuenta GitLab está ausente aunque exista token GitHub. |
| Cliente REST acotado y errores tipados | PASS | Pruebas `gitlab::api::tests`: URL/endpoint, límites de respuesta, redirección y tipado de auth/not found/rate limit. |

QA recibió evidencia de suites dirigidas y de workspace. `MV-21b` no recibió PASS: el
QA exacto lo dejó PARTIAL por respaldo de procedencia y comandos obligatorios sin salida
identificable. No se interpreta este informe como autorización para saltar esa dependencia.
