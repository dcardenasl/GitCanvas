# Resolución del Director: completar MV-3 y MV-15

Fecha: 2026-11-30. Encargo vigente de David: terminar ambas ramas, conservando alcance y aceptación. Revisión sin implementación, suites ni despachos de agentes.

## Decisiones y contador

| Tarea | Autorizaciones verificadas | Consumo verificable | Decisión |
|---|---|---|---|
| MV-3 | Dos extras +1 tras esta revisión; tope 5 | Solo existe intento-1.json, constructor_incompleto por mensaje de commit. r4 describe cuatro intentos históricos, sin ledger completo | Registrar el extra pendiente de r4; no autorizar sexto ni ejecutar hasta reconciliar el consumo y cumplir las condiciones |
| MV-15 | Tres extras +1; tope absoluto 6 | No hay intento-N.json en su carpeta. TASKS y el plan MV-19 declaran agotamiento; QA r5 no significa intento 5 | Negar cualquier extra; no inventar disponibilidad ni reiniciar contador |

Fuentes: `.dcl/respaldos/MV-3/autorizaciones.jsonl`, `.dcl/respaldos/MV-3/intento-1.json`, `.dcl/respaldos/MV-15/autorizaciones.jsonl`, TASKS, plan MV-19 y `src/dcl_os/runner/reanudacion.py` del launcher DCL OS. El contador calcula tope 3 + suma de extras, máximo 6; las rondas de QA no equivalen al contador de ciclos. No se reclasifica ningún fallo como cuota.

Registro ejecutado desde DCL OS, código 0:

```sh
./dcl intentos autorizar --tarea MV-3 --extra 1 --motivo 'Ratifica Director r4: complemento exclusivo de dos tests MV3-T7 (tipos rechazados y agotamiento PAT+SSH), sin cambios funcionales. Presupuesto prospectivo 14000 tokens: Constructor 8000, QA 6000. Tope operativo 4 a 5; no sexto. No despachar hasta reconciliar consumo historico, medicion o limite efectivo y via QA conforme; tokens null no acreditan gasto. Integracion solo QA PASS C1-C6.' --cwd /Users/davidcardenas/Developer/Tauri/GitCanvas
```

Salida: estado autorizado, tope 5, fecha `2026-11-30T14:56:52Z`. Esto autoriza capacidad adicional; no prueba cinco intentos ejecutados, no certifica saldo histórico y no resuelve proveedor ni presupuesto medido.

## Trabajo concreto pendiente

**MV-3:** candidata `tarea/MV-3`, HEAD observado `00b133a`. QA r4 acredita C1–C5, no C6. El complemento autorizado sigue siendo exactamente dos pruebas del callback/factoría existentes: tipos vacíos/no compatibles sin credencial ni invocación indebida; PAT y SSH ofrecidos una vez cada uno en la misma instancia y Auth posterior sin reofrecer. Solo pruebas y evidencia; si aparece defecto funcional, devolver evidencia al Director antes de corregir. Presupuesto prospectivo 14.000 tokens, Constructor 8.000 y QA 6.000. No inferir consumo de null. Integrar solo tras QA PASS C1–C6 sobre SHA exacto, suites exigidas y limpieza conforme al protocolo; MV-4 sigue bloqueada.

**MV-15:** candidata `tarea/MV-15`, HEAD observado `dea7124`; QA r5 revisó `0b85b99`. C1–C5 PASS, C6 no verificado. Faltan índice multistage persistido real y camino bytes UTF-8 inválidos a estado tipado IPC/UI, sin respuestas fabricadas como prueba del origen. El plan MV-19 documenta además un comportamiento lossy del lector común, que no se corrige con otra aserción UI simulada. No declarar PASS, integrar o cerrar con límite como resultado del encargo actual. No autorizar séptimo.

**MV-19 permanece bloqueada.** Su plan y TASKS exigen MV-15 PASS, integración en dev y retirada de rama/worktree antes de crear los propios. No se permite usar su ID para ejecutar otro intento sobre MV-15. El mismo plan dice que su trabajo cierra el seguimiento de MV-15/C6: existe una dependencia circular práctica que exige decisión explícita de secuencia antes de poder usar esa reparación para cerrar MV-15. El Director recomienda plantear a David replanificar esa dependencia, manteniendo íntegros ambos contratos, y encargar al Planificador la secuencia de integración concreta antes de construir. Eso no queda autorizado por esta revisión.

Fuentes: `git show tarea/MV-3:docs/verification/v0.10/MV-3-qa-r4.md`, `git show tarea/MV-15:docs/verification/v0.10/MV-15-qa-r5.md`, TASKS líneas 36–44, `docs/plan/2026-11-29-v0.10-implementacion.md`, `docs/plan/2026-11-30-v0.10-mv-19-contenido-tipado.md`, `git worktree list`.

## Condiciones operativas y siguiente despacho

David mantiene Codex para todos los agentes. No se cambia esa instrucción ni `config/modelos.yaml`. El runner rechaza Constructor Codex + QA Codex antes del ciclo (`src/dcl_os/agent_runner.py`, validación de proveedores); separar invocaciones con `dcl agente` no convierte ese par en conforme. No se recomienda eludir esa validación. Tampoco se presenta INW como solución ni se propone un cambio de DCL OS sin encargo.

La resolución r4 exige medición o límite efectivo antes de despachar MV-3. `.dcl/resultados/06fdd6f181967140.json` devuelve input/cache/output/total null; ese resultado no acredita medición ni cuota. No existe en esta revisión evidencia de límite efectivo. El presupuesto continúa siendo condición bloqueante; no se declara respetado por estimación.

**Siguiente despacho de construcción: ninguno es ejecutable de forma conforme hoy.** El siguiente paso exacto del coordinador es resolver con David una única decisión de proceso, sin volver a pedir alcance: acordar una vía de QA compatible con su instrucción Codex y el control vigente, y la secuencia de reparación MV-19 que permita cerrar MV-15 sin séptimo intento. Después, Planificador concreta la secuencia aprobada; MV-3 solo se despacha cuando el contador histórico y el control efectivo de presupuesto estén acreditados. No iniciar nuevos ciclos para descubrir nuevamente estos rechazos.

Pregunta propuesta para una sola respuesta de David: **¿Autorizas replanificar MV-19 como reparación previa al cierre de MV-15 y una excepción puntual de QA independiente en Codex para estas dos ramas, manteniendo C1–C6 y el máximo de seis intentos?** La excepción no modifica por sí sola el runner: si David la aprueba, el coordinador debe concretar una vía ejecutable antes de construir y no fingir que `dcl ciclo` ya la admite. Si se requiere cambiar DCL OS, se plantea como encargo separado; no se hace aquí.

No se ha solicitado nuevamente autorización para terminar las ramas. Los bloqueos registrados son de proceso, evidencia y secuencia. Sin resolverlos, no hay compromiso honesto de completar ambas dentro de las reglas actuales.
