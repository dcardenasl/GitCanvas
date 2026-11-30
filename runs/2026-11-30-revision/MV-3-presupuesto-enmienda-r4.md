# MV-3: enmienda presupuestaria de la quinta ronda

Fecha: 2026-11-30. David ha ordenado expresamente completar la rama MV-3. Corresponde al Director ajustar el presupuesto del complemento autorizado; no se solicita otra aprobación de alcance ni se autoriza sexto intento.

**Enmiendo prospectivamente el presupuesto 8.000 Constructor + 6.000 QA de r4: queda reemplazado por una reserva de planificación de 240.000 tokens, Constructor 140.000 y QA 100.000, para la misma quinta ronda.** No se suman 240k a un supuesto saldo de 14k ni se certifica el consumo histórico. Se mantiene el registro operativo ya efectuado, tope cinco, sin nueva autorización de extras. La enmienda cambia presupuesto y su forma de control, no los dos tests, el alcance, C1–C6 ni las dependencias.

Motivo: el coordinador informa que comprobó `codex exec` y observó una consulta mínima de 20.176 input + 5 output, y que la telemetría `token_count` está disponible. El Director no repitió esa prueba. Un solo contexto mínimo ya excede 8k o 6k: el límite anterior no era viable para Codex. La nueva reserva permite del orden de siete contextos mínimos en Constructor y cinco en QA, con margen para lectura del callback, edición acotada, suites y evaluación independiente. Es una estimación de trabajo suficiente para un complemento pequeño, no una garantía de consumo ni una réplica del presupuesto mayor de MV-20.

El alcance continúa siendo exactamente el de r4:

1. Tipos de credencial vacíos/no compatibles sin credencial generada ni llamada indebida a factoría.
2. PAT y SSH ofrecidos una sola vez cada uno sobre la misma instancia; posteriores solicitudes devuelven Auth sin reofrecer.

Solo pruebas y evidencia necesaria con credenciales sintéticas y callback/factoría compartidos con producción. Si aparece un defecto funcional, preservar su reproducción y devolverlo al Director antes de modificar comportamiento. No adelantar MV-4.

## Medición y reserva

La condición de r4 «medición o límite efectivo» puede cumplirse mediante `token_count` si el coordinador acredita medición real de la sesión ejecutora. El resultado anterior con tokens null no acredita ese control. Adjuntar la fuente real; si el resumen del parser queda null, usar los eventos observados y una conciliación documentada, sin inventar métricas ni modificar el runner. Distinguir input/output/cache sin doble suma de caché ni de snapshots acumulativos.

El runner no impone hard cap. **Esta enmienda sustituye el carácter de máximo técnico del presupuesto anterior por una reserva de planificación con medición y revisión.** No se afirma que nunca pueda sobrepasarse. Controlar al terminar bloques de trabajo; al 75% de la reserva de etapa, informar avance, consumo y trabajo pendiente. Si no cabe lo restante, no iniciar otra etapa/corrección sin resolución del Director. Registrar un posible exceso de la invocación en curso, sin disfrazarlo de consumo dentro del límite. Sin medición fiable, no iniciar la siguiente etapa.

## Contador, proveedor y siguiente paso

Tope operativo **5**, verificado después del registro de `2026-11-30T14:56:52Z`; sexto denegado. El ledger conserva solo intento-1.json, mientras r4 alude a cuatro intentos históricos: reconciliar antes del despacho, sin reiniciar el contador ni interpretar el hueco como saldo. Si se acredita que el quinto ya se consumió, esta enmienda no permite otro.

Codex para ambos roles conforme a la instrucción de David; QA en contexto nuevo con plan, diff y comandos, sin razonamiento del Constructor. El rechazo vigente Codex/Codex del runner sigue siendo un hecho técnico: el coordinador debe concretar una vía conforme antes de ejecutar y no atribuir a este documento un cambio de configuración o de validación del runner.

Una vez reconciliado el contador y habilitadas medición/vía de ejecución: despachar el complemento de pruebas en `tarea/MV-3` sobre su candidata preservada, reserva Constructor 140k; luego QA nueva, reserva 100k, con SHA exacto, C1–C6 y suites de MV-3, incluido el perfil completo exigido por r4. Solo PASS permite integración y limpieza; MV-4 sigue detenida hasta entonces. MV-20 tiene su contrato, contador y presupuesto propios; no financia ni reinicia MV-3.

Registro de esta enmienda: este informe, unido a `MV-3-director-r4.md`, `MV-3-MV-15-ruta-completar.md` y `.dcl/respaldos/MV-3/autorizaciones.jsonl`. No se ejecuta `intentos autorizar` porque no se concede otro intento. No se implementa, ejecutan suites ni despachan agentes desde esta revisión.

## Resolución sobre telemetría no disponible

Consulta posterior del coordinador: las sesiones `collaboration.spawn_agent` usan la suscripción Codex, pero sus respuestas no exponen `token_count` al coordinador. No atribuirles medición por el mero hecho de usar Codex.

Se verificó en lectura del launcher que **`dcl agente` admite Constructor y QA Codex en despachos separados**, con resultados que contienen `tokens`, sin usar `dcl ciclo`. La ruta es `/Users/davidcardenas/Developer/dcl-os/dcl`. Comandos de despacho que debe completar el coordinador con las rutas existentes de sus paquetes validados:

```sh
/Users/davidcardenas/Developer/dcl-os/dcl agente --rol constructor --herramienta codex --tarea MV-3 --proyecto gitcanvas --version v0.10 --cwd /Users/davidcardenas/Developer/Tauri/GitCanvas-worktrees/MV-3 --paquete <paquete-constructor-validado.json> --segundo-plano
/Users/davidcardenas/Developer/dcl-os/dcl agente --rol qa --herramienta codex --tarea MV-3 --proyecto gitcanvas --version v0.10 --cwd /Users/davidcardenas/Developer/Tauri/GitCanvas-worktrees/MV-3 --paquete <paquete-qa-limpio-validado.json> --informe docs/verification/v0.10/MV-3-qa-r5.md --segundo-plano
```

Los marcadores de paquete no son archivos creados por esta revisión. El segundo despacho solo procede después de recoger la candidata y preparar el paquete QA limpio con SHA/diff/plan/comandos, sin razonamiento del Constructor. Consultar cada ID con `dcl resultado --cwd <workspace-usado> --id <id_ejecucion>`. La selección Codex/Codex responde a la orden expresa de David; estos son despachos individuales, no un ciclo admitido por la validación de proveedores. No modificar el runner.

**Límite importante de la telemetría actual:** `CodexAdapter.parse_token_usage` lee `type=token_count`, `info.total_token_usage`, y retorna el primer evento coincidente. Si hubo varios acumulativos, ese valor no demuestra consumo final. `_ejecutar_agente` incluye ese resultado en `tokens`; en timeout devuelve null. La salida normal no incluye el stdout JSON completo para conciliar todos los eventos. Por eso esta vía permite recoger métricas cuando están disponibles, pero no garantiza una medición completa final ni supervisión en vivo. Referencias leídas: `src/dcl_os/runner/adapters.py:258` y `src/dcl_os/agent_runner.py:1282` del launcher, y su ayuda `agente --help`; no se modificaron esos archivos ni se lanzaron agentes.

**Decisión operativa del Director:** autorizo que este único complemento de la quinta ronda y su QA nueva continúen si el consumo completo no resulta observable, manteniendo la reserva prospectiva **240k = 140k Constructor + 100k QA** y el máximo cinco. Esta excepción sustituye exclusivamente la condición anterior de detener la siguiente etapa por falta de telemetría; no convierte null, el primer snapshot o una estimación en gasto verificado. El presupuesto ya es una reserva con revisión y no un hard cap: acepto expresamente que no pueda certificarse su cumplimiento cuantitativo en esta pasada. No se afirma un límite garantizado ni se traslada saldo de MV-20.

Control compensatorio: exactamente un despacho de complemento acotado a los dos tests autorizados y una QA nueva, sin relanzar Constructor por fallo solo de QA, sin nuevas correcciones de producción, sin sexto intento ni invocaciones adicionales para intentar fabricar métricas. Registrar cada ejecución, el ordinal real conciliado, el consumo observable y su cobertura parcial/desconocida, el veredicto y las suites. Si alguna ejecución ya está en curso, recogerla; no duplicarla. Si no se consigue PASS con este complemento, preservar evidencia y volver al Director antes de cualquier otro despacho. La falta de métricas no consume cero ni justifica reiniciar el contador.

Esta excepción no cambia el requisito de comprobar el contador antes de empezar, la sesión de suscripción, el modelo/esfuerzo efectivos, el aislamiento de QA ni C1–C6. Un fallo real del preflight individual debe registrarse y detener esa acción. El objetivo es ejecutar el complemento autorizado con trazabilidad honesta del límite de medición, sin introducir trabajo en DCL OS como condición no solicitada.
