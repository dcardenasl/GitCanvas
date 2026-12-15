# Resolución del Director Estratégico — MV-3 tras QA r4

Fecha: 2026-11-30. Ámbito: solo GitCanvas. Encargo: reevaluar; no implementar.

**Resolución: reconsidero la negativa anterior y autorizo un único complemento de pruebas, quinto intento total según el paquete recibido, condicionado al registro operativo previo.** No se autoriza un sexto intento ni integración sin QA PASS en C1–C6. No se han despachado agentes ni ejecutado suites en esta revisión.

## 1. Estado de cartera

| Proyecto | Publicada | Próxima entrega | Gates vencidos | Atraso de base |
|---|---|---|---|---|
| GitCanvas | v0.9.0 | v0.10 en ejecución según TASKS; ROADMAP aún dice Planificada | Ninguno con edad calculada >2; lector con edad desconocida | No determinado: búsqueda local sin BASE_VERSION ni base-diff |

Evidencia: cabecera y secuencia de `ROADMAP.md`, `TASKS.md:8–53`, `python3 .dcl/dcl.py gate-report`, `rg --files -g '*BASE*' -g '*base-diff*'`. No se infiere que sea derivado ni que tenga atraso cero. MV-18 está cerrada; MV-3 abierta bloquea MV-4; MV-19 sigue planificada y bloqueada por MV-15. No se modifica el orden.

| Gate | Qué falta | Edad reportada | Estado |
|---|---|---|---|
| V09-VERIFY-CR15-DOWNLOAD-PLATFORMS | Sobrescritura macOS y diálogos Linux/Windows | 0 | Abierto |
| V09-VERIFY-CR17-LIVE-GITHUB | Smoke de v0.9.0 publicada y hash de asset | 0 | Abierto |
| V09-VERIFY-CR17-UIR05-RESTART | Persistencia en app instalada | 0 | Abierto |
| V09-VERIFY-CR17-UIR08-FOCUS-SCROLL | Matriz de interacción, foco y scroll | 0 | Abierto |
| V09-VERIFY-CR17-ASSET-RESOURCES | Descarga/cancelación grande y recuperación | 0 | Abierto |
| A11Y-LECTOR | Recorrido con lector real | Desconocida | Aceptado sin verificar por David el 2026-11-16; no reabrir decisión |

Evidencia: comando gate-report y `TASKS.md:65–96`. El informe automático no cubre todos los seguimientos históricos: WS-17 sigue abierto (`TASKS.md:97` y siguientes); su antigüedad histórica no demuestra por sí sola versiones sin avance. No se declara cerrada ninguna verificación.

## 2. Riesgos por severidad

Registrados en `radar/riesgos.md` con evidencia y consecuencias.

- **Alto: C6 incompleto.** r4 acredita C1–C5, pero faltan tipos no permitidos y agotamiento conjunto PAT+SSH. Integrar incumpliría la aceptación; MV-4 continúa detenida.
- **Medio: presupuesto histórico no verificable.** La resolución anterior fijó 24.000 tokens y prohibió extras. Sin telemetría no se puede afirmar que se respetó ni que queda saldo.
- **Medio: autorización aún sin registro operativo.** El checkout no incluye `./dcl` ni el subcomando `intentos` en su CLI local. No se puede afirmar que el tope operativo haya cambiado.
- **Medio: ejecución aislada con EPERM.** r4 distingue el perfil completo con código 0 de `npm test` aislado con código 1. Un fallo de entorno no demuestra defecto funcional ni cuota de proveedor.

## 3. Delegación propuesta y límites de la autorización

**Carril S, Constructor → QA independiente**, sobre la candidata preservada `tarea/MV-3` (HEAD observado `00b133a`). No se inicia trabajo desde esta sesión.

Reconsidero expresamente «No queda autorizado otro extra» de `.dcl/resultados/988b531ff5069f08.json`: esa decisión tenía C2–C6 sin verificar; r4 ahora acredita C1–C5 y limita el hueco a dos comprobaciones de MV3-T7. Es evidencia nueva que reduce el trabajo restante, no una rebaja de aceptación. La corrección `334b4ab` y r4 `00b133a` constan en `git log -6 --oneline tarea/MV-3`; el baseline probado por r4 termina en `2b5b6c6`.

El complemento permite exactamente dos tests usando el callback/factoría existente y credenciales sintéticas:

1. `allowed CredentialType` vacío y no compatible: ambos casos pueden ser parametrizados dentro de un test. Comprobar Auth, ninguna credencial generada y ninguna invocación de factoría no permitida.
2. Una misma instancia ofrece PAT y luego SSH una vez cada uno; las solicitudes posteriores devuelven Auth sin reofrecer ninguno. Observar argumentos y contadores de la factoría, sin cuentas reales.

Solo pruebas y evidencia documental necesaria. Si los tests revelan que hace falta cambiar comportamiento de producción, detener y preservar el fallo reproducible: esta autorización no permite corregirlo ni ampliar el complemento. No sustituir el callback por una réplica de su lógica. Fuente contractual: MV3-T7 en `tarea/MV-3:docs/plan/2026-11-29-v0.10-implementacion.md`; fuente del hueco: `tarea/MV-3:docs/verification/v0.10/MV-3-qa-r4.md`.

**Presupuesto nuevo y prospectivo: máximo 14.000 tokens, Constructor 8.000 y QA 6.000.** Esta resolución reemplaza la prohibición de nuevos extras para este único complemento y autoriza expresamente ese gasto adicional; no reutiliza un supuesto saldo de los 24.000 anteriores, no reinicia su contador ni certifica su cumplimiento. No se presenta 38.000 como consumo real. Registrar la falta de telemetría histórica como límite. Antes de despachar, exigir medición o un límite efectivo del harness para este complemento; sin ambos, mantener la candidata detenida. Al llegar al límite, preservar y cerrar el intento con el límite documentado, sin continuar por estimaciones.

Antes del despacho, el coordinador debe consultar el contador real y registrar **un extra** mediante `./dcl intentos autorizar` en el harness DCL que ya gestione MV-3, con la sintaxis que su ayuda indique y referencia a esta resolución. Objetivo esperado: tope 4 → 5, siempre máximo absoluto 6. Si el contador difiere del paquete o ya no permite un extra sin superar 6, no ejecutar esta autorización. Motivo para el registro: «QA r4 PASS C1–C5; complemento exclusivo de dos tests MV3-T7, sin cambios funcionales; 8k Constructor + 6k QA; integración solo con PASS C1–C6». **Registro no ejecutado por el Director.** Verificación posterior del coordinador: GitCanvas no trae `./dcl` y `.dcl/dcl.py` no ofrece intentos; el launcher externo `/Users/davidcardenas/Developer/dcl-os/dcl` sí ofrece `intentos autorizar`. El ledger de GitCanvas contiene la autorización previa (extra=1, tope4); el nuevo extra no se ha registrado. No se inventa un ledger alternativo ni se altera la CLI.

Comprobar antes del despacho las asignaciones reales y que QA tenga proveedor distinto del Constructor. `config/modelos.yaml` no está en este proyecto (`cat config/modelos.yaml`: archivo inexistente); no se eligen proveedores ni se cambian configuración, autenticación o pago. El usuario mantiene su instrucción previa de que todos los agentes usen Codex; resolver esta incompatibilidad requiere su decisión, por lo que no se despachó Constructor. No hay evidencia inequívoca de cuota y no se autoriza un cambio de proveedor por EPERM.

QA revisará los dos casos nuevos y la conservación de C1–C5 con veredicto por C1–C6. Registrar SHA exacto, diff, comandos, salidas y códigos de las suites exigidas por MV-3, incluido el perfil `npm test && cargo test --workspace` sobre la nueva candidata. El resultado de `2b5b6c6` no acredita tests aún inexistentes. Preservar la distinción entre el perfil adjunto verde y npm aislado fallido. Si falla solo QA, reutilizar `paquete_qa_reintento` si el resultado lo proporciona, sin repetir Constructor ni conceder otro extra automáticamente. Cualquier PARTIAL/FAIL o presupuesto agotado mantiene MV-3 sin integrar y MV-4 detenida.

## 4. Reserva estratégica

A, B, C y D permanecen en Reserva. Supuestos pendientes de validar con David: definición, problema, usuario y criterio de valor de cada línea. El paquete no aporta contenido para asignarlas ni justifica nuevos compromisos de producto o venture.

## 5. Decisiones para David

**Ninguna necesaria para resolver este intento:** corresponde al Director reconsiderarlo con evidencia y presupuesto explícitos. No se pide a David que decida el reintento. El registro y las comprobaciones previas corresponden al coordinador; no implican permiso para implementar en esta sesión.

No hay gate reportado con edad confirmada superior a dos versiones que exija una nueva elección. A11Y-LECTOR conserva la decisión ya tomada. Si el complemento requiere cambios funcionales o de alcance, una revisión posterior deberá formular una decisión concreta con evidencia del fallo; esta resolución no los compromete.

## Evidencia y límites de la revisión

Lecturas locales: `CLAUDE.md` completo, skill local `rol-director-estrategico`, skills `portfolio-review` y `gate-review`, ROADMAP, TASKS, configuración DCL y comandos citados. Fuente adicional de la autorización anterior: búsqueda local en `.dcl/resultados/988b531ff5069f08.json`. No se consultaron otros proyectos. Los documentos de tarea se leyeron con `git show tarea/MV-3:…` desde el proyecto actual. `git status --short --branch` inicial: dev limpio, 26 commits por delante de origin/dev. Se crean solo este informe y el radar; no se cambian código, planes, cola, ramas, worktrees ni aceptación. No se midieron tokens históricos ni se volvieron a ejecutar las suites.
