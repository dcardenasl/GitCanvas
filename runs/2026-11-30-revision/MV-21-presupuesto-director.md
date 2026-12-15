# MV-21: resolución de escalamiento y presupuesto del Director

Fecha: 2026-11-30. Proyecto: GitCanvas. Rol: Director estratégico. Herramienta de esta revisión: Codex. Encargo vigente de David: terminar las ramas y avanzar el plan. Esta resolución no ejecuta construcción ni inicia un intento MV-21.

## Decisión y procedencia

Escalo la entrega completa de MV-3 a **MV-21, Completar credenciales por proveedor y su invariante IPC**, carril S de recuperación. La regla 9 de `CLAUDE.md` de DCL OS y el rol Director permiten escalar una tarea agotada a otra unidad. Se conserva alcance, aceptación y posición anterior a MV-4; no se solicita otra aprobación para completar lo ya ordenado. El precedente local MV-20 reúne recuperación completa desde dev, aceptación íntegra y preservación de una candidata PARTIAL.

MV-3 consumió su quinto intento según la conciliación del coordinador. Su tope autorizado sigue siendo cinco, **sin sexto**. Esta resolución no modifica `.dcl/respaldos/MV-3/autorizaciones.jsonl`, no ejecuta `intentos autorizar` y no reinicia ni borra su historial. La enmienda `MV-3-presupuesto-enmienda-r4.md` solo autorizaba la quinta ronda y exigía volver al Director si no obtenía PASS.

QA r5 en el worktree MV-3 revisó `13dbfcda7e00254246af6c67724a05b4e99db86d..86b7f29c7f95c59f88c14d210e054752a12533de`: C1–C5 PASS, C6 NO VERIFICADO, veredicto PARTIAL. La invariante `is_credential_service_state` acepta por último identificador `CredentialService`, incluyendo una ruta ajena homónima, contra MV3-D05. Las suites verdes no sustituyen esa evidencia. No convertir el hallazgo en gate para declarar PASS.

**Preservar `tarea/MV-3` y su worktree sin integrar ni volver a despachar bajo MV-3.** Conservar candidata, QA, registros y ledger como procedencia. MV-3 queda supersedida para ejecución, sin PASS retrospectivo. No basta corregir C6 en esa rama con otro ID.

## Unidad, dependencias y aceptación íntegra

MV-21 nace desde dev actualizado con MV-2 y MV-18 integradas y limpias, nunca desde la rama MV-3 ni exigiendo previamente su PASS. Reúne la entrega completa pendiente de MV-3. Reutilizar selectivamente sus diez archivos Rust con SHA de procedencia, sin integrar la rama PARTIAL ni importar cierres de TASKS. El Planificador debe concretar la sustitución y archivos individuales en el plan/cola antes del despacho; esta revisión no edita TASKS ni producto.

Permanecen íntegros **C1–C6, casos 6–12, MV3-T1–T8, MV3-D01–D05, MV-D14/D15 y ADR 0016**:

1. Servicios/cuenta exactos e independientes GitHub/GitLab; coexistencia y borrado aislado.
2. Ningún secreto por IPC, DTO ni URL; lectura interna; dispatcher real y errores sin secreto.
3. REST selecciona exclusivamente credencial del proveedor y origen/ruta autorizados, sin adelantar cliente MV-4.
4. PAT GitLab solo para FetchTag HTTPS gitlab.com, username no vacío y PAT como contraseña; agotamiento Auth.
5. Pull/Push/Clone conservan GitHub y fallback SSH, sin PAT GitLab; cada credencial se ofrece como máximo una vez según contrato.
6. Evidencia sintética y almacenamiento aislado para todos los caminos anteriores, hosts y tipos rechazados, agotamiento PAT+SSH e invariantes IPC; sin cuentas ni secretos reales.

Corregir la excepción de parámetros para aceptar exclusivamente el State privado exacto de MV3-D05. Probar rechazo de una ruta distinta cuyo tipo también se llame `CredentialService`, además de tipos distintos y parámetros adicionales. Mantener invocaciones reales `json!({})`, cero parámetros Rust en `list_github_repositories`, registro, duplicados, despacho, puertas y prohibición de repositorios en State. No retirar asserts ni ampliar genéricamente las excepciones.

MV-4 permanece bloqueada y pasa a depender de **MV-21 con QA PASS completo, integración y limpieza**. No se adelanta ni se cambia su contrato. Solo tras PASS sobre SHA final se integra MV-21, se respalda verificablemente y retiran sus ramas/worktrees y restos preservados MV-3. MV-4 nace entonces desde dev actualizado.

## Presupuesto, intentos y telemetría

Reserva prospectiva propia **240.000 tokens = Constructor 140.000 + QA 100.000**. No hereda saldo de MV-3 ni MV-20, no certifica consumo anterior y no se presenta como hard cap. **Máximo ordinario tres intentos MV-21**, sin extras preautorizados. Registrar su ejecución propia antes del despacho futuro; este documento y esta sesión no son su intento 1. Cualquier extra exige resolución y registro explícitos del Director, sin automatismos.

Medir cuando la vía lo permita; distinguir input/output/cache y no sumar snapshots acumulativos como gastos independientes. Revisar al terminar bloques; al 75 % observable de cada etapa informar consumo, avance y pendiente. Si lo restante no cabe, no iniciar otra corrección/etapa sin resolución del Director. Registrar excesos reales si ocurren.

Autorizo para MV-21 la limitación de telemetría ya acreditada por la enmienda MV-3: si solo existe null, primer snapshot o consumo parcial, anotarlo como desconocido/parcial y continuar bajo reserva de planificación con revisión, sin afirmar cumplimiento cuantitativo ni gasto cero. No lanzar invocaciones adicionales para fabricar métricas ni cambiar runner/DCL OS. Si falla solo QA, recoger resultado y paquete de reintento disponible; no repetir Constructor por ese solo hecho ni conceder intentos automáticamente.

## Vía Codex y QA

Constructor y QA en Codex conforme a la orden expresa de David, por sesión de suscripción ya autenticada, sin API keys. Comprobar antes del despacho autenticación y modelo/esfuerzo efectivos conforme a las asignaciones y decisiones vigentes; esta resolución no los modifica. Usar los despachos individuales `dcl agente` de la vía concretada en `MV-3-presupuesto-enmienda-r4.md`; no afirmar que `dcl ciclo` admite el par Codex/Codex ni modificar su validación. Un rechazo real de preflight detiene esa acción y se registra.

QA con contexto limpio: plan, diff, SHA exacto y comandos, sin razonamiento del Constructor. Revalidar C1–C6 y MV3-T1–T8 completos sobre la candidata final, no heredar PASS de r5. Perfil obligatorio `npm test && cargo test --workspace`, más `cargo fmt --all --check`, `cargo clippy --all-targets --all-features -- -D warnings`, tipos/lint/formato frontend, bindings sin deriva y `python3 .dcl/dcl.py doc-check`. Informar cada caso y límites reales. PARTIAL/FAIL conserva la rama y bloquea MV-4.

## Trazabilidad y cierre de esta revisión

Sesión DCL `10c32ddefbe334b9`, Codex, director-estrategico, asociada a **MV-3, ordinal global #5**. `sesion_inicio` usa intento 0 según schema, sin iniciar un nuevo ciclo; `tarea_inicio` delimita esta revisión del Director, no construcción. `revision_fin` registra `escalar`. No hay evento ni etapa de inicio MV-21.

El primer registro de etapa `validacion/escalar` con intento 5 fue rechazado: `intento: 2 a 6 solo en la etapa correccion`; salida 1, no escribió nada. Se registra honestamente `correccion/bloqueado` con intento 5 y referencia a este informe: describe la corrección MV-3 detenida y escalada, no una corrección ejecutada. No se alteró el schema para acomodar la decisión.

Registros locales de esta sesión: `.dcl/eventos/2026-11-30-gitcanvas-codex-10c32ddefbe334b9.jsonl` y `.dcl/etapas/2026-11-30-gitcanvas-10c32ddefbe334b9.jsonl`. La coordinación mantiene SNAPSHOT.md agregado ya modificado; no se pisa desde esta sesión delegada. Próximo paso: Planificador concreta MV-21 con esta aceptación, dependencias y controles, antes de iniciar su ejecución propia. No quedan decisiones de alcance para David en esta resolución.

Fuentes leídas: `CLAUDE.md` de ambos repositorios; skill `rol-director-estrategico`; skill `cerrar-sesion`; `docs/protocolo-trabajo.md`, sección ramas/worktrees; plan v0.10 y complemento MV3-D05; TASKS vigente; QA r5 del worktree MV-3; ledger de autorizaciones MV-3; enmienda r4; `git worktree list`, `git diff --name-only dev..tarea/MV-3`, `git status --short --branch` y ayuda local DCL. No se ejecutaron suites de producto, commits, construcción, integraciones ni cambios en DCL OS.

Cierre emitido: `sesion_fin`, MV-3 intento 5, resultado escalar, salida 0. Validaciones locales con salida 0: `evento-check` sobre el archivo de sesión, **4 eventos válidos**; `etapa-check` sobre el archivo de sesión, **1 registro válido**; `doc-check`, **todo en orden**. El único rechazo fue la primera etapa descrita arriba y quedó subsanado con un registro compatible, sin atribuir ejecución ni PASS.
