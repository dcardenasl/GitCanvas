## Veredicto: FAIL

**Tarea:** MV-1
**Revisión:** r4
**Baseline revisado:** `dev..HEAD` (`7bf16e5`..`a9554e2`; rama `tarea/MV-1`, 9 commits desde `dev`)
**Alcance:** Estado actual de `TASKS.md`, `docs/plan/2026-11-29-v0.10-implementacion.md` y `docs/adr/0016-provider-capabilities-credentials-and-caches.md` frente a la matriz de aceptación de MV-1 y a la retirada del gate `V010-VERIFY-MV1`. Sin cambios de código.

### Contexto recibido

- Plan y aceptación: paquete DCL de MV-1 (retomar el cierre documental, retirar el bloque del gate `V010-VERIFY-MV1` de `TASKS.md`, dejar la flecha de MV-1 intacta, árbol limpio, `doc-check` y `git diff --check` en verde).
- Diff y baseline: el paquete describe el baseline `803af63`. El HEAD real es `a9554e2`, que ya contiene el commit `a9554e2 docs(tasks): drop the superseded MV-1 closure gate [MV-1]`. Los pasos 2 a 4 del paquete ya están reflejados en ese commit; los verifiqué, no los repetí.
- Contexto adicional del entorno QA: modo de solo lectura. No edité `TASKS.md`, no hice commit ni push, y no ejecuté las acciones de escritura del paquete porque el procedimiento de QA las prohíbe. No consulté fuentes externas (`docs.gitlab.com`).

### Criterios de aceptación

| Criterio | Evidencia directa | Resultado |
|---|---|---|
| MV-1 queda `[x]` con su flecha exacta `docs(plan): confirm the gitlab api contract for v0.10` | `TASKS.md:28`: `- [x] **MV-1…**`; `grep -c` de la flecha exacta devuelve 1 | PASS |
| El gate `V010-VERIFY-MV1` ya no aparece en `TASKS.md` | `grep "V010-VERIFY"` solo devuelve `V09-VERIFY-CR15-DOWNLOAD-PLATFORMS`; `git show a9554e2 --stat` muestra `TASKS.md \| 9 ---------`, sin otras líneas | PASS |
| No se tocan las flechas de las demás tareas en el paso de retirada | El diff de `a9554e2` elimina 9 líneas del bloque del gate; ninguna es una flecha | PASS |
| Contrato: endpoints releases, tags y archive | `docs/plan/…:490-491` (`GET /projects/:id/releases`, `…/releases/:tag_name`, `…/repository/tags`, `…/repository/archive[.format]` con `sha`) | PASS |
| Contrato: PAT `read_api` para REST, `read_repository` solo para `fetch_tag`; sin `api`, `write_repository` ni `read_user`; sin `/user` | `docs/adr/…:37`; `docs/plan/…:173, 261, 416, 492`; las apariciones de `/user` son negaciones | PASS |
| Contrato: Git over HTTPS con username no vacío y PAT como password | `docs/plan/…:492` | PASS |
| Contrato: paginación (`per_page` ≤ 100, cabeceras opcionales) y 429 con `Retry-After` sin reintento automático | `docs/plan/…:181, 259, 493` | PASS |
| Contrato: `direct_asset_url` y redirects sin PAT | `docs/plan/…:243, 494`; `docs/adr/…:45` (PAT solo en la petición inicial) | PASS |
| Contrato: redirects a hosts. Coherencia entre plan, ADR 0016 y `TASKS.md` | `docs/adr/…:45` dice «at most five redirects» sin lista de hosts. `docs/plan/…:494` dice «No hay lista CDN confirmada». Pero `docs/plan/…:372` (tabla «Seguridad y presupuestos», contrato v0.10) dice «≤ 5 redirecciones a hosts listados». `docs/plan/…:334` dice «lista de hosts por proveedor», ambiguo para GitLab | FAIL |
| Sin cambios de código | `git diff --name-only dev...HEAD`: `TASKS.md`, ADR 0016, plan, `docs/verification/tasks/MV-1-qa-r2.md`, `…-r3.md`. Ningún archivo de código | PASS |
| `python3 .dcl/dcl.py doc-check` termina con «doc-check: todo en orden» | Salida real, ver tabla de suites | PASS |
| `git diff --check dev...HEAD` no imprime nada | Salida real, ver tabla de suites | PASS |
| Árbol limpio | `git status --short` sin salida | PASS |
| URLs y campos contrastados con documentación oficial de GitLab | No ejecutado: no hay consultas externas en esta revisión | NO VERIFICADO |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `python3 .dcl/dcl.py doc-check` | 0 | `doc-check: todo en orden` |
| `git diff --check dev...HEAD` | 0 | Sin salida |
| `git status --short` | 0 | Sin salida (árbol limpio) |

Los tres comandos se ejecutaron por separado, no encadenados con `&&`; cada código de salida es el real de su comando.

### Hallazgos

- **FAIL, severidad media (documental, bloquea el criterio de coherencia).** `docs/plan/2026-11-29-v0.10-implementacion.md:372` mantiene «≤ 5 redirecciones a hosts listados» en la tabla de presupuestos de v0.10. Eso contradice `docs/adr/0016-provider-capabilities-credentials-and-caches.md:45` y `docs/plan/…:494`, que dicen que no hay lista de hosts confirmada y que, si el host final no cumple la política estricta, se usa el opener externo. Impacto: MV-8 (descargas GitLab) podría implementar una allowlist de hosts que el contrato declara no confirmada. Siguiente acción para el Constructor: reemplazar la celda de `:372` por algo como «≤ 5 redirecciones; el host final debe pasar la política estricta existente, si no, opener externo». Revisar también `docs/plan/…:334` y dejar explícito si «lista de hosts por proveedor» se refiere solo a GitHub. Después, nueva revisión QA (r5).

## Límites y gates pendientes

- **No ejecutado:** contraste en vivo de las URLs y campos de `docs.gitlab.com` que cita la sección «Hallazgos de MV-1». El plan afirma ese contraste, pero esta revisión no lo repitió. Gate propuesto: `V010-VERIFY-MV1-DOCS — Re-contrastar con docs.gitlab.com las URL y los campos citados en «Hallazgos de MV-1» antes del cierre de v0.10.`
- **No revisado línea a línea:** plan y ADR se revisaron con búsquedas dirigidas sobre los contratos listados y sobre el contexto de los hallazgos, no con lectura completa.
- **Acciones del paquete no ejecutadas (por rol):** edición de `TASKS.md`, commit con commit-flow y push. El resultado que el paquete pide (sin bloque de gate, árbol limpio) ya existe en `a9554e2`; no fue necesaria ninguna acción adicional.
- **Baseline del paquete desactualizado:** el paquete cita `803af63`; el HEAD es `a9554e2`. Esta revisión usa el HEAD real.
