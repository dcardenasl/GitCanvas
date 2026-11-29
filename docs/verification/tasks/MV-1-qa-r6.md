## Veredicto: PASS

**Tarea:** MV-1
**Revisión:** r6
**Baseline revisado:** `7bf16e5..b502ff8` (`dev...HEAD`, rama `tarea/MV-1`)
**Alcance:** Revisión final de la matriz de aceptación de MV-1 sobre el rango completo `dev...HEAD`, con seguimiento de los hallazgos de QA r4 (`docs/verification/tasks/MV-1-qa-r4.md`) y r5 (`docs/verification/tasks/MV-1-qa-r5.md`). Sin código en alcance.

### Contexto recibido

- Plan y aceptación: paquete DCL de MV-1. Matriz: ninguna línea de plan ni ADR 0016 atribuye a GitLab una lista de hosts de redirección; flecha de MV-1 coincidente; MV-1 `[x]`; gate `V010-VERIFY-MV1-DOCS`; sin código; `doc-check`, `git diff --check` y árbol limpio. El contraste con docs.gitlab.com queda en el gate y no es criterio de esta revisión.
- Diff y baseline: el paquete cita `dev 7bf16e5..tarea/MV-1 b502ff8`. Verificado: `dev` = `7bf16e5` y `HEAD` = `b502ff8`. El rango `dev..HEAD` contiene 13 commits. `git diff --stat dev...HEAD` lista 7 archivos: `TASKS.md`, `docs/adr/0016-…md`, `docs/plan/2026-11-29-v0.10-implementacion.md` y `docs/verification/tasks/MV-1-qa-r2.md`, `-r3.md`, `-r4.md`, `-r5.md`.
- Contexto adicional del entorno QA: modo de solo lectura. No se editó ningún archivo, no hubo commit ni push. No se consultó red ni `docs.gitlab.com`.

### Criterios de aceptación

| Criterio | Evidencia directa | Resultado |
|---|---|---|
| Ninguna línea del plan ni de ADR 0016 atribuye a GitLab una lista de hosts de redirección permitidos | Búsqueda `host\|redirect\|redirig\|CDN\|lista` en plan, ADR y TASKS. Lectura de plan:245–254, 334, 372, 412, 437, 439, 494, 543 y ADR:44–45, 93. Las menciones a lista de hosts son GitHub (plan:88, 334, 372, 543; ADR:45) o negaciones («No hay CDN confirmado», «GitLab no tiene lista CDN confirmada»). | PASS |
| Casos 29, 54, 56 y MV-D22 hablan de política estricta u opener externo; ≤5 redirecciones; PAT solo en la petición inicial | plan:412 (caso 29: «host que no pasa la política estricta… opener externo tras clic»), plan:437 (caso 54: «host que pasa la política estricta existente, o al mismo host»), plan:439 (caso 56: «redirect a un host que no pasa la política estricta»), plan:253–254 (MV-D22: máximo cinco, PAT solo en la primera petición, opener si el host final no pasa la política). | PASS |
| GitHub conserva su lista fija v0.9 y ADR 0016 lo dice | plan:88 y plan:334 (lista fija de GitHub); plan:372 y plan:543; ADR:45 («GitHub keeps the fixed v0.9 download host list»). | PASS |
| La flecha de MV-1 coincide entre plan y TASKS.md | TASKS.md:28 y plan:496 contienen exactamente `docs(plan): confirm the gitlab api contract for v0.10`, sin sufijo en ambos. | PASS |
| MV-1 marcada `[x]` | TASKS.md:28 (`- [x] **MV-1: Confirmar el contrato documental de GitLab.**`). | PASS |
| Gate `V010-VERIFY-MV1-DOCS` registrado | TASKS.md:53, bajo «Gates externos y seguimiento histórico (sin evidencia)», con línea «Pendiente, sin evidencia» en TASKS.md:54. | PASS |
| Sin código | `git diff --name-only dev...HEAD` filtrado por `^docs/` y `^TASKS.md$` no devuelve nada (exit 1 de grep, sin archivos fuera de docs). | PASS |
| `doc-check` «todo en orden» | Suites: código 0, salida `doc-check: todo en orden`. | PASS |
| `git diff --check dev...HEAD` sin salida | Suites: código 0, sin salida. | PASS |
| Árbol limpio | Suites: `git status --short` código 0, sin salida. | PASS |
| Contraste en vivo con docs.gitlab.com | Fuera de criterio por instrucción del paquete. No ejecutado. | NO VERIFICADO (fuera de criterio; cubierto por el gate existente) |

**Seguimiento de hallazgos previos:**

- r4 (FAIL, plan:372 decía «≤ 5 redirecciones a hosts listados»): resuelto. plan:372 ahora dice que el host final debe pasar la política estricta o usa opener externo.
- r5 (FAIL, plan:412, 437, 439 con lenguaje de host no listado/permitido): resuelto en `b502ff8`. Las tres líneas se leyeron y ya usan política estricta u opener.
- r5 (observación, sufijo `[MV-1]` en la flecha del plan): resuelto. plan:496 y TASKS.md:28 coinciden sin sufijo.

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `python3 .dcl/dcl.py doc-check` | 0 | `doc-check: todo en orden` |
| `git diff --check dev...HEAD` | 0 | Sin salida |
| `git status --short` | 0 | Sin salida (árbol limpio) |
| `grep -n -i 'listad\|permitid\|lista de hosts\|hosts por' docs/plan/2026-11-29-v0.10-implementacion.md` | 0 | 7 coincidencias, revisadas: listado de releases (23, 139, 396, 529), política de enlaces de notas GitHub (288), lista de hosts GitHub v0.9 (89) y render de `data:` (612). Ninguna atribuye a GitLab una lista de hosts de redirección. |

Comandos adicionales de solo lectura (no estaban en el paquete): `git diff --stat dev...HEAD`, `git diff --name-only dev...HEAD` (filtrado), `git log dev..HEAD`, `git rev-parse --short dev` (salida `7bf16e5`), `grep` de host/redirect/CDN/lista en plan, ADR y TASKS, y lectura de `MV-1-qa-r4.md` y `MV-1-qa-r5.md`. Un intento de `git merge-base --short=7` falló por sintaxis; no afecta al resultado.

### Hallazgos

- **Ninguno bloqueante.**
- **Observación no bloqueante (baja):** plan:494 afirma «Contraste realizado el 2026-11-29 contra [docs de GitLab]». Esta revisión no puede verificar esa afirmación, y el propio gate TASKS.md:54 dice «Pendiente, sin evidencia». La afirmación no es contradictoria con el gate, pero el texto del plan podría leerse como verificación comprobada. Siguiente acción opcional para el Constructor: reformular como «fuentes citadas; contraste pendiente en `V010-VERIFY-MV1-DOCS`». No bloquea el cierre de MV-1.

## Límites y gates pendientes

- **Contraste en vivo de URL y campos con docs.gitlab.com: NO VERIFICADO.** Fuera de criterio por instrucción del paquete. Queda cubierto por el gate ya registrado `V010-VERIFY-MV1-DOCS` (TASKS.md:53). No se propone gate nuevo.
- **Lectura del plan no completa:** se revisaron por búsqueda dirigida y lectura de rangos (plan:86–96, 240–256, 334, 372, 412, 437, 439, 494, 496, 543; ADR:5, 13, 37, 44–45, 85–95; TASKS:28, 46–56). No se leyó el plan completo línea a línea.
- **Gate propuesto:** ninguno nuevo. El único punto no verificado ya tiene gate.
