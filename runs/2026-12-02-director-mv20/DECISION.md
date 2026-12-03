# MV-20: decisiones del Director (2026-12-02)

Autoridad: David delegó estas decisiones al Director Estratégico el 2026-12-02. No cambian alcance ni orden de versiones. Sin push, merge, tag ni release.

## D1. Conciliación del presupuesto de QA

Evidencia: `git show 8bd1d74` (SNAPSHOT) y eventos `.dcl/eventos/2026-12-01-gitcanvas-claude-318c7597955e6db7.jsonl` y `...-037eee766e9d82d7.jsonl` (QA Claude Haiku, `aprobada`).

| Tarea | input | cache | output | total bruto |
|---|---:|---:|---:|---:|
| MV-20-2 | 22 | 912.337 | 12.562 | 924.921 |
| MV-20-3 | 20 | 753.320 | 10.881 | 764.221 |
| Suma | 42 | 1.665.657 | 23.443 | 1.689.142 |

Los 1.689.142 son el total bruto con lectura de caché. La resolución de presupuesto (`runs/2026-11-30-revision/MV-20-presupuesto-director.md`, "Medición y límites") ordena mostrar la caché por separado y no sumarla al input. Sin caché, QA consumió 23.485 tokens (input + output) frente a 200.000 autorizados: dentro del presupuesto. No hubo exceso real; el 1.689.142 era un artefacto de contabilidad.

Sin verificar, y se conserva como `null`, nunca cero: tokens del Constructor Codex de MV-20-2/3 y telemetría de QA en MV-20-5c (ejecución `f06b7f66697a380b`). No se autoriza presupuesto adicional ni se estima lo no medido. Los eventos `.dcl/eventos` no guardan tokens; la fuente es la salida del runner citada en `8bd1d74`.

## D2. Conformidad de MV-20-2 (`57bd44f`) y MV-20-3 (`4de0991`)

Evidencia: eventos `.dcl/etapas/*`: MV-20-2 y MV-20-3, Constructor `codex` / `gpt-6-luna` `completado`; QA `claude` / `claude-haiku-5-5` `aprobada`, intento 1, sesiones distintas. Informes `docs/verification/v0.10/MV-20-2-qa-r2.md` y `MV-20-3-qa.md`, ambos PASS sin hallazgos bloqueantes.

Decisión: se ratifican como conformes. Constructor y QA usaron proveedores distintos, que es la regla general de CLAUDE.md (regla 5). La instrucción de David de usar Codex para ambos roles era una excepción permisiva, no una exigencia. Lo ejecutado es más estricto, y por eso no hace falta QA Codex adicional. La pendiente del SNAPSHOT ("pese al proveedor distinto") era un malentendido: ese caso no necesita excepción.

Límites que se conservan: el esfuerzo de QA figura "no verificado" en los eventos; el render nativo de MV-20-3 no se verificó en su QA (cubierto después por el WDIO de MV-20-5c, PASS sobre `fa93c7a`, integrada en `605a89f`).

## D3. Reabrir despachos de MV-20

Decisión: no se reabre ninguno. Evidencia: TASKS.md marca MV-20-1b, 2, 3, 4b, 6c, 7c y 5c como `[x]`; el resto (`[~]`) son cierres con límite ya sustituidos por sucesoras integradas. No hay hallazgo bloqueante abierto en MV-20. MV-20 queda sin despachos. Corrección posterior: v0.10 no queda en suites finales; ver D5.

## D4. Excepción temporal de proveedor (Claude/Claude)

Contexto: David fijó el 2026-12-02, de forma TEMPORAL, constructor y mantenedor en Claude hasta recargar tokens de Codex (`config/modelos.yaml` de DCL OS, comentarios TEMPORAL). QA ya estaba en `claude-haiku-5-5`. Constructor y QA quedarían en el mismo proveedor.

Decisión: contexto limpio solo NO basta como regla permanente, y no se cambia la regla general. Se acepta una excepción temporal, con fecha 2026-12-02 y motivo "Codex sin tokens", bajo estas condiciones:
1. Orden de preferencia: si `agy` está autenticado con sesión Google y con cuota verificada (regla 14), QA va en Antigravity (`qa.antigravity` ya está configurado) y no hay excepción. Hoy esa verificación no se ha hecho.
2. Si no, Claude/Claude solo para tareas de carril S, con QA en sesión nueva que recibe plan, diff y comandos, y con modelo distinto (Sonnet 5.5 construye, Haiku 5.5 revisa). Las tareas de carril M o L esperan a Codex o a Antigravity.
3. El informe de QA de cada tarea bajo esta excepción debe declararla. No se usa para ratificar nada a posteriori.
4. Caduca al restaurar `preferido: codex` en constructor y mantenedor. No se modifica el runner ni su validación; si rechaza Claude/Claude, es bloqueo y no se salta.

## Bloqueo para David

Ninguno para estas decisiones. Para despachar con QA en Claude/Claude, el runner debe aceptarlo o hay que verificar `agy`; esa verificación es operativa y no se pide a David.

## D5. Estado real de v0.10 y bloqueos (corrección, 2026-12-02)

Evidencia: `grep -n "^- \[" TASKS.md`: 21 `[ ]` y 8 `[~]`. MV-3, MV-15 y MV-19 tachadas, supersedidas por MV-21 y MV-20. Vigentes abiertas: MV-21 (plan específico: carril S), MV-4 a MV-11, MV-16, MV-17 (plan v0.10 línea 5: carril L). Los otros `[ ]` son gates de verificación.

## D6. Modelo de Antigravity

Evidencia: `agy usage` 100% cuota semanal y de cinco horas; `agy models` no lista `gemini-4-argon-medium` (solo neon, carbon, hydrogen y `gemini-pro-orchestrator-argon`). Decisión: `gemini-4-neon-medium` para constructor, qa y nivel `medio` en `/Users/davidcardenas/Developer/dcl-os/config/modelos.yaml` (ya lo usaba el validador, esfuerzo medio, existe en el catálogo). Se actualizó la expectativa de `tests/test_fuente.py`; `./.venv/bin/python -m unittest tests.test_fuente` OK (33).

## D7. Tareas bloqueadas

MV-4 a MV-11, MV-16 y MV-17 (carril L): la excepción Claude/Claude solo cubre carril S, por lo que quedan bloqueadas hasta (a) probar un QA real con Antigravity `gemini-4-neon-medium` (hoy verificado solo catálogo y cuota, no una ejecución) o (b) recargar Codex. MV-21 (carril S) puede avanzar bajo la excepción temporal. Nada se despachó.
