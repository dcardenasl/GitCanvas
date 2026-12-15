# MV-20: presupuesto y control del Director

Fecha: 2026-11-30. **Estado: autorización operativa del Director para MV-20**, con las condiciones previas enumeradas abajo. Reemplaza el carácter de propuesta presupuestaria de `MV-20-presupuesto-propuesto.md`; ese archivo conserva su valor histórico, sin exigir otra aprobación del mismo presupuesto. David reiteró completar ambas ramas y mantener Codex para los roles. No se modifica el código, la configuración ni los contadores históricos de MV-15/MV-19.

## Autorización

MV-20 tendrá **máximo tres intentos ordinarios**, conforme al protocolo. No se preautorizan extras ni se ejecuta `dcl intentos autorizar`: no hacen falta extras para iniciar una tarea nueva válida. Cualquier extensión posterior exige nueva resolución del Director y registro mediante ese comando, siempre sin superar seis. El nuevo ID debe representar la escalada de reparación explícita y su contrato agregado, no otro intento oculto de MV-15. Conservar la evidencia de agotamiento de MV-15, la trazabilidad y toda su aceptación.

Presupuesto autorizado para esta reparación en Codex, con medición y revisión; no es un hard cap:

| Pasada | Constructor | QA | Total |
|---|---:|---:|---:|
| Implementación y verificación agregadas | 400.000 | 200.000 | 600.000 |
| Primera corrección, si un hallazgo la exige | 120.000 | 80.000 | 200.000 |
| Segunda corrección, si un hallazgo la exige | 120.000 | 80.000 | 200.000 |
| Reserva total máxima de planificación | 640.000 | 360.000 | 1.000.000 |

Esta distribución es una estimación prospectiva, no consumo probado ni garantía de suficiencia. No se inicia una corrección sin hallazgo concreto; si solo falla QA por entorno, continuar solo QA y no repetir Constructor. La regla de categorías ajenas sigue siendo la del protocolo: no reclasificar un fallo funcional, un error ambiguo o un fallo de formato como cuota para borrar su intento.

Motivo y evidencia: el coordinador comunica una consulta mínima real `codex exec` con **20.176 tokens input y 5 output**; esa medición no fue repetida por este Director. Ya supera el presupuesto anterior de 8k/6k. El trabajo agregado incluye recuperar y revisar el diff, preservar C1–C5 de MV-15, corregir y demostrar C6 con índice persistido real y bytes inválidos, y cubrir núcleo, dispatcher IPC y recorrido WDIO nativo con suites y evidencia por caso. Los 600k iniciales permiten aproximadamente veinte contextos de 20k para construcción y diez para QA antes de considerar crecimiento, caché y respuestas; esto fundamenta el orden de magnitud, no predice el número real de llamadas. Las correcciones acotadas tienen menos reserva porque parten de hallazgos reproducibles.

## Medición y límites operativos

Contabilizar input y output observados de `token_count`; si input ya incluye tokens en caché, mostrar cache por separado y no volver a sumarla. No sumar snapshots acumulativos repetidos del mismo evento/sesión. Guardar referencia al origen y consumo por etapa/pasada. Un parser con valores null significa consumo no verificado, nunca cero.

El runner puede medir, según informa el coordinador, pero **no dispone de hard cap**. Estos importes son presupuestos con revisión, no límites técnicos garantizados. No afirmar que la ejecución respetó un máximo que no fue impuesto ni medido. El presupuesto de MV-20 no hereda la condición dura 8k/6k de MV-3 y no modifica aquella resolución.

Control recomendado: comprobar consumo tras bloques coherentes de trabajo y antes de comenzar la siguiente etapa; al llegar a aproximadamente 75% de la reserva de etapa, emitir estado con tareas pendientes y coste observado. Si la previsión ya no cabe, conservar candidata y solicitar revisión presupuestaria al Director antes de lanzar otra etapa o corrección. Sin hard cap, una invocación ya en curso puede exceder el umbral entre comprobaciones; registrar el exceso real en lugar de prometer que es imposible. Si se pierde la medición, pausar nuevos despachos dependientes hasta recuperarla o una decisión explícita del Director sobre ese límite.

## Codex y cierre

Constructor y QA usarán **Codex por instrucción expresa de David**, en sesiones separadas. Esta instrucción específica prevalece sobre la separación por proveedor de las reglas locales; se registra como excepción de proveedor, conservando independencia de contexto. QA recibe únicamente plan aprobado, diff y comandos; no recibe conversación ni razonamiento del Constructor. Resolver modelo/esfuerzo mediante las asignaciones aplicables del selector DCL, comprobar sesión de suscripción y registrar selección efectiva sin cambiar configuración.

`dcl ciclo` rechaza Codex/Codex: no usarlo para esta excepción ni modificar su validación. **Autorizo el despacho por etapas independientes mediante `dcl agente`, Constructor Codex y luego QA Codex nueva**, registrando en ambos paquetes la excepción expresa de David y este informe. Esto concreta la vía de ejecución de la instrucción del usuario; no se presenta como un ciclo aprobado por la validación de proveedores. El coordinador llevará el contador agregado propio MV-20 para que separar etapas no habilite intentos ilimitados. Si el despacho de una etapa también rechaza la combinación o sus prerrequisitos, registrar ese rechazo como bloqueo y detener, sin alterar el runner. Esta resolución reemplaza la cautela anterior de este informe sobre la ausencia de una vía definida; no autoriza modificar autenticación, permisos ni pagos.

Siguiente despacho: el planificador registró `plan/completado`, intento 1, para MV-20 a las `2026-11-30T15:11:28Z` en `.dcl/etapas/2026-11-30-gitcanvas--.jsonl`. El plan vigente y TASKS ya describen la sustitución agregada. Confirmar la revisión de contrato requerida y las dependencias antes de Constructor sobre el baseline autorizado desde dev, primera pasada con reserva 400k; después QA nueva con reserva 200k, sobre SHA y diff exactos. Integración y retirada de ramas/worktrees solo después de PASS de todos los criterios agregados; no sustituir aceptación por gates externos ni cerrar PARTIAL para aparentar cumplimiento.

## Registro operativo que debe completar el coordinador

La autorización financiera y la excepción de proveedor están aprobadas en este informe. Anotar una etapa declarada del Director enlazada a esta evidencia; el schema no tiene etapa `presupuesto`, por lo que corresponde `plan/aprobada`, con rol `director-estrategico`. No usar `intentos autorizar` para presupuestos ni para elegir proveedor. Comando desde la raíz de GitCanvas:

```sh
python3 .dcl/dcl.py etapa --proyecto gitcanvas --version v0.10 --tarea MV-20 --etapa plan --rol director-estrategico --herramienta codex --sesion 0915d955c56bd2a1 --intento 1 --resultado aprobada --ref-evidencia runs/2026-11-30-revision/MV-20-presupuesto-director.md --fuente declarada
```

**Registro ejecutado por el Director, código 0.** El intento previo con sesión `-` fue rechazado por clave duplicada, según evidencia del coordinador; no se sobrescribió. Se abrió una sesión DCL real con `python3 .dcl/dcl.py evento sesion_inicio --proyecto gitcanvas --herramienta codex --rol director-estrategico --tarea MV-20 --ref-evidencia runs/2026-11-30-revision/MV-20-presupuesto-director.md --fuente declarada`: la CLI generó `0915d955c56bd2a1`. Después se ejecutó el comando de etapa anterior y se cerró esa sesión mediante `evento sesion_fin`, resultado completado; los tres comandos terminaron con código 0. `etapa-check .dcl/etapas/2026-11-30-gitcanvas-0915d955c56bd2a1.jsonl` confirmó **1 registro válido**, código 0. El contexto de registro del Director está cerrado. No confundir este registro con implementación ejecutada; la aprobación del Arquitecto es independiente y fue comunicada posteriormente por el coordinador.

Antes de despachar, guardar en el registro propio de MV-20: tarea/base/SHA, sesión y etapa, ordinal de intento, presupuesto inicial 600k y reserva condicional 400k, consumos acumulados medidos, excepción Codex/Codex y referencia a este informe. Confirmar ausencia de otro intento vivo. No crear registros falsos de ejecución para reservar presupuesto: el intento empieza al ejecutar Constructor, y QA pertenece a esa misma pasada. No heredar ni modificar los seis históricos de MV-15. Una corrección requiere hallazgo y registro `correccion` con intento 2 o 3; no consumir un extra ni renumerar por cada invocación QA. Eventos reales de inicio/fin y etapas `implementacion`, `qa`, `correccion` corresponden al ejecutor, con resultado real y referencia a evidencia, nunca anticipadamente `completado`.

Bloqueos duros o comprobaciones pendientes antes de ejecutar:

1. Acreditar revisión de contrato aplicable y dependencias MV-12/MV-13/MV-14 integradas y limpias, baseline desde dev y preservación de procedencia de MV-15. El registro de plan por sí solo no prueba esas condiciones.
2. Acreditar sesión de suscripción Codex, modelo/esfuerzo efectivos y permiso al worktree autorizado; no usar claves de API ni ampliar permisos por este informe.
3. Acreditar telemetría real de las sesiones ejecutoras y contador agregado MV-20 antes del primer despacho por etapas. La prueba mínima comunicada acredita viabilidad, no mide las sesiones futuras. Valores null no bloquean si los eventos `token_count` reales permiten conciliación fiable; sin ninguna fuente fiable, detener nuevos despachos.
4. Rechazo de `dcl ciclo` con Codex/Codex: impedimento confirmado de esa entrada. La vía autorizada es `dcl agente` por etapas independientes bajo la excepción expresa anterior. Un rechazo efectivo de esa vía también será bloqueo duro, nunca autorización para cambiar DCL OS.

No queda pendiente volver a pedir a David presupuesto, alcance ni elección de proveedor para MV-20. Quedan comprobaciones del coordinador y evidencia de ejecución; un fallo real debe conservarse con su categoría y no atribuirse por inferencia a cuota.

Fuentes locales leídas: TASKS y planes v0.10/MV-19, QA MV-15 r5, autorización y contador histórico de MV-15, `src/dcl_os/runner/reanudacion.py` y validación de proveedores del runner DCL OS. Fuente adicional declarada: actualización del coordinador sobre la planificación MV-20 y su medición real de Codex. No se atribuyen al Director pruebas o telemetría que no ejecutó.
