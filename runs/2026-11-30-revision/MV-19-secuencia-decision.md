# Decisión propuesta: cierre agregado MV-20 desde dev

Fecha: 2026-11-30. Estado: **borrador para decisión, no autoriza un ciclo**.
Carril S de recuperación dentro de v0.10; conserva el alcance de producto.
La revisión comprende toda la aceptación pendiente, no una séptima corrección
rotulada con otro ID. No modifica TASKS ni planes mediante este documento.

## Recomendación y decisión pendiente

Sustituir las unidades de ejecución MV-15 y MV-19 por **MV-20: Cerrar la vista
previa local/stash con omisiones tipadas y evidencia Git/IPC nativa**. El ID MV-20
no aparece hoy en TASKS; comprobar unicidad otra vez antes de activarlo. Conservar
los IDs originales tachados, con su motivo y enlace a MV-20; no renumerarlos,
reutilizarlos ni marcarlos implementados/PASS. Integrar únicamente el entregable
agregado tras QA PASS de toda su matriz.

David ya autorizó completar las ramas. El producto y los criterios están aprobados:
no se solicita otra vez decidir el objetivo. La tercera autorización MV-15,
`.dcl/respaldos/MV-15/autorizaciones.jsonl`, fecha 2026-11-30T06:48:34Z, dispone:
«Tope total 6; si persiste PARTIAL, cerrar con límite o escalar otra tarea.»
Esto respalda escalar otra tarea; no autoriza automáticamente una nueva cuota
ni convierte QA r5 en cinco intentos consumidos.

**Falta aprobar y registrar la sustitución de las dos unidades de ejecución por
MV-20, su contrato agregado y su presupuesto/condiciones de ciclo como tarea de
recuperación escalada.** La decisión debe conservar explícitamente el contador,
las tres autorizaciones extra y el límite seis de MV-15, sin transferirlos,
borrarlos ni reiniciarlos. Debe indicar que MV-15 termina preservada con límite,
no completada por un séptimo intento; MV-20 adquiere el contrato de recuperación
agregado y su autorización propia, con trazabilidad al costo histórico. Si el
control DCL aplica un límite acumulado al trabajo escalado, se respeta: no se
crea una identidad nueva para evadirlo. Sin esa decisión de proceso, el borrador
no es ejecutable. No se necesita añadir funcionalidades ni mover versiones.

## Observaciones y fuentes

- dev: `364ac4850e556681d58580ba4fce5c15d2a5ec5a`.
- tarea/MV-15: `dea71242ab71a600c0b5c885a70581af4a79c808`.
  QA r5 PARTIAL revisa `62648f7..0b85b99`: C1–C5 PASS, C6 NO VERIFICADO.
- No existe rama `tarea/MV-19` ni worktree MV-19 en el inventario observado;
  MV-19 tiene plan, no implementación. No inventar una segunda rama que retirar.
- `docs/protocolo-trabajo.md`: IDs estables/cancelación tachada; rama de tarea
  desde dev con dependencias integradas; integración solo con QA PASS; preservar
  PARTIAL y retirar worktree/ramas de tareas integradas antes de sus dependientes.
- `docs/plan/2026-11-30-v0.10-mv-19-contenido-tipado.md`: MV19-T1–T6,
  MV19-D01–D05; lector estricto común, fixtures reales, IPC y WDIO sin mocks.
- El diff `dev...tarea/MV-15` conserva UI local/stash, tests y catálogos. dev
  excluye worktree del preview Markdown y stash no usa SafeMarkdown; de ahí que
  invertir solamente MV-19/MV-15 no habilite T5/T6 sobre dev.

No se ejecutaron suites de producto. No se leyó ni alteró el código de DCL OS.
No se acredita consumo completo de intentos ni saldo a partir de rondas QA.

## Decisiones de la propuesta

- **RC-D01 — Una unidad agregada.** Motivo: la UI candidata y la reparación del
  lector necesitan verificarse juntas; ninguna candidata parcial se integra.
- **RC-D02 — Baseline limpio desde dev.** MV-20 depende técnicamente de MV-12,
  MV-13 y MV-14 integradas y limpias; no depende de MV-15 ni de MV-19, que pasan a
  antecedentes sustituidos. Motivo: deshacer el círculo sin ramas apiladas.
- **RC-D03 — Conservar trabajo y costo.** Importar únicamente el snapshot de
  implementación de MV-15, dejando historial, QA y registros originales como
  procedencia; el nuevo QA no hereda los PASS. Motivo: no repetir ni perder código,
  no integrar una rama PARTIAL ni confundir recuperación con reset de intentos.
- **RC-D04 — Cierre conjunto íntegro.** Mantener todos los criterios MV-15 y todos
  los casos MV19-T1–T6; ningún gate externo reemplaza C6. Motivo: no reducir contrato.

## Matriz agregada exigida

Todos los casos están pendientes sobre el SHA final MV-20. La implementación y
el QA deben nombrar tests, fixtures y comandos concretos por fila.

| Caso | Aceptación íntegra / evidencia exigida | Decisiones |
|---|---|---|
| RC-T1 | MV-15 C1: .md/.markdown sin distinguir mayúsculas en preparados/no preparados/stash; Código/Render y lado independientes. Regresión UI y recorrido nativo. | D01, D03, D04 |
| RC-T2 | MV-15 C2: preparado Anterior=HEAD/Guardada=índice; no preparado Anterior=índice/Guardada=disco; alta/baja solo lado existente. Fixtures con marcadores distintos + IPC real y UI. | D02–D04 |
| RC-T3 | MV-15 C3: ambos StashContentSide exactos, sin worktree vivo; comparaciones all/index/worktree donde exista lado. Árboles reales, IPC por selección obtenida del listado y UI. | D02–D04 |
| RC-T4 | MV-15 C4: revisión obsoleta oculta contenido anterior; WorktreeChanged y nueva revisión permiten releer sin falso vigente. Conservar la regresión de r5 y ejecutarla en baseline final. | D03, D04 |
| RC-T5 | MV-15 C5: renombrado preparado Anterior usa previous_path desde HEAD y Guardada path desde índice. Verificar petición/origen/contenidos y regresión previa de conflicto. | D03, D04 |
| RC-T6 | MV-15 C6 + MV19-T1/T2: UTF-8 inválido sin NUL, incluido después de byte 8000, produce Binary sin texto/U+FFFD sintetizado; tamaño original; UTF-8 válido exacto. Probar lector común/get_file_content, HEAD/índice/disco/stash, ambos lados y presupuestos. | D01, D04 |
| RC-T7 | MV-15 C6 + MV19-T3/T4: índice Git persistido y reabierto, etapas 1/2/3 e IDs distintos y sin etapa 0; Conflict sin texto en staged/unstaged × previous/saved. Dispatcher real tras open_repository, JSON status/omitted/text exactos; stash conserva wrapper available con omisión. | D01, D04 |
| RC-T8 | MV-15 C6 + MV19-T5/T6: WDIO nativo sobre el mismo repo fixture, git ls-files --stage comprobado; no Render/SafeMarkdown/código residual en omitido; alternar lado válido/omitido elimina marcadores anteriores. Intent-to-add real, NUL y TooLarge reales núcleo/IPC; expansión >2 MiB permitida dentro de 32 MiB y ResourceLimitExceeded sobre máximo. Render seguro/revisión/renombrado sin regresiones. | D01, D03, D04 |

D01–D04 abrevia RC-D01–RC-D04. RC-T6–T8 conservan íntegros los detalles y fixtures
MV19-T1–T6 y sus decisiones técnicas; no sustituyen el plan por un resumen menos
exigente. Sin DTO fabricado ni array de etapas como evidencia de origen real.

## Procedimiento después de aprobar la sustitución

1. Registrar la decisión, presupuesto, tratamiento del costo histórico y vía de
   QA permitida. Resolver antes del despacho cualquier incompatibilidad entre
   Codex requerido y el runner; este borrador no autoriza eludir controles ni
   editar DCL OS. Nombrar herramienta/modelo/esfuerzo según configuración efectiva.
2. Actualizar TASKS y planes: dejar MV-15/MV-19 tachadas como sustituidas,
   manteniendo criterios y evidencias; añadir solo la tarea MV-20 con RC-T1–T8 y
   dependencias MV-12/MV-13/MV-14. MV-16 pasa a depender de MV-11 y MV-20 PASS,
   integración y limpieza; MV-17 sigue dependiendo de MV-16. Revisar todas las
   referencias MV-15/MV-19 para distinguir historia y dependencia activa.
3. Congelar el SHA origen MV-15 y preservar registros locales. Crear bundle de
   sus commits y copia de evidencias/registros con hashes; verificar que el
   respaldo puede leerse. Mantener rama/worktree antiguos hasta QA PASS final;
   no seguir construyendo en ellos. La dependencia antigua desaparece por la
   sustitución registrada; conservarlos congelados no crea una rama apilada.
4. Comprobar dev limpio para los archivos relevantes y dependencias integradas
   y retiradas. Registrar SHA exacto. Crear rama `tarea/MV-20` y worktree propio
   **desde dev**, nunca desde MV-15. No arrastrar SNAPSHOT/radar/runs ajenos.
5. Importar selectivamente desde `dea7124` los ocho archivos de producto/tests
   enumerados abajo como base de trabajo aún no aprobada. No hacer merge,
   cherry-pick de toda la serie ni importar el antiguo TASKS con cierres falsos.
   Si dev avanzó, resolver la adaptación dentro del presupuesto aprobado y
   revalidar, sin sustituir cambios ajenos automáticamente.
6. Implementar la corrección y fixtures MV-19 en el mismo worktree MV-20,
   respetando sus archivos permitidos y contratos. El snapshot reutilizado y
   la reparación forman **un único commit de implementación MV-20**; guardar
   procedencia en plan/verificación. No aparentar que los commits MV-15 quedaron
   QA PASS por ser copiados.
7. Ejecutar suites y QA independiente sobre el SHA final completo RC-T1–T8.
   QA recibe plan, diff y comandos; Validador también evidencia cuando proceda.
   Cualquier PARTIAL/fallo queda preservado y detiene integración; solo otro
   ciclo permitido por la decisión/controles puede corregirlo.
8. Con QA PASS, integrar únicamente MV-20 en dev por commit-flow. Antes de
   crear MV-16, conservar respaldos verificables y retirar worktree/rama MV-20
   y los restos MV-15 sustituidos conforme al mecanismo aprobado de limpieza;
   no forzar borrado de commits exclusivos sin la decisión explícita de
   sustitución/retirada y respaldo. MV-19 no tiene rama hoy: verificar inventario
   y no crearla para después borrarla. Conservar QA r5 como PARTIAL histórico.

Archivos de candidato a reutilizar, ocho, sin cambiar su idioma/contrato:

- src/components/FileDiffView/FileDiffView.tsx
- src/components/FileDiffView/FileDiffView.test.tsx
- src/components/StashView/StashFileView.tsx
- src/components/StashView/StashView.test.tsx
- src/i18n/locales/en/files.json
- src/i18n/locales/en/stash.json
- src/i18n/locales/es/files.json
- src/i18n/locales/es/stash.json

Se añaden los archivos permitidos del plan MV-19 (blob y sus pruebas,
worktree/stash_inspection, repository_tests, fixture WDIO y spec nativa,
CONTEXT/CHANGELOG, documentación de ejecución). Sin comandos, bindings ni tipos
nuevos; bindings generados sin deriva. No tocar helper global de patches ni
ampliar proveedores/credenciales/escrituras.

Entrada de cola propuesta, **no activada**:

- [ ] **MV-20: Cerrar preview local/stash y omisiones tipadas con Git/IPC reales.**
  Sustituye MV-15/MV-19 por decisión registrada; depende de MV-12, MV-13 y MV-14
  integradas/limpias. Casos RC-T1–T8; RC-D01–D04 y MV19-D01–D05. Cubre C1–C6
  completos de MV-15 y MV19-T1–T6. Un único commit; QA independiente PASS antes
  de integrar, evidencia nativa obligatoria y limpieza antes de MV-16.
  → `fix(preview): complete local markdown and typed omissions [MV-20]`

Comandos: todos los del plan MV-19, incluidos cargo test --workspace, fmt,
Clippy estricto, tipos/lint/formato/test/build frontend, build e2e y WDIO nativo
markdown-omissions; además npm test && npm run lint de MV-15 y doc-check.
Registrar baseline, SHA final, plataforma, salidas/códigos y nombres por RC-T1–T8.
No repetir suites idénticas sin cambio, fallo o preocupación pendiente.

## Historial sustituido, conservado como procedencia

Estos commits siguen en tarea/MV-15; quedan sustituidos como candidatos de
integración, no borrados ni reinterpretados como PASS:

| Commit | Función histórica |
|---|---|
| 8583919 | implementación MV-15 inicial |
| 328217a | QA parcial r1 |
| 019a4f7 | sincronización documental de corrección |
| f083431 | implementación/corrección MV-15 |
| cc11f01 | QA parcial r2 |
| 21c9dad | reapertura tras PARTIAL |
| 9a3fa55 | implementación/corrección MV-15 |
| 3c7e92d | informe QA histórico, no sustituye r5 |
| b25616e | informe QA parcial |
| 66c240a | reapertura por C6 |
| 0b85b99 | snapshot de producto de la candidata conservada |
| dea7124 | QA r5 PARTIAL; tip preservado |

MV-19: `364ac48` es un commit de planificación ya en dev, no implementación
para integrar ni revertir automáticamente. El plan se conserva como fuente de
RC-T6–T8 y se anotaría sustituido por MV-20 en la decisión activada. MV-15 y MV-19
mantienen IDs e historia propios. MV-3 queda completamente fuera de la sustitución.

## Entrada de decisión para registrar

**Propuesta, pendiente:** en v0.10 sustituir las unidades MV-15 (preservada/PARTIAL,
límite seis conservado) y MV-19 (sin implementación) por MV-20, recuperación
agregada con snapshot MV-15 y contrato completo MV-15 C1–C6 + MV19-T1–T6. Nace de
dev; integración solo tras QA PASS íntegro; conserva historial/costo de origen;
MV-16 depende de MV-11 y MV-20; no cambia alcance funcional ni orden de versiones.
Registrar presupuesto y regla de intentos de la tarea escalada con justificación
sustantiva del agregado; no admitirla si el mecanismo la considera evasión del
límite histórico. La decisión incluye conservación verificable y retirada final
de la candidata sustituida después del PASS. Decisor/fecha: pendientes.

Veredicto de planificación: ruta técnica concreta, **activación pendiente de esa
decisión de proceso**, de presupuesto y QA compatibles. No se crea ciclo, rama,
commit ni registro plan completado para una tarea MV-20 que todavía no existe.
