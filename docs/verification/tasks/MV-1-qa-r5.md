## Veredicto: FAIL

**Tarea:** MV-1
**Revisión:** r5
**Baseline revisado:** `7bf16e5..e452c1e` (`dev...HEAD`, rama `tarea/MV-1`; HEAD = `e452c1e`)
**Alcance:** Coherencia de redirecciones de descarga en el plan, ADR 0016 y TASKS.md tras el commit `e452c1e`, presencia del gate `V010-VERIFY-MV1-DOCS`, árbol limpio y checks documentales. Sin código en alcance.

### Contexto recibido

- Plan y aceptación: paquete DCL de MV-1 (corregir coherencia de redirecciones en plan, registrar gate en TASKS.md, commit sin push). La matriz de aceptación está en el paquete.
- Diff y baseline: el paquete cita baseline `7bf16e5` y HEAD `2a14f49`, pero el HEAD real es `e452c1e`, que ya contiene el commit con el asunto exigido. Revisé el HEAD real. El campo `diff` del paquete no coincide con ese estado, así que lo ignoré y basé la revisión en el repositorio.
- Contexto adicional del entorno QA: modo de solo lectura. No edité archivos, no hice commit ni push, no consulté red ni `docs.gitlab.com`. El commit `e452c1e` ya existía; lo verifiqué y no lo repetí.

### Criterios de aceptación

| Criterio | Evidencia directa | Resultado |
|---|---|---|
| Ningún texto de plan, ADR ni TASKS dice que GitLab use lista de hosts de redirección | `docs/plan/…:412` (caso 29, GitLab): «Redirección de descarga a host no listado»; `docs/plan/…:437` (caso 54): «Redirect a host permitido externo»; `docs/plan/…:439` (caso 56): «redirect no permitido». Los casos 26–30 y 52–56 son de descarga GitLab (caso 30: «Descarga GitLab…»). | FAIL |
| Tabla «Seguridad y presupuestos» coincide con ADR 0016 | `docs/plan/…:372`: GitHub con lista fija; GitLab con política estricta o opener externo; sin lista CDN; PAT solo en la petición inicial. Coincide con `docs/adr/…:45`. | PASS |
| Sección Núcleo coincide con ADR 0016 | `docs/plan/…:334` distingue la lista fija de GitHub y la política estricta de GitLab. | PASS |
| MV-8 coincide con ADR 0016 | `docs/plan/…:543`: GitHub con lista fija; GitLab sin lista CDN; ≤ 5 redirecciones; PAT solo en la primera petición. | PASS |
| ADR 0016: ≤ 5 redirecciones, sin lista CDN, política estricta u opener, PAT solo en la petición inicial | `docs/adr/…:45`. | PASS |
| GitHub conserva su lista fija en ADR 0016 | El ADR menciona la lista fija solo como contexto de v0.9 (`docs/adr/…:13`); no la restate en la sección de descargas. | PASS (observación) |
| MV-1 queda `[x]` con flecha `docs(plan): confirm the gitlab api contract for v0.10` | `TASKS.md:28`. | PASS |
| Gate `V010-VERIFY-MV1-DOCS` registrado al inicio de «Gates externos y seguimiento histórico (sin evidencia)» con línea «Pendiente, sin evidencia» | `TASKS.md:53` (primer gate de la lista) y `TASKS.md:54` (línea indentada con «Pendiente, sin evidencia: QA r4 no tiene acceso a red…»). | PASS |
| Sin código | `git diff --name-only dev...HEAD`: solo `TASKS.md`, ADR 0016, plan y `docs/verification/tasks/MV-1-qa-r2/r3/r4.md`. | PASS |
| `doc-check` → «todo en orden» | Ver suites. | PASS |
| `git diff --check dev...HEAD` sin salida | Ver suites. | PASS |
| Árbol limpio | Ver suites. | PASS |
| URLs y campos contrastados con docs.gitlab.com | No ejecutado: sin acceso a red en esta revisión. Cubierto por el gate existente. | NO VERIFICADO |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `python3 .dcl/dcl.py doc-check` | 0 | `doc-check: todo en orden` |
| `git diff --check dev...HEAD` | 0 | Sin salida |
| `git status --short` | 0 | Sin salida (árbol limpio) |
| `git diff --name-only dev...HEAD` | 0 | Lista de 6 archivos, todos documentales (ver criterio «Sin código») |

Los comandos se ejecutaron por separado, no encadenados con `&&`.

### Hallazgos

- **FAIL, severidad media (documental, bloquea el criterio de coherencia).** Quedan referencias a una lista de hosts para GitLab en la tabla de casos de MV-8: `docs/plan/2026-11-29-v0.10-implementacion.md:412` (caso 29, «host no listado»), `:437` (caso 54, «host permitido externo») y `:439` (caso 56, «redirect no permitido», ambiguo). Los cambios de `e452c1e` corrigieron la tabla de presupuestos, Núcleo y MV-8, pero no estos casos. Impacto: los casos de prueba de MV-8 podrían implementar una allowlist de hosts para GitLab, que el contrato declara no confirmada. Siguiente acción para el Constructor: reformular los casos en términos de política estricta y opener externo, por ejemplo:
  - Caso 29: «Redirección de descarga a host que no pasa la política estricta» → «Opener externo; error tipado; token no enviado».
  - Caso 54: «Redirect que pasa la política estricta, o al mismo host» → «Se sigue solo si pasa la política; nunca recibe PAT».
  - Caso 56: «direct_asset_url con redirect que no pasa la política estricta» → «Rechazado para descarga; ningún token filtrado».
  Después, nueva revisión QA (r6).
- **Observación menor (no bloqueante).** El arrow de MV-1 en `docs/plan/…:496` incluye ` [MV-1]` (`docs(plan): confirm the gitlab api contract for v0.10 [MV-1]`), mientras que `TASKS.md:28` no lo incluye. El paquete exige la forma sin sufijo en TASKS.md; conviene alinear ambas.
- **Observación menor.** `e452c1e` cambió el plan y TASKS, pero no el ADR. ADR 0016 no restate la lista fija de GitHub en la sección de descargas; la relación se apoya en «Other decisions remain in force».

## Límites y gates pendientes

- **Contraste en vivo de URLs y campos con docs.gitlab.com: no ejecutado** (sin acceso a red en esta revisión). Ya está registrado el gate `V010-VERIFY-MV1-DOCS` en `TASKS.md:53`; no propongo otro para este punto.
- **Revisión no línea a línea.** Revisé el plan y el ADR con búsquedas dirigidas y lectura de los fragmentos de los contratos y de la tabla de casos, no completa.
- **Acciones del paquete no ejecutadas por rol:** edición de TASKS.md, commit y push. El estado pedido ya existe en `e452c1e` y lo verifiqué sin modificarlo.
- **Hallazgo 1 sin gate propuesto:** es un defecto documental que el Constructor corrige; no es un punto no verificado, así que no requiere `Vxx-VERIFY`.
