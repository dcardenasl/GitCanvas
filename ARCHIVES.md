# ARCHIVES — GitCanvas

> Registro histórico de tareas completadas, movidas desde [`TASKS.md`](TASKS.md).
> Se conserva el detalle original, incluidos los hallazgos y mensajes de commit. Reglas de
> este archivo: [protocolo de trabajo](docs/protocolo-trabajo.md#2-archivesmd-lo-completado-con-su-evidencia).

## Índice


> Se regenera al archivar una versión; ver el [protocolo de trabajo](docs/protocolo-trabajo.md#2-archivesmd-lo-completado-con-su-evidencia).

- [v0.11 — Escrituras locales seguras: stash y ramas (EL-0–EL-30; publicada como v0.11.0)](#v011--escrituras-locales-seguras-stash-y-ramas-el-0el-30-publicada-como-v0110)

- [v0.10.2 — Conexión y primer push en el proyecto abierto (RP-0–RP-5; publicada como v0.10.2)](#v0102--conexión-y-primer-push-en-el-proyecto-abierto-rp-0rp-5-publicada-como-v0102)

- [v0.10.1 — Rediseño UI/UX de Nuevo repositorio, cuentas y clonado GitHub (NR-UI-0–NR-UI-9; publicada como v0.10.1)](#v0101--rediseño-uiux-de-nuevo-repositorio-cuentas-y-clonado-github-nr-ui-0nr-ui-9-publicada-como-v0101)
- [v0.10 — Múltiples proveedores, vista previa Markdown y crear/conectar repositorios (MV-0–MV-22, CR-0–CR-10; publicada como v0.10.0)](#v010--múltiples-proveedores-vista-previa-markdown-y-crearconectar-repositorios-mv-0mv-22-cr-0cr-10-publicada-como-v0100)
- [v0.9 — Contribuyentes y releases (CR-0–CR-17; publicada como v0.9.0)](#v09--contribuyentes-y-releases-cr-0cr-17-publicada-como-v090)
- [Gates externos cerrados (2026-11-16)](#gates-externos-cerrados-2026-11-16)
- [Colas cerradas movidas desde TASKS.md (2026-11-15)](#colas-cerradas-movidas-desde-tasksmd-2026-11-15)
  - [v0.8 — Vista de imágenes (IMG-0–IMG-8; publicada como v0.8.0)](#v08--vista-de-imágenes-img-0img-8-publicada-como-v080)
  - [v0.7 — Stash de solo lectura (ST-0–ST-9; publicada como v0.7.0)](#v07--stash-de-solo-lectura-st-0st-9-publicada-como-v070)
  - [v0.4 — Líneas y colores de las ramas](#v04--líneas-y-colores-de-las-ramas)
  - [v0.5 — Panel, filtros y worktrees](#v05--panel-filtros-y-worktrees)
  - [v0.6 — Historial por archivo](#v06--historial-por-archivo)
- [v0.7 — Inspección de stash (ST-0–ST-8)](#v07--inspección-de-stash-st-0st-8)
- [v0.7 — Motor de listado de stash (ST-1)](#v07--motor-de-listado-de-stash-st-1)
- [v0.7 — Comparaciones y contenido de stash (ST-2)](#v07--comparaciones-y-contenido-de-stash-st-2)
- [✅ Fase G — Bootstrap del repositorio (6/6)](#-fase-g--bootstrap-del-repositorio-66)
- [✅ Fase 0 — Cimientos (10/10)](#-fase-0--cimientos-1010)
- [✅ Fase 1 — Motor de datos Git (11/11)](#-fase-1--motor-de-datos-git-1111)
- [✅ Fase 2 — Layout del graph y render (9/9)](#-fase-2--layout-del-graph-y-render-99)
- [✅ Fase 3 — Detalle de commit y diff (6/6)](#-fase-3--detalle-de-commit-y-diff-66)
- [✅ Fase 4 — Integración con GitHub (9/9)](#-fase-4--integración-con-github-99)
- [✅ Fase 5 — Acciones básicas (8/8)](#-fase-5--acciones-básicas-88)
- [✅ Fase P — Trabajo posterior al release candidate (registro retroactivo)](#-fase-p--trabajo-posterior-al-release-candidate-registro-retroactivo)
- [🔧 Fase H — Endurecimiento (22/22)](#-fase-h--endurecimiento-2222)
- [✅ Release v0.1.0 — trabajo completado](#-release-v010--trabajo-completado)
- [✅ Completado](#-completado)
- [✅ Fase H2 — Endurecimiento post-auditoría (46/46; 38 cierres con commit; H2-34–41 en `437ff07`)](#-fase-h2--endurecimiento-post-auditoría-4646-38-cierres-con-commit-h2-3441-en-437ff07)
- [✅ Fase I18N — Internacionalización (6/6)](#-fase-i18n--internacionalización-66)
- [✅ Auditoría posterior a v0.2.0 (8/8)](#-auditoría-posterior-a-v020-88)

### v0.11 — Escrituras locales seguras: stash y ramas (EL-0–EL-30; publicada como v0.11.0)

Plan: [v0.11](docs/plan/2026-12-16-v0.11-implementacion.md). ADR: [0020](docs/adr/0020-recovery-records-and-object-identity.md) y [0021](docs/adr/0021-local-stash-and-branch-writes.md). Verificación: [v0.11](docs/verification/v0.11.md). El resto de la cola (EL-1-S a EL-30) está en [docs/tareas/v0.11](docs/tareas/v0.11.md).

Gates abiertos: `V011-VERIFY-STASH-940x600`, `V011-VERIFY-PLATAFORMAS`, `V011-VERIFY-LECTOR`.

- [x] **EL-0: Plan, ADR 0020 y 0021, roadmap y cola.** Carril M. Plan: [v0.11](docs/plan/2026-12-16-v0.11-implementacion.md). Archivos: `docs/plan/2026-12-16-v0.11-implementacion.md`, `docs/adr/0020-recovery-records-and-object-identity.md`, `docs/adr/0021-local-stash-and-branch-writes.md`, `ROADMAP.md`, `TASKS.md`. Aceptación: (1) el plan, los dos ADR y la cola existen y `doc-check` pasa; Pruebas: `npx vitest run src/docs`. → `docs(plan): plan the v0.11 local stash and branch writes [EL-0]`
- [~] **EL-1: Núcleo: registro de recuperación.** Carril M. Plan: [v0.11](docs/plan/2026-12-16-v0.11-implementacion.md). Depende de: EL-0. Archivos: `crates/gitcanvas-core/src/recovery.rs`, `crates/gitcanvas-core/src/lib.rs`, `crates/gitcanvas-core/tests/recovery.rs`, `src-tauri/src/data_dir.rs`, `crates/gitcanvas-core/src/history.rs`, `crates/gitcanvas-core/src/refs.rs`, `crates/gitcanvas-core/src/releases/list.rs`. Aceptación: (1) el registro acepta una entrada de descarte o eliminación con tipo, SHA, nombre o mensaje y fecha; Pruebas: `cargo test -p gitcanvas-core --test recovery -- --exact records_entry_with_kind_sha_name_and_date`. (2) con más de 20 entradas se retira la más antigua; Pruebas: `cargo test -p gitcanvas-core --test recovery -- --exact keeps_only_the_latest_twenty`. (3) una entrada cuyo objeto ya no existe queda marcada no recuperable; Pruebas: `cargo test -p gitcanvas-core --test recovery -- --exact marks_collected_object_as_unrecoverable`. (4) un archivo ilegible se aparta, se informa y se empieza uno nuevo; Pruebas: `cargo test -p gitcanvas-core --test recovery -- --exact ignores_an_unreadable_record`. (5) dos repositorios distintos tienen registros aislados y los worktrees de uno lo comparten; Pruebas: `cargo test -p gitcanvas-core --test recovery -- --exact isolates_records_by_common_directory`. (6) cada entrada crea una referencia en `refs/gitcanvas/recovery/` y su objeto sobrevive a un `gc`; Pruebas: `cargo test -p gitcanvas-core --test recovery -- --exact recovery_ref_keeps_the_object_through_gc`. (7) al salir del registro o deshacerse, la referencia se borra; Pruebas: `cargo test -p gitcanvas-core --test recovery -- --exact evicted_and_undone_entries_drop_their_ref`. (8) si no se puede escribir la referencia o la entrada, se devuelve un error que impide la operación; Pruebas: `cargo test -p gitcanvas-core --test recovery -- --exact refuses_when_the_record_cannot_be_written`. (9) las referencias de recuperación no aparecen en el gráfico ni en los listados; Pruebas: `cargo test -p gitcanvas-core --test recovery -- --exact recovery_refs_are_hidden_from_history_and_lists`. → `feat(core): keep a local recovery record for dropped stashes and deleted branches [EL-1]`

### v0.10.2 — Conexión y primer push en el proyecto abierto (RP-0–RP-5; publicada como v0.10.2)

Plan: [v0.10.2](docs/plan/2026-12-20-v0.10.2-implementacion.md). ADR: [0022](docs/adr/0022-remote-setup-and-push-confirmation.md). Verificación: [v0.10.2](docs/verification/v0.10.2.md). Release: [v0.10.2](https://github.com/dcardenasl/GitCanvas/releases/tag/v0.10.2).

Gates abiertos: `V010-VERIFY-PRUEBAS-GITLAB`, `V010-VERIFY-SMOKE-GITLAB-REAL`, `V010-VERIFY-PLATAFORMAS`, `V010-VERIFY-LECTOR-PANTALLA`, `V010-VERIFY-VISUAL`, `V010-VERIFY-RENDIMIENTO`, `V010-VERIFY-CR-G2-REMOTE-SETUP` y `V010-VERIFY-REMOTE-SETUP-PREVIOUS`. Se conservan también los gates V09 con edad de una versión al publicar; `A11Y-LECTOR` mantiene la aceptación explícita previa de David como no verificado.

- [x] **RP-0 — Registrar el diagnóstico y planificar el parche.** Revisión del tag en [v0.10.1](docs/verification/v0.10.1.md). Pasaron las 19 pruebas de documentación. → `docs(plan): plan the remote connection and first push fix [RP-0]`
- [x] **RP-1 — Leer el destino y el seguimiento del proyecto autorizado.** Plan: [v0.10.2](docs/plan/2026-12-20-v0.10.2-implementacion.md#rp-1-lectura-del-estado-git). Archivos: `crates/gitcanvas-core/src/repo_setup.rs`, `crates/gitcanvas-core/tests/repo_setup.rs`, `src-tauri/src/commands/repo_setup.rs`, `src-tauri/src/lib.rs`, `src/bindings.ts`, `src/state/queryKeys.ts`, `src/state/queryKeys.test.ts`, `src/state/repoSetup.ts`, `src/state/repoSetup.test.tsx`, `src/components/Toolbar/Actions.test.tsx`. Aceptación: (1) La consulta no escribe en Git y describe HEAD unborn, separado o rama con commit, y origen ausente, seguro o no disponible. Pruebas: `cargo test -p gitcanvas-core --test repo_setup`. (2) Un plan First usa la rama activa, SHA completo, origin y push URL efectiva saneada; el seguimiento team/review se conserva aunque no exista la referencia local; configuración parcial o insegura bloquea. Pruebas: `cargo test -p gitcanvas-core --test repo_setup`. (3) El comando autoriza la raíz abierta, rechaza rutas ajenas y los bindings se regeneran desde Specta. Pruebas: `cargo test -p gitcanvas --lib repo_setup` y `cargo test -p gitcanvas --lib -- --exact tests::typescript_bindings_are_up_to_date`. (4) La consulta React queda desactivada sin raíz, su error elimina el dato operativo y la clave de invalidación incluye solo ese proyecto. Pruebas: `npx vitest run src/state/queryKeys.test.ts src/state/repoSetup.test.tsx src/state/liveRepository.test.ts --configLoader runner --pool=threads` y `npx vitest run src/components/Toolbar/Actions.test.tsx --configLoader runner --pool=threads`. → `fix(core): expose the active branch and sanitized push destination [RP-1]`
- [x] **RP-2 — Validar la rama y el destino al confirmar el primer push.** Plan: [v0.10.2](docs/plan/2026-12-20-v0.10.2-implementacion.md#rp-2-validación-del-envío-en-el-núcleo). Depende de RP-1. Archivos: `crates/gitcanvas-core/src/actions.rs`, `crates/gitcanvas-core/tests/first_push.rs`, `crates/gitcanvas-core/tests/actions.rs`, `src-tauri/src/command_invariant_tests.rs`. Aceptación: (1) El plan se rechaza sin escritura si cambian raíz, HEAD, rama, upstream, remoto, ref o push URL. Pruebas: `cargo test -p gitcanvas-core --test first_push --test actions --test repo_setup`. (2) Un primer push publica solo la rama planeada y configura el seguimiento después de que el remoto la acepte; rechazo o error deja el seguimiento intacto. Pruebas: `cargo test -p gitcanvas-core --test first_push --test actions --test repo_setup`. (3) Un fallo local tras aceptación remota distingue el push realizado y no provoca reintento. Pruebas: `cargo test -p gitcanvas-core --test first_push --test actions --test repo_setup`. → `fix(core): guard first push against stale branch and remote state [RP-2]`
- [x] **RP-3 — Integrar IPC protegido, conexión y ambos envíos en AppShell.** Plan: [v0.10.2](docs/plan/2026-12-20-v0.10.2-implementacion.md#rp-3-conectar-la-aplicación-completa). Depende de RP-2. Archivos: `src-tauri/src/commands/actions.rs`, `src-tauri/src/commands/repo_setup.rs`, `src-tauri/src/repository_tests.rs`, `src-tauri/src/lib.rs`, `src/bindings.ts`, `src/lib/ipc/index.ts`, `src/lib/ipc/index.test.ts`, `src/state/repoSetup.ts`, `src/state/gitActionState.ts`, `src/state/gitActions.ts`, `src/components/AppShell/AppShell.tsx`, `src/components/AppShell/AppShell.test.tsx`, `src/components/Toolbar/Actions.tsx`, `src/components/Toolbar/Actions.test.tsx`, `src/components/Toolbar/Toolbar.tsx`, `src/components/Toolbar/RemoteControls.css`, `src/components/NewRepository/NewRepositoryDialog.tsx`, `src/i18n/locales/en/repoSetup.json`, `src/i18n/locales/es/repoSetup.json`, `src/i18n/locales/en/git.json`, `src/i18n/locales/es/git.json`, `crates/gitcanvas-core/src/repo_setup.rs`, `crates/gitcanvas-core/src/actions.rs`, `src/state/repoSetup.test.tsx`, `src/components/NewRepository/NewRepositoryFlow.test.tsx`. Aceptación: (1) AppShell muestra conexión cuando falta origen y ofrece primer push solo tras relectura válida. Pruebas: `npx vitest run src/components/AppShell/AppShell.test.tsx src/components/Toolbar/Actions.test.tsx --configLoader runner --pool=threads`. (2) Confirmación envía el plan capturado una vez; cambios de raíz, rama, SHA, seguimiento o destino bloquean. Pruebas: `npx vitest run src/components/AppShell/AppShell.test.tsx src/components/Toolbar/Actions.test.tsx --configLoader runner --pool=threads` y `cargo test -p gitcanvas --lib`. (3) Origen existente nunca se reemplaza, conectar/crear actualiza consultas y el push normal conserva su destino. Pruebas: `npx vitest run src/components/NewRepository src/state/repoSetup.test.tsx src/lib/ipc/index.test.ts src/i18n --configLoader runner --pool=threads` y `npm run typecheck`. → `fix(ui): connect remotes and publish untracked branches from the active tab [RP-3]`
- [x] **RP-4 — Probar la aplicación y verificar el efecto en Git.** Plan: [v0.10.2](docs/plan/2026-12-20-v0.10.2-implementacion.md#rp-4-prueba-nativa-independiente). Depende de RP-3. Archivos: `wdio.conf.ts`, `scripts/run-e2e.sh`, `e2e/remote-setup.spec.ts`, `package.json`, `.dcl/config.json`. Aceptación: (1) El recorrido nativo usa repositorios temporales aislados y cubre cancelar/conectar/confirmar primer push desde AppShell sin cuenta real. Pruebas: `GITCANVAS_E2E_FIXTURE_KIND=remote-setup npx wdio run ./wdio.conf.ts --spec e2e/remote-setup.spec.ts`. (2) El bare recibe solo la rama actual y el SHA esperado; el tracking queda correcto; tras reabrir se ofrece el envío habitual. Pruebas: `GITCANVAS_E2E_FIXTURE_KIND=remote-setup npx wdio run ./wdio.conf.ts --spec e2e/remote-setup.spec.ts`. (3) La suite nativa completa mantiene su resultado. Pruebas: `npm run test:e2e`. → `test(e2e): verify remote setup and first push from the workspace [RP-4]`
- [x] **RP-5 — Documentar la corrección, la evidencia y los límites.** Plan: [v0.10.2](docs/plan/2026-12-20-v0.10.2-implementacion.md#rp-5-verificación-y-documentación). Depende de RP-4. Archivos: `docs/verification/v0.10.2.md`, `README.md`, `CHANGELOG.md`. Aceptación: (1) La verificación identifica SHA, plataforma, casos, suites y gates no verificados, separando core, IPC, AppShell, Tauri y GitHub real. Pruebas: `npx vitest run src/docs`. (2) README y Unreleased describen la corrección una sola vez y no declaran cerrado CR-G2 sin prueba real autorizada. Pruebas: `npx vitest run src/docs` y `python3 .dcl/dcl.py doc-check`. → `docs(verification): record remote setup and first push coverage [RP-5]`

### v0.10.1 — Rediseño UI/UX de Nuevo repositorio, cuentas y clonado GitHub (NR-UI-0–NR-UI-9; publicada como v0.10.1)

Plan: [v0.10.1](docs/plan/2026-12-17-v0.10.1-implementacion.md). Evidencia: [verificación v0.10.1](docs/verification/v0.10.1.md). Gate visual pendiente en `docs/verification/v0.10.1.md`: `V0101-VERIFY-VISUAL`.

- [x] **NR-UI-0: Plan, roadmap y cola de v0.10.1.** Carril M. Plan: [v0.10.1](docs/plan/2026-12-17-v0.10.1-implementacion.md). → `docs(plan): plan the v0.10.1 new repository UI redesign [NR-UI-0]`
- [x] **NR-UI-1: Flujo y estado del diálogo Nuevo repositorio.** Carril M. → `fix(ui): defer git init and clarify modes in new repository flow [NR-UI-1]`
- [x] **NR-UI-2: Estilos, jerarquía visual, teclado y capturas.** Carril M. → `style(ui): polish new repository dialog layout and keyboard flow [NR-UI-2]`
- [x] **NR-UI-3: Verificación y cierre documental de v0.10.1.** Carril S. → `docs(verification): add v0.10.1 verification [NR-UI-3]`
- [x] **NR-UI-4: Cuentas y vinculación guiada en Preferencias.** Carril M. → `feat(ui): add guided token linking and sync account state [NR-UI-4]`
- [x] **NR-UI-5: Buscador, filtros y vinculación guiada en Clonar de GitHub.** Carril M. → `feat(ui): add search, filters and guided linking to GitHub picker [NR-UI-5]`
- [x] **NR-UI-6: Diálogo Conectar remoto con selector GitHub y cierre v0.10.1.** Carril M. → `feat(ui): redesign connect remote dialog with GitHub repository picker [NR-UI-6]`
- [x] **NR-UI-7: Jerarquía de botones, alineación en Home y profundidad visual en Clonar.** Carril S. → `style(ui): refine button hierarchy, home alignment and GitHub clone layout [NR-UI-7]`
- [x] **NR-UI-8: Confirmación en 2 clics, menú `+` en TabBar, error centrado y filas calmadas.** Carril S. → `feat(ui): add disconnect confirmation, TabBar new repo entry and calmer clone rows [NR-UI-8]`
- [x] **NR-UI-9: Pegado inline de token en Nuevo repositorio y cierre v0.10.1.** Carril S. → `feat(ui): allow inline GitHub token entry in new repository dialog [NR-UI-9]`

### v0.10 — Múltiples proveedores, vista previa Markdown y crear/conectar repositorios (MV-0–MV-22, CR-0–CR-10; publicada como v0.10.0)

Planes: [v0.10](docs/plan/2026-11-29-v0.10-implementacion.md) y [v0.11 (absorbido en v0.10.0)](docs/plan/2026-12-09-v0.11-implementacion.md).
Arquitectura: [ADR 0016](docs/adr/0016-provider-capabilities-credentials-and-caches.md), [0017](docs/adr/0017-safe-markdown-preview.md) y [0019](docs/adr/0019-repository-creation-and-connection.md).
Evidencia: [verificación v0.10](docs/verification/v0.10.md) y [verificación de crear y conectar](docs/verification/v0.11.md). La numeración «v0.11» de los planes, ADR 0019 y la cola CR es histórica: ese trabajo se publica dentro de v0.10.0 (decisión de David, 2026-12-15; ver el [registro de alcance](ROADMAP.md#registro-de-cambios-de-alcance)).

Gates que permanecen abiertos en [`TASKS.md`](TASKS.md): los `V010-VERIFY-*` pendientes, aceptados con límite por David al publicar.

### v0.10: Múltiples proveedores y vista previa Markdown (MV-0–MV-22)

[Plan](docs/plan/2026-11-29-v0.10-implementacion.md) · [ADR 0016](docs/adr/0016-provider-capabilities-credentials-and-caches.md) ·
[ADR 0017](docs/adr/0017-safe-markdown-preview.md) ·
[Roadmap](ROADMAP.md#registro-de-cambios-de-alcance). Plan aprobado; cola activa. Orden de ejecución: MV-0, MV-1, Markdown (MV-12–MV-14 y recuperación MV-20), proveedores
(MV-2, recuperación MV-21 y MV-4–MV-11), cierre (MV-16, MV-17).
MV-20 se cierra desde dev con las sucesoras MV-20-6c, MV-20-7c y MV-20-5c. MV-20-5c tiene QA PASS; MV-20-6c y MV-20-7c están integradas y con QA PASS. Las tareas históricas MV-20-5, MV-20-6, MV-20-6b, MV-20-7, MV-20-7b y MV-20-5b conservan sus cierres con límite; el worktree preservado de MV-20-6b no se toca.
MV-15/MV-19 y MV-3 son historia sustituida: no ejecutarlos; MV-21b PASS está integrada; MV-3 y sus respaldos se preservaron. MV-4–MV-11 y MV-16 están integradas con QA PASS.
Enmienda del 2026-12-15 (decisión de David): MV-D28 y los casos 36 a 39 del plan describen el visor unificado. Las filas MV-13 y MV-14 conservan su texto original (selector Anterior/Guardada y Render/Código) y valen solo como historia.

- [x] **MV-0: Plan, ADR, roadmap y cola.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-0-plan-adr-roadmap-y-cola). Plan v0.10 aprobado, ADR 0016 y 0017 aceptados, registro y fila del roadmap, esta cola. Sin código. Depende de nada. → `docs(plan): approve v0.10 implementation plan [MV-0]`
- [x] **MV-1: Confirmar el contrato documental de GitLab.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#hallazgos-de-mv-1). Casos MV-G3. Depende de MV-0. QA parciales históricos por límite de Antigravity headless: `docs/verification/tasks/MV-1-qa-r2.md` y `docs/verification/tasks/MV-1-qa-r3.md`; se conserva el historial antes de la revisión con Codex. → `docs(plan): confirm the gitlab api contract for v0.10`
- [x] **MV-12: Interfaz: renderer Markdown seguro compartido.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-12-interfaz-renderer-markdown-seguro-compartido). Casos 42–47, 49, 50. Depende de MV-0 y MV-G1 (resuelto). → `refactor(ui): share a safe markdown renderer [MV-12]`
  *Hallazgo durante la ejecución:* `comandos.rapido` detectó que `ARCHIVES.md` no registraba v0.9 como publicada (`src/docs/trabajo.test.ts`); se corrigió en `dev` (`8d8efdb`) y llegó a esta rama con el merge de `dev`.
- [x] **MV-13: Núcleo e IPC: lado anterior de cambios locales.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-13-núcleo-e-ipc-lado-anterior-de-cambios-locales). Casos 39, 41, 57, 58. Depende de MV-0. Archivos: `crates/gitcanvas-core/src/worktree.rs`, `crates/gitcanvas-core/tests/worktree.rs`, `src-tauri/src/commands/diff.rs`, `src-tauri/src/repository_tests.rs`, `src/bindings.ts`, `src/lib/ipc/`. Pruebas: `cargo test --workspace`. Aceptación: (1) en cambios preparados, Anterior devuelve HEAD y Guardada el índice; en cambios no preparados, Anterior devuelve el índice y Guardada el disco; (2) un renombrado preparado lee HEAD desde `previous_path` y el índice desde `path`; (3) omitir `version` conserva Guardada por defecto, y el IPC acepta y propaga `version` y `previous_path` con bindings regenerados sin deriva; (4) una `expected_revision` obsoleta devuelve `WorktreeChanged`, y releer con la revisión vigente devuelve el contenido actual; (5) conflicto/multistage, intent-to-add, binario/UTF-8 inválido y TooLarge en el lado Anterior devuelven los estados tipados del contrato, sin texto ni lectura del lado incorrecto; (6) pruebas de crate e IPC cubren los casos anteriores, incluidos `previous_path` distinto de `path`. → `feat(core): read the previous side of local text changes [MV-13]`
  *Recuperación 2026-11-30 autorizada por David: QA standalone del commit existente; no se repite Constructor. La integración queda sujeta a QA PASS.*
- [x] **MV-14: Interfaz: vista previa en commit e historial.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-14-interfaz-vista-previa-en-commit-e-historial). Depende de MV-12. Archivos: `src/components/FileDiffView/`, `src/components/Markdown/`, `src/i18n/locales/`, `docs/verification/`, `scripts/benchmark-markdown-ssr.mjs`, `package.json`. Pruebas: `npm run benchmark:markdown:ssr`. Aceptación: (1) `README.MD` y `notas.Markdown` muestran la opción Vista previa; (2) `readme.mdx`, `md.txt` y los archivos Markdown binarios rechazan la vista previa; (3) para un commit modificado, las pruebas verifican que Anterior/Guardada y Código/Render cambian independientemente y muestran el contenido correcto; (4) para archivos añadidos o borrados, la interfaz muestra solo el lado existente; (5) en el historial de un archivo renombrado, Anterior lee `previous_path` del primer padre; (6) un archivo >2 MiB muestra el aviso y, al expandirlo a 5 MiB, permanece en Código con aviso y Render deshabilitado; (7) un fixture patológico de hasta 2 MiB cumple el presupuesto de parseo y render SSR de producción ≤500 ms, o se reduce y documenta el umbral manteniendo disponible Código; (8) las pruebas verifican que «Archivo completo» lee `commit.id` del commit objetivo. Casos 34–38, 48, 59. → `feat(ui): preview markdown in commits and file history [MV-14]`
  *Hallazgo durante la ejecución:* el render de 4.000 blockquotes anidados desbordaba la pila. `SafeMarkdown` ahora limita a 64 niveles (acotando prefijos de blockquote por línea antes de `micromark` y aplanando en AST el excedente a texto). Medición reproducible cerca de 2 MiB (MV-D33): fixture `${"> ".repeat(1_048_570)}nested text` de 2.097.151 bytes; parseo y render SSR en 9,75 ms en build de producción (`vite build --ssr` con `NODE_ENV=production`) y 14 ms en test (`Markdown.test.tsx`), ambos ≤ 500 ms; equipo de referencia: MacBook Pro (`MacBookPro18,3`), Apple M1 Pro de 8 núcleos, 16 GB RAM, macOS 26.3, Node v22.22.3.
  *Hallazgo durante la ejecución (revisión QA):* se restauró `commit.id` para «Archivo completo» en archivos modificados, se añadieron aserciones del contenido en modo `Código` y `Render` en ambos lados (`Anterior`/`Guardada`), se mantuvo visible el aviso `diff.previewLimit` tras expandir un archivo > 2 MiB (5 MiB en modo `Código` con `Render` deshabilitado) y se alineó el baseline citado en `docs/verification/v0.10/MV-14-qa-antigravity-r2.md` con `f95614a5876e28f88099c11bc819b5e62911aff2..e272696`.
- [~] **~~MV-15: Interfaz: vista previa en cambios locales y stash.~~** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-15-interfaz-vista-previa-en-cambios-locales-y-stash). Casos 39–41, 57, 58. Depende de MV-13, MV-14. Archivos: `src/components/FileDiffView/`, `src/components/StashView/StashFileView.tsx`, `src/components/StashView/StashView.test.tsx`, `src/i18n/locales/` y sus pruebas. Pruebas: `npm test && npm run lint`. Aceptación: (1) archivos `.md` y `.markdown` en cambios preparados/no preparados y stash ofrecen Vista previa sin distinguir mayúsculas, y Código/Render alternan sin perder el lado seleccionado; (2) para cambios preparados, Anterior muestra HEAD y Guardada el índice; para cambios no preparados, Anterior muestra el índice y Guardada el disco; los archivos añadidos/eliminados muestran solo el lado existente; (3) el stash muestra exactamente los contenidos anterior y guardado del `StashContentSide` seleccionado, sin leer el worktree vivo; (4) una revisión local obsoleta no muestra contenido como vigente: presenta el estado de cambio y solo muestra el contenido tras releer con la revisión nueva; (5) renombrados preparados usan `previous_path` para Anterior desde HEAD y `path` para Guardada desde el índice; (6) conflicto/multistage, intent-to-add, binario/UTF-8 inválido y TooLarge conservan estados tipados, sin vista Render ni contenido del lado incorrecto; las pruebas cubren casos 39–41, 57 y 58 sin regresiones en el render seguro compartido. → `feat(ui): preview markdown in local changes and stash [MV-15]`
  *Supersedida (2026-11-30), sin PASS:* QA r5 sobre 0b85b99 conserva C1–C5 PASS/C6 NO VERIFICADO y tip dea7124. Máximo seis e historial de autorizaciones intactos; no séptimo intento. El coordinador seleccionó escalar la recuperación agregada MV-20 conforme a la autorización previa; [decisión y secuencia](docs/plan/2026-11-30-v0.10-mv-19-contenido-tipado.md). Su rama/worktree quedan congelados para procedencia y se retiran solo tras PASS completo de MV-20 y respaldo verificable.
- [~] **~~MV-19: Omitir UTF-8 inválido y demostrar estados con Git e IPC reales.~~** Carril S. [Plan específico](docs/plan/2026-11-30-v0.10-mv-19-contenido-tipado.md). **Supersedida por MV-20:** la antigua dependencia MV-15 queda retirada; no iniciar esta tarea ni su rama/worktree. Se conserva su aceptación histórica íntegra bajo MV-20. Casos MV19-T1–T6, criterios propios C1–C6, decisiones MV19-D01–D05; seguimiento de MV-15/C6 y casos 39–41, 48, 57–58. Aceptación: (1) bytes UTF-8 inválidos se omiten como Binary sin texto ni reemplazos U+FFFD sintetizados, conservando límites; (2) HEAD/índice/disco y ambos lados de stash reales propagan la omisión sin leer el origen equivocado; (3) índice persistido con etapas 1/2/3 verificadas produce Conflict sin contenido; (4) dispatcher IPC real serializa estados/omisiones y text null; (5) FileDiffView y StashView nativos no muestran Render ni contenido del lado omitido, con recorrido sin mocks; (6) intent-to-add, NUL y TooLarge conservan estados, límites y expansión existentes, con suites y QA por caso. Archivos nombrados individualmente, fixture WDIO `mv19`, comandos y orden interno en el plan. Pruebas: `cargo test --workspace`, Clippy estricto, fmt, tipos/lint/formato/tests frontend, build y WDIO nativo `e2e/markdown-omissions.spec.ts`, bindings sin deriva y `python3 .dcl/dcl.py doc-check`. Contrato histórico completo exigido al QA de MV-20; no declara PASS ni integra la candidata PARTIAL MV-15. → `fix(core): omit invalid utf-8 file content [MV-19]`
  *Razón de sustitución:* no basta invertir la dependencia: los fixtures/corrección necesitan la UI candidata de MV-15 para T5/T6. MV-20 reúne ambos contratos desde dev sin ramas apiladas ni aceptación reducida; MV-19 no tiene rama/implementación hoy.
- [~] **MV-20-1: Lector común, etapas del índice y renombrado en core.** Cierre con límite: QA bloqueado por defecto de dcl-os (corregido en 5a920b4). Sustituida por MV-20-1b.
- [x] **MV-20-1b: Lector común, etapas de índice y renombrado preparado desde dev.** Entrega: MV-20-1b. [Plan](docs/plan/2026-11-30-v0.10-mv-19-contenido-tipado.md). Sustituye a MV-20-1 (cierre con límite). Depende de: MV-12, MV-13, MV-14. Archivos: `crates/gitcanvas-core/src/blob.rs`, `crates/gitcanvas-core/tests/blob.rs`, `crates/gitcanvas-core/tests/worktree.rs`, `crates/gitcanvas-core/tests/stash_inspection.rs`. Aceptación: (1) MV19-T1 / C1: UTF-8 inválido es Binary sin texto ni U+FFFD; expand dentro del presupuesto. Prueba nueva: `invalid_utf8_is_binary_without_replacement_text_even_when_expanded`. Pruebas: `cargo test -p gitcanvas-core --test blob`; (2) MV19-T2 / C2: origen inválido por lado devuelve status binary y text null. Prueba nueva: `invalid_utf8_on_each_stash_side_is_binary_without_text`. Pruebas: `cargo test -p gitcanvas-core --test stash_inspection`; (3) MV19-T3 / C3: índice con etapas 1/2/3 y lecturas locales en conflicto sin texto. Prueba nueva: `rejects_unresolved_index_conflicts`. Pruebas: `cargo test -p gitcanvas-core --test worktree`; (4) MV20-T5 / C4: renombrado preparado toma previous_path desde HEAD y la ruta del índice para Guardada. Prueba nueva: `prepared_rename_takes_previous_path_from_head_and_saved_path_from_the_index`. Pruebas: `cargo test -p gitcanvas-core --test stash_inspection`. → `fix(preview): read invalid utf-8 as typed omissions and rename origins [MV-20-1b]`
- [x] **MV-20-2: IPC real, WDIO nativo y regresión del núcleo.** Entrega: MV-20-2. [Plan](docs/plan/2026-11-30-v0.10-mv-19-contenido-tipado.md). Depende de: MV-20-1b. Archivos: `src-tauri/src/repository_tests.rs`, `wdio.conf.ts`, `scripts/run-e2e.sh`, `e2e/markdown-omissions.spec.ts`. Aceptación: (1) MV19-T4 / C4: invoke real tras open_repository repite T2 y T3 sobre JSON serializado. Prueba nueva: `invoke_repite_t2_t3_serializado`; Pruebas: `cargo test --workspace`; (2) MV19-T5 / C5: WDIO nativo con fixture `mv19`: aviso tipado sin región ni contenido del lado omitido. Prueba nueva: `markdown_omissions_aviso_tipado`; Pruebas: `GITCANVAS_E2E_FIXTURE_KIND=mv19 npx wdio run ./wdio.conf.ts --spec e2e/markdown-omissions.spec.ts`; (3) MV19-T6 / C6 (IPC): intent-to-add, NUL y TooLarge reales; sobre 32 MiB expand devuelve ResourceLimitExceeded. Prueba nueva: `expand_sobre_32_mib_devuelve_resource_limit`; Pruebas: `cargo test --workspace` → `fix(preview): verify typed omissions through real IPC and native WDIO [MV-20-2]`
- [x] **MV-20-3: Vista previa en diff local: textos y lado seleccionado.** Entrega: MV-20-3. [Plan](docs/plan/2026-11-30-v0.10-mv-19-contenido-tipado.md). Depende de: MV-20-1b. Archivos: `src/components/FileDiffView/FileDiffView.tsx`, `src/components/FileDiffView/FileDiffView.test.tsx`, `src/i18n/locales/en/files.json`, `src/i18n/locales/es/files.json`. Aceptación: (1) MV20-T1 / C1: .md y .markdown ofrecen Vista previa en preparados y no preparados; Código y Render independientes. Prueba nueva: `vista_previa_md_y_markdown_en_diff_local`; Pruebas: `npm test`; (2) MV20-T2 / C2: preparado Anterior=HEAD y Guardada=índice; no preparado Anterior=índice y Guardada=disco. Prueba nueva: `lados_de_diff_preparado_y_no_preparado`; Pruebas: `npm test` → `fix(preview): offer markdown preview in local diff views [MV-20-3]`
- [~] **MV-20-4: Vista previa en stash: lado guardado y revisión vigente.** Entrega: MV-20-4. [Plan](docs/plan/2026-11-30-v0.10-mv-19-contenido-tipado.md). Depende de: MV-20-3. Archivos: `src/components/StashView/StashFileView.tsx`, `src/components/StashView/StashView.test.tsx`, `src/i18n/locales/en/stash.json`, `src/i18n/locales/es/stash.json`, `src/components/FileDiffView/FileDiffView.tsx`, `src/components/FileDiffView/FileDiffView.test.tsx` (C4: el manejo de WorktreeChanged y la relectura viven en la vista de diff local). Aceptación: (1) MV20-T3 / C3: stash anterior/guardado corresponde al lado seleccionado sin leer el worktree vivo. Prueba nueva: `stash_lado_seleccionado_sin_worktree_vivo`; Pruebas: `npm test`; (2) MV20-T4 / C4: WorktreeChanged no muestra contenido vigente hasta nueva revisión y relectura. Prueba nueva: `worktree_changed_oculta_contenido_hasta_relectura`; Pruebas: `npm test` → `fix(preview): show stash sides and reread on worktree change [MV-20-4]`
- [x] **MV-20-4b: Evidencia de que el stash no lee el worktree vivo.** Entrega: MV-20-4b. [Plan](docs/plan/2026-11-30-v0.10-mv-19-contenido-tipado.md). Carril S: recupera código ya escrito y añade una prueba. Continúa la aceptación pendiente de MV-20-4 (cierre con límite) sin reabrir su rama. Depende de: MV-20-3. Archivos: `src/components/StashView/StashView.test.tsx`, `src/components/FileDiffView/FileDiffView.tsx`, `src/components/FileDiffView/FileDiffView.test.tsx`. Recuperación (primer paso): en una rama `tarea/MV-20-4b` nueva, nacida del `dev` vigente que ya contenga esta entrada, ejecutar `git fetch "<raíz del checkout principal>/.git/dcl-archives/MV-20-4/20261201T093314.904438Z/rama.bundle" refs/heads/tarea/MV-20-4` y `git cherry-pick --no-commit 72eb59648defc36800875cd845b14bea31b14c6d`. Restaura solo ese commit como base de trabajo (los tres archivos listados); no se importa el tip `6516da3` (informe QA r3), no se integra la rama archivada en `dev` y el archivo y el cierre de MV-20-4 se conservan intactos. Si hay conflictos, o la prueba negativa falla porque el producto sí lee el worktree, detener y reportar sin ampliar archivos. Aceptación: (1) MV20-T3 / C3: en el flujo de stash, Anterior y Guardada piden y muestran el lado seleccionado sin invocar `getWorktreeSnapshot` ni `getWorktreeFileDiff`. La prueba intercepta ambas funciones en el mock de `../../lib/ipc` y, tras abrir el archivo y mostrar los dos lados, afirma por separado `not.toHaveBeenCalled()` para cada una; debe fallar si se llama cualquiera. Comprobar su sensibilidad con una llamada temporal a cada función, una cada vez, en el flujo de stash: registrar las dos salidas fallidas en la evidencia de construcción y retirar las llamadas antes del commit. Prueba nueva: `stash_lado_seleccionado_sin_worktree_vivo`. Pruebas: `npm test`; (2) MV20-T4 / C4: WorktreeChanged oculta el contenido hasta una nueva revisión y relectura; conservar sin debilitar la regresión recuperada. Prueba nueva: `worktree_changed_oculta_contenido_hasta_relectura`. Pruebas: `npm test`. Comprobación documental: `python3 .dcl/dcl.py doc-check` → `fix(preview): show stash sides and reread on worktree change [MV-20-4b]`
- [~] **MV-20-5: Regresión completa y E2E de preview.** Entrega: MV-20-5. [Plan](docs/plan/2026-11-30-v0.10-mv-19-contenido-tipado.md). Sustituida por MV-20-6, MV-20-7 y MV-20-5b. Aceptación original, trasladada íntegra: MV20-T6 / C6 con MV19-T1 a T6, regresión del render seguro y suites completas.
- [~] **MV-20-6: Avisos de omisión tipada en el diff local.** Entrega: MV-20-6. [Plan](docs/plan/2026-12-01-v0.10-mv-20-recuperacion-preview.md). Sustituida por MV-20-6b. Carril S. Casos R-01–R-03. Precondición satisfecha: cierre con límite y archivo verificados para MV-20-5. Depende de: MV-20-4b. Archivos: `src/components/FileDiffView/FileDiffView.tsx`, `src/components/FileDiffView/FileDiffView.test.tsx`, `src/components/FileDiffView/WholeFilePreview.tsx`, `src/i18n/locales/en/files.json`, `src/i18n/locales/es/files.json`, `docs/verification/v0.10/MV-20-6-qa.md`. Aceptación: (1) `Binary`, `Conflict`, `IntentToAdd` y `NoPrevious` muestran aviso propio en Render, Código y Archivo completo, con Render deshabilitado y sin región ni líneas. Prueba nueva: `omision_tipada_en_render_y_codigo_por_estado`. Pruebas: `npm test -- src/components/FileDiffView/FileDiffView.test.tsx`; (2) cambiar entre lado válido y omitido y entre archivos no deja texto residual y el lado válido vuelve a Render. Prueba nueva: `cambiar_de_lado_valido_a_omitido_no_deja_texto_residual`. Pruebas: `npm test -- src/components/FileDiffView/FileDiffView.test.tsx`; (3) `TooLarge` conserva aviso y expansión; más de 2 MiB queda en Código con Render deshabilitado, sin regresiones en commit e historial. Prueba nueva: `too_large_conserva_expansion_y_bloquea_render`. Pruebas: `npm test -- src/components/FileDiffView/FileDiffView.test.tsx`, `npm test && npm run lint`, `npm run typecheck`, `npm run format:check`, `python3 .dcl/dcl.py doc-check` → `fix(preview): show typed omission notices in local diff [MV-20-6]`
- [~] **MV-20-6b: Completar la evidencia de avisos de omisión en diff local.** Entrega: MV-20-6b. [Plan](docs/plan/2026-12-01-v0.10-mv-20-recuperacion-preview.md#mv-20-6b-recuperación-de-mv-20-6). Carril S. Casos R-01–R-03, R-12 y R-13. Continúa la aceptación pendiente de MV-20-6 sin reabrirla. **Detenida hasta integrar DCL-CODEX-GIT de DCL OS; mantener intacto el worktree y no reanudar ni archivar antes de ello**, según dictamen del Director `23bf49f77d46f653`. Precondición satisfecha: MV-20-6 cerrada con límite y archivada en `.git/dcl-archives/MV-20-6/20261201T163659.927504Z`. Depende de: MV-20-4b. Archivos: `src/components/FileDiffView/FileDiffView.tsx`, `src/components/FileDiffView/FileDiffView.test.tsx`, `src/components/FileDiffView/WholeFilePreview.tsx`, `src/i18n/locales/en/files.json`, `src/i18n/locales/es/files.json`, `docs/verification/v0.10/MV-20-6b-qa.md`. Recuperación (primer paso): solo si `git diff --exit-code 79eb8a26e3b60a8ff208e5773c854a733155cb08 HEAD -- src/components/FileDiffView/FileDiffView.tsx src/components/FileDiffView/FileDiffView.test.tsx src/components/FileDiffView/WholeFilePreview.tsx src/i18n/locales/en/files.json src/i18n/locales/es/files.json` termina 0, importar esos cinco archivos desde `a6592ab85c353ebb6c9ab271365f4f57a5a71569` del archivo de tarea preservado, según el contrato del plan; otro código detiene la tarea. QA independiente (proveedor distinto del Constructor) de los tres criterios sobre el SHA nuevo, sin heredar PASS; máximo dos ciclos. Aceptación: (1) `Binary`, `Conflict`, `IntentToAdd` y `NoPrevious` muestran aviso propio en Render, Código y Archivo completo, con Render deshabilitado y sin región ni líneas. Prueba nueva: `omision_tipada_en_render_y_codigo_por_estado`. Pruebas: `npm test -- src/components/FileDiffView/FileDiffView.test.tsx`; (2) cambiar entre lado válido y omitido y entre archivos no deja texto residual y el lado válido vuelve a Render; incluye lado válido → `other.md` con mock por ruta que devuelve contenido diferente: «contenido guardado» visible antes del cambio y, tras renderizar `other.md`, «contenido de otro» visible y «contenido guardado» ausente. Prueba nueva: `cambiar_de_lado_valido_a_omitido_no_deja_texto_residual`. Pruebas: `npm test -- src/components/FileDiffView/FileDiffView.test.tsx`; (3) `TooLarge` conserva aviso y expansión; más de 2 MiB queda en Código con Render deshabilitado, sin regresiones en commit e historial. Prueba nueva: `too_large_conserva_expansion_y_bloquea_render`. Pruebas: `npm test -- src/components/FileDiffView/FileDiffView.test.tsx`, `npm run lint`, `npm run typecheck`, `npm run format:check`, `npm test && cargo test --workspace`, `python3 .dcl/dcl.py doc-check`, `git diff --check`, `git diff --exit-code a6592ab85c353ebb6c9ab271365f4f57a5a71569 -- src/components/FileDiffView/FileDiffView.tsx src/components/FileDiffView/WholeFilePreview.tsx src/i18n/locales/en/files.json src/i18n/locales/es/files.json` (debe terminar en 0 y registrarse en QA) → `fix(preview): show typed omission notices in local diff [MV-20-6b]`
- [x] **MV-20-6c: Avisos de omisión tipada en el diff local (sustituye a MV-20-6b).** Entrega: MV-20-6c. [Plan](docs/plan/2026-12-01-v0.10-mv-20-recuperacion-preview.md). Carril S. Casos R-01–R-03. Decisión del Director (2026-12-01): MV-20-6b queda cerrada con límite sin QA; su alcance pasa a esta tarea, que parte de `dev` con los cinco archivos de `a6592ab` importados como primer commit de la rama. Depende de: MV-20-4b. Archivos: `src/components/FileDiffView/FileDiffView.tsx`, `src/components/FileDiffView/FileDiffView.test.tsx`, `src/components/FileDiffView/WholeFilePreview.tsx`, `src/i18n/locales/en/files.json`, `src/i18n/locales/es/files.json`, `docs/verification/v0.10/MV-20-6c-qa.md`. Aceptación: (1) `Binary`, `Conflict`, `IntentToAdd` y `NoPrevious` muestran aviso propio en Render, Código y Archivo completo, con Render deshabilitado y sin región ni líneas. Prueba nueva: `omision_tipada_en_render_y_codigo_por_estado`. Pruebas: `npm test -- src/components/FileDiffView/FileDiffView.test.tsx`; (2) cambiar entre lado válido y omitido, y entre archivos, no deja texto residual y el lado válido vuelve a Render. Prueba nueva: `cambiar_de_lado_valido_a_omitido_no_deja_texto_residual`. Pruebas: `npm test -- src/components/FileDiffView/FileDiffView.test.tsx`; (3) `TooLarge` conserva aviso y expansión, y más de 2 MiB queda en Código con Render deshabilitado, sin regresiones en commit e historial. Prueba nueva: `too_large_conserva_expansion_y_bloquea_render`. Pruebas: `npm test -- src/components/FileDiffView/FileDiffView.test.tsx`, `npm test && npm run lint`, `npm run typecheck`, `npm run format:check`, `npm test && cargo test --workspace`, `python3 .dcl/dcl.py doc-check`, `git diff --check` → `fix(preview): show typed omission notices in local diff [MV-20-6c]`
- [~] **MV-20-7: Vista previa Markdown en stash.** Entrega: MV-20-7. [Plan](docs/plan/2026-12-01-v0.10-mv-20-recuperacion-preview.md). Carril S. Casos R-04–R-06. Depende de: MV-20-6c. Archivos: `src/components/StashView/StashFileView.tsx`, `src/components/StashView/StashView.test.tsx`, `src/i18n/locales/en/stash.json`, `src/i18n/locales/es/stash.json`, `docs/verification/v0.10/MV-20-7-qa.md`. Importación selectiva desde `dea7124` (serie iniciada en `8583919`) según el contrato técnico, sin reemplazar las pruebas de `dev`. Aceptación: (1) MV20-T1: `.md` y `.markdown` sin distinguir mayúsculas ofrecen Render/Código en Versión anterior y guardada, sin perder el lado y con el contenido y la petición exactos. Prueba nueva: `vista_previa_markdown_en_stash_por_lado`. Pruebas: `npm test -- src/components/StashView/StashView.test.tsx`; (2) MV19-D04: omisiones y lados no disponibles muestran aviso correcto, sin región, Render ni texto residual, y `TooLarge` conserva expansión. Prueba nueva: `stash_omitido_muestra_aviso_sin_render`. Pruebas: `npm test -- src/components/StashView/StashView.test.tsx`; (3) MV20-T3: el recorrido Markdown de ambos lados no llama a `getWorktreeSnapshot` ni `getWorktreeFileDiff`, con las dos aserciones separadas y sensibilidad registrada una llamada cada vez. Regresión: `stash_lado_seleccionado_sin_worktree_vivo`. Pruebas: `npm test -- src/components/StashView/StashView.test.tsx`. Comandos de cierre: `npm test && npm run lint`, `npm run typecheck`, `npm run format:check`, `python3 .dcl/dcl.py doc-check` → `feat(preview): preview markdown in stash views [MV-20-7]`
- [~] **MV-20-7b: Corrección de la aserción de omisión en stash (sucesora de MV-20-7).** Entrega: MV-20-7b. [Plan](docs/plan/2026-12-01-v0.10-mv-20-recuperacion-preview.md). Carril S. Casos R-04–R-06. Decisión del Director (2026-12-01): MV-20-7 cerrada con límite tras QA PARTIAL no bloqueante en C2; esta tarea parte de `64caa3d` (archivado) y añade solo la aserción que falta. Depende de: MV-20-6c. Archivos: `src/components/StashView/StashView.test.tsx`, `docs/verification/v0.10/MV-20-7b-qa.md`. Aceptación: (1) MV20-T1: `.md` y `.markdown` sin distinguir mayúsculas ofrecen Render/Código en Versión anterior y guardada. Regresión: `vista_previa_markdown_en_stash_por_lado`. Pruebas: `npm test -- src/components/StashView/StashView.test.tsx`; (2) MV19-D04: en estado omitido no hay `role="region"` ni texto residual, y la prueba falla si se restaura la región o el texto residual. Prueba nueva: `stash_omitido_sin_region_ni_texto_residual`. Pruebas: `npm test -- src/components/StashView/StashView.test.tsx`; (3) MV20-T3: el recorrido Markdown de ambos lados no llama a `getWorktreeSnapshot` ni `getWorktreeFileDiff`. Regresión: `stash_lado_seleccionado_sin_worktree_vivo`. Pruebas: `npm test -- src/components/StashView/StashView.test.tsx`, `npm test && npm run lint`, `npm run typecheck`, `npm run format:check`, `python3 .dcl/dcl.py doc-check` → `test(preview): assert omitted stash sides have no region or residual text [MV-20-7b]`
- [x] **MV-20-7c: Vista previa Markdown en stash, cierre de C2 (sucesora de MV-20-7b).** Entrega: MV-20-7c. [Plan](docs/plan/2026-12-01-v0.10-mv-20-recuperacion-preview.md). Carril S. Casos R-04–R-06. Decisión del Director (2026-12-01): MV-20-7b cerrada con límite sin veredicto; esta tarea parte de `ca3be8d` (archivado), retira `docs/verification/v0.10/MV-20-7b-qa.md` de la rama y valida C1–C3 con la prueba ya reforzada. La evidencia del Constructor va a `docs/verification/v0.10/MV-20-7c-construccion.md`; `MV-20-7c-qa.md` queda reservado al QA. Depende de: MV-20-6c. Archivos: `src/components/StashView/StashView.test.tsx`, `src/components/StashView/StashFileView.tsx`, `src/i18n/locales/en/stash.json`, `src/i18n/locales/es/stash.json`, `docs/verification/v0.10/MV-20-7c-construccion.md`. Aceptación: (1) MV20-T1: `.md` y `.markdown` sin distinguir mayúsculas ofrecen Render/Código en Versión anterior y guardada, sin perder el lado y con el contenido y la petición exactos. Regresión: `vista_previa_markdown_en_stash_por_lado`. Pruebas: `npm test -- src/components/StashView/StashView.test.tsx`; (2) MV19-D04: en estado omitido no hay `role="region"` interno ni texto residual, y `TooLarge` conserva expansión. Regresión: `stash_omitido_muestra_aviso_sin_render`. Pruebas: `npm test -- src/components/StashView/StashView.test.tsx`; (3) MV20-T3: el recorrido Markdown de ambos lados no llama a `getWorktreeSnapshot` ni `getWorktreeFileDiff`. Regresión: `stash_lado_seleccionado_sin_worktree_vivo`. Pruebas: `npm test -- src/components/StashView/StashView.test.tsx`, `npm test && npm run lint`, `npm run typecheck`, `npm run format:check`, `python3 .dcl/dcl.py doc-check` → `test(preview): assert omitted stash sides have no region or residual text [MV-20-7c]`
- [~] **MV-20-5b: Regresión nativa integral y documentación final de preview.** Entrega: MV-20-5b. [Plan](docs/plan/2026-12-01-v0.10-mv-20-recuperacion-preview.md). Carril S. Casos R-07–R-11. Depende de: MV-20-7c. Archivos: `e2e/markdown-omissions.spec.ts`, `wdio.conf.ts`, `crates/gitcanvas-core/tests/blob.rs`, `crates/gitcanvas-core/tests/worktree.rs`, `crates/gitcanvas-core/tests/stash_inspection.rs`, `src-tauri/src/repository_tests.rs`, `CONTEXT.md`, `CHANGELOG.md`, `docs/verification/v0.10/MV-20-5b-qa.md`. Aceptación: (1) MV19-T1 a T4 íntegros, con las brechas del plan cubiertas por pruebas o por citas a pruebas existentes. Prueba nueva: `invoke_repite_t2_t3_serializado`. Pruebas: `cargo test --workspace`; (2) MV19-T5: WDIO nativo sin mocks recorre locales, conflicto y stash anterior y guardado, con cambios de lado y de archivo. Prueba nueva: `markdown_omissions_regresion_completa`, conservando `markdown_omissions_aviso_tipado`. Pruebas: `GITCANVAS_E2E_FIXTURE_KIND=mv19 npx wdio run ./wdio.conf.ts --spec e2e/markdown-omissions.spec.ts`; (3) MV19-T6: intent-to-add, NUL, TooLarge y límite de 32 MiB reales, con aviso y expansión. Regresión: `expand_sobre_32_mib_devuelve_resource_limit`. Pruebas: `cargo test --workspace`; (4) MV20-T1 a T6 íntegros y regresión del render seguro sobre el mismo SHA de la integración de la tarea. Regresión: `worktree_changed_oculta_contenido_hasta_relectura`. Pruebas: `npm test && npm run lint`; (5) `CONTEXT.md` y `CHANGELOG.md` describen solo lo comprobado y pasa la lista completa de comandos del plan. Prueba nueva: `preview_docs_solo_describe_lo_comprobado`. Pruebas: `npm test && npm run lint`, `cargo test --workspace`, `python3 .dcl/dcl.py doc-check` → `test(preview): cover full markdown omissions regression [MV-20-5b]`
- [x] **MV-20-5c: Regresión nativa integral y documentación final de preview.** Sucesora desde `1a0d53f`; [plan](docs/plan/2026-12-01-v0.10-mv-20-recuperacion-preview.md). Conserva íntegros los criterios MV19-T1–T6 y MV20-T1–T6. QA PASS: [verificación](docs/verification/v0.10/MV-20-5c-qa.md); evidencia de construcción: [informe](docs/verification/v0.10/MV-20-5c-construccion.md). Commit: `605a89f`.
- [x] **MV-2: Núcleo: host y fuente GitLab.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-2-núcleo-host-y-fuente-gitlab). Casos 1–5. Depende de MV-1. Archivos: `crates/gitcanvas-core/src/provider/`, `crates/gitcanvas-core/src/gitlab/`, `crates/gitcanvas-core/src/releases/source.rs`, `crates/gitcanvas-core/src/releases/cache.rs`, `crates/gitcanvas-core/src/releases/list.rs`, `crates/gitcanvas-core/src/releases/assets.rs`, `crates/gitcanvas-core/tests/`, `src/bindings.ts` (generado). Pruebas: `cargo test --workspace && npm run typecheck`. Aceptación: (1) `https://gitlab.com/Grupo/Sub/Proyecto.git` se reconoce como fuente GitLab y preserva exactamente el case en los tres segmentos; (2) si la rama tiene upstream GitLab y `origin` es GitHub, se selecciona el upstream; (3) userinfo, puertos, subdominios, SSH y hosts self-managed se rechazan como `unsupported_source`; (4) rutas de 1 o más de 20 segmentos, segmentos vacíos, `.`/`..`, segmentos que empiezan con `-`, sufijos `.git`/`.atom` y rutas de más de 255 bytes se rechazan; (5) una regla `url.*.insteadOf` efectiva que reescribe el remoto a GitLab.com se respeta y produce la fuente GitLab válida; (6) los matches de proveedor existentes en caché/lista/adjuntos son exhaustivos y mantienen igual el comportamiento GitHub; las pruebas existentes de GitHub permanecen verdes; (7) `src/bindings.ts` queda regenerado sin deriva y TypeScript compila. QA PASS independiente, reevaluación 2026-12-03: [verificación](docs/verification/v0.10/MV-2-qa.md). → `feat(core): detect gitlab.com release sources [MV-2]`
  *Hallazgo durante la ejecución:* al probar el workspace, `tauri-specta` regeneró `src/bindings.ts` para la variante GitLab de `ReleaseSource`. El binding generado se incluyó en `c39b8fe`; no se editó manualmente. Se añadió al alcance de verificación para evitar deriva en CI.
- [x] **MV-18: Núcleo: corregir Clippy del path GitLab.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-18-núcleo-corregir-clippy-del-path-gitlab). Carril S. Depende de MV-2 integrada; integrar con QA aprobado antes de repetir QA de MV-3, que requiere Clippy global. Casos MV18-1–MV18-4; decisiones MV-D12 y MV-D35. Archivos: `crates/gitcanvas-core/src/gitlab/path.rs` (parser y pruebas locales), `TASKS.md` (cierre), `docs/verification/v0.10/MV-18-qa.md` (evidencia QA). Pruebas: `cargo test --workspace`, `cargo clippy --all-targets --all-features -- -D warnings`, `cargo fmt --all --check`, `python3 .dcl/dcl.py doc-check`. Aceptación: (1) `parse` declara `#[must_use]` y la comprobación de `.atom` sigue sensible a mayúsculas, sin los dos lints; (2) las pruebas preservan case, quitan un único `.git` exacto, rechazan `.atom` efectivo y aceptan intactos `.ATOM`/`.GIT`; (3) las pruebas conservan 2–20 segmentos, 255 bytes antes de quitar `.git` y todos los rechazos existentes de segmentos/caracteres inválidos; (4) `cargo test --workspace`, Clippy estricto (`cargo clippy --all-targets --all-features -- -D warnings`), `cargo fmt --all --check` y `python3 .dcl/dcl.py doc-check` pasan con código 0 y resultados registrados, sin debilitar ni suprimir lints/warnings, antes de volver a QA de MV-3. → `refactor(core): satisfy strict clippy for gitlab paths [MV-18]`
  *Hallazgo de origen:* QA de MV-3 en `tarea/MV-3:docs/verification/v0.10/MV-3-qa.md`, baseline `bd72ca7..248c456`: Clippy devuelve 101 por `must_use_candidate` y `case_sensitive_file_extension_comparisons` heredados de MV-2, fuera del diff MV-3. No cambia el contrato GitLab path ni la aceptación de MV-2/MV-3. *Cierre:* perfil completo y comprobaciones de MV-18 aprobados en `docs/verification/v0.10/MV-18-qa-r9.md`; r7 conserva el fallo de la ejecución QA aislada y se confirmó workspace con perfil completo limpio.
- [~] **~~MV-3: Núcleo: credenciales por proveedor y callback por alcance.~~** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-3-núcleo-credenciales-por-proveedor-y-callback-por-alcance). Casos 6–12; decisiones MV-D14 y MV-D15, [ADR 0016](docs/adr/0016-provider-capabilities-credentials-and-caches.md). Depende de MV-2 y MV-18 integradas y MV-G2 (resuelto). Archivos: `crates/gitcanvas-core/src/github/credentials.rs` (reexport compatible), `crates/gitcanvas-core/src/provider/credentials.rs`, `crates/gitcanvas-core/src/fetch.rs`, `crates/gitcanvas-core/src/actions.rs`, `crates/gitcanvas-core/src/github/clone.rs` y sus pruebas; `crates/gitcanvas-core/src/provider/mod.rs`, `src-tauri/src/commands/github.rs`, `src-tauri/src/lib.rs`, `src-tauri/src/repository_tests.rs` y `docs/verification/v0.10/MV-3-qa-r3.md`. Pruebas: `cargo test --workspace`, `cargo fmt --all --check`, `cargo clippy --all-targets --all-features -- -D warnings`, `npm run typecheck` y `python3 .dcl/dcl.py doc-check`. Aceptación: (1) guardar y leer tokens distintos mantiene dos entradas independientes: GitHub conserva `dev.gitcanvas.github` / `personal-access-token` y GitLab usa `dev.gitcanvas.gitlab` / `personal-access-token`; olvidar GitLab deja intacto GitHub y deja GitLab sin credencial (casos 6–7, MV-D14); (2) ningún token se devuelve, ni enmascarado, en respuestas IPC; la lectura del secreto queda interna al núcleo y no se incorpora a DTO serializable ni a URL (caso 9, MV-D14); (3) la selección de credencial REST solo permite GitHub para `https://api.github.com` y GitLab para `https://gitlab.com/api/v4`; disponer únicamente de GitHub deja una petición GitLab sin autenticación, sin reutilizar el token de otro proveedor (caso 8, MV-D14); esta tarea prueba la selección de credencial sin adelantar el cliente REST de MV-4; (4) el callback recibe el alcance de operación y ofrece el PAT GitLab únicamente en `fetch_tag` explícito a `https://gitlab.com`, con usuario no vacío y PAT como contraseña; cada tipo de credencial se ofrece como máximo una vez y una nueva solicitud tras agotarlos termina con error de autenticación (caso 10, MV-D15); (5) `pull`, `push` y clonado conservan el comportamiento v0.9: nunca ofrecen PAT GitLab, ofrecen PAT GitHub solo a `https://github.com` y mantienen el fallback SSH existente; en todos los alcances GitHub nunca recibe el token GitLab (casos 11–12, MV-D14/MV-D15); (6) pruebas con credenciales sintéticas y almacenamiento aislado cubren coexistencia/borrado independiente, ausencia de secreto en respuestas IPC existentes, selección REST por host y callback por proveedor/alcance, rechazo de HTTP, userinfo, puerto, subdominio y host ajeno, y agotamiento de intentos; las pruebas GitHub existentes siguen pasando, sin acceder a cuentas ni tokens reales. → `feat(core): isolate provider credentials by host [MV-3]`
  *Hallazgo QA r2 y corrección planificada (2026-11-30, carril S):* `git show tarea/MV-3:docs/verification/v0.10/MV-3-qa-r2.md` (`4b49729..ddbc725`): C1 PASS, C2–C6 NO VERIFICADO; MV-3 sigue abierta y MV-4 detenida. El complemento de la sección MV-3 del plan concreta MV3-D01–D04 y casos MV3-T1–T8, ligados a C1–C6/casos 6–12: dispatcher IPC real con servicio aislado, request REST construida sin envío e inspección de argumentos de la factoría de Cred. Incluir esos tres caminos compartidos con producción, conservar respuestas/contrato IPC y restricciones MV-D14/D15; sin cliente MV-4. Una corrección de MV-3 y nuevo QA r3 antes de integrar; no se inventan gates para sustituir evidencia faltante.
  *Sustitución operativa (2026-11-30):* MV-3 agotó el máximo cinco y quedó PARTIAL en QA r5 (`13dbfcd..86b7f29`): C1–C5 PASS, C6 NO VERIFICADO por aceptar `otra::CredentialService`. El Director escala a MV-21 con aceptación íntegra. Esta nota y el plan MV-21 prevalecen sobre la ruta histórica r2/r3: no continuar MV-3 ni marcarla PASS; preservar `tarea/MV-3` y worktree sin integrar hasta PASS MV-21 y respaldo verificable. Sin modificar su contador/consumo.
- [~] **~~MV-21~~: Completar credenciales por proveedor y State privado exacto.** Entrega: MV-21. [Plan específico](docs/plan/2026-11-30-v0.10-mv-21-credenciales.md). Depende de: MV-2, MV-18. MV-G2 resuelto. Archivos: `crates/gitcanvas-core/src/actions.rs`, `crates/gitcanvas-core/src/fetch.rs`, `crates/gitcanvas-core/src/github/clone.rs`, `crates/gitcanvas-core/src/github/credentials.rs`, `crates/gitcanvas-core/src/provider/credentials.rs`, `crates/gitcanvas-core/src/provider/mod.rs`, `src-tauri/src/command_invariant_tests.rs`, `src-tauri/src/commands/github.rs`, `src-tauri/src/lib.rs`, `src-tauri/src/repository_tests.rs`. Aceptación:
  (1) GitHub y GitLab conservan almacenes separados y borrar GitLab preserva GitHub (MV3-T1/T8). Regresión: `provider_tokens_are_isolated_and_deleted_independently`. Pruebas: `cargo test --workspace`.
  (2) El dispatcher IPC real no devuelve secretos, tampoco en respuestas de error, y conserva el State privado exacto y los contratos públicos (MV3-T2/T8, MV21-T9). Regresión: `github_credential_commands_dispatch_to_isolated_service_without_serializing_tokens`. Pruebas: `cargo test --workspace`, `git diff --exit-code -- src/bindings.ts`.
  (3) Las requests REST se construyen sin envío y usan solo la credencial del origen y ruta API exactos. Un rechazo no lee almacenamiento (MV3-T3/T4/T8). Regresión: `prepared_rest_requests_use_only_the_matching_provider_secret`. Pruebas: `cargo test -p gitcanvas-core provider::credentials`.
  (4) GitLab ofrece PAT solo en FetchTag explícito al origen HTTPS permitido, con usuario no vacío e intentos acotados hasta Auth (MV3-T5/T7/T8). Regresión: `callback_factory_observes_effective_gitlab_credentials_and_exhaustion`. Pruebas: `cargo test -p gitcanvas-core provider::credentials`.
  (5) Pull, Push y Clone conservan el comportamiento GitHub y el fallback SSH; se impide el cruce de secretos o su lectura en orígenes rechazados (MV3-T6/T7/T8). Regresión: `git_callback_scope_never_crosses_provider_boundaries`. Pruebas: `cargo test --workspace`.
  (6) La matriz íntegra del plan pasa con datos aislados y rechazo del State falso de MV-3 r5 (MV3-T1–T8, MV21-T9). QA revisa cada caso y el respaldo de procedencia. Prueba nueva: `credential_service_state_rejects_noncanonical_types`. Pruebas: `npm test && cargo test --workspace`, `cargo fmt --all --check`, `cargo clippy --all-targets --all-features -- -D warnings`, `npm run typecheck`, `npm run lint`, `npm run format:check`, `git diff --exit-code -- src/bindings.ts`, `python3 .dcl/dcl.py doc-check`, `git diff --check`.
  → `feat(core): complete provider credential isolation [MV-21]`
  *Cierre histórico con límite; reemplazada por MV-21b, aprobada e integrada en dev. No reabrir el contador ni la candidata anterior.*
- [x] **MV-21b: Completar credenciales por proveedor y State privado exacto.** Entrega: MV-21b. [Plan específico](docs/plan/2026-11-30-v0.10-mv-21-credenciales.md). Depende de: MV-2, MV-18. MV-G2 resuelto. Archivos: `crates/gitcanvas-core/src/actions.rs`, `crates/gitcanvas-core/src/fetch.rs`, `crates/gitcanvas-core/src/github/clone.rs`, `crates/gitcanvas-core/src/github/credentials.rs`, `crates/gitcanvas-core/src/provider/credentials.rs`, `crates/gitcanvas-core/src/provider/mod.rs`, `src-tauri/src/command_invariant_tests.rs`, `src-tauri/src/commands/github.rs`, `src-tauri/src/lib.rs`, `src-tauri/src/repository_tests.rs`. Aceptación:
  QA PASS independiente en [MV-21b-qa.md](docs/verification/v0.10/MV-21b-qa.md), candidato `c4347fd0d2aa7187dfcfa0ade5786257eb34ef3f`, ya integrado en dev. Procedencia y preservación verificadas en [manifiesto](runs/2026-11-30-revision/MV-21-procedencia.md) y [paquete MV-3](runs/2026-11-30-revision/MV-3-preservation/manifest.json).
  *Sucesora de MV-21 (2026-12-02):* MV-21 quedó limitada por decisión `65316b2` y su código fue revertido (`c84b1c9` por `a7dd15a`, `65316b2` por `6fdbc39`). Se aprueba MV-21b con la misma aceptación y alcance, desde `dev` tras esos reverts. QA en Antigravity (`gemini-4-neon-medium`) con Constructor en Claude.
  (1) GitHub y GitLab conservan almacenes separados y borrar GitLab preserva GitHub (MV3-T1/T8). Regresión: `provider_tokens_are_isolated_and_deleted_independently`. Pruebas: `cargo test --workspace`.
  (2) El dispatcher IPC real no devuelve secretos, tampoco en respuestas de error, y conserva el State privado exacto y los contratos públicos (MV3-T2/T8, MV21-T9). Regresión: `github_credential_commands_dispatch_to_isolated_service_without_serializing_tokens`. Pruebas: `cargo test --workspace`, `git diff --exit-code -- src/bindings.ts`.
  (3) Las requests REST se construyen sin envío y usan solo la credencial del origen y ruta API exactos. Un rechazo no lee almacenamiento (MV3-T3/T4/T8). Regresión: `prepared_rest_requests_use_only_the_matching_provider_secret`. Pruebas: `cargo test -p gitcanvas-core provider::credentials`.
  (4) GitLab ofrece PAT solo en FetchTag explícito al origen HTTPS permitido, con usuario no vacío e intentos acotados hasta Auth (MV3-T5/T7/T8). Regresión: `callback_factory_observes_effective_gitlab_credentials_and_exhaustion`. Pruebas: `cargo test -p gitcanvas-core provider::credentials`.
  (5) Pull, Push y Clone conservan el comportamiento GitHub y el fallback SSH; se impide el cruce de secretos o su lectura en orígenes rechazados (MV3-T6/T7/T8). Regresión: `git_callback_scope_never_crosses_provider_boundaries`. Pruebas: `cargo test --workspace`.
  (6) La matriz íntegra del plan pasa con datos aislados y rechazo del State falso de MV-3 r5 (MV3-T1–T8, MV21-T9). QA revisa cada caso y el respaldo de procedencia. Prueba nueva: `credential_service_state_rejects_noncanonical_types`. Pruebas: `npm test && cargo test --workspace`, `cargo fmt --all --check`, `cargo clippy --all-targets --all-features -- -D warnings`, `npm run typecheck`, `npm run lint`, `npm run format:check`, `git diff --exit-code -- src/bindings.ts`, `python3 .dcl/dcl.py doc-check`, `git diff --check`.
  → `feat(core): complete provider credential isolation [MV-21b]`
- [x] **MV-4: Núcleo: cliente REST GitLab acotado.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-4-núcleo-cliente-rest-gitlab-acotado). Casos 8, 14–17. Depende de MV-21 PASS, integrada y limpia; respaldo y limpieza de restos preservados MV-3 acreditados. Nace desde dev actualizado, nunca de la rama predecesora. Archivos: `crates/gitcanvas-core/src/gitlab/mod.rs`, `crates/gitcanvas-core/src/gitlab/api.rs`, `crates/gitcanvas-core/tests/gitlab_api.rs`. Pruebas: `cargo test -p gitcanvas-core gitlab_api`, `cargo test --workspace`, `cargo fmt --all --check`, `cargo clippy --all-targets --all-features -- -D warnings`, `python3 .dcl/dcl.py doc-check`, `git diff --check`. QA PASS: [verificación](docs/verification/v0.10/MV-4-qa.md). → `feat(core): add a bounded gitlab rest client [MV-4]`
- [x] **MV-5: Núcleo: capacidades y contrato común de releases.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-5-núcleo-capacidades-y-contrato-común-de-releases). Casos 18–20, 25, 31. Depende de MV-4. QA PASS: [verificación](docs/verification/v0.10/MV-5-qa.md). → `refactor(core): describe release providers by capability [MV-5]`
- [x] **MV-6: Núcleo: releases y tags de GitLab.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-6-núcleo-releases-y-tags-de-gitlab). Casos 13, 18, 19, 24, 32, 52. Depende de MV-5. QA PASS: [verificación](docs/verification/v0.10/MV-6-qa.md). → `feat(core): list gitlab releases and tags [MV-6]`
- [x] **MV-7: Núcleo: caché de releases por proveedor.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-7-núcleo-caché-de-releases-por-proveedor). Casos 21–23, 53, 60. Depende de MV-6. QA PASS: [verificación](docs/verification/v0.10/MV-7-qa.md). → `feat(core): cache gitlab releases separately [MV-7]`
- [x] **MV-8: Núcleo: adjuntos y descargas GitLab.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-8-núcleo-adjuntos-y-descargas-gitlab). Casos 26–30, 52, 54–56. Depende de MV-6. QA PASS: [verificación](docs/verification/v0.10/MV-8-qa.md). → `feat(core): download gitlab release assets [MV-8]`
- [x] **MV-9: IPC y bindings de proveedor y cuentas.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-9-ipc-y-bindings-de-proveedor-y-cuentas). Casos 9, 16, 52. Depende de MV-7, MV-8. QA PASS: [verificación](docs/verification/v0.10/MV-9-qa.md). → `feat(ipc): expose provider accounts and capabilities [MV-9]`
- [x] **MV-10: Interfaz: cuentas por proveedor y acceso.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-10-interfaz-cuentas-por-proveedor-y-acceso). Casos 6, 7, 16, 33. Depende de MV-9. QA PASS: [verificación](docs/verification/v0.10/MV-10-qa.md). → `feat(ui): manage one github and one gitlab account [MV-10]`
- [x] **MV-11: Interfaz: releases GitLab por capacidades.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-11-interfaz-releases-gitlab-por-capacidades). Casos 20, 24, 25, 28, 31, 50. Depende de MV-10, MV-12. QA PASS: [verificación](docs/verification/v0.10/MV-11-qa.md). → `feat(ui): show gitlab releases by provider capability [MV-11]`
- [x] **MV-16: Accesibilidad, i18n y E2E.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-16-accesibilidad-i18n-y-e2e). Casos 33, 51 y recorridos. Depende de MV-11 y MV-20-5c (cierre final de MV-20) integradas con QA PASS y limpieza; incluye retirar los restos preservados MV-15 conforme al plan de recuperación. QA PASS: [verificación](docs/verification/v0.10/MV-16-qa.md). Integrada en dev. → `test(e2e): cover gitlab releases and markdown preview [MV-16]`
- [x] **MV-17: Verificación final y documentación.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-17-verificación-final-y-documentación). Casos 1–60 trazados en [verificación](docs/verification/v0.10.md). Depende de MV-16. Validador aprobada: etapa registrada 2026-12-03. El cierre de versión requiere resolver los límites documentados antes de release. → `docs(verification): record v0.10 verification [MV-17]`

### v0.10 (antes v0.11): Crear y conectar repositorios (CR-0–CR-10)

[Plan](docs/plan/2026-12-09-v0.11-implementacion.md) · [ADR 0019](docs/adr/0019-repository-creation-and-connection.md) ·
[Roadmap](ROADMAP.md#registro-de-cambios-de-alcance). Plan aprobado por David el 2026-12-09. Las tareas pasan por `./dcl avanzar <ID> --cwd`. CR-1, CR-3 y CR-6 son el piloto del runner de dcl-os. Las filas de CR-7 a CR-10 se dan de alta al integrar el núcleo.

- [x] **CR-0: Plan, ADR 0019, roadmap y cola.** [Plan](docs/plan/2026-12-09-v0.11-implementacion.md). Plan v0.11 aprobado, ADR 0019 aceptado, registro y fila del roadmap, esta sección. Sin código. Depende de nada. → `docs(plan): approve v0.11 implementation plan [CR-0]`

### v0.9 — Contribuyentes y releases (CR-0–CR-17; publicada como v0.9.0)

Plan: [v0.9](docs/plan/2026-11-16-v0.9-implementacion.md) y [complemento CR-17](docs/plan/2026-11-23-v0.9-sidebar-release-inspection.md).
Arquitectura: [ADR 0011](docs/adr/0011-author-identities-and-catalog.md), [0012](docs/adr/0012-releases-tag-fetch-and-downloads.md), [0013](docs/adr/0013-release-asset-discovery-and-resolution.md) y [0015](docs/adr/0015-release-inspection-view.md).
Evidencia: [verificación v0.9](docs/verification/v0.9.md), [QA CR-17](docs/verification/cr-17-qa.md), [QA final del candidato](docs/verification/v0.9-final-qa.md) y [seguimiento ARM64](docs/verification/v0.9-macos-arm64-followup.md). La PR #24 está abierta; aún no existe tag remoto v0.9.0 ni GitHub Release.

Gates que permanecen abiertos en [`TASKS.md`](TASKS.md): `A11Y-LECTOR` (aceptado por David como no verificado); diálogo/renombrado/sobrescritura en plataformas en `V09-VERIFY-CR15-DOWNLOAD-PLATFORMS`; smokes de release publicada, reinicio de la app instalada, foco/scroll interactivo y descarga grande/recuperación de recursos (`V09-VERIFY-CR17-*`). Los E2E de CR-17 pasan 12 specs/36 tests contra API GitHub sintética. El smoke macOS adicional consultó GitHub real para v0.8.0, abrió Full Changelog y descargó el mismo asset con nombre original y renombrado; SHA-256 coincidente. La nueva release v0.9.0 no se ha comprobado en GitHub hasta que se publique.

### v0.9: Contribuyentes y releases (CR-0–CR-16)

Plan: [decisiones CR-D01–D30, contrato, matriz de 65 casos y tareas](docs/plan/2026-11-16-v0.9-implementacion.md), con la revisión del Arquitecto incorporada.
Arquitectura: [ADR 0011](docs/adr/0011-author-identities-and-catalog.md) y [ADR 0012](docs/adr/0012-releases-tag-fetch-and-downloads.md), aceptados para la implementación.
Orden de ejecución: autores (CR-1–CR-6b), cerrojo (CR-7), fuente (CR-9a), tags (CR-8), releases (CR-9b–CR-14b), cierre (CR-15–CR-16).

- [x] **CR-0: Plan, contrato y ADR.** [Plan](docs/plan/2026-11-16-v0.9-implementacion.md#cr-0-plan-contrato-y-adr). Plan v0.9, ADR 0011 y 0012 propuestos, decisiones CR-D01–D30, matriz de 56 casos y tareas; reordenado tras la revisión del Arquitecto. Sin código. → `docs(plan): add v0.9 implementation plan and adr 0011 and 0012`
- [x] **CR-1: Núcleo: identidades y `.mailmap`.** [Plan](docs/plan/2026-11-16-v0.9-implementacion.md#cr-1-núcleo-identidades-y-mailmap). Casos 1–4, 42. Depende de CR-0. → `feat(core): resolve author identities through mailmap`
- [x] **CR-2: Núcleo: catálogo progresivo.** [Plan](docs/plan/2026-11-16-v0.9-implementacion.md#cr-2-núcleo-catálogo-progresivo). Casos 5–9, 41. Depende de CR-1. → `feat(core): scan the author catalog in bounded chunks`
  *Evidencia:* trozos delta de hasta 5.000 commits, cursor ligado a raíces y `.mailmap`, cancelación entre llamadas y límites de historial e identidades. Pasaron `cargo test -p gitcanvas-core` (299 pruebas, 4 omitidas por la suite), `cargo clippy -p gitcanvas-core --all-targets -- -D warnings`, `npm test` (946 pruebas), `npm run lint`, `cargo fmt --all --check` y `python3 .dcl/dcl.py doc-check`. El límite de historial se prueba con un presupuesto reducido. El límite de identidades se comprueba a través de trozos y en el borde de 100.000.
- [x] **CR-3: Núcleo: commits de un autor.** [Plan](docs/plan/2026-11-16-v0.9-implementacion.md#cr-3-núcleo-commits-de-un-autor). Casos 10–11. Depende de CR-1. → `feat(core): page the commits of one author`
  *Evidencia:* paginación de 501 IDs en dos páginas en orden y fuera del historial visible, autor ausente e invalidación por cambios en raíces y `.mailmap`. Pasaron `cargo test -p gitcanvas-core` (302 pruebas, 4 omitidas por la suite), `cargo clippy -p gitcanvas-core --all-targets -- -D warnings`, `cargo fmt --all --check`, `npm test` (946 pruebas), `npm run lint` y `python3 .dcl/dcl.py doc-check`.
- [x] **CR-4: IPC y bindings de autores.** [Plan](docs/plan/2026-11-16-v0.9-implementacion.md#cr-4-ipc-y-bindings-de-autores). Casos 35 (autores). Depende de CR-2, CR-3. → `feat(ipc): expose the author catalog and author commits`
  *Evidencia:* ambos comandos pasan por `read` y `with_repo`; la prueba IPC rechaza rutas no autorizadas y verifica aislamiento entre repositorios. QA Haiku 5.5: aprobado para CR-4; las observaciones restantes quedan fuera del caso 35. Pasaron `cargo fmt --all --check`, `cargo clippy --workspace --all-targets -- -D warnings`, `cargo test --workspace` (60 IPC, 88 core + 1 ignorado y todas las integraciones), `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test` (946), `python3 .dcl/dcl.py doc-check` y `git diff --check`; Specta regeneró los bindings sin deriva.
- [x] **CR-4a: Pruebas IPC de cursores y caché de autores.** [Plan](docs/plan/2026-11-16-v0.9-implementacion.md#cr-4a-pruebas-ipc-de-cursores-y-caché-de-autores). Caso 35 (ampliación IPC). Depende de CR-4. → `test(ipc): verify author cursor and cache isolation`
  *Evidencia:* la prueba pagina 501 commits por IPC, continúa válidamente en A, comprueba la respuesta propia de B y rechaza allí el cursor de A como `StaleCursor`. La prueba A → B → A verifica el mismo autor con conteos distintos y ambas cachés calientes. QA Haiku 5.5: aprobado sin bloqueantes. Pasaron `cargo fmt --all --check`, `cargo clippy --workspace --all-targets -- -D warnings`, `cargo test --workspace` (61 IPC, 88 core, 1 ignorado y suites de integración), `npm test` (946), `npm run lint`, `python3 .dcl/dcl.py doc-check` y `git diff --check`.
- [x] **CR-5: Estado frontend de autores.** [Plan](docs/plan/2026-11-16-v0.9-implementacion.md#cr-5-estado-frontend-de-autores). Casos 13 (estado). Depende de CR-4. → `feat(authors): add author catalog and navigation queries`
  *Evidencia:* `src/state/authors.test.tsx` cubre selección aislada por raíz, acumulación delta y reinicio por cursor obsoleto, ID actual en una página posterior, navegación anterior y siguiente entre páginas, avance a un commit en una página no cargada, límites primero/último e ID desconocido. Pasaron `npm test` (101 archivos, 954 pruebas), `npm run lint`, `python3 .dcl/dcl.py doc-check` (`doc-check: todo en orden`) y `git diff --check`. QA independiente: PASS para el estado frontend; informe en `docs/verification/cr-5-qa.md`.
- [x] **CR-6a: Panel de autores y navegación.** [Plan](docs/plan/2026-11-16-v0.9-implementacion.md#cr-6a-panel-de-autores-y-navegación). Casos 13, 36. Depende de CR-5. → `feat(authors): add the author panel and navigation`
  *Evidencia:* `src/components/AuthorPanel/AuthorPanel.test.tsx` cubre búsqueda, selección con `aria-pressed`, progreso y `aria-live`, pausa/continuación, atajos Alt+←/→ con `revealCommit`, protección de la búsqueda frente a esos atajos y secuencia de foco por los controles. Pruebas focalizadas del panel (6/6). Pasaron `npm test` (102 archivos, 960 pruebas), `npm run lint`, `npm run typecheck`, `python3 .dcl/dcl.py doc-check` (`doc-check: todo en orden`) y `git diff --check`. QA independiente: PARTIAL únicamente por falta de lector de pantalla real; pendiente del gate de accesibilidad de CR-15. Informe en `docs/verification/cr-6a-qa.md`.
- [x] **CR-6b: Atenuado en el gráfico y la tabla.** [Plan](docs/plan/2026-11-16-v0.9-implementacion.md#cr-6b-atenuado-en-el-gráfico-y-la-tabla). Casos 12, 36. Depende de CR-6a. → `feat(authors): dim non-selected authors in the graph and table`
  *Evidencia:* las pruebas directas de `GraphCanvas` y `CommitTable` confirman que una lista de IDs con páginas pendientes no atenúa ni etiqueta commits ausentes; al completar la paginación, los commits realmente ajenos se atenúan y se etiquetan. El gráfico conserva todas las coordenadas/radios de nodos y rutas, todos los nodos y conexiones siguen presentes, y los trazos discontinuos redundan la señal de color. La tabla conserva todas las filas y su texto accesible. Pasaron `npm test` (102 archivos, 962 pruebas), `npm run lint`, `npm run typecheck`, `python3 .dcl/dcl.py doc-check` (`doc-check: todo en orden`) y `git diff --check`. QA independiente: PASS; informe en `docs/verification/cr-6b-qa.md`. La lectura con lector de pantalla real sigue en el gate de accesibilidad de CR-15.
- [x] **CR-7: Núcleo: cerrojo por directorio común y puerta de transferencia.** [Plan](docs/plan/2026-11-16-v0.9-implementacion.md#cr-7-núcleo-cerrojo-por-directorio-común-y-puerta-de-transferencia). Casos 18, 39, 40. Depende de CR-0. → `feat(core): serialize writes per git common directory and add a transfer gate`
  *Evidencia:* `write_lock::tests` verifica que worktrees enlazados comparten lock, una operación concurrente espera, el timeout de 2 s devuelve `RepositoryBusy` sin mutación y el lock se libera tras error o pánico. La prueba IPC ejercita por separado checkout, pull y push: cada comando devuelve `RepositoryBusy` sin mover HEAD ni la referencia remota; liberado el lock, responden `Switched`, `UpToDate` y `Pushed`. Tauri delega a Tokio `spawn_blocking`: Tokio documenta que un trabajo ya iniciado no se puede abortar. La prueba lo inicia con el lock retenido, llama `abort` y abandona el handle; el closure sigue activo, el contendor espera y adquiere el lock al terminar el trabajo. Esto documenta el ciclo de vida real sin prometer cancelación del trabajo bloqueante. La puerta de transferencias tiene dos permisos independientes de lectura/escritura y espera 30 s. Pasaron `cargo test --workspace` (gitcanvas: 64; gitcanvas-core: 91, 1 ignorada; integraciones y doc-tests), `cargo clippy --workspace --all-targets -- -D warnings`, `cargo fmt --all -- --check`, `npm test` (102 archivos, 962 pruebas), `npm run lint`, `npm run typecheck`, `python3 .dcl/dcl.py doc-check` (`doc-check: todo en orden`) y `git diff --check`. Los bindings generados incluyen `RepositoryBusy`. QA independiente: PASS en macOS; gate `V09-VERIFY-CR7-PLATFORMS` para Linux y Windows. Informe en `docs/verification/cr-7-qa.md`.
- [x] **CR-9a: Núcleo: fuente de releases, remoto y errores tipados.** [Plan](docs/plan/2026-11-16-v0.9-implementacion.md#cr-9a-núcleo-fuente-de-releases-remoto-y-errores-tipados). Casos 20, 49, 50, 56. Depende de CR-0. → `feat(core): identify the github release source and type access errors`
  *Evidencia:* `releases::source::tests` verifica la prioridad del `upstream` sobre `origin`, fallback a `origin`, reescritura `insteadOf`, rechazo de SSH/no-GitHub/rutas inválidas y serialización `{ github: { owner, name } }`. `error::tests::release_errors_serialize_as_additive_typed_kinds` comprueba variantes tipadas sin alterar `Auth` ni `Network`; el registro frontend y las traducciones incorporan los nuevos tipos. Pasaron `cargo test --workspace` (Tauri 64; core 97 y 1 ignorada, integraciones y doc-tests), las pruebas focalizadas nuevas (5 de fuente y 1 de errores), `cargo clippy --workspace --all-targets -- -D warnings`, `cargo fmt --all -- --check`, `npm test` (102 archivos, 963 pruebas), `npm run lint`, `npm run typecheck`, `python3 .dcl/dcl.py doc-check` (`doc-check: todo en orden`) y `git diff --check`. QA independiente: PASS para los casos 20, 49, 50 y 56; informe en `docs/verification/cr-9a-qa.md`. Gate de plataformas Linux/Windows: `V09-VERIFY-CR9A-PLATFORMS`. El primer `npm test` tuvo un fallo aislado del selector GitHub en AppShell; pasó al ejecutarlo solo y la corrida completa posterior pasó sin fallos. La verificación nativa se hizo en macOS.
- [x] **CR-8: Núcleo: `fetch_tag` y `pull` sin tags indiscriminados.** [Plan](docs/plan/2026-11-16-v0.9-implementacion.md#cr-8-núcleo-fetch_tag-y-pull-sin-tags-indiscriminados). Casos 14–17, 19, 38, 45, 46. Depende de CR-7, CR-9a. → `feat(core): fetch one tag explicitly and stop pull from fetching all tags`
  *Cierre de gate:* `V09-VERIFY-CR8-WRITES` — **PASS** bajo CR-D22, confirmado por David el 2026-11-22. La auditoría snapshot está en `crates/gitcanvas-core/tests/side_effect_audit.rs`; alcance y evidencia en [`cr-8-writes-qa.md`](docs/verification/cr-8-writes-qa.md).
  *Evidencia:* `fetch::tests` comprueba nombre inválido sin conexión, ausencia en remoto sin escrituras, etiqueta local igual (sin reescritura), conflicto si el destino difiere, y fetch explícito de una etiqueta ausente mediante ref temporal con limpieza. La prueba de `pull_fast_forward` usa un remoto bare servido por Git smart `git://`: trae la etiqueta alcanzable desde el commit nuevo y no la etiqueta de otro commit; esto cubre el caso 19 sin depender del comportamiento especial del transporte de rutas locales. Pull usa `AutotagOption::Auto`. Pasaron `cargo test --workspace` (Tauri 64; core 102 y 1 ignorada; integraciones, incluida acciones 18, y doc-tests), `cargo clippy --workspace --all-targets -- -D warnings`, `cargo fmt --all -- --check`, `npm test` (102 archivos, 963 pruebas), `npm run lint`, `npm run typecheck`, `python3 .dcl/dcl.py doc-check` (`doc-check: todo en orden`) y `git diff --check`. QA independiente: PARTIAL para la tarea CR-8 (casos 14–17, 19, 45 y 46 pasan; integración IPC verificada por CR-12). El gate global del caso 38 `V09-VERIFY-CR8-WRITES` quedó **cerrado: PASS** tras la auditoría snapshot posterior a CR-12; alcance y límites en [`cr-8-writes-qa.md`](docs/verification/cr-8-writes-qa.md). Gate de plataformas Linux/Windows: `V09-VERIFY-CR8-PLATFORMS`. Informe en `docs/verification/cr-8-qa.md`. Verificado en macOS; otros sistemas operativos no se ejecutaron en esta tarea.
- [x] **CR-9b: Núcleo: listado REST de releases.** [Plan](docs/plan/2026-11-16-v0.9-implementacion.md#cr-9b-núcleo-listado-rest-de-releases). Casos 21, 22 (núcleo), 23, 27, 28, 51–53. Depende de CR-9a. → `feat(core): list github releases with bounded pagination`
  *Evidencia:* ocho pruebas locales de `releases::list` cubren consulta sin token a repos públicos, páginas 0/1/múltiples y tope de 1.000, exclusión de borradores y marcado de prereleases, cruce en una lista con tags locales, ausencia de efectos Git/descargas durante la consulta, respuesta >8 MiB, notas UTF-8 truncadas a 256 KiB con marca, `AccessRequired`/`RateLimited` y aviso de estado local no disponible al superar 10.000 tags. Pasaron `cargo test --workspace` (Tauri 64; core 110 y 1 ignorada; integraciones y doc-tests), `cargo clippy --workspace --all-targets -- -D warnings`, `cargo fmt --all -- --check`, `npm test` (102 archivos, 963 pruebas), `npm run lint`, `npm run typecheck`, `python3 .dcl/dcl.py doc-check` (`doc-check: todo en orden`) y `git diff --check`. QA independiente: PASS; informe en `docs/verification/cr-9b-qa.md`. Servidor REST simulado en loopback; no se consultó GitHub real. Gate `V09-VERIFY-CR9B-LIVE-GITHUB` y plataformas `V09-VERIFY-CR9B-PLATFORMS` quedan para la matriz de integración. Cache fallback ante rate limit se cubre en CR-10.
- [x] **CR-10: Núcleo: caché de releases.** [Plan](docs/plan/2026-11-16-v0.9-implementacion.md#cr-10-núcleo-caché-de-releases). Casos 25, 26, 28. Depende de CR-9b. → `feat(core): cache release listings apart from clones`
  *Evidencia:* `releases::cache::tests` comprueba persistencia aislada de clones bajo `data_dir/releases`, fecha de captura sin snapshot de tags locales, miss para JSON corrupto/esquema desconocido, reemplazo sin consumir cupo, evicción del más antiguo con límites de 50 repositorios y 20 MiB, y omisión de una entrada individual sobredimensionada. `releases::list::tests` comprueba respuesta en vivo y fallback offline/rate-limit desde caché, `cached_at`, preservación del `reset` como `Option<String>` junto a los releases servidos desde caché ante HTTP 429, ausencia de reset ante fallback offline, re-unión con tags locales actuales y preservación del error offline cuando no existe caché. Pasaron `cargo test -p gitcanvas-core releases::list::tests` (10/10), `cargo test -p gitcanvas-core releases::cache::tests` (6/6), `cargo test --workspace` (Tauri 64/64; core 118 pasaron, 1 ignorada; integraciones y doc-tests), `cargo clippy --workspace --all-targets -- -D warnings`, `cargo fmt --all -- --check`, `npm test` (102 archivos, 963 pruebas), `npm run lint`, `npm run typecheck`, `python3 .dcl/dcl.py doc-check` (`doc-check: todo en orden`) y `git diff --check`. QA independiente: PASS; informe en `docs/verification/cr-10-qa.md`. No se consultó GitHub real; llamadas HTTP cubiertas con servidor local simulado. Gate de plataformas Linux/Windows: `V09-VERIFY-CR10-PLATFORMS`. La integración IPC/frontend de releases pertenece a CR-12/CR-13.
- [x] **CR-11a: Núcleo: descarga, destino y cancelación.** [Plan](docs/plan/2026-11-16-v0.9-implementacion.md#cr-11a-núcleo-descarga-destino-y-cancelación). Casos 29–31, 34, 47, 48. Depende de CR-7, CR-9b. → `feat(core): download release assets to a chosen destination`
  *Evidencia:* `releases::download::tests` ejecuta HTTP simulado en loopback y comprueba bytes exactos, progreso y limpieza del temporal, cancelación, límites independientes por tamaño de API/`Content-Length`/bytes recibidos, espacio insuficiente, confirmación explícita para reemplazar un archivo regular, rechazo de symlink, rechazo sin reemplazo cuando el destino aparece durante la transferencia y saneamiento de nombres hostiles/reservados/largos. La prueba de capability comprueba que `dialog:allow-save` se suma a la lista mínima. Pasaron `cargo test -p gitcanvas-core releases::download::tests -- --test-threads=1` (6/6), `cargo test --workspace` (Tauri 64/64; core 124 pasaron, 1 ignorada; integraciones y doc-tests), `cargo clippy --workspace --all-targets -- -D warnings`, `cargo fmt --all -- --check`, `npm test` (102 archivos, 963 pruebas), `npm run lint`, `npm run typecheck`, `npm run format:check`, `python3 .dcl/dcl.py doc-check` (`doc-check: todo en orden`) y `git diff --check`. QA independiente: PASS; informe en `docs/verification/cr-11a-qa.md`. No se adquirió ninguna puerta de transferencia. La invocación real del diálogo desde el comando IPC queda en CR-12; redirecciones, allowlist de hosts y `sha256` quedan en CR-11b. El reemplazo multiplataforma y la confirmación visual del diálogo no se ejercitaron aquí; macOS local únicamente.
- [x] **CR-11b: Núcleo: redirecciones, hosts y `sha256`.** [Plan](docs/plan/2026-11-16-v0.9-implementacion.md#cr-11b-núcleo-redirecciones-hosts-y-sha256). Casos 32, 33. Depende de CR-11a. → `feat(core): validate download redirects and verify digests`
  *Evidencia:* `releases::download::tests` comprueba el uso del token solo en el primer salto y su omisión en el siguiente, aceptación de cinco redirecciones y rechazo de la sexta, rechazo antes de seguir destinos con host no permitido, HTTP externo o puerto distinto de 443, aceptación únicamente de los cuatro hosts fijados en CR-D25, aceptación de SHA-256 válido y rechazo por discrepancia sin persistir destino ni temporal. La allowlist quedó alineada con la documentación oficial consultada el 2026-11-22: [GitHub REST release assets](https://docs.github.com/en/rest/releases/assets?apiVersion=2022-11-28) documenta respuestas `200` o `302` para descargas, y [GitHub-hosted runners](https://docs.github.com/en/actions/reference/runners/github-hosted-runners) enumera `release-assets.githubusercontent.com` como host requerido para descargar assets; no se halló un host faltante que justificara cambiar CR-D25. Pasaron `cargo test -p gitcanvas-core releases::download::tests -- --test-threads=1` (11/11), `cargo test --workspace` (Tauri 64/64; core 129 pasaron, 1 ignorada; integraciones y doc-tests), `cargo clippy --workspace --all-targets -- -D warnings`, `cargo fmt --all -- --check`, `npm test` (102 archivos, 963 pruebas), `npm run lint`, `npm run typecheck`, `python3 .dcl/dcl.py doc-check` (`doc-check: todo en orden`) y `git diff --check`. QA independiente: PASS; informe en `docs/verification/cr-11b-qa.md`. Gate de plataformas Linux/Windows: `V09-VERIFY-CR11B-PLATFORMS`. Los sockets HTTP locales cubren la política, no se hizo una descarga contra GitHub real.
- [x] **CR-12: IPC y bindings de releases, tags y descargas.** [Plan](docs/plan/2026-11-16-v0.9-implementacion.md#cr-12-ipc-y-bindings-de-releases-tags-y-descargas). Casos 35, 43, 44. Depende de CR-8, CR-10, CR-11b. → `feat(ipc): expose releases, tag fetch and asset downloads`
  *Evidencia:* La capa IPC registra `get_releases`, `get_cached_releases`, `get_release_assets`, `fetch_tag`, `download_release_asset` y `cancel_transfer`; todos autorizan con `with_repo`. Los releases y adjuntos usan DTO dedicados con IDs/tamaños como strings decimales canónicos; los `u64` y el formato cache v1 interno no cambian. El descubrimiento y resolución de adjuntos usan REST fresco y paginación acotada; la descarga recibe solo ruta, IDs e ID de transferencia y abre el destino desde el diálogo nativo Rust. El progreso se limita a un evento por 100 ms y publica el final. `cancel_transfer` no adquiere puerta: una prueba IPC directa mantiene ocupados los dos permisos de transferencia y comprueba que la cancelación autorizada retorna en menos de 1 s y señala solo la transferencia solicitada. El flujo compartido comprueba cancelación antes de resolver, abrir el diálogo y transferir bytes; pruebas directas confirman que una cancelación previa no llama resolver/red, diálogo ni binario, y que errores del resolver (incluida URL inválida) cortan antes del diálogo/binario. Los invariantes verifican puertas de transferencia para consultas y descarga, lectura para caché, escritura para `fetch_tag`, y ninguna puerta para cancelar; la prueba de capacidad confirma que lecturas y escrituras continúan mientras se ocupan ambos permisos de transferencia. Las pruebas IPC verifican `InvalidRepository` antes de consulta/proveedor/diálogo. Las pruebas de adjuntos cubren lista vacía, `NotFound` tras listado corto, `ResourceLimitExceeded` cuando el ID no aparece en los 1.000, 10 páginas llenas con `truncated` y exactamente ninguna petición de página 11, URLs con ruta/ID/repo incorrectos, userinfo, query, fragmento, HTTP y puerto distinto de 443, redirección de metadatos sin seguimiento, y errores Offline/401/403/429 pese a que ya existe caché de notas. IDs `2^53+1` y `u64::MAX` se serializan exactamente como strings. La prueba de puertas demuestra lectura y escritura durante transferencias; no ejecuta una petición `get_releases` real junto con una página de historial.
  Pasaron `cargo test -p gitcanvas-core releases::assets::tests -- --test-threads=1` (9/9), `cargo test -p gitcanvas commands::releases::tests -- --test-threads=1` (6/6), `cargo test --workspace` (Tauri 73; core 140 y 1 ignorada; todas las integraciones y doc-tests), `cargo clippy --workspace --all-targets -- -D warnings`, `cargo fmt --all -- --check`, `npm test` (102 archivos, 963 pruebas), `npm run lint`, `npm run typecheck`, `npm run format:check` (`All matched files use Prettier code style!`), `python3 .dcl/dcl.py doc-check` (`doc-check: todo en orden`) y `git diff --check`. QA independiente: PASS; informe en `docs/verification/cr-12-qa.md`. La prueba de puertas confirma que una lectura continúa durante transferencias y el análisis estático confirma que `get_releases` y las páginas de historial usan puertas independientes; no se ejecutó una petición `get_releases` real al mismo tiempo que una lectura de historial. Las pruebas de red usan servidores locales simulados; no se consultó GitHub real ni se ejercitó manualmente el diálogo nativo. El comando `store_github_token` usa la puerta de escritura existente; la prueba de concurrencia confirma que escritura sigue disponible con ambas transferencias ocupadas, y el invariante comprueba que el comando no usa la puerta de transferencia; no se invocó su verificación de credenciales en una prueba concurrente.
- [x] **CR-13: Estado frontend de releases y acción pendiente.** [Plan](docs/plan/2026-11-16-v0.9-implementacion.md#cr-13-estado-frontend-de-releases-y-acción-pendiente). Casos 27, 55. Depende de CR-12. → `feat(releases): add release queries and resumable pending actions`
  *Evidencia:* `src/state/releases.test.tsx` cubre consultas frescas/caché/adjuntos con claves aisladas por raíz, preservación del ID decimal de release, reanudación de la misma acción de consulta o `fetch_tag` tras `AccessRequired`, descarte por segundo fallo de autorización, cambio de repositorio y cierre del panel, y estado/progreso/cancelación de transferencias. Una descarga no se guarda como acción pendiente ni se relanza al guardar credenciales: CR-12 no expone una señal de destino ya elegido a la UI; el reintento explícito vuelve a pasar por el diálogo nativo de Rust, sin guardar rutas, URL ni credenciales en el estado frontend. Pasaron `npm test` (103 archivos, 973 pruebas), `npm run lint`, `npm run typecheck`, `npm run format:check` (`All matched files use Prettier code style!`), `python3 .dcl/dcl.py doc-check` (`doc-check: todo en orden`) y `git diff --check`. Rust no se modificó en esta tarea; no se volvió a ejecutar su suite. La reanudación automática de descargas queda deliberadamente fuera de alcance porque el contrato IPC no confirma la selección previa del destino. QA independiente: **PASS**, informe en [`docs/verification/cr-13-qa.md`](docs/verification/cr-13-qa.md); pruebas focalizadas: `npm test -- src/state/releases.test.tsx` (1 archivo, 10 pruebas), suites frontend confirmadas por QA (103 archivos, 973 pruebas), typecheck, lint, formato, doc-check y diff-check pasan. No se reejecutó Rust porque CR-13 no modifica Rust.
- [x] **CR-14a: Lista única de tags y releases con notas.** [Plan](docs/plan/2026-11-16-v0.9-implementacion.md#cr-14a-lista-única-de-tags-y-releases-con-notas). Casos 22, 24, 36, 51, 54. Depende de CR-13. → `feat(releases): add the unified tags and releases list`
  *Evidencia:* `TagsReleasesPanel.test.tsx` comprueba una sola lista con el estado local unido por el backend (release con tag local, release ofrecido para traer y tag solo local), prereleases y notas como texto inerte sin `<img>`, `<a>` ni enlaces. También verifica el aviso si no se pudieron leer tags locales (sin afirmar que estén ausentes), datos guardados con su fecha, carga y lista vacía. `Sidebar.test.tsx` comprueba su integración y que un release remoto no aparece como referencia Git ni cambia selección o filtros de navegación. La interfaz usa catálogos EN/ES, estado de caché y tags no disponibles, y la sección es plegable con `aria-expanded`. Pasaron las pruebas focalizadas (34/34), `npm test` (104 archivos, 980 pruebas), `npm run lint`, `npm run typecheck`, `npm run format:check` (`All matched files use Prettier code style!`), `python3 .dcl/dcl.py doc-check` (`doc-check: todo en orden`) y `git diff --check`. No se modificó Rust; no se volvió a ejecutar su suite. La comprobación de notas confirma que HTML, imágenes y enlaces del proveedor no se convierten en nodos activos. La navegación real con lector de pantalla sigue siendo un gate externo de accesibilidad; no se afirma aquí. QA independiente: **PASS**, informe en [`docs/verification/cr-14a-qa.md`](docs/verification/cr-14a-qa.md). QA confirmó suites focalizadas (34/34), frontend (104 archivos, 980 pruebas), lint, typecheck, formato, doc-check y diff-check. La prueba de foco de accesibilidad constata roles/estados observables; la verificación real con lector de pantalla sigue en A11Y-LECTOR/CR-15.
- [x] **CR-14b: Acciones: traer tag, descargar, acceso y sin conexión.** [Plan](docs/plan/2026-11-16-v0.9-implementacion.md#cr-14b-acciones-traer-tag-descargar-acceso-y-sin-conexión). Casos 25, 36. Depende de CR-14a. → `feat(releases): add tag fetch, downloads and access recovery to the panel`
  *Evidencia:* el panel permite traer tags ofrecidos solo cuando pudo leer el estado local; distingue `Fetched`, `AlreadyPresent`, `Conflict` y `NotFoundOnRemote`, e invalida historial/lista al crear el tag. Los adjuntos se descubren por ID decimal exacto y la descarga entrega únicamente IDs y un transfer ID al comando Rust, que conserva el diálogo de destino. La UI presenta progreso acotado, estado textual y cancelación; guardar credenciales reanuda la acción pendiente de fetch en el mismo repositorio, mientras que descargas y contextos descartados requieren reintento explícito. Cambiar de repositorio u ocultar/plegar el panel desmonta o limpia el token en memoria. Los errores de lista/adjuntos conservan sus estados tipados sin inventar contenido offline. `TagsReleasesPanel.test.tsx` y `Sidebar.test.tsx` cubren estos flujos, IDs exactos, no replay de descarga ni de acción sin contexto, y que los releases no alteran referencias Git; suite focalizada: 40/40. Pasaron `npm test` (104 archivos, 986 pruebas), `npm run lint`, `npm run typecheck`, `npm run format:check` (`All matched files use Prettier code style!`), `python3 .dcl/dcl.py doc-check` (`doc-check: todo en orden`) y `git diff --check`. Se añadió guardia `isTauri()` al listener de progreso para que vistas de prueba/preview sin bridge nativo no provoquen rechazos no manejados; el test de estado confirma la suscripción con Tauri simulado. Sin cambios Rust; no se verificó el diálogo nativo ni una descarga contra GitHub real. La lectura con lector de pantalla real sigue pendiente en A11Y-LECTOR/CR-15. QA independiente: **PASS**, informe en [`docs/verification/cr-14b-qa.md`](docs/verification/cr-14b-qa.md); QA confirmó focused (40/40), frontend (104 archivos, 986 pruebas), lint, typecheck, formato, doc-check y diff-check. No se verificaron GitHub real, diálogo nativo ni lector de pantalla real.
- [x] **CR-15: Accesibilidad, i18n y E2E.** [Plan](docs/plan/2026-11-16-v0.9-implementacion.md#cr-15-accesibilidad-i18n-y-e2e). Casos 36, 37. Depende de CR-6b, CR-14b. → `test(e2e): cover authors and releases across themes and languages`
  *Evidencia:* `e2e/authors-releases.spec.ts` agrega un recorrido nativo de búsqueda/selección de Ada, foco por Tab, nombres y estados ARIA, atajos declarados y navegación Alt+Left hasta su commit previo. Comprueba las cuatro combinaciones EN/ES y claro/oscuro a 940×600, ausencia de overflow horizontal y guarda capturas en `os.tmpdir()` (no versionadas). El fixture `authors-releases` crea en un repositorio temporal tres commits entre Ada y Grace y una etiqueta local; `scripts/run-e2e.sh` lo selecciona solo para este spec. `npm run build`, `npm test` (104 archivos, 986 pruebas), `npm run lint`, `npm run typecheck`, `npm run typecheck:e2e`, `npm run typecheck:node`, `npm run format:check`, `python3 .dcl/dcl.py doc-check` (`doc-check: todo en orden`) y `git diff --check` pasaron. *Gate E2E nativo:* el primer `/Users/davidcardenas/.cargo/bin/cargo build --release --features e2e,tauri/custom-protocol` falló al compilar `objc2-app-kit` con `No space left on device`; quedaban 162 MiB y `target/` ocupaba 12 GiB. Un reintento incremental con 483 MiB libres falló al escribir `target/release/.fingerprint/tauri-03128a4b80801d56/lib-tauri`, también por falta de espacio. No se limpió `target/` porque contiene artefactos compartidos. Por ello no se ejecutó `GITCANVAS_E2E_FIXTURE_KIND=authors-releases npx wdio run ./wdio.conf.ts --spec e2e/authors-releases.spec.ts`; no se generaron ni revisaron las capturas. El contrato mantiene el endpoint REST fijo en `api.github.com` y reserva el cambio de URL base a pruebas del crate, así que el E2E no introduce un mock HTTP ni toca GitHub real: el recorrido nativo verifica el error traducido de remoto incompatible; la UI con respuestas IPC simuladas ya tiene cobertura en pruebas de componente de CR-14a/b. Las pruebas Rust existentes `normal_download_reports_progress_and_atomically_writes_exact_bytes`, `cancellation_and_a_path_appearing_during_download_leaves_no_partial_file` y `confirmed_regular_destinations_can_be_replaced_but_symlinks_are_refused` cubren escritura/renombrado seguro; no se ejecutó Rust en esta tarea ni se afirma aquí evidencia de CI para los tres sistemas. El uso con lector real (VoiceOver/NVDA/Orca) y el recorrido E2E nativo quedan pendientes, sin declararse verificados. QA independiente: **PARTIAL**, informe en [`docs/verification/cr-15-qa.md`](docs/verification/cr-15-qa.md). QA repitió `npm run build`, tests frontend (104 archivos, 986 pruebas), lint, typechecks de frontend/E2E/Node, formato, doc-check y diff-check. El build frontend advierte que el chunk principal supera 500 kB. En la revisión inicial no se ejecutó WDIO por falta de espacio; esa evidencia quedó superada por el seguimiento nativo CR-15: el servidor loopback simulado probó listado, discovery y descarga de releases por IPC. Actualización 2026-11-22: full WDIO pasó 13 specs/41 tests en macOS/WebKit; diálogo real, lector y matriz Linux/Windows permanecen pendientes.
  *Actualización visual 2026-11-22:* Impeccable revisó el flujo y la línea gráfica actual. Se conservaron paleta, tipografía y controles de la app; las pestañas mantienen ancho fijo y se revelan al seleccionarlas desde el menú de proyectos, y releases usa encabezado compacto y filas planas coherentes con el sidebar. El E2E de workspace pasó 3/3; se revisaron las cuatro capturas EN/ES × claro/oscuro a 940×600. Informe y límites en [`cr-15-qa.md`](docs/verification/cr-15-qa.md).
- [x] **CR-16: Verificación final y documentación.** [Plan](docs/plan/2026-11-16-v0.9-implementacion.md#cr-16-verificación-final-y-documentación). Casos Todos, 38, 54. Depende de CR-15. → `docs(plan): record v0.9 verification and update product docs`
  *Evidencia:* consolidación de 65 casos y límites en [`docs/verification/v0.9.md`](docs/verification/v0.9.md). Resultado global parcial por gates externos y QA CR-15 parcial en el caso 36; el caso 37 pasa en macOS/WebKit y el caso 38 quedó cerrado PASS bajo CR-D22 con confirmación de David del 2026-11-22 (informe [`cr-8-writes-qa.md`](docs/verification/cr-8-writes-qa.md)). QA CR-15 registra límites de accesibilidad y plataformas. Se documentaron SSH/no-GitHub como limitación, se actualizaron README/PRODUCT/CONTEXT y se aceptaron ADR 0011/0012 para implementación. No hubo bump ni release. Pasaron `npm test` (104 archivos, 986 pruebas; segunda corrida completa), `npm run lint`, `npm run typecheck`, `npm run typecheck:e2e`, `npm run typecheck:node`, `npm run format:check`, `npm run build`, `python3 .dcl/dcl.py doc-check` (`doc-check: todo en orden`) y `git diff --check`. El primer `npm test` falló únicamente porque el nuevo documento no tenía dos encabezados obligatorios; se corrigió y la corrida completa posterior pasó. El build avisó que el chunk principal pesa 564.68 kB (>500 kB). **Actualización 2026-11-22:** se liberó espacio del perfil de desarrollo sin borrar `target/release`; luego full WDIO de macOS/WebKit pasó 13 specs/41 tests, Cargo E2E feature tests pasaron 144/1 ignorada, y la regresión de fingerprint staged pasó 1/1. Esta continuación añade refuerzo de layout, corrige Clippy de macOS/Windows y actualiza `libz-sys`/`url` a versiones sin los avisos detectados por CI; verificaciones de lint, advisories y suite WDIO completa anotadas en [`v0.9.md`](docs/verification/v0.9.md). La verificación del diálogo real en Linux/Windows y el lector de pantalla permanecen pendientes.

### Complemento v0.9: sidebar y lectura de releases

Petición de David del 2026-11-23. [Plan ligero y matriz UIR-01–UIR-09](docs/plan/2026-11-23-v0.9-sidebar-release-inspection.md).

- [x] **CR-17: Sidebar coherente y detalle central de releases.** Depende de CR-16. Casos UIR-01–UIR-09. Listar releases sin descripciones ni etiquetas locales duplicadas, abrir su detalle central con notas y adjuntos, marcar el estable más reciente conocido, plegar Autores/Releases con preferencias por raíz y probar el sidebar completo en EN/ES, claro/oscuro y ventana mínima. Mantener HTML e imágenes remotas inactivos; abrir enlaces HTTPS en el navegador del sistema solo por acción explícita y tras validación Rust; dejar otros esquemas inertes. Conservar navegación Git y acciones explícitas de fetch/descarga con recuperación de acceso. **Evidencia:** `docs/verification/cr-17-qa.md` (PARTIAL por límites externos documentados), 11 capturas en `docs/verification/evidence/v0.9-cr17/`, `npm run test:coverage` (108 archivos/999 tests), `cargo test --workspace`, typechecks/lint/formato/build, `cargo fmt`/Clippy/Cargo deny, E2E macOS/WebKit (12 specs/36 tests). Incluye A→B→A, Escape y retorno de foco. Seguimiento posterior: app 0.9.0 instalada, release real v0.8.0 consultado, enlace Markdown abierto y asset de GitHub descargado con nombre original y renombrado en macOS; hashes verificados. Detalle: [`v0.9-macos-arm64-followup.md`](docs/verification/v0.9-macos-arm64-followup.md). **Hallazgo de cierre:** el mensaje de commit esperado `feat(sidebar): open compact releases in the central reader` no existe; la implementación CR-17 está integrada en `326cf8f chore: release v0.9.0`. Ese commit no quedó como último en `dev`: le siguen seis commits de corrección (`0632320`, `9793b59`, `cc0eba3`, `6125610`, `1c2df2f`, `ad02cd9`). El Validador emitió `rechazada` por ambos defectos de secuencia/registro y por ADR sin estado de cierre. David acepta conservar el orden actual porque la PR incluye la entrega completa y esas correcciones quedan registradas como v0.9; esto acepta la desviación de proceso, no revoca el veredicto ni constituye aprobación técnica o de merge. → `326cf8f` (`chore: release v0.9.0`; CR-17 integrada)

### Gates v0.9 cerrados

- [x] **V09-VERIFY-CR15-NATIVE-E2E — WDIO y capturas de CR-15.** **PASS en macOS/WebKit.**
      *Actualización 2026-11-22:*
      `npm run test:e2e` compiló el binario release E2E; autores/releases pasó 4/4 con servidor
      fake loopback, listó metadata/notas, descubrió assets y descargó bytes por IPC usando IDs,
      sin `Authorization`. Las cuatro capturas EN/ES × claro/oscuro a 940×600 se generaron y
      revisaron. Pasaron `cargo test --release -p gitcanvas-core --features e2e` (144 passed,
      1 ignored), `cargo build --release --features e2e,tauri/custom-protocol`,
      `cargo build --release -p gitcanvas --no-default-features`, `npm run typecheck:e2e` y
      `cargo fmt --all --check`. La corrida completa `npm run test:e2e` terminó exit 0: 13
      specs/41 tests pasaron, incluidos graph-performance, graph, local-changes, stash y
      workspace; QA independiente repitió la suite. Informes:
      [`docs/verification/cr-15-qa.md`](docs/verification/cr-15-qa.md) y
      [`docs/verification/cr-15-native-followup.md`](docs/verification/cr-15-native-followup.md).
      El stub de diálogo escribe solo bajo el directorio temporal E2E y no prueba el diálogo
      macOS. Este gate cierra WDIO/capturas en macOS; lector de pantalla, Tab nativo y
      diálogo/renombrado real siguen en sus gates externos separados.

- [x] **V09-VERIFY-PLATFORM-MATRIX — Verificación nativa v0.9 en Linux y Windows.** **PASS**
      en la corrida [`quality #45093960516`](https://github.com/dcardenasl/GitCanvas/actions/runs/45093960516)
      sobre `dev` (`5cdc6dd`). Pasaron tests Rust, Clippy, bundles y WDIO nativo en Ubuntu,
      macOS y Windows, aportando evidencia de CR-7, CR-9a/b, CR-10 y CR-11a/b (incluida
      semántica symlink/rename). El gate de diálogo/renombrado real de CR-15 y el lector de
      pantalla real siguen separados y pendientes.

## Gates externos cerrados (2026-11-16)

> Cierre de GRF-5, V05-VERIFY, V07-VERIFY y V08-VERIFY. La parte de plataformas queda
> respaldada por la corrida de CI de cada release
> ([evidencia](docs/verification/ci-plataformas.md)). El lector de pantalla real y los
> recorridos manuales de v0.4 se aceptaron como no verificados por decisión de David y
> continúan en `TASKS.md` como `A11Y-LECTOR` y en «Known limitations» del README. Texto
> original de los cuatro gates, sin cambios:

- [ ] **GRF-5 — Verificación de v0.4 (gate externo).** Origen:
      [roadmap, v0.4](ROADMAP.md#entrega-de-referencia-v04-plan-histórico)
      (GRF-5) y [verificación v0.4](docs/verification/v0.4.md). Verificado en macOS (807 pruebas
      frontend, 220 Rust, siete specs/dieciséis pruebas E2E, ambos temas e idiomas a 940×600,
      fixture de 10.000 commits). **Pendiente, sin evidencia:** Linux y Windows nativos, lector
      de pantalla real y recorridos manuales. No se declaran verificados.
- [ ] **V05-VERIFY — Verificación y cierre documental (seguimiento de gates externos).** [Plan](docs/plan/2026-10-26-v0.5-implementacion.md#v05-verify--verificacion-y-documentacion-de-cierre), [evidencia v0.5](docs/verification/v0.5.md), [verificación v0.4](docs/verification/v0.4.md), [`CLAUDE.md`](CLAUDE.md). v0.5.0 ya está publicada. Verificado localmente: macOS (831 pruebas frontend, ocho specs E2E nativos), Linux arm64 (830 pruebas frontend, ocho specs/20 recorridos E2E, Rust, Clippy y build), compilación cruzada MSVC (check, Clippy estricto, tests `--no-run` y enlace release), temas, idiomas, 940×600 e indicador del diff. **Pendiente, sin evidencia:** E2E en Windows nativo y prueba con lector de pantalla real; los intentos con VoiceOver solo confirmaron árbol de accesibilidad y foco de teclado, no anuncios. No se declaran verificados.
- [ ] **V07-VERIFY — Gates externos de v0.7 (stash de solo lectura).** Origen:
      [plan v0.7](docs/plan/2026-11-08-v0.7-implementacion.md) (ST-7/ST-8),
      [ADR 0009](docs/adr/0009-read-only-stash.md) y [verificación v0.7](docs/verification/v0.7.md).
      Verificado en macOS (909 pruebas frontend, Rust, lint, tipos, formato, auditorías, build y
      cinco recorridos E2E). **Pendiente, sin evidencia:** E2E nativo en Linux y Windows y lector
      de pantalla real. La etiqueta `v0.7.0` existe y `main` contiene el merge del PR #22; esta
      tarea no verifica la publicación remota.
- [ ] **V08-VERIFY — Gates externos de v0.8 (vista de imágenes).** Origen:
      [plan v0.8](docs/plan/2026-11-15-v0.8-implementacion.md) (IMG-7/IMG-8),
      [ADR 0010](docs/adr/0010-image-viewing.md) y [verificación v0.8](docs/verification/v0.8.md).
      Verificado en macOS (927 pruebas frontend, Rust, lint, tipos, formato, auditorías, build y
      E2E nativo de historial de imágenes). **Pendiente, sin evidencia:** E2E nativo en Linux y
      Windows y lector de pantalla real. La etiqueta `v0.8.0` existe y la release está publicada.

## Colas cerradas movidas desde TASKS.md (2026-11-15)

> Contenido original de las colas v0.4–v0.7 y del seguimiento histórico de v0.3, sin
> cambios salvo las tres tareas aún abiertas (GRF-5, V05-VERIFY, WS-17), que viven en
> [`TASKS.md`](TASKS.md) con su plan de origen.

### v0.8 — Vista de imágenes (IMG-0–IMG-8; publicada como v0.8.0)

Plan: [decisiones IMG-D01–D16, contrato, matriz de 24 casos y tareas](docs/plan/2026-11-15-v0.8-implementacion.md).
Arquitectura: [ADR 0010](docs/adr/0010-image-viewing.md). Evidencia y límites:
[verificación v0.8](docs/verification/v0.8.md). Release:
[v0.8.0](https://github.com/dcardenasl/GitCanvas/releases/tag/v0.8.0) (PR #23). Gates
externos pendientes, sin evidencia: E2E nativo en Linux y Windows y lector de pantalla real.

- [x] **IMG-0 — Plan, contrato y ADR.** Plan [v0.8](docs/plan/2026-11-15-v0.8-implementacion.md),
      [ADR 0010](docs/adr/0010-image-viewing.md) (propuesto) y roadmap actualizado, sin código.
      Decisiones IMG-D01–D16, contrato Rust/IPC/frontend, matriz de 24 casos y tareas IMG-1–IMG-8.
      → `docs(images): plan the v0.8 image viewer and record adr 0010` (`0ee9b5c`)

- [x] **IMG-1 — Núcleo: lectura acotada, detección y cabeceras.** [Plan](docs/plan/2026-11-15-v0.8-implementacion.md#img-1--núcleo-lectura-acotada-detección-y-cabeceras). Extraer la primitiva de bytes acotados de `blob.rs`; módulo `image` con firmas, dimensiones, techo de 40 MP y animación. Casos 1–10. Las cabeceras se leen con parsers pequeños y acotados; no se incorporó `imagesize` porque la dependencia no está disponible en la caché local y el registro de crates no es accesible en este entorno. Las pruebas de red del crate no pudieron ejecutarse por la restricción del sandbox sobre sockets locales. → `feat(core): classify image bytes and read their headers`
- [x] **IMG-2 — Núcleo: fuentes de comparación.** [Plan](docs/plan/2026-11-15-v0.8-implementacion.md#img-2--núcleo-fuentes-de-comparación). Versión anterior/guardada de commit, índice/disco y stash. Casos 11–18 y 23. Depende de IMG-1. Pruebas dirigidas de imagen, worktree y stash aprobadas; lectura de disco comparte resolución confinada y guardas de revisión. → `feat(core): read image versions from commits, local changes and stashes`
- [x] **IMG-3 — IPC y bindings.** [Plan](docs/plan/2026-11-15-v0.8-implementacion.md#img-3--ipc-y-bindings). Tres comandos autorizados, wrappers y bindings. Caso 20. Depende de IMG-2. Invariantes y bindings pasan; prueba IPC confirma allowlist y respuesta de imagen de commit. La medición de 32 MiB release consta en IMG-8. → `feat(ipc): expose authorized image reads for commits, local changes and stashes`
- [x] **IMG-4 — Estado frontend.** [Plan](docs/plan/2026-11-15-v0.8-implementacion.md#img-4--estado-frontend). Consultas con caché acotada, claves por raíz y `shouldProbeImage`. Caso 24. Depende de IMG-3. Hooks sin reintentos/focus-refetch, caché de 15 s y revisión local en clave. Typecheck y pruebas dirigidas (9) aprobados. → `feat(images): add image queries with bounded cache retention`
- [x] **IMG-5 — Componente `ImageCompare`.** [Plan](docs/plan/2026-11-15-v0.8-implementacion.md#img-5--componente-imagecompare). Una/dos versiones, lado a lado, deslizador, ajuste, animación, errores, i18n. Caso 21. Depende de IMG-4. Componente accesible con MIME por formato detectado, SVG aislado en `<img>`, control de animación y reduced-motion, expansión acotada y catálogo EN/ES. 31 pruebas de componente/i18n, typecheck y ESLint focalizados aprobados. → `feat(images): add the image comparison viewer component`
- [x] **IMG-6 — Integración en los cuatro lectores.** [Plan](docs/plan/2026-11-15-v0.8-implementacion.md#img-6--integración-en-los-cuatro-lectores). Modo imagen en `FileDiffView` (commit, historial, cambios locales) y `StashFileView`, sin duplicar. Solo aparece al confirmar una imagen; binarios compatibles se abren directamente en modo imagen. Preserva diff/archivo y limita la expansión al lado elegido. Typecheck y ESLint aprobados; pruebas dirigidas existentes: 30. → `feat(images): show images in the commit, history, local changes and stash viewers`
- [x] **IMG-7 — Accesibilidad, i18n y E2E.** [Plan](docs/plan/2026-11-15-v0.8-implementacion.md#img-7--accesibilidad-i18n-y-e2e). Fixture sintético con PNG válidos de dimensiones distintas, SVG hostil, GIF animado, rename/delete, cambios de índice/disco y stash; sin binarios versionados. Componentes EN/ES, teclado, reduced motion y aislamiento SVG cubiertos. E2E nativo macOS/WebKit pasa en historial a 940×600, tema claro/oscuro, inglés/español; capturas revisadas. Prueba unitaria agrega comparación de imágenes exactas del stash. Linux/Windows nativos y lector real siguen sin verificar. → `test(e2e): cover image viewing across sources, themes and languages`
- [x] **IMG-8 — Verificación final y documentación.** [Plan](docs/plan/2026-11-15-v0.8-implementacion.md#img-8--verificación-final-y-documentación). Verificación reproducible en [`docs/verification/v0.8.md`](docs/verification/v0.8.md), CHANGELOG `Unreleased`, documentos de producto y ADR 0010 aceptado. Sin bump ni release. Medición release: clasificación/base64 de 2 MiB 1.751 ms; lectura y serialización IPC de 32 MiB 133.437 ms. → `docs(images): record v0.8 verification and update product docs`

### v0.7 — Stash de solo lectura (ST-0–ST-9; publicada como v0.7.0)

Plan: [decisiones ST-D01–ST-D10, contrato, matriz y dependencias](docs/plan/2026-11-08-v0.7-implementacion.md).
Arquitectura: [ADR 0009](docs/adr/0009-read-only-stash.md), aceptada e implementada.
Evidencia y límites:
[verificación v0.7](docs/verification/v0.7.md).

- [x] **ST-0 — Plan y contrato.** Entrevista, decisiones, diseño técnico, límites,
      matriz y tareas documentados. Prueba exploratoria en repositorio Git temporal;
      no es evidencia de una funcionalidad implementada. Sin cambios en código,
      manifiestos, release ni commits.
- [x] **ST-1 — Listado estable, búsqueda y paginación.** Lectura acotada del reflog
      común, revisión/cursor, metadatos fieles, búsqueda completa y presencia por OID.
      Pruebas diferenciales, carreras, límites y medición. Depende de ST-0.
      Implementación en `gitcanvas-core::stash`, sin escrituras ni subprocesos de
      producción. Treinta y tres pruebas nuevas más benchmark explícito; suites
      del workspace con todas las features: 297 aprobadas, dos benchmarks omitidos
      por defecto. El benchmark de stash se ejecutó aparte en release: 22,39 ms para
      20.000 entradas/2.999.902 bytes. Clippy estricto y formato aprobados; bindings
      existentes sin deriva. UI/E2E completados después en ST-3–ST-8; ver
      [evidencia](docs/verification/v0.7.md).
- [x] **ST-2 — Comparaciones y contenido inmutable.** Todos, preparados, sin preparar
      y no rastreados; contenido anterior/guardado, origen exacto, lectores compartidos
      y límites. Depende de ST-1.
      Implementada en `4eeec7b`, con lectores compartidos extraídos en `c1ef95c`.
      Veinticuatro pruebas nuevas; motor completo: 264 aprobadas, tres benchmarks
      omitidos por defecto. Benchmark explícito de 5.000 archivos: primera página
      154,18 ms y un parche 135,37 ms. Límites de memoria y resultados en la
      [verificación v0.7](docs/verification/v0.7.md).
- [x] **ST-3 — IPC y observación del stash compartido.** Comandos autorizados,
      bindings, alcance stash, reflog/ref, fingerprint y eventos combinados sin
      invalidar el grafo por cambios exclusivos de stash. Depende de ST-1/ST-2.
- [x] **ST-4 — Estado por pestaña y consultas.** Navegación de sesión, selección
      estable, búsqueda acotada, refresco/activación, eliminación externa, LRU y
      plegado durable sin persistir inspección. Depende de ST-3.
- [x] **ST-5 — Sección e inspector de stash.** Listado, búsqueda, comparaciones,
      archivos y estados claros; EN/ES; sin acciones de escritura. Depende de ST-4.
- [x] **ST-6 — Visor y navegación integrados.** Diff, ambos lados, cambios de modo,
      fijado/ocultamiento, volver/Escape y conservación del gráfico. Depende de ST-5.
- [x] **ST-7 — Accesibilidad y verificación integrada.** Fixture E2E, cambios externos,
      worktrees, cero escrituras por inspección, temas/idiomas/940×600 y evidencia
      de teclado/lector por plataforma. Depende de ST-6.
- [x] **ST-8 — Verificación final y documentación entregada.** Suites, auditorías,
      build y evidencia real; actualizar producto/arquitectura y CHANGELOG según
      comportamiento implementado. Sin autorización implícita de release. Depende
      de ST-1–ST-7.
- [x] **ST-9 — Asociar visualmente stashes con sus commits base.** Chip orchid compacto
      dentro de filas ya cargadas, agregado por OID único; popover de selección
      accesible, sin modificar geometría, filtros, raíces ni selección del grafo.
      Consulta de padres separada y acotada, identidad por revisión, actualización
      resistente a errores y evidencia de rendimiento/accesibilidad. Contrato, imagen
      y aceptación en [plan v0.7](docs/plan/2026-11-08-v0.7-implementacion.md#st-9--anotaciones-de-stash-en-las-filas-del-grafo).

### v0.4 — Líneas y colores de las ramas

Estrategia aprobada el 2026-10-19. Alcance, orden y aceptación en el
[roadmap de versiones](ROADMAP.md).

- [x] **GRF-0 — Reconciliar evidencia histórica de WS-17.** Separar CI y publicación
      ya realizadas de comprobaciones manuales sin evidencia. No repetir la release.
- [x] **GRF-1 — Contrato y casos de referencia.** Separar geometría, identidad de
      referencia y color; definir diseño técnico y fixtures del gráfico.
- [x] **GRF-2 — Identidad cromática y persistencia.** Paleta, principal visual,
      relación local/upstream y migración de preferencias por repositorio.
- [x] **GRF-3 — Líneas del gráfico.** Mejorar continuidad, curvas, separación y cruces
      conservando topología, nodos únicos y layout reanudable.
- [x] **GRF-4 — Integración y controles.** Colores coherentes panel/gráfico y controles
      accesibles de color/principal visual; historia compartida y recuperación.
- [ ] **GRF-5** — tarea abierta, movida a la cola vigente de `TASKS.md`; no se registra aquí hasta cerrarse.
- [x] **GRF-6 — Documentación y preparación de release.** Evidencia y CHANGELOG;
      publicación según flujo del proyecto cuando se autorice.

Evidencia de implementación: snapshot compartido y upstreams; esquema 1→2 y
preferencias independientes del cierre; modelo puro con primer padre, carril principal
reservado y trayectorias que confluyen en el nodo. Pruebas de equivalencia paginada,
principal tardía, octopus y DAGs generados; verificación integrada aún en GRF-5.

Verificación local cerrada: 807 pruebas frontend (95,50% statements, 96,87% líneas;
umbrales globales y por módulo aprobados), 220 Rust con todas las features, Clippy
estricto y bindings sin deriva. Siete specs/dieciséis pruebas E2E nativas en macOS,
incluyendo ambos temas/idiomas a 940×600 y fixture de 10.000 commits/doce trayectorias.
Tipos, lint, formato, auditorías y build de producción macOS aprobados; firma local
verificada. GRF-5 permanece abierta por Linux/Windows, lector de pantalla real y
recorridos manuales sin evidencia. Detalles y límites en la verificación de v0.4.

### v0.5 — Panel, filtros y worktrees

Plan detallado: [implementación v0.5](docs/plan/2026-10-26-v0.5-implementacion.md).
El [roadmap](ROADMAP.md) y la
[especificación del panel D01–D50](docs/plan/2026-10-18-panel-izquierdo-ui-ux.md)
definen el alcance funcional. Leer también [ADR 0006](docs/adr/0006-workspace.md),
[ADR 0007](docs/adr/0007-stable-branch-graph.md), `CONTEXT.md`, `ARCHITECTURE.md` y
`CLAUDE.md` antes de cada tarea. Las referencias concretas y criterios por tarea están
en la sección enlazada del plan. Sin creación/retirada de worktrees, commits, resolución
de conflictos Git, autores ni releases; el checkout explícito existente se conserva.

- [x] **WT-1 — Identidad, inventario y actualización.** [Plan](docs/plan/2026-10-26-v0.5-implementacion.md#wt-1--identidad-inventario-y-actualizacion), [ADR 0006](docs/adr/0006-workspace.md), [`CONTEXT.md`](CONTEXT.md). Inventario por directorio Git común; estados detached/ausente/bloqueado; watcher, activación y actualización explícita, sin sondeo inactivo. Descubrir una ruta no autoriza Git. Evidencia: pruebas de worktrees enlazados, clones independientes, ubicación ausente/bloqueada, eventos externos y validación al abrir; `cargo test -p gitcanvas-core`, `cargo test -p gitcanvas --lib`, Clippy y bindings aprobados.
- [x] **WT-2 — Preferencias compartidas y migración.** [Plan](docs/plan/2026-10-26-v0.5-implementacion.md#wt-2--preferencias-compartidas-y-migracion), [ADR 0006](docs/adr/0006-workspace.md), [ADR 0007](docs/adr/0007-stable-branch-graph.md). Esquema 2→3, precedencia principal/fallback activo, preferencias compartidas por directorio Git común y filtros durables por worktree. Pruebas de migración y fallos atómicos Rust y pruebas de precedencia/fallback frontend aprobadas.
- [x] **FLT-1 — Filtrado del historial completo.** [Plan](docs/plan/2026-10-26-v0.5-implementacion.md#flt-1--filtrado-del-historial-completo), [roadmap](ROADMAP.md), [ADR 0007](docs/adr/0007-stable-branch-graph.md). Rust resuelve ramas, tags y HEAD contra snapshot; scope/cursor inmutables; merges deduplicados, más de 500 commits, cursor obsoleto y detalle fuera de alcance con aviso cubiertos por pruebas.
- [x] **FLT-2 — Estado, persistencia y deshacer.** [Plan](docs/plan/2026-10-26-v0.5-implementacion.md#flt-2--estado-persistencia-y-deshacer), [especificación D01–D50](docs/plan/2026-10-18-panel-izquierdo-ui-ux.md), [ADR 0006](docs/adr/0006-workspace.md). Filtros por worktree, referencias nuevas activas, acciones y undo de 50 pasos por worktree/sesión; cobertura de slice e integración incluida en las 831 pruebas frontend.
- [x] **SID-1 — Organización e interacción del panel.** [Plan](docs/plan/2026-10-26-v0.5-implementacion.md#sid-1--organizacion-e-interaccion-del-panel), [especificación D01–D50](docs/plan/2026-10-18-panel-izquierdo-ui-ux.md), [`CONTEXT.md`](CONTEXT.md), [`CLAUDE.md`](CLAUDE.md). Búsqueda de sesión, secciones, carpetas virtuales, contadores, tri-state, acciones limitadas a coincidencias e inglés/español.
- [x] **WT-3 — Panel de worktrees, pestañas y checkout.** [Plan](docs/plan/2026-10-26-v0.5-implementacion.md#wt-3--panel-de-worktrees-pestanas-y-checkout), [ADR 0006](docs/adr/0006-workspace.md), [`CONTEXT.md`](CONTEXT.md). Apertura validada y sin duplicar, estado de ramas ocupadas, grupos contiguos sin alterar el orden global, checkout explícito separado.
- [x] **SID-2 — Indicador de filtros en el diff.** [Plan](docs/plan/2026-10-26-v0.5-implementacion.md#sid-2--indicador-de-filtros-en-el-diff), [especificación D01–D50](docs/plan/2026-10-18-panel-izquierdo-ui-ux.md). Apertura temporal sin perder diff/posición ni alterar fijación; prueba AppShell incluida.
- [ ] **V05-VERIFY** — tarea abierta, movida a la cola vigente de `TASKS.md`; no se registra aquí hasta cerrarse.

Crear o retirar worktrees sigue reservado para una entrega futura sin versión asignada;
preparación por líneas, amend y commits permanecen después de v0.12/v0.13 según el
roadmap.

### v0.6 — Historial por archivo

Estrategia aprobada el 2026-11-01 sobre el [roadmap](ROADMAP.md#dependencias-y-criterios-de-versiones-posteriores).
Decisiones (inicio en HEAD con `focus_commit`, vista que reemplaza el gráfico, aviso «Actualizar», caché propia, rutas UTF-8 exactas, aviso en repos superficiales y criterios de rendimiento medibles: ver plan, decisiones 5–13; la vista no se persiste entre reinicios): seguir renombrados por similitud de `git2` (umbral predeterminado de Git, 50%)
con límites y corte explícitos; acción «Historial del archivo» en inspector y lista de
archivos que abre una vista dedicada en la pestaña, sin modificar filtros del gráfico y con
aviso si el commit queda fuera del alcance actual; merges con la semántica de
`git log -- <ruta>` (simplificación por defecto); rutas eliminadas consultables. Sin blame,
comparación de commits ni escrituras Git. Leer [ADR 0002](docs/adr/0002-local-file-safety-and-resource-budgets.md),
[ADR 0006](docs/adr/0006-workspace.md), [ADR 0007](docs/adr/0007-stable-branch-graph.md),
`CONTEXT.md`, `ARCHITECTURE.md` y `CLAUDE.md` antes de cada tarea. Plan detallado:
[implementación v0.6](docs/plan/2026-11-01-v0.6-implementacion.md); contrato técnico en [ADR 0008](docs/adr/0008-per-file-history.md).

- [x] **REC-1 — Reconciliar el estado de v0.5 con la release publicada.** Cabecera, siguiente paso, V05-VERIFY, verificación y plan de v0.5, SNAPSHOT y CLAUDE.md. Gates sin evidencia conservados como seguimiento. → `docs: reconcile v0.5 release status and pending verification gates`
- [x] **FH-0 — Contrato técnico y plan.** [Plan](docs/plan/2026-11-01-v0.6-implementacion.md#fh-0--contrato-tecnico-y-plan), [ADR 0008](docs/adr/0008-per-file-history.md). Plan de v0.6, ADR 0008 (simplificación, renombrados, límites explícitos, cursor sin estado) y matriz de casos de referencia; los fixtures ejecutables se crean con cada tarea de motor. → `docs(file-history): define the per-file history contract in adr 0008`
- [x] **FH-1 — Motor: historial por ruta.** [Plan](docs/plan/2026-11-01-v0.6-implementacion.md#fh-1--motor-historial-por-ruta), [ADR 0008](docs/adr/0008-per-file-history.md). Extrae el generador de ids de `history.rs` sin cambiar el grafo; módulo `file_history.rs` con simplificación, cursor sin estado y límites con motivo explícito. Aceptación: matriz sin renombrados y fixture de 10.000 commits. *Decisiones al implementar:* `history.rs` extrae `topological_walk` y `with_walk`, el único productor de ids para el grafo y para el historial por archivo; el grafo conserva sus presupuestos. `file_history.rs` aplica la simplificación de `git log -- <ruta>` con cursor `scope:último:frontier` (sin estado en el servidor), límites publicados en la respuesta y `focus_commit` con tres resultados (`found`, `not_shown`, `outside_budget`). La validación de ruta sale de `repository::validate_relative_path` (antes privada en `worktree.rs`). El presupuesto cuenta commits examinados, como la matriz del ADR 0008. La caché propia (500.000 ids) es una instancia de `HistoryReader` que posee el llamador; al ser otra instancia no comparte presupuesto con el grafo, pero no hay prueba de expulsión: queda garantizado por construcción.
      *Evidencia:* 19 pruebas de la matriz sin renombrados: fusión idéntica al primer padre, resolución, octopus, rama lateral conservada y revertida, cambio de modo, borrado y recreación, rutas inválidas, paginación con tamaños 1/2/7/200 idéntica a la completa, caché igual que sin caché, límites de trabajo y de frontier, cursor de otra ruta, `focus_commit` en los tres resultados. Benchmark del fixture de 10.000 commits (`cargo test -p gitcanvas-core --release -- --ignored --nocapture`): primera página 557 ms (objetivo < 1,5 s) y página con caché 189 ms (objetivo < 250 ms); antes de memorizar las entradas por pasada la primera página tardaba 3,8 s. `cargo clippy --workspace --all-targets -- -D warnings` y `cargo test -p gitcanvas-core` aprobados. No hay pruebas de repositorio superficial (`is_shallow`) ni sobre repositorios empaquetados reales.
      → `feat(core): walk the history of a single path with bounded work`
- [x] **FH-2 — Renombrados.** [Plan](docs/plan/2026-11-01-v0.6-implementacion.md#fh-2--renombrados), [ADR 0008](docs/adr/0008-per-file-history.md). `find_similar` al aparecer la ruta como añadida, `path_at_commit`/`renamed_from` por fila, configuración compartida con `diff.rs`, topes y cortes explícitos. *Decisiones al implementar:* la ruta rastreada cambia por commit: el frontier guarda, para cada commit seguido, el nombre con el que llega (primera llegada gana) y el cursor añade el número de renombrados seguidos (`scope:último:renombrados:frontier`, con rutas en hexadecimal, sin colisiones con separadores y ≤ 1 MiB). La búsqueda solo ocurre cuando la ruta aparece en un commit de un solo padre y no existía en el primero; en fusiones no se busca. La detección se extrae a `diff::find_renames` (solo renombres, similitud 50 %) y la usan los diffs de commit y el historial por archivo. El tope de 32 renombres y el de 2.000 archivos cambiados aparecen como `lineage` en la fila donde cortan, y `path_at_commit` y `renamed_from` van en cada fila.
      *Evidencia:* 9 pruebas nuevas de la matriz de renombrados: renombrado exacto con nombre por fila, renombrado con ediciones por encima del umbral, reemplazo disimilar que termina la cadena, renombrado dentro de fusión no buscado, tope de 32 renombrados con aviso, commit con más de 2.000 archivos con búsqueda omitida, paginación con tamaños 1 y 3 idéntica a la completa, caché igual que sin caché, y ida y vuelta del frontier con separadores en el nombre. 28 pruebas de `file_history` y suite de `gitcanvas-core` aprobadas; `cargo clippy --workspace --all-targets -- -D warnings` limpio. Benchmark de 10.000 commits tras el cambio: primera página 740 ms (objetivo < 1,5 s), con caché 182 ms (objetivo < 250 ms).
      → `feat(core): follow renames within explicit similarity and budget limits`
- [x] **FH-3 — IPC y autorización.** [Plan](docs/plan/2026-11-01-v0.6-implementacion.md#fh-3--ipc-y-autorizacion), [ADR 0008](docs/adr/0008-per-file-history.md). `get_file_history` con autorización canónica, wrapper en `lib/ipc`, invariantes de comandos y bindings sin deriva. *Decisiones al implementar:* `get_file_history` sigue el patrón de `get_commits`: `read` + `with_repo`, de modo que la ruta del repositorio se autoriza antes de tocar Git. La caché es una instancia propia (`FileHistoryCache`, 500.000 ids) registrada como estado aparte, así que nunca comparte presupuesto con la del grafo. Los límites publicados viajan en la respuesta (`limits`), y los tipos de FH-1 y FH-2 salen en `bindings.ts` sin tocar lo existente.
      *Evidencia:* prueba de despacho real: un repositorio sin abrir devuelve `InvalidRepository` y, abierto, devuelve la fila con `path_at_commit` y `limits.max_renames = 32`; invariantes de comandos (`every_tauri_command_runs_through_the_runtime_gate`, `ipc_registry_matches_every_command_and_safe_handlers_dispatch`) aprobadas; `bindings.ts` regenerado con solo 99 líneas añadidas. Wrapper `getFileHistory` en `lib/ipc` con su entrada en la tabla de pruebas; 851 pruebas de frontend, tipos, ESLint y Prettier aprobados; `cargo clippy --workspace --all-targets -- -D warnings` limpio.
      → `feat(ipc): expose per-file history through authorized commands`
- [x] **FH-4 — Estado frontend.** [Plan](docs/plan/2026-11-01-v0.6-implementacion.md#fh-4--estado-frontend), [ADR 0008](docs/adr/0008-per-file-history.md). Vista en `Navigation` (sin persistir), consultas por repositorio, ruta y commit de inicio, liberación en cierre/LRU y aislamiento entre pestañas. *Decisiones al implementar:* `Navigation` suma `fileHistory` (ruta, commit de inicio, fila elegida y aviso `stale`) con transiciones puras: `openFileHistory`, `closeFileHistory`, `selectFileHistoryRow`, `setFileHistoryStale`, `refreshFileHistory` y `retainFileHistorySelection`. La fila elegida sobrevive a un refresco; la comprobación contra el historial cargado se hace al final, porque antes no se sabe si la fila sigue listada. La clave es `["file-history", root, ruta, inicio]`: el cierre (`removeProjectQueries`) y el LRU de WS-14 (`removeHeavyProjectQueries`) la liberan sin código nuevo, y la consulta es inmutable por commit de inicio (`staleTime` infinito). La persistencia sigue siendo una proyección explícita, así que la vista nunca llega a disco.
      *Evidencia:* 8 pruebas de transiciones (apertura idempotente, selección que no toca la vista, aviso, refresco, retención de la fila y cierre), 4 de la consulta (sin vista no lee, paginación con cursor, aislamiento entre proyectos con la misma ruta e inicio), 2 de liberación (cierre y tope LRU de cinco inactivos) y 2 de la proyección guardada. 867 pruebas de frontend, `tsc`, ESLint del proyecto completo y Prettier aprobados.
      → `feat(file-history): keep per-tab file history state and queries`
- [x] **FH-5 — Vista y puntos de entrada.** [Plan](docs/plan/2026-11-01-v0.6-implementacion.md#fh-5--vista-y-puntos-de-entrada), [ADR 0008](docs/adr/0008-per-file-history.md). Inspector y cambios locales, lista virtual de commits, diff/contenido con `FileDiffView`, avisos de límites, de alcance y de merge. *Decisiones al implementar:* `FileHistoryView` ocupa el área del gráfico mientras `navigation.fileHistory` esté abierto; el panel derecho sigue mostrando el commit seleccionado. Cada fila es un commit del archivo; la fila elegida muestra su cambio con `FileDiffView` (reutilizado vía `FileDiffView/lazy.ts`, que ahora comparten `AppShell` y la vista). La lista es virtual con altura fija. El origen de cada punto de entrada lo decide su panel: el commit para el commit, HEAD para cambios locales (`followsHead`, que solo activa el aviso «Actualizar» cuando HEAD se mueve). La disponibilidad sale de `fileHistoryUnavailable` (sin commits, o ruta con U+FFFD). Avisos: superficial, límite de trabajo (carga más), frontier, lineage de renombrados por fila, fusión y «fuera del alcance» (sin «Mostrar en el gráfico»). «Cambios locales» cierra la vista y abre el archivo local. El árbol completo de un commit no ofrece la acción todavía; queda fuera de este alcance.
      *Evidencia:* 7 pruebas de componente de la vista (notas de fila, selección y salto al gráfico, fuera de alcance, volver, actualización desde HEAD, paginación con límite, cambios locales), 1 de integración con `AppShell`, 2 del punto de entrada en cambios locales (desde HEAD y repositorio sin commits), 1 del punto de entrada en el commit, 3 de la regla de disponibilidad y las pruebas existentes de los paneles ajustadas a la fila que ahora tiene su acción. 882 pruebas de frontend, `tsc`, ESLint y Prettier aprobados; el CSS nuevo entra en la prueba de propiedades lógicas. No hay comprobación visual en la aplicación real: queda para FH-6 (E2E nativo, 940×600 y temas).
      → `feat(file-history): add the file history view and entry points`
- [x] **FH-6 — Accesibilidad, i18n y E2E.** [Plan](docs/plan/2026-11-01-v0.6-implementacion.md#fh-6--accesibilidad-i18n-y-e2e), [ADR 0008](docs/adr/0008-per-file-history.md). Teclado/ARIA, inglés/español, ambos temas, 940×600 y spec nativo con modificación, renombrado, borrado y merge. *Decisiones al implementar:* cada acción «Historial» se nombra con su archivo («Historial de src/app.ts») para que un lector de pantalla distinga las filas. La lista de historial tiene navegación con teclado de foco itinerante: flechas, Re Pág/Av Pág, Inicio y Fin; el foco espera a que el virtualizador dibuje la fila destino. La tecla se resuelve en la función pura `keyTarget`. El fixture `file-history` (`wdio.conf.ts`) reproduce la historia con modificación, fusión con conflicto resuelto (la fusión difiere de ambos padres), renombrado exacto y borrado en HEAD; el runner lo asigna a `e2e/file-history.spec.ts`.
      *Evidencia:* prueba de teclado en componente y 884 pruebas de frontend, `tsc`, ESLint y Prettier aprobados. Spec nativo ejecutado en macOS (WebKit, build `e2e` de release): 5 de 5 pasan, incluidos renombrado, borrado con fusión, navegación por teclado, salto al gráfico y desbordamiento en 940×600 en claro y en oscuro. Capturas de ambos temas revisadas.
      *Sin verificar:* el spec nativo corre en español; el inglés queda cubierto por el catálogo y la prueba de literales, no por recorrido nativo. Lector de pantalla real (VoiceOver no anunció la lista en esta sesión) y ejecución nativa en Windows quedan como límites declarados para FH-7.
      → `test(e2e): cover file history across themes and languages`
- [x] **FH-7 — Verificación y documentación.** [Plan](docs/plan/2026-11-01-v0.6-implementacion.md#fh-7--verificacion-y-documentacion), [ADR 0008](docs/adr/0008-per-file-history.md). `docs/verification/v0.6.md`, CHANGELOG en `Unreleased`, ARCHITECTURE, CONTEXT, PRODUCT, DESIGN y README. *Decisiones al implementar:* la evidencia y sus límites viven en `docs/verification/v0.6.md`. Los documentos de producto se actualizan en lo que cambia: CHANGELOG (`Unreleased`), ARCHITECTURE (historial por archivo y caché propia), CONTEXT (vista y alcance), PRODUCT (capacidad de solo lectura), DESIGN (vista, teclado y etiquetas) y README (límites conocidos). La versión de los manifiestos sigue en 0.5.0 hasta el release.
- [x] **FH-8 — Contenido anterior de archivos borrados.** [Plan](docs/plan/2026-11-01-v0.6-implementacion.md#fh-5--vista-y-puntos-de-entrada) (criterio de FH-5). En un commit que borró el archivo, el modo «Antes del borrado» muestra la versión del primer padre, con su commit en un aviso; antes el modo completo quedaba desactivado. → `feat(file-history): show the version before a deletion`
      *Decisiones al implementar:* la versión anterior se lee del primer padre con la misma consulta de contenido que el archivo completo; no hay un lector nuevo. Un commit raíz no puede borrar archivos, así que sin padre el modo queda desactivado. Los cambios locales borrados no cambian.
      *Evidencia:* 19 pruebas de `FileDiffView` (la prueba que afirmaba que no había modo completo para borrados se reemplazó por la que lo verifica) y 884 pruebas de frontend, `tsc`, ESLint y Prettier aprobados. No se repitió el E2E nativo: este cambio no toca el spec `file-history`, pero el binario instalado de 0.6.0 no incluye FH-8.
      *Evidencia:* suites de Rust (263), frontend (884), lint, tipos y formato aprobados; `cargo deny` aprobado tras el bump de `libz-sys` (commit aparte); `npm audit --omit=dev` sin vulnerabilidades; build de producción macOS arm64 con firma local válida. E2E nativo completo en macOS (WebKit): 9 specs y 25 pruebas pasando, incluido `file-history`. Límites declarados: lector de pantalla real, Windows nativo, inglés en el recorrido nativo, repositorios superficiales y empaquetados reales, y firma del updater (solo en CI).
      → `docs(file-history): record verification and update product docs`

### Seguimiento histórico de v0.3

Las secciones siguientes conservan decisiones y evidencia de su momento. En caso de
contradicción de alcance/estado, prevalecen el roadmap vigente y la cabecera actual.

### Workspace: pestañas, favoritos y persistencia

Origen: sección 4 del [plan de tres funcionalidades](docs/plan/2026-10-08-plan-tres-funcionalidades.md).
Objetivo: **v0.3.0**. Cada tarea deja la aplicación funcional y verificable, sin adaptadores
temporales ni estado duplicado. Las decisiones que la definen están al final de esta sección.

*Punto de partida (2026-10-13):* `state/session.ts` guarda un único `repository` más la
selección, el reveal y el archivo expandido; `AppShell`, `HistoryView`, `Sidebar` y
`FileDiffView` lo leen. Las consultas ya están indexadas por ruta (`queryKeys.ts`), el
backend ya autoriza por ruta canónica (`AllowedRepos`) y observa un solo repositorio
(`ActiveWatch`). La protección de la caché de clones conserva una sola ruta activa
(`commands/github.rs`). Hay estado de vista en componentes (`CommitSearch`,
`ChangedFilesBrowser`, `sidebarPinned` en `AppShell`), `worktree.ts` usa `keepPreviousData`
(muestra los archivos del proyecto anterior mientras carga el nuevo), la toolbar tiene los
botones de GitHub y de abrir carpeta, y la app usa el menú nativo por defecto de Tauri.

- [x] **WS-1 — Registro backend de repositorios abiertos.** Estado `OpenRepos` en Tauri y un
      comando `sync_open_repositories(paths)` que **reemplaza el conjunto completo** (idempotente:
      no hay apertura y cierre incrementales que puedan desviarse). Lo protegido son las
      **pestañas abiertas**, estén o no ya revalidadas. Las rutas pasan por la misma
      canonicalización que `with_repo`. `clone_github_repository` deja de recibir
      `active_repository_path` y conserva toda entrada de caché presente en el registro, además
      del clon nuevo. Una ruta inexistente se ignora para protección sin error.
      *Pruebas:* un clon abierto en una pestaña inactiva sobrevive a la retención; alias y
      rutas inexistentes; reemplazo del conjunto; bindings regenerados sin deriva.
      → `feat(workspace): protect every open clone from cache retention`

- [x] **WS-2 — Almacén persistente del workspace en Rust.** `workspace.json` en el directorio de
      datos: esquema con `version`, pestañas (ruta, orden, navegación), pestaña activa,
      favoritos y recientes (máximo 20). Un único escritor (cola serializada), escritura a
      archivo temporal en el mismo directorio y reemplazo atómico, límites de tamaño, de
      longitud de ruta y de pestañas (30), y validación al leer. Datos corruptos o de una
      versión futura se conservan como `workspace.json.corrupt-<fecha>` y se arranca vacío con
      el fallo reportado; nunca se pierden en silencio. Comandos `load_workspace` y
      `save_workspace` con tipos Specta. Nada leído de disco autoriza operaciones Git.
      La variable `GITCANVAS_DATA_DIR` sustituye el directorio de datos completo (almacén,
      clones y registros), igual que `GITCANVAS_REPOSITORY` ya sustituye el argumento de
      arranque; `wdio.conf.ts` la apunta a un directorio temporal para que el E2E nunca lea ni
      escriba la sesión real del usuario.
      *Pruebas:* ida y vuelta, escritura interrumpida (el original sigue válido), corrupción,
      versión desconocida, límites, escrituras concurrentes, sustitución del directorio.
      *Decisiones al implementar:* el almacén vive en `gitcanvas-core` (`workspace/`), que ya aloja
      la caché de clones y las credenciales y sigue sin depender de Tauri; los límites (30
      pestañas, 20 recientes, 200 favoritos, 4096 bytes por ruta) son constantes de ese módulo y
      `load_workspace` los devuelve para que la interfaz no guarde otra copia. `save_workspace`
      lleva una `revision` y el almacén omite la que sea más antigua que la última aplicada, igual
      que `sync_open_repositories`, porque dos guardados pueden llegar en otro orden. Los datos
      ilegibles se apartan en `workspace.json.corrupt-<fecha>` (se conservan los 3 más
      recientes) y se informan con `recovery`.
      *Hallazgo durante la ejecución:* `cargo deny` empezó a fallar por cuatro avisos nuevos
      (RUSTSEC-2026-0346 a 0349) en `rustls 0.23.45`, la librería TLS de las llamadas a GitHub; se
      corrigió aparte con `chore(deps): update rustls to 0.23.46 for four tls advisories`
      (`428b2ad`). Dos veces se coló en un commit una eliminación ya preparada en el índice:
      antes de cada commit se revisa `git diff --cached --stat`.
      → `feat(workspace): persist tabs, favorites and recents in a versioned store`

- [x] **WS-3 — Workspace en el frontend.** `state/workspace.ts` reemplaza la sesión global:
      pestañas ordenadas, pestaña activa y una sesión por **raíz canónica del worktree**
      (`RepositoryInfo.path`). La sesión conserva selección, reveal y archivo expandido; las
      acciones se dirigen a una raíz explícita, así un resultado tardío nunca se aplica a la
      pestaña activa por accidente. `useSession` pasa a ser un selector de la sesión activa y
      se migran todos sus consumidores. Tope de **30 pestañas**: superarlo no abre ninguna y
      muestra un aviso traducido que ofrece cerrar una; nunca se cierra una por su cuenta.
      Sin sesión de repositorio global.
      *Pruebas:* las de `session.test.ts` reescritas sobre el workspace; sesiones aisladas;
      acción sobre una pestaña no activa; cerrar la activa elige vecina; tope de 30.
      *Decisiones al implementar:* `state/session.ts` pasa a ser `state/navigation.ts`: el modelo de
      navegación de un proyecto como datos con transiciones puras. `state/workspace.ts` guarda las
      pestañas y la activa; la interfaz lee con `useActiveRepository`, `useNavigation` y
      `useNavigationActions`, y estas últimas quedan **atadas a la raíz que su vista renderizó**, de
      modo que un callback tardío no toca otra pestaña. El tope (30) llega del backend con el
      comando nuevo `get_workspace_limits`, que sale de `LoadedWorkspace` porque no depende de lo
      guardado, y `WorkspaceGate` retiene la interfaz hasta conocerlo. `openProject` ya reutiliza la
      pestaña de un proyecto abierto y el sincronizador de WS-1 envía todas las rutas abiertas.
      *Estado intermedio:* hasta WS-8 no hay barra de pestañas, así que abrir un segundo proyecto
      lo activa pero no se puede volver al primero; `dev` no es publicable hasta entonces.
      → `refactor(workspace): replace the single-repository session with per-tab sessions`

- [x] **WS-4 — Un solo flujo de apertura.** `openProject(info)` es la única puerta: el selector
      nativo, el repositorio de línea de comandos, el clon de GitHub y la restauración. Si la
      raíz ya está abierta, activa su pestaña; dos worktrees del mismo repositorio son pestañas
      distintas; una pestaña nueva va al final. Un repositorio explícito al iniciar se abre y se
      activa sin descartar sesiones ya presentes. La vista de clonado de GitHub pasa a ser
      estado de la aplicación (no de una pestaña): abrirla no altera ninguna sesión. Cada cambio
      de pestañas llama a `sync_open_repositories` (WS-1).
      *Pruebas:* alias y duplicados, worktrees vinculados, apertura desde el clon, inicio con
      argumento y sesión restaurada, sincronización con el backend.
      *Decisiones al implementar:* `openProject` ya existía desde WS-3 con la reutilización de pestañas
      y el sincronizador de WS-1 ya enviaba todas las rutas; WS-4 agrega `openProjectAt(path)`
      (`state/openProject.ts`), la única forma de convertir una carpeta en pestaña, usada por el
      selector, el clon de GitHub y, al llegar WS-11, la restauración. La pestaña se nombra por la
      raíz canónica que responde el backend, nunca por el texto recibido. La vista de GitHub pasa
      al estado del workspace. El repositorio de la línea de comandos se abre siempre junto a las
      pestañas presentes; solo cede si la persona abrió otro proyecto mientras tanto, y cambiar la
      navegación de una pestaña no cuenta como eso.
      → `feat(workspace): route every open through one entry that reuses existing tabs`

- [x] **WS-5 — Estado de vista por proyecto, fuera de los componentes.** Lo que hoy muere al
      cambiar de proyecto pasa a la sesión: consulta de `CommitSearch`, carpetas colapsadas y
      «mostrar todos» de `ChangedFilesBrowser`, ancla de scroll del historial (id de commit) y
      `sidebarPinned`. Solo se monta la vista activa. **Ancla:** se restaura únicamente si el
      commit ya está cargado; si no lo está (típico tras reiniciar, cuando solo existe la
      primera página), el historial empieza arriba y la selección y su panel de detalle se
      conservan, porque el detalle se pide por id. Sin cargas ocultas de páginas. Tamaños de
      panel, tema, idioma y modo de listado siguen siendo preferencias generales.
      *Pruebas:* cambiar de pestaña y volver conserva cada elemento; dos proyectos no comparten
      búsqueda ni carpetas; ancla cargada y no cargada.
      *Decisiones al implementar:* `Navigation` suma `searchQuery`, `collapsedFolders`,
      `showAllCommitFiles`, `historyAnchor` y `sidebarPinned`, con sus transiciones puras;
      `CommitSearch` pasa a ser controlado y `ChangedFilesBrowser` lee y escribe en la pestaña. El
      cuerpo de la ventana y el buscador llevan `key={repository.path}`: al cambiar de proyecto se
      reemplazan, así ningún estado local (scroll, foco, campo a medias) viaja de un proyecto al
      siguiente. El ancla se informa al asentarse el desplazamiento leyendo `scrollTop` del DOM al
      disparar el temporizador (las filas tienen altura fija) y no el estado del virtualizador, que
      se actualiza un cuadro después de una restauración; si la tabla se reemplaza antes de
      asentarse, el movimiento se informa igualmente. La restauración ocurre una vez, cuando hay
      las primeras filas, y cede ante un reveal pendiente. De `Navigation`, solo selección, ancla
      y carpetas colapsadas se guardan en disco (WS-11); el resto vive mientras dura la sesión.
      → `refactor(workspace): keep search, folders and scroll anchor in each tab session`

- [x] **WS-6 — Aislamiento de datos y de operaciones.** Quitar `keepPreviousData` de las
      consultas de `worktree.ts` que cruzan proyectos (los archivos de uno nunca aparecen ni
      habilitan acciones en otro); `useGitActions` pasa a estado por proyecto (aviso,
      ocupado, confirmación y bloqueo de checkout), y su resultado se aplica al proyecto que lo
      inició aunque haya cambiado la pestaña. Una pestaña con checkout, pull o push en curso no
      puede cerrarse. Las claves de consulta se mantienen por repositorio.
      *Pruebas:* respuesta tardía tras cambiar de pestaña; dos acciones en proyectos distintos;
      cierre bloqueado mientras escribe; sin datos del proyecto anterior durante la carga.
      *Decisiones al implementar:* `useGitActions` y sus tipos salen de `components/Toolbar` y pasan a
      `state/gitActions.ts` (comandos) y `state/gitActionState.ts` (modelo puro); el estado vive en
      `Tab.gitActions`. Un `run` único aplica las reglas de toda escritura: no arranca si el
      proyecto ya tiene una acción en curso, siempre limpia la marca de «en curso» y el resultado
      cae en el proyecto que lo inició. Antes, un resultado que llegaba tras cambiar de proyecto se
      descartaba y `busy` bloqueaba al otro proyecto; ahora cada uno tiene el suyo. `closeTab`
      devuelve `"busy"` y no cierra una pestaña que está escribiendo. `keepPreviousData` se
      reemplaza por un placeholder que solo presta la respuesta anterior del mismo proyecto; la
      prueba falla si se vuelve a la versión anterior.
      → `fix(workspace): bind queries and git actions to the project that started them`

- [x] **WS-7 — Observación del proyecto activo y verificación al activar.** Un único watcher y
      poller, solo para la pestaña activa (se reutiliza el control de generaciones); los
      inactivos no consultan. Al activar una pestaña: revalidar identidad con el flujo de
      apertura (que también la **autoriza** si venía de la restauración), releer ramas y etiquetas
      y la huella del árbol de trabajo; las acciones de escritura (checkout, pull, push) quedan
      deshabilitadas hasta terminar. El historial en caché se reutiliza si las referencias no
      cambiaron y se invalida si cambiaron.
      *Pruebas:* solo un watcher vivo tras varios cambios rápidos; referencias iguales
      reutilizan páginas; referencias distintas las invalidan; ruta desaparecida al activar;
      pestaña restaurada se autoriza al activarse.
      *Decisiones al implementar:* `Tab.verification` (`unverified`, `verifying`, `verified`,
      `unreachable`) y `verifyProject`: reabre la ruta con el flujo de apertura (que también la
      autoriza), exige que siga resolviendo a la misma raíz, relee ramas y etiquetas y las compara
      con las del caché; si coinciden conserva todas las páginas de historial ya cargadas y si
      difieren las descarta; el árbol de trabajo se relee siempre. Se ejecuta en cada activación
      (`useVerifyActiveProject`) y no se lanza dos veces para el mismo proyecto. `busy` incluye
      «no verificado», así que checkout, pull y push quedan deshabilitados hasta terminar. La
      consulta de ramas y etiquetas se define una sola vez (`branchesQuery`, `tagsQuery`) y la usan
      las vistas y la verificación. Si falla, la barra muestra el error con «Reintentar»; la
      recuperación completa de una pestaña inaccesible llega con WS-12. Ya había un solo watcher y
      poller, atados a la ruta activa, y los proyectos inactivos no tienen consultas observadas.
      *Observado:* en un E2E completo posterior a recompilar, `local-changes` falló una vez (el
      aviso del archivo desaparecido no llegó en 20 s); no se reprodujo en 8 corridas siguientes,
      con y sin la verificación, y se atribuye al primer arranque de un binario recién generado.
      → `feat(workspace): observe only the active tab and verify it on activation`

- [x] **WS-8 — Barra de pestañas y menú de apertura.** Componente accesible sobre la toolbar:
      pestañas, cierre, desbordamiento y un botón «+» que abre un **menú** (Abrir carpeta…,
      Clonar de GitHub…, Favoritos, Recientes); toda pestaña es un proyecto, no existe una
      pestaña vacía. Cada pestaña muestra su nombre y solo **estado operativo**: indicador de
      escritura en curso y marca de «sin verificar» o «inaccesible»; nada que pueda quedar
      obsoleto. Nombres repetidos se distinguen con la carpeta contenedora y el tooltip muestra la
      ruta completa. Los botones de GitHub y de abrir carpeta salen de la toolbar y quedan en el
      menú y en la pantalla de inicio, sin duplicados. Textos en los catálogos en inglés y
      español, CSS con propiedades lógicas, correcta a 940 px y en ambos temas.
      *Pruebas:* render y cierre, desbordamiento, nombres repetidos, textos largos, test de
      literales y de propiedades lógicas, toolbar sin los botones movidos.
      *Decisiones al implementar:* `TabBar` solo aparece con al menos un proyecto; sin proyectos queda
      la pantalla de inicio, que ahora lleva Abrir carpeta y Clonar de GitHub. La apertura de
      carpeta se extrae a `useOpenFolder` (protección contra un segundo panel, recordar el
      directorio, fallo) y la usan la pantalla de inicio y el menú «+», que nunca están a la vez.
      Las pestañas desbordan con desplazamiento horizontal y un botón «Todos los proyectos
      abiertos» lista todas, sin medir anchos; los nombres repetidos se distinguen con la carpeta
      (`labelTabs`) y, si tampoco basta, con la ruta completa. Los glifos de cerrar, agregar y la
      lista se dibujan con CSS, así que no hay caracteres que traducir. Cada pestaña es un
      `tablist` con tabulación itinerante; flechas y atajos llegan con WS-9.
      *Hallazgo durante la ejecución:* la vista de GitHub se cerraba con el botón de la barra, que
      ya no existe; ahora tiene su propio botón «Volver».
      → `feat(workspace): add an accessible tab bar with an open menu`

- [x] **WS-9 — Reordenar y teclado.** Reordenar por arrastre y por teclado; patrón WAI-ARIA de
      pestañas (`tablist`, foco itinerante, foco visible). Atajos manejados en la página:
      recorrer (Ctrl+Tab y Ctrl+Mayús+Tab), saltar a la pestaña N (⌘/Ctrl+1–8, 9 a la última) y,
      en Windows y Linux, abrir (Ctrl+O) y cerrar (Ctrl+W). No se interceptan al escribir en
      campos de texto. Todos llaman a las mismas acciones del workspace que usa WS-10.
      *Pruebas:* recorrido completo solo con teclado, atajos con foco en un campo, reorden y
      persistencia del orden en la sesión.
      *Decisiones al implementar:* el arrastre usa eventos de puntero, no HTML5 drag and drop: Tauri
      deja `dragDropEnabled` activo por defecto y en WebView2 eso impide los eventos de arrastre
      HTML5. Una pestaña se intercambia cuando el puntero pasa de la mitad de su vecina (con
      histéresis; entrar en ella provocaba oscilaciones con anchos distintos) y se lee de la
      posición en pantalla, así que sirve también de derecha a izquierda. Teclado: flechas y
      Inicio/Fin mueven el foco sin activar (activar comprueba la carpeta, así que pide Enter),
      Alt+flechas reordena, Supr cierra la pestaña enfocada, y los botones de cerrar salen del
      orden de tabulación. Atajos en `shortcuts.ts` (función pura): Ctrl+Tab y ⌘/Ctrl+1–9 también
      funcionan al escribir, porque no significan nada para un campo; Ctrl+O y Ctrl+W no, y en
      macOS les corresponde el menú nativo de WS-10. Las acciones comunes viven en
      `state/tabCommands.ts` para que el menú de macOS las reutilice. `useOpenFolder` sube a
      `AppShell` y se pasa a la barra y a la pantalla de inicio: una sola instancia.
      → `feat(workspace): reorder tabs and drive them from the keyboard`

- [x] **WS-10 — Menú nativo propio en macOS.** El menú por defecto de Tauri liga ⌘W a «Cerrar
      ventana» antes de que la página lo vea, así que cerraría toda la ventana. Se construye un
      menú propio solo en macOS (Aplicación, Archivo con **Abrir** ⌘O y **Cerrar pestaña** ⌘W,
      Edición con los elementos predefinidos para que copiar y pegar sigan funcionando, Ventana)
      cuyos elementos emiten eventos que ejecutan las mismas acciones de WS-9. Los textos salen
      de los catálogos: el frontend los envía con un comando tipado al arrancar y en cada cambio
      de idioma (ADR 0004). Windows y Linux no tienen menú por defecto y siguen con los atajos
      de la página.
      *Pruebas:* comando de etiquetas (todas las claves presentes en ambos idiomas), reconstrucción
      al cambiar de idioma, ⌘W cierra la pestaña y no la ventana; verificación manual en macOS.
      *Decisiones al implementar:* el contenido del menú es dato puro (`menu.rs`: `full_spec`, `initial_spec`)
      y solo `to_native` habla con el sistema, porque `muda` exige el hilo principal y los tests
      corren en otros; el menú inicial no tiene Archivo, así que ⌘W y ⌘O no hacen otra cosa antes de
      conocer el idioma; no existe ningún elemento que cierre la ventana. Los textos salen del
      namespace `menu` y se reenvían al cambiar de idioma (`useNativeMenu`).
      *Pendiente de verificar:* el menú real en macOS (títulos, ⌘O y ⌘W) no se pudo comprobar en
      esta sesión (`osascript` sin permiso de accesibilidad); verificarlo a mano en WS-17.
      → `feat(workspace): own the macos menu so close tab and open use the standard shortcuts`

- [x] **WS-11 — Guardar y restaurar la sesión.** Cambios estructurales (abrir, cerrar, reordenar,
      activar) se guardan de inmediato; la navegación con debounce; todo se vacía al cerrar la
      ventana. Se persisten pestañas, orden, activa y navegación; nunca diffs, historiales ni
      operaciones en curso. Al iniciar se carga el almacén y se abre la pestaña activa por el
      flujo autorizado; las demás se restauran **perezosamente**: aparecen marcadas «sin
      verificar» y su ruta se revalida y autoriza solo cuando se activan (WS-7). Su ruta sí
      entra en `sync_open_repositories` para que su clon no se borre. Lo guardado nunca autoriza
      nada por sí solo.
      *Pruebas:* ida y vuelta con el almacén real, restauración con solo la activa validada,
      activación de una restaurada, ráfaga de navegación produce una sola escritura, vaciado al
      cerrar.
      *Evidencia:* proyección tipada de navegación, escritor serializado con debounce de 300 ms,
      restauración sin autorización y consultas bloqueadas hasta verificar. Cierre y salida del
      sistema pasan por el vaciado; si falla, la ventana permanece abierta. Pruebas de ráfagas,
      cambios durante escritura, fallo y reintento, cierre y restauración; suite frontend y Rust.
      → `feat(workspace): save and restore the session, validating tabs on first use`

- [x] **WS-12 — Pestañas recuperables y fallos de persistencia visibles.** Ruta desaparecida o
      repositorio inaccesible, detectada al activar: la pestaña se conserva con **Reintentar**,
      **Localizar** (elegir otra carpeta; si esa raíz ya está abierta en otra pestaña, se activa
      esa y se cierra la rota) y **Cerrar**. Un fallo de guardado o un almacén corrupto se
      muestra con `ErrorMessage` y la aplicación sigue funcionando en memoria.
      *Pruebas:* cada una de las tres acciones, Localizar hacia una raíz ya abierta, almacén
      corrupto al arrancar, fallo de escritura.
      *Evidencia:* recuperación en la vista principal; Localizar usa autorización y conserva la
      pestaña si falla o se cancela. Un destino abierto se reutiliza sin perder su sesión.
      Aviso de guardado con reintento y aviso de recuperación con ruta del original conservado;
      ambos permiten seguir trabajando. Pruebas de las acciones y de corrupción al iniciar.
      → `feat(workspace): keep unreachable tabs recoverable and surface storage failures`

- [x] **WS-13 — Favoritos y recientes.** Estrella en la pestaña y en el menú; pantalla de inicio
      (cero pestañas) con Abrir carpeta, Clonar de GitHub, favoritos y recientes. Favoritos por
      nombre (nombres repetidos desambiguados con la carpeta), recientes del más nuevo al más
      viejo con tope de 20, un favorito no se repite en recientes, sin reordenamiento manual.
      Favoritos y pestañas son independientes: cerrar una pestaña no borra el favorito. Un
      favorito o reciente cuya ruta no responde se muestra como inaccesible y se puede quitar.
      *Los clones guardados como favorito no se protegen de la retención* (decisión
      explícita): si el clon fue expulsado, la entrada queda inaccesible.
      *Pruebas:* alta, baja, orden, tope de 20, sin duplicados entre listas, persistencia, ruta
      desaparecida.
      *Evidencia:* estrella accesible en cada pestaña y acción por teclado en el menú;
      listas desde el menú y la pantalla de inicio, orden por nombre/último uso,
      desambiguación, límites del backend y errores recuperables. Pruebas de persistencia,
      cierre independiente, tope, orden, duplicados y rutas inaccesibles.
      → `feat(workspace): add favorites and a recent projects list`

- [x] **WS-14 — Liberar recursos al cerrar y acotar los inactivos.** Cerrar una pestaña quita
      su sesión, sus consultas (`removeQueries` por ruta con un helper en `queryKeys.ts`) y su
      entrada en el registro del backend. LRU explícito: se retienen consultas pesadas del
      proyecto activo y de **como máximo cinco** inactivos, además de `gcTime`; la activa nunca
      se expulsa. El presupuesto global de `HistoryReader` (8 instantáneas, 2 000 000 de ids)
      no cambia.
      *Pruebas:* cierre libera todo lo de esa ruta, el sexto inactivo expulsa al más antiguo,
      volver a uno expulsado carga normalmente, el activo nunca se expulsa.
      *Evidencia:* coordinador explícito por activación; retiene datos pesados de la activa y
      cinco inactivas, y solo referencias/huella de las demás. Cerrar elimina todos los tipos
      de consulta de esa raíz; la sincronización existente retira la protección del clon.
      Pruebas del sexto inactivo, reactivación, aislamiento y cierre completo.
      → `perf(workspace): release closed tabs and bound inactive project caches`

- [x] **WS-15 — E2E de varias pestañas.** Dos repositorios de fixture y un directorio de datos
      temporal (WS-2): abrir ambos, alternar sin mezclar historial ni cambios locales, reabrir
      un repositorio ya abierto sin duplicar, cerrar una pestaña, un favorito que sobrevive al
      cierre. Los cuatro specs existentes siguen pasando con su pestaña única.
      *Evidencia (macOS):* cinco specs, once pruebas nativas pasando; dos repositorios
      desechables, restauración inicial, alternancia, reapertura, cierre y favorito persistido
      por el almacén Rust. Capturas de ambos temas a 940×600 tras esperar el reajuste.
      *Hallazgo:* el directorio de datos Rust no aislaba localStorage del WebView; los binarios
      E2E ahora usan modo privado, con guardia Rust. El aviso de limpieza del mock store de
      WDIO aparece después de cerrar su sesión; no es un error de la aplicación.
      → `test(e2e): cover switching, reopening and closing tabs across two repositories`

- [x] **WS-11a — Detalle restaurado fuera de la página cargada.** Consultar metadatos del
      commit por id a través del motor y del flujo autorizado, sin paginar ocultamente.
      Conservar la selección y mostrar error/reintento cuando el objeto desaparezca.
      *Hallazgo:* AppShell solo resolvía la selección en las filas cargadas, aunque WS-5
      indicaba que el detalle se consultaba por id. Añadir prueba sobre un commit fuera del walk.
      *Evidencia:* metadatos inmutables por id, wrapper IPC generado, autorización probada;
      hook sin lectura previa a verificar y sin mezcla entre respuestas tardías. Pruebas
      del motor sobre un objeto fuera del walk y del inspector sin pedir otra página.
      → `fix(workspace): resolve restored commit details independently of history pages`

- [x] **WS-11b — Reinicio nativo después de un fallo de render.** El botón de recuperación
      debe reiniciar el proceso, conservando el último workspace durable. Recargar solo la
      página reinicia secuencias de solicitudes mientras Rust conserva revisiones y watcher.
      El reinicio requiere acción explícita y su fallo permanece visible.
      *Evidencia:* comando tipado de reinicio, adaptador nativo e IPC probado con ejecución
      inocua; el fallback espera si hay una escritura Git y conserva el error si el reinicio
      es rechazado. No recarga el renderer conservando secuencias backend antiguas.
      → `fix(workspace): restart the native process after a render failure`

- [x] **WS-11c — Separar el cierre nativo del arranque.** Clippy detectó que el arranque
      superó el límite de cien líneas al añadir coordinación del cierre. Extraer el manejador
      de salida al módulo nativo de ciclo de vida, sin alterar el comportamiento ni relajar reglas.
      → `refactor(lifecycle): isolate native shutdown routing from application setup`

- [x] **WS-13a — Regreso desde la biblioteca y listas extensas.** Activar una pestaña debe
      volver a su vista incluso si ya era la activa; Favoritos/Recientes no retienen la
      pantalla. La pantalla inicial debe permitir recorrer listas extensas sin ocultar
      controles ni comprimir el contenido. Pruebas de navegación y presentación nativa.
      *Hallazgo:* un argumento de arranque tardío podía volver a robar foco después de
      activar una pestaña existente; ahora también cede ante esa navegación explícita.
      *Evidencia:* activación de la pestaña actual sale de Favoritos/GitHub sin perder
      navegación; el argumento de arranque tardío cede ante activación explícita. Pruebas
      unitarias y E2E a 940×600 recorriendo doscientos favoritos hasta la última fila,
      sin desbordamiento horizontal ni controles inaccesibles.
      → `fix(workspace): return to tab views and keep project lists scrollable`

- [x] **WS-8a — Desbordamiento con treinta pestañas.** Acotar el menú a la ventana
      según dimensiones reales y permitir desplazamiento interior sin cerrarlo. Mantener
      el cierre al desplazarse fuera y el recorrido completo por teclado. Prueba unitaria
      y nativa con treinta pestañas restauradas.
      *Evidencia:* menú medido y acotado, scroll interior y teclado hasta la última fila;
      pruebas con treinta pestañas restauradas a 940×600. Los E2E comprueban título,
      contenido, ausencia de overlay y captura de errores/avisos del renderer.
      → `fix(workspace): bound overflow menus and preserve internal scrolling`

- [x] **WS-7a — Barrera de escritura síncrona al activar.** Marcar el destino pendiente
      antes de los efectos de React, incluida la vecina al cerrar y una recuperación.
      La comprobación espera una lectura explícita de la huella local, sin confiar en
      invalidar una consulta que todavía no tiene observadores. El ejecutor de escrituras
      también comprueba la verificación, para que un callback
      imperativo tardío no pueda omitir la barrera de la interfaz.
      *Evidencia:* activación, cierre y recuperación bloquean antes de los efectos;
      el ejecutor rechaza callbacks imperativos sin verificación. La huella local se espera
      explícitamente antes de habilitar. Pruebas de barrera, recuperación y lectura pendiente.
      → `fix(workspace): gate tab activation before asynchronous verification`

- [x] **WS-1a — Dependencias de caché y protección pendiente.** Resolver el directorio
      Git común de worktrees externos y la entrada contenedora de proyectos anidados.
      Una sincronización pendiente o metadatos irresolubles no permiten limpieza; la
      reparación de una entrada usada tampoco puede eliminar trabajo local.
      *Evidencia:* consulta del Git común con Git2, protección de contenedores anidados y
      rechazo de metadatos inciertos; marca de revisión recibida antes de esperar el permiso
      y comprobación de cambios durante la consulta. La reparación consulta protección antes
      de eliminar. Pruebas de worktree externo, informe pendiente y trabajo local conservado.
      → `fix(workspace): protect shared clone metadata and block unsafe cache replacement`

- [x] **WS-16 — Documentación.** ADR 0006 (workspace, identidad por raíz, almacén, restauración
      perezosa, menú de macOS y decisiones de este plan), ARCHITECTURE, CONTEXT (observación y
      registro de repositorios abiertos), PRODUCT, DESIGN (barra de pestañas), README, CLAUDE.md
      (el estado ya no es una sesión única) y CHANGELOG.
      *Evidencia:* ADR 0006 y documentación de arquitectura, producto, diseño, entrada de
      sesiones, README, snapshot y ficha sincronizados; CHANGELOG en Unreleased sin bump.
      Se distingue la implementación local de los instaladores v0.2.0 publicados.
      → `docs(workspace): record the tabs, favorites and persistence decisions in adr 0006`

- [ ] **WS-17** — tarea abierta, movida a la cola vigente de `TASKS.md`; no se registra aquí hasta cerrarse.

### Endurecimiento previo a v0.3.0

Origen: auditoría del 2026-10-14 sobre `dev` (706 pruebas, matriz remota todavía sin correr).

- [x] **HRD-1 — Salida con plazo.** Si la interfaz no responde, cerrar la ventana (botón rojo o
      ⌘Q) no debe dejar la aplicación colgada. La interfaz confirma la petición de cierre con un
      comando que no pasa por las compuertas (una clonación larga las ocupa) y, si no llega en el
      plazo, el backend destruye la ventana. Un plazo vencido deja constancia en el registro.
      *Decisiones al implementar:* el cierre se vigila en `WindowEvent::CloseRequested`, no en
      `ExitRequested`, así que cubre el botón rojo, ⌘Q y el cierre pedido por la propia interfaz.
      `ShutdownGate` numera cada petición: una petición nueva releva a la vigilancia anterior y una
      confirmación llegada antes de empezar a esperar no se pierde. El plazo (3 s) es solo para
      *responder*; guardar no tiene plazo, porque lo acota el backend y un fallo deja la ventana
      abierta con el error visible. `acknowledge_shutdown` es la primera excepción a las
      compuertas de lectura y escritura, con su motivo en la prueba de invariantes.
      *Sin verificar en la aplicación real:* provocar un renderizador bloqueado exige permisos de
      accesibilidad que no hay en esta sesión; la lógica está cubierta por pruebas de la compuerta.
      → `fix(lifecycle): destroy the window when the interface never answers a close request`

- [x] **HRD-2 — Tabla de historial a ancho mínimo.** A 940×600 con el inspector abierto, hash y
      fecha desplazan el resumen del commit hasta hacerlo desaparecer. La tabla decide por su
      propio ancho (consulta de contenedor), no por el de la ventana: el resumen conserva un
      mínimo y las columnas secundarias ceden antes.
      *Decisiones al implementar:* la tabla es un contenedor (`container: commits / inline-size`) y
      sus filas cambian por su ancho, no por el de la ventana. Ceden, en este orden, el hash
      (760 px), el nombre del autor, con las iniciales (600 px), y la fecha (460 px); la lista de
      pistas se repite en cada paso porque una pista vacía conserva su espacio. El resumen no baja
      de 12 caracteres y los distintivos de ramas se encogen antes. Verificado a 940×600 con ambos
      paneles; `responsive.test.ts` fija el contrato del CSS.
      → `fix(history): keep the commit summary readable when the table is narrow`

- [x] **HRD-3 — Reemplazo de clones sin carrera.** La decisión de reemplazar una entrada de la
      caché lee las pestañas abiertas y la abre después otra pestaña. El registro de abiertos y
      el reemplazo se coordinan con el mismo cierre de entrada, de modo que abrir y reemplazar no
      se cruzan.
      *Decisiones al implementar:* la decisión y el borrado pasan a ser un solo paso. El núcleo recibe
      un `RemoveGuard`: se le entrega el borrado, no se le pregunta para actuar después, así que
      quien sabe qué entradas están en uso puede mantener esa respuesta mientras dura el borrado.
      `OpenRepos::remove_unless_open` comprueba que la entrada no esté abierta, la reclama contra la
      misma revisión del conjunto (si un reporte aplicó entre medias, no borra) y ejecuta el
      borrado **sin retener el registro**, que las marcas de petición necesitan sin esperar; mientras
      dura, los reportes de pestañas esperan (`Condvar`) y después encuentran la entrada ya
      ausente. Sirve igual al reemplazo de un clon ajeno y a cada expulsión de la retención, que
      ya no calcula una lista de protegidas por adelantado.
      → `fix(clone): make the replace decision and tab registration mutually exclusive`

- [x] **HRD-4 — Dividir el store del workspace.** `state/workspace.ts` mezcla pestañas,
      favoritos, recientes, errores de almacenamiento, vista de biblioteca y avisos. Se separa
      por responsabilidad, con un único punto de composición y sin cambiar su contrato.
      *Decisiones al implementar:* `state/workspace.ts` pasa de 498 a 162 líneas y se compone de cinco
      porciones en `state/workspaceStore/` (pestañas, biblioteca, vistas a pantalla completa,
      almacenamiento y límites). Sigue siendo **un** almacén con el mismo contrato: usar un
      proyecto toca pestañas, recientes y vistas a la vez y esas actualizaciones deben aterrizar
      juntas, así que las porciones se comparten solo funciones puras (`recentsAfterVisit`,
      `NO_FULL_VIEW`, `prepareActivation`) y cada acción hace un único `set`.
      *Hallazgo durante la ejecución:* activar una pestaña con los límites aún desconocidos
      vaciaba los recientes (`slice(0, 0)`); ahora la lista se conserva.
      → `refactor(workspace): split the workspace store into focused slices`

- [x] **HRD-5 — Ruido visual y menú «+».** La marca «sin comprobar» sale de las pestañas
      restauradas (el estado sigue en el tooltip y en la verificación); el menú «+» agrupa sus
      acciones y muestra el atajo de Abrir.
      *Decisiones al implementar:* **la decisión 4 de la serie WS cambia:** una pestaña «sin verificar» ya
      no lleva marca. Tras restaurar, todas lo están hasta que se muestran y cada activación la
      vuelve a marcar un instante, así que la marca era ruido y parpadeo, no información; quedan
      solo «escribiendo» e «inaccesible», lo que pide atención. `MenuItem` gana `shortcut` y
      `startsGroup` (separador con `role="separator"`), y el atajo se anuncia con
      `aria-keyshortcuts` en lugar de repetirse en el nombre accesible.
      → `refactor(tabs): quiet the unverified mark and group the open menu`

- [x] **HRD-6 — Reabrir la pestaña cerrada.** Una pila acotada de pestañas cerradas con su
      navegación; ⌘/Ctrl+Mayús+T la saca. El menú nativo de macOS la ofrece también.
      *Decisiones al implementar:* porción propia (`closedTabsSlice`): pila de diez pestañas cerradas, la más
      nueva primero y cada proyecto una vez, que `closeTab` alimenta en la misma actualización que
      el cierre y que **no se guarda en disco** (es memoria de la sesión). Reabrir devuelve la
      selección, la búsqueda y las carpetas, y la pestaña vuelve «sin verificar», porque la carpeta
      pudo cambiar; un proyecto que ya se abrió por otro camino se descarta de la pila y, con el
      tope de pestañas alcanzado, se avisa sin perder la entrada. Atajo Ctrl+Mayús+T (⇧⌘T en el menú
      nativo de macOS, que ya es dueño de ese acorde) y una entrada del menú «+» que solo existe si
      hay algo que reabrir.
      → `feat(workspace): reopen the most recently closed tab`

- [x] **HRD-7 — Menú contextual de pestaña.** Cerrar, cerrar las demás, cerrar las de la derecha
      y copiar la ruta; también con la tecla de menú. «Mostrar en el explorador» queda fuera a
      propósito: exigiría lanzar procesos (prohibido por Clippy) o ampliar los permisos del
      webview con un plugin.
      *Decisiones al implementar:* el menú se abre con `contextmenu`, que también lo que genera la tecla de
      menú o Mayús+F10 sobre una pestaña enfocada, así que no hay un camino aparte para teclado.
      Solo ofrece lo que haría algo («cerrar las otras» exige otras pestañas, «a la derecha» exige
      pestañas después). `closeOtherTabs` activa primero la pestaña elegida y `closeTabsAfter` solo
      la activa si la activa estaba entre las cerradas; ambas respetan una pestaña que escribe y
      alimentan la pila de reabrir. El fallo del portapapeles es un aviso (`notify`,
      `pathCopyFailed`), no un silencio.
      → `feat(tabs): add a tab context menu with close others and copy path`

- [x] **HRD-8 — Soltar una carpeta en la ventana.** La ruta soltada pasa por `openProjectAt`,
      que la valida en el backend como cualquier otra; nada soltado concede acceso.
      → `feat(workspace): open a folder dropped on the window`
      *Decisiones al implementar:* el evento de arrastre del SO llega con `getCurrentWebview().onDragDropEvent`
      (basta el permiso `core:event:default`); `useDroppedFolders` devuelve si hay un arrastre encima y
      `AppShell` muestra un aviso mientras tanto. `openDropped` abre las rutas en orden y se detiene al
      llegar al límite de pestañas; se ignora mientras otra apertura está en curso. La instancia de
      `UnreachableProject` no escucha soltados. Si el registro del listener falla, la app sigue sin
      esa función. *Observación:* el E2E `local-changes` falló una vez tras una compilación nueva (también
      en WS-7) y no se reprodujo en cuatro ejecuciones posteriores, ni con los logs capturados.

- [x] **HRD-9 — CHANGELOG y documentación.** Entradas en términos de lo que nota la persona;
      ADR 0006, ARCHITECTURE y DESIGN al día con la salida con plazo, las porciones del store y
      los casos de uso nuevos.
      → `docs(changelog): describe the unreleased changes in terms of what people notice`
      *Decisiones al implementar:* el CHANGELOG nombra capacidades y arreglos que la persona nota, sin
      clases internas; ADR 0006, ARCHITECTURE y DESIGN recogen la salida con plazo, las porciones del
      store, el borrado con `RemoveGuard` y los casos de uso de pestañas.

#### Decisiones cerradas (2026-10-14)

1. **El idioma, el tema y los tamaños de panel siguen en `localStorage`.** El ADR 0004 exige
   resolver el idioma antes del primer render y esa lectura es síncrona. El almacén de Rust
   guarda solo workspace, favoritos y recientes.
2. **Tope de 30 pestañas**, con aviso claro; nunca se cierra una por su cuenta.
3. **Restauración perezosa:** al arrancar solo se valida la pestaña activa; las demás se
   revalidan y autorizan al activarse y mientras tanto se marcan «sin verificar».
4. **Las pestañas muestran solo estado operativo** (escribiendo, sin verificar, inaccesible):
   rama y cambios locales de una pestaña inactiva podrían ser falsos.
5. **El «+» abre un menú y toda pestaña es un proyecto.** No existe la pestaña vacía.
6. **Los botones de GitHub y de abrir carpeta salen de la toolbar** y quedan en el menú «+» y en la
   pantalla de inicio.
7. **La retención de clones protege solo las pestañas abiertas.** Un favorito o reciente cuyo
   clon fue expulsado queda inaccesible (alternativa descartada: proteger favoritos).
8. **macOS recibe un menú nativo propio** con textos de los catálogos, para que ⌘W cierre la
   pestaña y ⌘O abra.
9. **El ancla del historial se restaura solo si su commit está cargado;** si no, el historial
   empieza arriba y la selección se conserva.
10. **LRU explícito de cinco pestañas inactivas** además de `gcTime`.
11. **Favoritos por nombre, recientes por último uso, sin duplicados y sin orden manual.**
12. **Los borradores de commit no entran en la 0.3** (todavía no existe la función); el
    esquema versionado deja espacio. Quedan fuera también la exclusión mutua de escrituras y
    los commits desde la interfaz (v0.4), y reabrir una pestaña cerrada.


## v0.7 — Inspección de stash (ST-0–ST-8)

- [x] **Entrega implementada y verificada localmente en macOS, 2026-11-09.** Listado
      compartido, comparación y lectura acotadas, IPC autorizado, observación del stash,
      estado aislado por pestaña, sección/inspector/diff y cinco recorridos E2E. La suite
      frontend final pasó 909 pruebas; Rust, lint, tipos, formato, auditorías y build
      quedaron aprobados con los límites anotados. Capturas y matriz en
      [verificación v0.7](docs/verification/v0.7.md). Linux/Windows nativos y lector de
      pantalla real siguen sin verificar. Sin bump, tag, push ni publicación.

## v0.7 — Motor de listado de stash (ST-1)

- [x] **ST-1 — Listado estable, búsqueda y paginación.** Completada el 2026-11-08.
      Lectura acotada y de solo lectura del reflog compartido; búsqueda sobre todo
      el snapshot, selección por OID y cursores ligados a raíz, revisión y búsqueda.
      Módulos separados para contrato/paginación, registros y snapshot; identidad
      de archivo compartida con cambios locales. Sin IPC ni interfaz todavía.
      Treinta y tres pruebas nuevas; workspace: 297 aprobadas, dos benchmarks
      omitidos por defecto. Benchmark stash ejecutado aparte en release: 22,39 ms
      para 20.000 entradas. Clippy estricto, formato y bindings aprobados.
      Evidencia y límites: [verificación v0.7](docs/verification/v0.7.md).
      → `feat(core): add bounded revisioned stash listing and search` (`f2a0152`).

## v0.7 — Comparaciones y contenido de stash (ST-2)

- [x] **ST-2 — Comparaciones y contenido inmutable.** Completada el 2026-11-08.
      W/H/I/U, claves exactas, resúmenes y lecturas compartidas, sin escrituras.
      Veinticuatro pruebas nuevas; suite del motor: 264 aprobadas. Medición de
      5.000 archivos: página inicial 154,18 ms y un parche 135,37 ms. Evidencia y
      memoria en [verificación v0.7](docs/verification/v0.7.md).
      → `refactor(core): share exact delta and header-bounded blob readers` (`c1ef95c`).
      → `feat(core): inspect saved stash states with bounded diff and content` (`4eeec7b`).

## ✅ Fase G — Bootstrap del repositorio (6/6)

- [x] **G-1 — Inicializar el repositorio.** `git init -b main`. `main` es el punto de
      partida del proyecto y el único commit propio que va a recibir es el inicial.

- [x] **G-2 — Archivos raíz.** `.gitignore`, `.editorconfig` (4 espacios Rust / 2 JS-TS,
      per `~/Developer/AGENTS.md`), `README.md` con las limitaciones conocidas escritas
      de entrada, `CHANGELOG.md` con `[Unreleased]` vacío, `CLAUDE.md` y este archivo.
      Sin `LICENSE`: el asset es privado, y publicar sin licencia es exactamente lo que
      significa "todos los derechos reservados".

- [x] **G-3 — Commit inicial en `main`.** Incluye `docs/` intacto y el plan rector en
      `docs/plans/`. 11 archivos; `.DS_Store` excluido por `.gitignore`.
      → `chore: initialize the repository` (`6c8b765`)

- [x] **G-4 — Remoto privado en GitHub.** https://github.com/dcardenasl/gitcanvas —
      privado, con `main` publicada.

- [x] **G-5 — Guard contra push a `main`.** Hook `pre-push` en la raíz +
      `scripts/install-git-hooks.sh` (sync, no solo copia: un hook borrado del repo se
      borra de `.git/hooks`). Rechaza cualquier push a `refs/heads/main`, con escape
      hatch explícito `ALLOW_MAIN_PUSH=1`. No estorba al release: `gh pr merge` mergea
      del lado del servidor y el tag va a `refs/tags/*`.
      *Hallazgo durante la ejecución:* la tarea original era proteger `main` en GitHub,
      pero **tanto la protección clásica de ramas como los rulesets devuelven 403 en un
      repo privado del plan gratuito** ("Upgrade to GitHub Pro or make this repository
      public"). Queda como decisión de David: GitHub Pro, o repo público. Mientras tanto
      la regla se hace cumplir localmente, que es lo único que sí está garantizado hoy.
      El instalador de hooks se adelantó desde F0-7 a esta tarea porque el guard lo
      necesitaba; F0-7 queda reducido a agregar el hook de estilo `pre-commit`.
      → `chore(hooks): add the pre-push guard against pushing to main`

- [x] **G-6 — Rama `dev` y cierre del bootstrap.** `dev` creada desde `main` y publicada
      con upstream. Todo el trabajo posterior va a `dev`.
      → `docs(tasks): close the repository bootstrap tasks`

---

## ✅ Fase 0 — Cimientos (10/10)

> Que build, lint, tipos, tests, hooks, CI y generación de bindings funcionen **antes**
> de la primera línea de lógica de negocio.
>
> **Prerrequisito:** Rust no está instalado en esta máquina. Lo corre David:
> `curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y && source "$HOME/.cargo/env" && rustup component add clippy rustfmt`

- [x] **F0-1 — Scaffold Tauri v2.** `npm create tauri-app@latest` (React 19 + TS 6 +
      Vite 8) en un directorio temporal y fusionado en la raíz, para no pisar `docs/`.
      Del scaffold se retiró todo el demo antes del primer commit —comando `greet`,
      plugin `opener` y su permiso, logos, y el `@ts-expect-error` de `vite.config.ts`
      (reemplazado por `@types/node`, que es la dependencia que faltaba de verdad)— para
      que el árbol no arranque con código muerto. Identidad puesta: `productName`
      `GitCanvas`, ventana 1280×800 con mínimos, y arranque que reporta el error y sale
      en vez de `expect()`.
      *Hallazgo durante la ejecución:* `npm` está aliaseado a `pnpm` en el zsh de David,
      así que el primer install generó `pnpm-lock.yaml`. Los 10 proyectos JS del
      workspace usan `package-lock.json` y el CI de `ci4-website-suite` cachea npm, así
      que el alias es accidental. Resuelto declarando `"packageManager": "npm@10.9.8"` en
      `package.json`: el gestor queda fijado en el repo y deja de depender de cómo esté
      configurado el shell de quien buildea.
      *Segundo hallazgo:* el install falló con `ENOSPC` — el disco estaba al 100% (127 MB
      libres de 460 GB). Resuelto por David liberando caché.
      → `chore(scaffold): add the tauri v2 app with react and typescript`

- [x] **F0-2 — Workspace Rust.** `crates/gitcanvas-core` sin `tauri` entre sus
      dependencias; `src-tauri` pasa a depender de él y queda como capa de IPC. Versiones
      y perfiles centralizados en `[workspace.package]` y `[workspace.dependencies]`, así
      que no hay dos sitios donde una versión pueda divergir.
      *Verificado:* se agregó temporalmente `tauri::Wry` dentro del crate core y el
      compilador lo rechazó — `use of unresolved module or unlinked crate 'tauri'`. La
      frontera del delta D1 la aplica el grafo de dependencias, no la revisión. Build
      completo del workspace limpio en 43 s (Tauri 2.11.5, Rust 1.98.1).
      → `refactor(rust): extract the git domain into the gitcanvas-core crate`

- [x] **F0-3 — TypeScript estricto y frontera de imports.** `strict`,
      `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`,
      `noImplicitReturns`, `verbatimModuleSyntax`. ESLint plano con
      `strictTypeChecked` + `stylisticTypeChecked`, `no-explicit-any: error`, y las
      reglas de frontera de `lib/graph-layout/**` (delta D10). Prettier con
      `eslint-config-prettier` al final para que no compitan.
      *Endurecido respecto del plan:* la regla original listaba `components/`, `state/`
      y `bindings.ts`, pero eso deja pasar cualquier archivo nuevo en la raíz de `src/`
      —`../../App` entraba sin problema—. Se reemplazó por el invariante real:
      graph-layout no importa **nada fuera de su propio directorio** (`..`, `../*`,
      `../**`), más el bloqueo explícito de React, `@tauri-apps/*` y los globales del
      DOM. Verificado con una sonda de 4 importaciones prohibidas: las 4 fallan.
      *Hallazgo durante la ejecución:* Prettier reformateó `docs/` y todos los `.md` en
      la primera pasada, incluido `mockup.html` (611 líneas alteradas). Revertido y
      añadido a `.prettierignore`: son prosa y un artefacto de referencia, no código.
      → `chore(ts): enable strict typescript and the graph-layout import boundary`

- [x] **F0-4 — Lints de Rust.** `clippy::all` + `clippy::pedantic` como warning y
      `unwrap_used`, `expect_used`, `panic`, `indexing_slicing` como **deny**, definidos
      una sola vez en `[workspace.lints]` y heredados con `[lints] workspace = true`.
      Más `unsafe_code = "forbid"`. Los tests se eximen con `cfg_attr(test, allow(...))`
      en la raíz del crate: ahí un assert que revienta *es* el punto.
      *Verificado uno por uno:* sonda de `unwrap()`, `expect()`, `panic!()` e indexación
      cruda — los cuatro lints disparan. El delta D3 deja de ser una aspiración.
      *Hallazgos durante la ejecución:* (1) pedantic exigía backticks alrededor de
      "GitCanvas" en los doc comments; resuelto con `doc-valid-idents` en `clippy.toml`,
      que le enseña el vocabulario del proyecto una vez en lugar de deformar cada
      comentario. (2) Dos errores reales de pedantic en el código del scaffold —
      `build.rs` y `main.rs` sin punto y coma final. Corregidos, no silenciados.
      → `chore(rust): enable clippy pedantic and deny unwrap, expect and panic`

- [x] **F0-5 — Comando `ping` y bindings tipados.** `tauri-specta`, `specta` y
      `specta-typescript` pineados a versión exacta (delta D10). `ping` devuelve un
      struct `AppInfo`, no un string, para ejercitar la generación de structs que es la
      forma que van a tener todos los payloads reales. Frontend conectado a través de
      `src/lib/ipc/`, no importando `bindings.ts` directo: cuando cambie una firma se
      rompe un archivo, no todos los llamadores.
      *Desvío del plan:* el plan fijaba `2.0.0-rc.21`; la versión publicada actual es
      **rc.25**. Se usa la actual, igual pineada con `=`.
      *Endurecido respecto del plan:* el plan exportaba los bindings solo bajo
      `cfg(debug_assertions)` al **ejecutar** la app, lo que exige una ventana y por lo
      tanto no sirve en CI. Se agregó un test que llama al mismo `specta_builder()` y
      exporta: `cargo test` regenera el contrato de forma headless, y el chequeo de
      drift del delta D6 se vuelve un `git diff --exit-code`. Ambos caminos usan el
      mismo builder, así que no pueden divergir.
      *Hallazgos durante la ejecución:* (1) `collect_commands!` no resuelve si el
      comando se re-exporta con un `pub use` puntual — genera items ocultos junto a la
      función, así que el módulo se deja público y se referencia por ruta completa.
      (2) `tauri_specta::Builder` necesita su parámetro de runtime explícito.
      (3) El `unwrap()` del test de bindings fue rechazado por el lint de F0-4, que era
      exactamente su trabajo; resuelto con la misma exención de tests que usa core.
      *Verificado:* `tauri dev` levanta la ventana y la app arranca sin errores.
      → `feat(ipc): add the ping command and generate the typed bindings`

- [x] **F0-6 — Test del roundtrip IPC.** Test headless con `tauri::test`: construye una
      app real, despacha un `InvokeRequest` de verdad y verifica que la respuesta
      deserializa como `AppInfo` con los valores correctos. Registrar un comando y
      olvidarse de exponerlo compila perfecto y falla solo en runtime; esto lo atrapa.
      *Endurecido respecto del plan:* usa `app_context()` —el contexto real, con el
      archivo de capabilities— en vez de `mock_context(noop_assets())`, así que un
      comando que la ACL denegaría en la app publicada tampoco pasa acá.
      *Hallazgos durante la ejecución:* (1) `generate_context!` solo puede expandirse una
      vez por crate (duplica el símbolo `_EMBED_INFO_PLIST`); extraído a `app_context()`,
      que comparten la app y el test. (2) `specta_builder()` se hizo genérico sobre el
      runtime para que el test ejercite el mismo registro que la app, no una copia.
      (3) El request fallaba con `ping not allowed. Plugin not found` usando
      `http://tauri.localhost`, que es el esquema de Windows y Linux; en macOS el webview
      sirve desde `tauri://localhost` y la ACL rechaza el otro como origen desconocido.
      → `test(ipc): cover the ping command roundtrip`

- [x] **F0-7 — Hook de pre-commit.** `cargo fmt --check`, `eslint` y `prettier --check`,
      enganchado al `prepare` de npm para que se instale solo con `npm install`. Cada
      fallo conserva el diagnóstico original y muestra el siguiente paso para corregirlo.
      Los hooks no corren en shell interactiva, así que el PATH de cargo y Homebrew se
      arma explícitamente en vez de confiar en que se cargue un perfil.
      *Verificado entonces (hook original, antes de limitarlo a archivos staged):* sonda
      en los tres frentes —Rust mal formateado, un `any` de TypeScript y formato de
      Prettier—; los tres detienen el commit. Con el árbol limpio medía **2,05 s**.
      → `chore(hooks): add the pre-commit style hook`

- [x] **F0-8 — Workflows de CI.** `dev-check.yml` (push a `dev`: typecheck, lint,
      format, vitest y `cargo test -p gitcanvas-core`, solo ubuntu, sin instalar las
      librerías de sistema de Tauri porque el motor git no las necesita) y `quality.yml`
      (PR a `main`: matriz ubuntu/macos/windows con fmt, clippy `-D warnings`, tests,
      cobertura, drift de bindings y `tauri build`). Deltas D6 y D9.
      *Ampliación de alcance:* se configuró vitest en esta misma tarea. El CI llama a
      `npm run test` y ese script no existía; un workflow que referencia un script
      inexistente es un workflow roto. Entorno `node` por defecto —así el graph-layout
      no puede tocar el DOM ni por accidente— y los umbrales de cobertura del 90% ya
      declarados como glob sobre `src/lib/graph-layout/**`.
      *Verificado:* ambos workflows parsean con un parser YAML real. Y el chequeo de
      drift se probó de verdad: se agregó un campo al struct en Rust, `cargo test`
      regeneró `bindings.ts` y `git diff --exit-code` falló. El delta D6 deja de ser una
      casilla que alguien tilda.
      *Hallazgos durante la ejecución:* (1) Se comprobó que `generate_context!` **no**
      exige que exista `dist/` al compilar, así que los pasos de cargo no dependen del
      build del frontend. Solo `tauri build` lo necesita. (2) El hook de F0-7 detuvo
      este mismo commit: `coverage/` estaba en `.gitignore` pero no en los ignores de
      ESLint ni de Prettier, y lintear el reporte HTML generado reventaba con un error
      de type information. Habría roto el CI en el primer PR.
      → `ci: add the dev push check and the pull request quality matrix`

- [x] **F0-9 — Workflow de release.** Tag `v*.*.*` → extrae la sección del CHANGELOG →
      crea el Release. La extracción es el mismo `awk` de `ci4-website-suite`, que ya
      está probado en producción, y las notas se escriben a un archivo antes de pasarlas
      a `gh` para que el contenido del CHANGELOG no pueda inyectar shell.
      *Ampliado respecto de la referencia:* tres jobs en vez de uno. `create-release`
      publica en **borrador**, `bundle` construye instaladores en macOS (arm64 e Intel),
      Linux y Windows con `tauri-action` y los adjunta, y `publish` recién entonces lo
      saca de borrador — así nadie descarga un release al que le falta su plataforma.
      La firma de código queda fuera del MVP, pero el job `bundle` es exactamente donde
      va: agregar los secretos ahí es todo el cambio, sin reestructurar nada.
      *Verificado:* la extracción del CHANGELOG probada en los 4 casos —una versión del
      medio, la primera de la lista, una inexistente y `[Unreleased]` vacío—. Los dos
      últimos devuelven vacío, que es lo que hace abortar el workflow en vez de publicar
      un release sin notas.
      → `ci: add the changelog-driven release workflow`

- [x] **F0-10 — Nota de arquitectura.** `ARCHITECTURE.md`: el diagrama de capas, las
      tres fronteras con el mecanismo exacto que hace fallar el build en cada una, las
      reglas del código Rust, por qué el layout vive en TypeScript y no en Rust, y la
      tabla de qué corre en cada momento. Escrito para quien abra el repo sin contexto.
      → `docs: add the architecture note`

**Hecho cuando:** `cargo clippy --all-targets -- -D warnings` limpio · `npm run typecheck`
y `npm run lint` limpios · CI verde en los 3 SO · la ventana abre y `ping` hace roundtrip
Rust → TypeScript.

---

### Mantenimiento posterior a la fase

- [x] **F0-11 — Actions al día.** La primera corrida verde de `dev-check` anotó que
      `actions/checkout@v4` y `setup-node@v4` apuntan a Node 20, deprecado y forzado a
      correr sobre Node 24. Subidas a `@v7` en los tres workflows antes de que la
      deprecación se convierta en una falla.
      → `ci: bump the deprecated node 20 actions to v7`

---

- [x] **F0-12 — Alinear deployment target de macOS.** Fijar macOS 11.0 para Rust y
      las dependencias C vendorizadas. La primera compilación con libgit2/OpenSSL
      mostró objetos compilados para 13.1 enlazados contra el target 11.0 de Tauri.
      Se elimina la divergencia de toolchains en lugar de silenciar el linker.
      → `fix(build): align the macos deployment target for vendored libraries`

---

## ✅ Fase 1 — Motor de datos Git (11/11)

> Dado un path local, obtener commits, branches y tags de forma correcta y predecible,
> sin bloquear la UI, sin importar el tamaño del repositorio.

- [x] **F1-1 — `AppError` y validación de repositorio.** Enum único con `thiserror` +
      `serde` + `specta::Type`, y `From<git2::Error>` que convierte el mensaje a String
      (nunca serializa el objeto crudo). `ActiveRepo` solo se construye a través de la
      validación —canonicalizar, existe, contiene `.git`—, así que un path inválido es
      irrepresentable en vez de "validado en algún lado".
      → `feat(core): add the app error type and canonical repository validation`

- [x] **F1-2 — Tests de validación.** Fixtures en directorios temporales creados con la
      API de `git2`, nunca repos `.git` versionados en el proyecto.
      → `test(core): cover repository validation with temporary fixtures`

- [x] **F1-3 — Historial paginado por cursor.** Revwalk con
      `Sort::TOPOLOGICAL | Sort::TIME`, máximo 500 commits por página, cursor = SHA del
      último commit visto. Por cursor y no por offset: un offset produce bugs
      intermitentes si el historial cambia entre llamadas.
      *Hallazgo durante la ejecución:* un SHA no representa la frontera de ramas de
      un recorrido topológico. Cada página devuelve también sus raíces originales;
      las siguientes las reutilizan para no perder ramas ni duplicar commits cuando
      cambian las refs. No hay offsets ni handles compartidos.
      → `feat(core): add the cursor-paginated commit history walk`

- [x] **F1-4 — Tests de historial.** Lineal, un merge, branches divergentes, octopus,
      HEAD desprendido, repo vacío y el límite exacto de página.
      → `test(core): cover linear, merge, diverged and detached head histories`

- [x] **F1-5 — Resolución de refs.** Branches locales, remotas y tags, con `is_head`.
      → `feat(core): resolve local branches, remote branches and tags`

- [x] **F1-6 — Tests de refs.**
      → `test(core): cover ref resolution against the fixture repositories`

- [x] **F1-7 — Comandos IPC.** `open_repository`, `validate_repository`, `get_commits`,
      `get_branches`, `get_tags`. **Todos dentro de `spawn_blocking`**: `git2` es
      bloqueante y sin eso un repo grande congela la UI entera.
      *Hallazgo durante la ejecución:* cada petición lleva la identidad canónica del
      repo para que cambiar la selección durante una lectura no mezcle resultados.
      No se comparte la selección ni handles Git. F1-11 añade solo una caché acotada
      de SHAs. Los timestamps viajan
      como segundos decimales en String para preservar todo el rango i64 de Git.
      → `feat(ipc): expose the repository, history and refs commands`

- [x] **F1-8 — Tests de la capa de comandos.**
      → `test(ipc): cover the command layer against a temporary repository`

- [x] **F1-9 — Logging estructurado.** `tracing` a archivo rotativo en el directorio de
      datos de la app, para diagnosticar sin reproducir el bug en vivo.
      → `feat(app): add structured tracing to a rotating log file`

- [x] **F1-11 — Caché acotada del recorrido.** Hallazgo de las mediciones: el
      revwalk topológico vuelve a leer todos los ancestros en cada página. Conservar
      solo SHAs inmutables, por path y raíces, con LRU de ocho snapshots y 100.000
      commits totales. Nunca conservar handles Git ni resultados de repos distintos.
      → `perf(core): cache immutable history walks with bounded lru retention`

- [x] **F1-10 — CHANGELOG del motor de datos.**
      → `docs(changelog): record the git data engine`

**Hecho cuando:** la primera página de `ci4-website-suite` coincide commit por commit con
`git log` · p95 < 300ms en repos de hasta 10.000 commits (medido a mano y documentado; una
aserción de tiempo en un runner compartido es flaky por diseño) · cero `unwrap`/`expect`/
`panic`, garantizado por F0-4.

---

## ✅ Fase 2 — Layout del graph y render (9/9)

> El núcleo de valor del proyecto. Es la pieza que más cuidado necesita y la más difícil
> de verificar solo mirando la pantalla.

- [x] **F2-1 — Algoritmo de carriles reanudable.**
      `layout(commits, prev?) -> { rows, state }`, TypeScript puro, sin React ni DOM.
      Reanudable (delta D4) porque recalcular desde cero al cargar la página 2 reordena
      los carriles de la página 1 y el graph "salta" bajo el cursor: es un bug
      garantizado, no hipotético. Casos borde diseñados de entrada: octopus merge, commit
      inicial sin padres, y padres fuera de la página actual (indicador "continúa").
      → `feat(graph): add the resumable lane layout algorithm`

- [x] **F2-2 — Tests del layout.** Carril y color **exactos** por commit, no "que no
      explote". Incluye el test de dos páginas que afirma que los carriles de la primera
      no cambian al cargar la segunda.
      → `test(graph): cover linear, merge, octopus and page boundary layouts`

- [x] **F2-3 — Paleta determinística.** Color como función del índice de carril, ciclando
      sobre una paleta fija accesible. Nunca aleatorio: los colores no pueden parpadear
      entre renders o se rompe la sensación de predictibilidad del graph.
      → `feat(graph): add the deterministic accessible lane palette`

- [x] **F2-0 — Referencia de diseño y producto.** `DESIGN.md` y `PRODUCT.md`, generados
      con el skill `impeccable` en una sesión previa, quedaron sin commitear. Fijan los
      tokens visuales, la jerarquía de superficie y las restricciones de producto que la
      UI de la Fase 2 tiene que respetar; sin versionarlos, la próxima sesión rediseña
      desde cero. Extienden `docs/mockup.html`, no lo reemplazan.
      → `docs: add the design and product references`

- [x] **F2-4 — Tabla de commits virtualizada.** `@tanstack/react-virtual` con un único
      contenedor de scroll (delta D5): el layer del graph se pasa como `renderGraph` y se
      monta *dentro* del mismo contenido scrolleado, recibiendo la ventana de filas
      visibles. Dos contenedores sincronizados por JS derivan un frame en cada scroll;
      el código que los sincroniza no puede fallar si no existe. Geometría (alto de fila,
      ancho de carril, centros) en un módulo compartido para que la tabla y el graph no
      puedan discrepar en un píxel. Navegación con flechas, foco visible y roles
      `listbox`/`option`, según DESIGN.md.
      *Defecto encontrado y corregido por un test:* `formatCommitTime("")` devolvía
      `31 dic, 21:00` en vez de vacío, porque `Number("")` es `0` y `0` es finito. Un
      commit sin fecha habría mostrado la época Unix como si fuera real.
      *Endurecido respecto del plan:* `npm run lint` pasa a `--max-warnings=0`. Se
      descubrió que `eslint .` sale con 0 aun con warnings, así que el CI los habría
      dejado acumular en silencio — exactamente la deuda que este plan prohíbe.
      *Hallazgo durante la ejecución:* jsdom no implementa `ResizeObserver` ni layout, así
      que el virtualizer concluía que nada era visible y montaba cero filas. Resuelto con
      `src/test-setup.ts`, guardado por `typeof window`, de modo que los tests `node` del
      graph-layout siguen sin ver un DOM. Verificado con una sonda: `window` sigue siendo
      `undefined` ahí.
      *Verificado:* 5 tests del componente, incluido que con 5.000 commits monta menos de
      100 filas.
      → `feat(ui): add the virtualized commit table`
      → `feat(ui): add the virtualized commit table`

- [x] **F2-5 — Render SVG del graph.** Capa absoluta dentro del mismo contenedor de
      scroll de F2-4, dimensionada a la altura total del historial pero emitiendo
      geometría solo para las filas montadas más una a cada lado (delta D5). Rectas
      cuando el carril no cambia, Bézier cuando sí, con los puntos de control sobre la
      vertical para que la curva salga y llegue viajando hacia abajo y se lea como una
      línea continua, no como una diagonal. `aria-hidden`: la semántica la lleva la
      tabla, el SVG es decorativo.
      *Por qué una fila de margen alcanza:* el layout resuelve **todos** los cambios de
      carril en la mitad inferior de cada fila, así que ninguna arista cruza más de una
      fila. Dibujar la ventana visible ±1 es exacto, no una aproximación. Hay un test
      que lo afirma directamente: donde termina la arista de una fila empieza el tramo
      entrante de la siguiente, coordenada por coordenada.
      *Verificado:* con 5.000 commits y una ventana de 21 filas emite 23 nodos, no 5.000.
      → `feat(ui): render the commit graph as an svg layer over the virtual rows`

- [x] **F2-6 — Paginación infinita.** `useInfiniteQuery` sobre el cursor y los walk
      roots de F1-3, alimentando el layout reanudable de F2-1: cada página se dispone a
      partir del `state` de la anterior, nunca recalculando desde cero. Recalcular
      reasignaría carriles a commits que ya están en pantalla y el graph saltaría bajo el
      cursor mientras el usuario lee. `staleTime: Infinity` porque un historial ya
      recorrido es inmutable, y `retry: false` porque reintentar una lectura local solo
      demora mostrar el error.
      *Separación de estados:* React Query es dueño de todo lo que viene de Rust; un
      store de Zustand guarda solo lo que el usuario eligió —repo abierto y commit
      seleccionado—. Mezclarlos es cómo una invalidación de caché termina borrando una
      selección.
      *Ampliación de alcance:* shell completo de la app (toolbar, sidebar de ramas y
      etiquetas, estados de carga y error) y el plugin `tauri-plugin-dialog` para el
      selector nativo de carpetas. Sin eso el graph no tiene forma de recibir un
      repositorio y F2-6 no sería verificable.
      *El contrato hizo su trabajo:* inventé los nombres de las variantes de `AppError` al
      escribir los mensajes de la UI y el typecheck los rechazó contra `bindings.ts`. Los
      reales son `InvalidRepository`, `Io`, `Git`, `InvalidInput`, `StaleCursor` e
      `Internal`. Eso es exactamente lo que compra generar los tipos desde Rust.
      *Verificado con tests:* la página 1 se dispone idéntica exista o no la página 2; el
      resultado paginado es igual al de una sola pasada; y un merge cuyo segundo padre
      cae en la página siguiente aterriza en el carril exacto que le reservaron.
      → `feat(ui): load commit history through cursor-based infinite queries`

- [x] **F2-7 — Tests de render.** Test de integración de `HistoryView` con el IPC
      simulado: la tabla y el graph compuestos sobre un historial con la forma del
      mockup —`dev` mergeada a `main`—, verificando que dibuja un nodo por commit, que el
      merge sale como curva, que los resúmenes aparecen junto al graph, que un fallo se
      reporta en vez de mostrar un graph vacío, y que pide la página siguiente con el
      cursor correcto.
      *Verificación contra el repositorio real* (`GITCANVAS_REFERENCE_REPO`
      = ci4-website-suite): los 50 primeros commits coinciden **hash por hash** con
      `git log --all --topo-order`.
      *Presupuesto de performance, medido:* con 10.000 commits y páginas de 500, sobre 50
      muestras — empaquetado **p95 = 47,9 ms**, empaquetado con caché **p95 = 3,7 ms**.
      El objetivo del plan era 300 ms, así que se cumple con holgura en el estado normal
      de un repositorio. **Pero con 10.000 objetos sueltos el p95 sube a 450 ms y no se
      cumple.** Queda anotado en vez de disimulado: es un caso poco común porque git
      compacta solo, y la caché lo baja a 31 ms, pero la primera lectura de un repo sin
      compactar excede el presupuesto.
      → `test(ui): cover graph rendering for the fixture histories`

- [x] **F2-8 — CHANGELOG del graph.** Entradas de la Fase 2 bajo `[Unreleased]`: el
      graph, el layout reanudable, la paginación por cursor y la navegación del
      repositorio.
      → `docs(changelog): record the commit graph`

**Hecho cuando:** el historial real de `ci4-website-suite` se dibuja con el merge de la
PR #1 y `dev` bifurcándose, como en `docs/mockup.html`, sin cruces innecesarios · scroll a
60fps con 12 carriles activos · cobertura ≥90% en `lib/graph-layout/`.

---

## ✅ Fase 3 — Detalle de commit y diff (6/6)

- [x] **F3-1 — Diff contra el primer padre.** `get_commit_diff` con detección de renames
      sobre el diff ya generado —así un rename puro se lee como una entrada y no como un
      alta y una baja sin relación—. Guards: binario detectado por libgit2 → sin texto de
      patch; más de 2.000 líneas → retenido hasta que se pida por ruta. `patch` es `None`
      siempre que `omitted` está puesto, así que los dos no pueden contradecirse sobre si
      hay algo que renderizar. Los conteos de líneas quedan disponibles aunque el texto no.
      El diff combinado de merges queda documentado como limitación conocida y el payload
      trae `is_merge` para que la UI pueda decirlo.
      → `feat(core): add the first-parent commit diff with binary and size guards`

- [x] **F3-2 — Tests de diff.** Siete casos sobre repositorios temporales: commit raíz
      contra el árbol vacío, altas/modificaciones/bajas, un merge diffeado contra su
      primer padre, contenido binario, un diff de más de 2.000 líneas retenido y luego
      expandido explícitamente, un archivo sin salto de línea final, y un commit
      inexistente que da error en vez de un diff vacío.
      *Ampliación:* el fixture de la Fase 1 solo construía árboles vacíos; se le agregó
      `commit_files` para poder commitear contenido real, que es lo único con lo que un
      test de diff puede afirmar algo.
      *Hallazgo durante la ejecución:* clippy pedantic rechazó `patch` por ser demasiado
      parecido a `path`. Renombrado a `hunks` — es un punto legítimo de legibilidad en un
      módulo donde las dos cosas conviven en cada línea.
      → `test(core): cover diffs for text, binary and oversized files`

- [x] **F3-3 — Comando IPC de diff.** `get_commit_diff` expuesto por `collect_commands!`,
      corriendo en `spawn_blocking` como todo lo que toca libgit2, más el wrapper tipado
      en `lib/ipc/`. Los tipos `CommitDiff`, `FileDiff`, `FileChange` y `DiffOmission`
      aparecieron solos en `bindings.ts` al regenerarlo: no se escribió ni una línea de
      TypeScript para describirlos.
      → `feat(ipc): expose the commit diff command`

- [x] **F3-4 — Panel de detalle.** Identidad del commit, autor, cuerpo del mensaje
      cuando difiere del resumen, y la lista de archivos con sus estadísticas. Cuando el
      commit es un merge lo dice explícitamente: *se muestran los cambios contra el primer
      padre*, para que la limitación conocida sea visible donde importa y no solo en el
      README. Inspector de 310px según DESIGN.md, que baja debajo del historial por
      debajo del mínimo de escritorio en vez de exprimir el mensaje del commit.
      → `feat(ui): add the commit detail panel`

- [x] **F3-5 — Visor de diff.** Parser de patch unificado propio en vez de una librería.
      *Desvío del plan, con motivo:* el plan indicaba `react-diff-view` para no construir
      un visor a medias. Pero el guard de F3-1 ya resuelve lo que hace peligroso a un
      visor casero —binarios y diffs enormes nunca llegan como texto—, y libgit2 entrega
      un patch unificado ya normalizado. Lo que queda es clasificar líneas, que son 40
      líneas cubiertas por 7 tests, contra una dependencia con su propio CSS y su propio
      modelo de datos. Si aparece la necesidad de vista lado a lado o resaltado de
      sintaxis, cambiar a la librería es sustituir un componente.
      Los encabezados `diff --git`, `index`, `---` y `+++` se descartan porque el panel
      ya muestra el archivo arriba; los `@@` se conservan porque son la única señal de
      que se saltaron líneas, y `\ No newline at end of file` también.
      Binarios y diffs retenidos muestran una explicación, nunca una caja vacía.
      *Nota de proceso:* F3-4 y F3-5 aterrizaron en **un solo commit**
      (`feat(ui): add the commit detail panel`) en lugar de dos. El panel no renderiza
      sin el visor y el visor no tiene dónde montarse sin el panel, así que en la
      práctica son una sola razón para que cambie el historial. Se deja anotado en vez
      de reescribir el historial para aparentar dos.

- [x] **F3-6 — CHANGELOG del panel de detalle.** Entradas de la Fase 3 bajo
      `[Unreleased]`, incluida la limitación conocida del diff de merges.
      → `docs(changelog): record the commit detail panel and diff viewer`

**Hecho cuando:** el diff de cualquier commit coincide con `git show` · un binario o un
diff gigante no bloquea ni ralentiza perceptiblemente la UI.

---

## ✅ Fase 4 — Integración con GitHub (9/9)

- [x] **F4-1 — Token en el keychain del SO.** Crate `keyring` v3 con las tres features
      de plataforma explícitas (`apple-native`, `windows-native`,
      `sync-secret-service`): el crate no trae features por defecto, así que omitirlas
      compila y falla en runtime.
      **El token no sale del crate.** `read_token` es `pub(crate)`: se escribe acá, se lee
      acá, y se entrega directo al callback de credenciales de libgit2 o a un header. La
      UI puede preguntar `has_token()`, nunca cuál es. No cruza el IPC ni enmascarado.
      `delete_token` es idempotente: cerrar sesión sin sesión abierta no es un error,
      porque el estado deseado ya se cumple.
      *Sobre el delta D2:* esto reemplaza a Stronghold, que el diseño original nombraba.
      Stronghold está deprecado y se elimina en Tauri v3, y además exigiría una
      contraseña del usuario o un lugar donde guardar su propia clave de cifrado.
      → `feat(core): add the github token store backed by the os keychain`

- [x] **F4-2 — Cliente REST de GitHub.** `ureq` con `rustls` en vez del TLS del sistema,
      por la misma razón por la que libgit2 va vendorizado: comportamiento idéntico en las
      tres plataformas. Solo dos endpoints — `/user` para validar el token y
      `/user/repos` para el selector. Todo lo que el graph muestra sigue saliendo del
      clone local. Un 401 o 403 se reporta como `InvalidInput`, no como error interno:
      un token vencido es algo que el usuario arregla, no una falla de la app.
      Paginación acotada a 10 páginas para que una cuenta enorme no cuelgue el selector.
      → `feat(core): add the github rest client for token and repository listing`

- [x] **F4-3 — Tests del cliente.** Siete casos contra un servidor HTTP local levantado
      en el propio test: sin red, sin token real, sin límite de tasa, y con cada camino
      de error realmente provocable. Cubre token válido, 401, 403, payload malformado,
      un repo sin `default_branch`, y que la paginación se detenga en la primera página
      corta.
      *El test que más importa:* que el token viaje **solo** en el header `Authorization`
      y nunca en la URL — un token en la query string termina en los logs del servidor y
      en el historial del proxy.
      *Hallazgo durante la ejecución:* el test fallaba comparando `Authorization:` con
      mayúscula. `ureq` v3 normaliza los nombres de header a minúsculas, como exige
      HTTP/2. El bug era del test: los nombres de header son case-insensitive por RFC
      9110.
      → `test(core): cover the github client against a mocked transport`

- [x] **F4-4 — Clone completo con progreso.** **Nunca shallow**, y el comentario del
      módulo dice por qué: un `--depth` trunca el historial, y la forma del historial es
      el producto entero. Un graph truncado sería visualmente convincente y falso, que es
      peor que negarse. El callback de credenciales lee el token del keychain y se lo pasa
      directo a libgit2 — nunca vuelve a un llamador. Un clone interrumpido se borra en
      vez de quedar como un repositorio a medias que después se confunde con uno bueno.
      Un directorio existente que no abre como repositorio se trata igual.
      → `feat(core): add full repository cloning with progress reporting`

- [x] **F4-5 — Retención LRU de la caché.** 10 repositorios o 5 GB, lo que se cumpla
      primero. El parámetro `keep` protege al repositorio que el usuario acaba de abrir,
      para que no pueda borrarse a sí mismo al llegar. Usa `mtime` en vez de `atime`
      porque el tiempo de acceso no se actualiza de forma confiable en todos los sistemas
      de archivos.
      → `feat(core): add the lru retention policy for the clone cache`

- [x] **F4-6 — Tests de retención.** Seis casos sobre directorios reales con `mtime`
      fijado explícitamente, para que el orden LRU lo decida el test y no la velocidad de
      la máquina: caché inexistente, orden por recencia, nada que expulsar dentro de los
      límites, expulsión del más viejo al pasarse, y el repo en uso protegido.
      *El test que más importa:* que `cache_entry_name` aplane el nombre a un solo nivel,
      de modo que `../../etc/passwd` no pueda escapar de la raíz de la caché.
      → `test(core): cover the clone cache retention policy`

- [x] **F4-7 — Comandos y evento IPC.** Seis comandos y el evento tipado
      `CloneProgressEvent`, generado por `collect_events!`. El token se guarda **después**
      de verificarlo contra `/user`, así un token que no puede funcionar nunca queda
      almacenado como causa invisible de un clone que falla más tarde. Ninguno de los
      comandos devuelve el token: `has_github_token` responde sí o no.
      *Rediseño durante la ejecución:* los comandos tomaban `AppHandle` para resolver el
      directorio de caché y emitir progreso, y eso los ata al runtime concreto —
      `collect_commands!` no puede ver el parámetro `R` de una función genérica y el build
      fallaba. En vez de forzarlo, se sacó `AppHandle` de los comandos: la raíz de la
      caché y el emisor de progreso pasan a ser estado inyectado, resuelto una sola vez en
      el arranque donde el handle concreto sí existe. El emisor es un `Arc<dyn Fn>`, así
      que la capa de comandos ni siquiera sabe cómo se entregan los eventos. Es el mismo
      patrón que ya usaba `get_commits` con el `HistoryReader`.
      *Hallazgo durante la ejecución:* specta **rechaza exportar `u64`** por pérdida de
      precisión en JavaScript, así que los tamaños de la caché cruzan como string decimal
      — la misma convención que ya usaban los timestamps de commit en la Fase 1. Al
      cambiarlo hubo que ordenar numéricamente en vez de lexicográficamente, o `"9"`
      quedaría después de `"10"`.
      → `feat(ipc): expose the github commands and the clone progress event`

- [x] **F4-8 — Selector de repos y progreso en la UI.** Alta de token, listado de
      repositorios accesibles, clone con progreso y apertura automática del clone. El
      campo del token es `type="password"` y el texto explica dónde se guarda. Mientras
      GitHub sigue contando objetos el progreso dice *Preparando…* con los MB recibidos en
      vez de inventar un porcentaje: `total_objects` es 0 hasta que el servidor termina de
      contar, y un 0% que no avanza parece que se colgó.
      La suscripción al evento de progreso se desmonta en el cleanup del efecto, así que
      no se acumula una por re-render.
      *Verificado:* 7 tests, incluido que el campo sea de contraseña, que un token vacío
      no se pueda enviar, que un token rechazado se reporte, y que el listener de progreso
      se dé de baja al desmontar.
      → `feat(ui): add the github repository picker and clone progress`

- [x] **F4-9 — CHANGELOG de GitHub.** Integración, custodia del token en el llavero y
      límites de la caché, bajo `[Unreleased]`.
      → `docs(changelog): record the github integration`

**Hecho cuando:** una URL pública se clona y muestra su graph completo · un repo privado se
lista y clona con PAT · `grep -ri "ghp_\|gho_" "$HOME/Library/Application Support/gitcanvas"`
no devuelve nada.

> David necesita generar un PAT con scope `repo` y pegarlo en la app para probar repos
> privados. No se toma de `gh auth token`: es su credencial y la app tiene que ejercitar
> su propio camino de almacenamiento.

---

## ✅ Fase 5 — Acciones básicas (8/8)

- [x] **F5-1 — Checkout con guard.** Devuelve `Blocked { conflicts }` con las rutas
      concretas que se perderían, en vez de un booleano. Los archivos sin trackear no
      cuentan como conflicto porque sobreviven al checkout. Dos líneas de defensa: el
      chequeo de `statuses` primero, y `CheckoutBuilder::safe()` de libgit2 detrás.
      → `feat(core): add guarded branch checkout`

- [x] **F5-2 — Pull solo fast-forward.** `merge_analysis` decide, y si las historias
      divergieron devuelve `DivergedRequiresMerge { local, remote }` con los dos nombres
      para que la UI pueda explicarlo. Sin upstream configurado devuelve `NoUpstream`, que
      es un estado, no un error.
      *Nota de proceso:* F5-1, F5-2 y F5-3 viven en `actions.rs` y aterrizaron en un
      solo commit (`feat(core): add guarded branch checkout`). Los tres comparten el
      callback de credenciales y los tipos de resultado, así que separarlos habría dejado
      commits que no compilan. Se anota en vez de reescribir el historial.
      → `feat(core): add fast-forward only pull`

- [x] **F5-3 — Push con credenciales del keychain.** Token del llavero para HTTPS y
      agente SSH como alternativa. Un rechazo por no-fast-forward se reporta como
      `RejectedNonFastForward`, **nunca se reintenta con force**: que el remoto tenga
      commits que el local no tiene es exactamente el caso donde forzar destruye trabajo
      ajeno. Un fallo de autenticación se distingue de un fallo de red.
      → `feat(core): add push with keychain-backed credentials`

- [x] **F5-4 — Tests de acciones.** Ocho casos sobre repositorios reales: checkout limpio,
      checkout bloqueado, archivo sin trackear que no bloquea, force que sí descarta,
      branch inexistente, pull sin upstream, push con HEAD desprendido y push sin remoto.
      *Los dos que más importan:* tras un checkout rechazado, el archivo conserva su
      contenido **y** HEAD sigue donde estaba —no basta con devolver el error, hay que no
      haber tocado nada—; y un push sin `origin` configurado no puede reportar éxito.
      *Hallazgo durante la ejecución:* en git2 0.21 `Reference::name`, `shorthand` y
      `Buf::as_str` devuelven `Result`, no `Option`, y `Oid::zero()` está deprecado. Es
      una mejora: el error se propaga con `?` en vez de tragarse con `unwrap_or_default`.
      → `test(core): cover checkout guards, fast-forward pull and push failures`

- [x] **F5-5 — Comandos IPC de acciones.** `checkout_branch`, `pull_fast_forward` y
      `push_current_branch`. `force` es un parámetro y no un comando aparte, así que el
      camino confirmado y el no confirmado no pueden divergir.
      *Endurecido durante la ejecución:* los tres enums de resultado se serializan con
      `#[serde(tag = "kind")]`, la misma convención que ya usaba `AppError`. Sin eso
      specta genera el formato externamente etiquetado —`{ Pushed: {...} } & { Rejected?:
      never }`— que en TypeScript obliga a mirar qué clave existe antes de leer nada. Con
      el tag interno queda una unión discriminada que se narrowea con un `switch`.
      → `feat(ipc): expose the checkout, pull and push commands`

- [x] **F5-6 — Toolbar con confirmaciones.** Push y checkout forzado piden confirmación en
      un `<dialog>` nativo: el foco queda atrapado, Escape cancela y el fondo es inerte
      sin reimplementar nada de eso. **El foco inicial va a Cancelar**, porque la
      respuesta segura tiene que ser la que da un Return distraído.
      Cada resultado del backend se traduce a una frase que dice qué pasó y qué hacer:
      un push rechazado explica que hay que traer los commits con pull, y un pull
      divergente dice que el merge se resuelve desde la línea de comandos. El diálogo de
      checkout forzado lista las rutas concretas que se van a perder.
      *Hallazgo durante la ejecución:* el botón de confirmar decía "Push", igual que el de
      la toolbar. Ambiguo para el test y para el usuario; ahora dice "Enviar".
      *Código muerto eliminado:* se había exportado un hook `useCheckout` que nada usaba.
      ESLint lo marcó por romper fast refresh, y se borró en vez de silenciar el aviso.
      *Verificado:* 6 tests, incluido que un push **nunca** ocurre sin confirmación y que
      un rechazo no se reintenta con force.
      → `feat(ui): add toolbar actions with destructive action confirmations`

- [x] **F5-7 — E2E del camino crítico.** WebdriverIO + `@wdio/tauri-service` (delta D7),
      contra el **binario de release real**, no un dev server. Tres tests en verde: el
      graph se dibuja sobre las filas, el merge sale como curva, y seleccionar un commit
      muestra su diff.
      *El WebDriver no llega al binario publicado.* El servicio exige
      `tauri-plugin-wdio-webdriver` registrado, y distribuir una app manejable
      remotamente es un pasivo. Aislado tras el feature `e2e` de Cargo, verificado con
      `cargo tree` (0 referencias por defecto, 1 con el feature) y con un paso de CI que
      **falla** si alguna vez entra al build por defecto.

      *Esta tarea encontró un bug que se habría publicado.* Al intentar correr el E2E de
      verdad apareció que **ningún plugin de Tauri estaba registrado** — tampoco el de
      diálogo. El crate estaba en `Cargo.toml`, así que linkeaba, salía en `cargo tree` y
      hasta en `strings` del binario. Compilaba, clippy pasaba, los 7 tests pasaban. Pero
      el botón "Abrir repositorio" habría fallado en runtime con un error de plugin
      faltante. Declarar una dependencia y registrarla son cosas distintas, y ningún type
      check ve la diferencia. Corregido, con un test de regresión que falla por
      exactamente ese motivo.

      *Otros cuatro hallazgos:* (1) `tauri build` en macOS se cuelga creando el DMG —
      `bundle_dmg.sh` posiciona iconos vía AppleScript y espera a Finder—, así que el E2E
      apunta al binario plano; el bundling no aporta nada a lo que este test verifica.
      (2) Sin `tauri/custom-protocol` el binario busca el dev server y la ventana arranca
      en blanco. (3) La opción del servicio se llama `appArgs`, no `args`, y va en las
      opciones del servicio, no en la capability — por eso el repositorio nunca llegaba.
      (4) `toHaveTextContaining` se eliminó en WebdriverIO v9.

      *Endurecido:* `get_startup_repository` escanea **todos** los argumentos en vez de
      asumir `argv[1]`, porque un lanzador puede anteponer los suyos —que es justo lo que
      hace este harness—, con `GITCANVAS_REPOSITORY` como alternativa.
      → `test(e2e): cover the open repository to diff critical path`

- [x] **F5-8 — CHANGELOG de acciones.** Checkout guardado, pull fast-forward, push con
      confirmación y la apertura por línea de comandos, más las dos limitaciones
      conocidas correspondientes.
      → `docs(changelog): record the checkout, pull and push actions`

**Hecho cuando:** checkout con working tree limpio funciona y con cambios pendientes se
bloquea con mensaje claro · pull ff funciona y un caso que requiere merge se informa sin
intentar resolverlo.

---

### Mantenimiento posterior a la fase

- [x] **F2-9 — El graph ya no se dibuja sobre el texto.** Al capturar la app contra este
      mismo repositorio se vio que la línea de carril atravesaba el mensaje de cada
      commit. Causa: las filas son `position: absolute`, y una caja absoluta resuelve
      `left` contra la **caja de padding**, así que el `padding-left` del contenedor se
      ignoraba por completo. Reemplazado por una custom property `--graph-width` aplicada
      al `left` de cada fila.
      *Por qué ningún test lo detectó:* jsdom no calcula layout, así que ningún test de
      componente puede ver un solapamiento visual. El test de regresión afirma el
      mecanismo —que el offset viaja como `--graph-width` y no como padding— que es lo
      máximo que se puede comprobar sin un motor de layout. El E2E tampoco lo veía porque
      consulta el DOM, no píxeles.
      → `fix(ui): offset commit rows past the graph column`

---

### Ola UX — Navegación estilo GitKraken

> David compartió capturas de GitKraken: la lista de archivos vive en el panel derecho y
> el diff ocupa el panel **central completo**. El inspector de 310px hacía ilegible
> cualquier diff con indentación.

- [x] **UX-1 — El diff ocupa el panel central.** Elegir un archivo en el panel derecho
      reemplaza el graph por `FileDiffView` a ancho completo, con encabezado (ruta,
      commit, estadísticas), botón de volver y **Escape** para cerrar. El panel derecho
      pasa a ser navegación: lista los archivos con su marca de cambio (A/M/D/R/C/T) y
      sus conteos, sin diffs embebidos.
      *Un solo interruptor:* `selectedFilePath` decide qué muestra el centro. No hay una
      bandera aparte de "qué vista" que pueda contradecirlo.
      *Estado que se limpia solo:* cambiar de commit cierra el archivo abierto —la misma
      ruta en otro commit es otro diff, y cambiar el contenido bajo el lector es peor que
      volver al graph—. Y `expandedFilePath` es independiente de `selectedFilePath`:
      abrir un archivo grande y pedir verlo entero son decisiones distintas.
      *Una sola consulta:* `useCommitDiff` la comparten la lista y el visor, así React
      Query los sirve de la misma entrada de caché y no pueden discrepar sobre qué cambió.
      → `feat(ui): open file diffs in the centre panel`

- [x] **UX-2 — El sidebar navega.** Cada rama y etiqueta es un botón que lleva al último
      commit de ese ref, marcándolo como seleccionado. El ref cuyo commit está
      seleccionado se resalta, así el sidebar refleja dónde estás.
      *Bug evitado por el contrato:* usé `tag.target` para navegar, pero en un tag anotado
      ese es el **objeto tag**, no el commit — habría buscado un id que no está en la
      lista. El typecheck lo rechazó contra `bindings.ts`; lo correcto es `commit_id`.
      Un tag que no resuelve a un commit se muestra deshabilitado, no inerte.
      *Scroll robusto:* `revealCommitId` es declarativo, no un handle imperativo. Si el
      commit no está cargado, `HistoryView` sigue pidiendo páginas hasta encontrarlo o
      hasta agotar el historial — `hasNextPage` es lo que hace que termine, en vez de un
      tope de páginas arbitrario que podría parar justo antes.
      → `feat(ui): navigate to a branch tip from the sidebar`

- [x] **UX-3 — Truncado de rutas.** El directorio colapsa antes que el nombre del
      archivo, que es lo que se busca. `flex-shrink: 99999` en el directorio y `1` en el
      nombre: el nombre solo cede cuando el directorio ya desapareció.
      *Dos defectos vistos en captura, no en tests:* la primera versión usaba
      `direction: rtl` en toda la fila y alineaba los nombres a la derecha; la segunda
      dejaba que un nombre largo se montara sobre sus estadísticas. Ninguno era
      detectable sin layout real — la misma limitación de jsdom que dejó pasar el
      solapamiento del graph en F2-9.
      → `fix(ui): truncate the directory before the file name`

---

### Ola UX-2 — Auditoría dirigida de la interfaz

> Hecha manejando la app con el harness de E2E y midiendo el DOM, no imaginando
> problemas. Once chequeos automatizados sobre la app real.

- [x] **UX-4 — El historial ya no se reacomoda al seleccionar.** La auditoría midió el
      grid: `220px 1292px` sin selección y `220px 982px 310px` con ella. Cada click
      encogía el historial 310px, reflowing todas las filas y redibujando el graph bajo
      el cursor que acababa de hacer click. La columna del inspector ahora se reserva
      siempre, con un estado vacío que además dice qué hacer.
      → `fix(ui): reserve the inspector column so selecting a commit never reflows the history`

- [x] **UX-5 — Paneles redimensionables.** Divisores arrastrables **y operables con
      flechas**, anunciados como `separator` con `aria-valuenow`: un divisor que solo
      responde al mouse no es un control, es decoración. Doble click restaura el medio.
      Usa pointer capture en vez de listeners de ventana, así el arrastre no se traba si
      el puntero sale de la ventana. Los anchos persisten en `localStorage`, con toda
      lectura acotada por si viene de una build vieja o editada a mano.
      *Defecto que encontró mi propio test:* con los máximos fijos (420 + 620 = 1040px) y
      la ventana en su mínimo (940px), el historial quedaba en **negativo**. Los límites
      ahora se derivan del ancho real de la ventana menos el otro panel menos
      `HISTORY_MIN`, y se recalculan al redimensionar.
      *Corregido dos veces por el linter:* las dos primeras versiones corregían el estado
      dentro de un efecto, provocando renders en cascada. Derivar el ancho efectivo es
      además mejor comportamiento: al agrandar la ventana, el panel vuelve al ancho que
      el usuario eligió, en vez de quedar recortado para siempre.
      → `feat(ui): let the sidebar and inspector be resized`

- [x] **UX-6 — Pastillas de rama y tag en las filas.** Estaban en el mockup aprobado y no
      se habían implementado: la auditoría contó **0 badges**. Sin ellas hay que
      contrastar el graph contra el sidebar para saber dónde apunta cada rama. La rama
      activa lleva el color de acento. No cuesta ninguna petición extra: se arman desde
      las consultas de ramas y tags que el sidebar ya hacía.
      *El tag resuelve a su commit*, no al objeto tag — la misma trampa de UX-2.
      → `feat(ui): show branch and tag badges on the commits they point at`

- [x] **UX-7 — Búsqueda de commits.** El otro elemento del mockup que faltaba: la
      auditoría contó **0 campos de texto**. Busca por mensaje, autor o hash abreviado
      —por prefijo, como acepta `git show`, no por subcadena—. Cmd-F enfoca, Enter
      recorre las coincidencias, Shift-Enter va hacia atrás, Escape limpia. El contador
      dice "1 de 2"; y dice explícitamente que busca en **el historial cargado**, en vez
      de dar a entender que buscó todo el repositorio.
      *Derivado, no encadenado:* la posición recorrida se guarda junto a la consulta a la
      que pertenece, así una consulta nueva empieza de cero por derivación. Reiniciarla
      en un efecto renderiza una vez con la posición anterior antes de corregirse.
      → `feat(ui): add commit search by message, author or hash`

- [x] **UX-8 — Rutas legibles a cualquier ancho.** Al ensanchar el inspector se vio
      `…rc/components/CommitTablCommitTable.test.tsx`: truncar por la izquierda corta el
      directorio a mitad de token y lo pega al nombre. Invertido al orden que usan los
      editores —nombre primero, directorio atenuado después—, que además elimina el truco
      de `direction: rtl` por completo.
      *Y el título de la ventana nombra el repositorio*, que la auditoría reportó como
      siempre "GitCanvas".
      → `fix(ui): lead the file list with the file name and follow with its directory`

---

### Ola UX-3 — Lectura de archivos y ergonomía

- [x] **UX-9 — Ver el archivo completo, no solo el diff.** Comando nuevo en el core
      (`get_file_content`) con los mismos guards que el diff: binario nunca vuelve como
      texto, y más de 5.000 líneas se retienen hasta pedirlas. Un archivo con un byte
      inválido **se muestra igual** con un carácter de reemplazo, en vez de esconderse.
      El conmutador Cambios/Archivo completo no se ofrece si el commit borró el archivo:
      ofrecerlo y después fallar es peor que no ofrecerlo.
      *Derivado, no reiniciado:* el modo elegido se guarda junto al archivo al que
      pertenece, así abrir otro vuelve a su diff por derivación. Un efecto que lo
      reinicia renderiza el archivo nuevo una vez en el modo del anterior.
      → `feat(core): read a file's full contents at a commit` · `feat(ipc): expose the file content command` · `feat(ui): show a file in full, not only its changes`

- [x] **UX-10 — Números de línea y ajuste de texto.** Los números salen de las cabeceras
      `@@`, no de contar filas: un patch salta todo lo que hay entre hunks, así que un
      contador corrido se desfasaría en el segundo. Son celdas reales y no contenido
      generado, así que seleccionar el código **no arrastra los números** — que es lo que
      vuelve inservible un fragmento copiado. Una tabla de líneas compartida sirve tanto
      al patch como al archivo completo.
      → `feat(ui): number diff lines and allow wrapping long ones`

- [x] **UX-11 — El sidebar cede su ancho al leer un archivo.** Idea de David: las ramas
      son navegación entre commits, y un archivo no es uno. Un control en la toolbar lo
      vuelve a fijar para quien lo quiera igual. Esto reemplaza además la media query que
      lo escondía bajo 1000px sin avisar.
      *Bug grave introducido y corregido:* colapsar el sidebar dejaba de renderizar 2 de
      los 5 hijos del grid, pero el grid seguía declarando 5 columnas. Los 3 restantes se
      corrían: **el visor de archivo caía en la columna del sidebar (0px, invisible)** y
      el inspector se expandía al `1fr`, ocupando toda la pantalla con la lista de
      archivos. David lo detectó mirando la app; ningún test lo veía. Colapsar ahora es
      solo ancho — los hijos son siempre cinco.
      *Cómo se evita que vuelva:* un test afirma que `.app-shell__body` tiene siempre 5
      hijos en los tres estados (nada seleccionado, commit seleccionado, archivo abierto),
      y un E2E mide la geometría real: `0px 0px 899px 1px 539px`, con el visor en 900px.
      La lección de F2-9 otra vez — jsdom no calcula layout, así que el invariante que se
      puede afirmar sin él es el **conteo de hijos**, no el resultado visual.
      → `feat(ui): collapse the sidebar while a file is open` · `fix(ui): keep the grid children matched to its columns when collapsing`

- [x] **UX-12 — Menú contextual y nombres accesibles.** Click derecho sobre un commit
      copia hash corto, hash completo, mensaje o autor, con el resultado **anunciado**
      —importa a quien no ve el portapapeles, y un aviso visual en la esquina se lo
      pierde todo el mundo—. El menú se cierra al hacer scroll: uno anclado a un punto
      mientras la lista se mueve apunta al commit equivocado cuando se usa.
      Y cada fila lleva `aria-label` explícito: el DOM concatenaba
      `…2e53be608-sept, 04:56 p.m.`, leyendo el hash pegado a la fecha.
      → `feat(ui): copy a commit's hash, message or author from a context menu`

---

### Ola UX-4 — La espera del selector de carpetas

- [x] **UX-13 — El botón dice que está trabajando.** David reportó una espera larga sin
      señal alguna al pulsar *Abrir repositorio*.
      *Diagnóstico:* no es la librería. `tauri-plugin-dialog` usa `rfd 0.16` sobre
      `objc2-app-kit`, o sea **`NSOpenPanel` directo, sin subproceso** — el camino más
      rápido disponible en macOS. El costo es la inicialización del panel del sistema,
      que macOS paga la primera vez y que la app no puede eliminar.
      *Lo que sí era culpa nuestra:* `setBusy(true)` estaba **después** del `await`, así
      que durante toda la espera el botón no mostraba nada. Ahora el estado se marca
      antes, con spinner y texto que distingue las dos fases —*Elegí una carpeta…*
      mientras el panel está arriba, *Abriendo…* mientras se valida el repositorio— y
      `aria-busy` para quien no ve el spinner.
      *Doble apertura, evitada:* un segundo click durante la espera apilaba un segundo
      panel detrás del primero, algo de lo que no se sale desde la interfaz. Guardado con
      un ref, porque la protección tiene que valer dentro del mismo tick del click.
      *Cancelar libera el botón:* el reset va en `finally`, así descartar el panel no deja
      el botón deshabilitado para siempre.
      *Y de paso:* recuerda el directorio de la última apertura y arranca ahí, que además
      de ser mejor de usar le ahorra al panel resolver la ubicación por defecto.
      *Verificado:* 6 tests, incluidos los dos que suelen romperse —cancelar y hacer
      doble click— y que la opción `defaultPath` se **omita** en vez de pasar `undefined`,
      que con `exactOptionalPropertyTypes` no es lo mismo.
      → `fix(ui): show the repository picker working while the native panel opens`

- [x] **UX-14 — Por qué el indicador no se veía, y el precalentamiento.** El arreglo
      anterior era correcto pero seguía sin verse nada. La causa real: el plugin
      construye el panel con `run_on_main_thread`, y en macOS **el WebView pinta en ese
      mismo hilo**. Marcar el estado ocupado y llamar al diálogo en el mismo frame
      significa que el hilo queda tomado antes de que el navegador llegue a dibujar el
      spinner. Resuelto cediendo un repintado (`afterPaint`, dos `requestAnimationFrame`)
      antes de la llamada bloqueante.
      *Precalentamiento, como pidió David:* al arrancar se construye y descarta un
      `NSOpenPanel`, lo que fuerza a AppKit a cargar el framework e inicializar la clase
      —el grueso del costo de la primera apertura— mientras nadie está esperando. El
      binding `openPanel` de `objc2-app-kit` es una función **segura**, así que el
      `unsafe_code = "forbid"` del workspace sigue intacto.
      *Diagnóstico previo, descartado:* se verificó que el código sí estaba instalado
      (dist 19:28, bundle 19:30). `strings` sobre el binario no lo encontraba porque
      Tauri comprime los assets, no porque faltara.
      → `perf(app): pre-initialise the system folder panel at startup`

- [x] **UX-15 — Español neutro en toda la interfaz.** David lo pidió varias veces: nada
      de voseo. Corregidos "Elegí una carpeta", "Abrí un repositorio", "Volvé a abrir el
      repositorio", "Pegá un Personal Access Token", "Traelos con pull" y "Elegí un
      commit". Queda un grep de verificación anotado en la memoria del proyecto.
      → `fix(ui): use neutral spanish across the interface`

---

### Ola UX-5 — El repositorio en vivo

- [x] **UX-16 — La ventana refleja el repositorio, no una foto de él.** David hizo un
      commit desde fuera y la aplicación no lo mostró.
      *Decisión mía que estaba mal:* `staleTime: Infinity` en el historial, razonando que
      "un historial ya recorrido es inmutable". Cierto para un recorrido dado, **falso
      para un repositorio vivo**: las referencias se mueven y llegan commits. Con
      `refetchOnWindowFocus: false` encima, no había forma de enterarse nunca.
      *Solución:* vigilancia del directorio de metadatos con `notify`, en el crate de
      dominio y sin que sepa que Tauri existe — recibe un callback, y `src-tauri` lo
      conecta a un evento tipado.
      *Tres decisiones que la hacen robusta:*
      **(1)** Se vigila solo el directorio de metadatos, nunca el árbol de trabajo: una
      vigilancia sobre el checkout completo se dispara con cada archivo guardado y en un
      repositorio grande cuesta miles de descriptores por información que no se usa.
      **(2)** Los eventos se agrupan con 250 ms de espera: un commit reescribe el índice,
      una referencia y el reflog, llegando como una docena de eventos: reaccionar a cada
      uno releería el historial una docena de veces por un solo commit.
      **(3)** Se usa la ruta que el propio repositorio declara, no `<worktree>/.git`, para
      que un worktree enlazado —donde `.git` es un archivo— también funcione.
      *Lo que no se invalida:* el diff de un commit y el contenido de un archivo, que sí
      son inmutables una vez escritos. Descartarlos en cada cambio releería trabajo que
      no pudo haber cambiado.
      *Dos respaldos, porque una vigilancia puede fallar* en un volumen de red o bajo un
      sandbox restrictivo: refresco al volver a la ventana, y un botón *Actualizar*
      explícito. Si la vigilancia no se establece, la ventana sigue funcionando.
      *Verificado:* 5 tests de Rust contra actividad real del sistema de archivos
      —incluido que un commit reporte **una sola vez** y que soltar el handle detenga la
      vigilancia— y 6 de interfaz, incluido que el diff **no** se invalide.
      → `feat(core): watch a repository for changes` · `feat(ipc): expose the repository watch` · `feat(ui): keep the open repository in step with the disk`

---

## ✅ Fase P — Trabajo posterior al release candidate (registro retroactivo)

Se hizo entre el 2026-09-11 y el 2026-09-26 sin pasar por este archivo. Se anota aquí,
con sus commits, para que el historial de tareas sea completo.

- [x] **P-1 — Cambios locales en vivo.** Staged, unstaged y archivos nuevos en un snapshot
      acotado con revisión, diffs bajo demanda y eventos del watcher por alcance.
      → `d9bca2b` · `3caae8e` · `3e67882` · `f51ff76` · `08f3665`
- [x] **P-2 — Navegación de archivos en árbol.** Vista ruta/árbol compartida y árbol
      completo del commit paginado. → `2ee22d2`
- [x] **P-3 — Fiabilidad ante `Too many open files`.** Reintento, límite de descriptores
      elevado y operaciones git acotadas. → `5ba57fc` · `db0e60f`
- [x] **P-4 — Apariencia clara, oscura o del sistema.** → `af40cf7`

---

## 🔧 Fase H — Endurecimiento (22/22)

Salió de una auditoría de robustez del código completo (2026-09-26). Cada tarea corrige
un hallazgo concreto y lleva su test; el estado de cada una es cierto en el commit que la
marca.

- [x] **H-1 — El diálogo de Push nombra la rama real.** `AppShell` pasaba el nombre de la
      carpeta como rama actual. Ahora sale de la query de ramas compartida.
- [x] **H-2 — Identidad inyectiva del caché de clones.** `a_b/c` y `a/b_c` compartían
      carpeta y el segundo devolvía el repo equivocado.
- [x] **H-3 — Pull seguro.** Checkout antes de mover la ref y fetch contra el upstream
      configurado, no contra el nombre de la rama local.
- [x] **H-4 — Push detecta el rechazo del remoto.** Vía `push_update_reference`, no solo
      por el código de error local.
- [x] **H-5 — El token solo viaja a github.com.** Credenciales acotadas por host, con un
      solo intento, y `clone_url` validada.
- [x] **H-6 — CSP definida y sin seam de entorno en producción.**
- [x] **H-7 — Clasificación tipada de `Too many open files`.** Una sola definición en
      lugar de cuatro comparaciones de texto.
- [x] **H-8 — Gates separados y reintentos solo donde son seguros.** Las operaciones de
      red no bloquean las lecturas; clone/push/pull no se reintentan.
- [x] **H-9 — Caché de historia completo hasta 2M de commits.** Evita repetir el toposort
      en cada página.
- [x] **H-10 — Layout incremental y calculado una sola vez.**
- [x] **H-11 — Polling del fingerprint adaptativo.**
- [x] **H-12 — Cursor de local changes ligado a su revisión.** Regla 8 aclarada para
      árboles inmutables.
      *Hallazgo durante la ejecución:* el frontend nunca pedía la segunda página de
      cambios locales: con más de 250 archivos el resto no aparecía y los contadores
      mostraban solo los cargados. Ahora los totales vienen del backend y hay "Cargar N
      archivos más".
- [x] **H-13 — Un único parseo de ids de commit.**
- [x] **H-14 — Fuera el código fantasma.** `ping` y `AppInfo` (existían para probar el
      pipeline; `repository_tests.rs` ya cubre el round trip real), `version()`,
      `EmptyInspector`, `NO_REFS`, `cache_path`, `CloneProgress::fraction`. Se conserva
      `history::get_commits` (sin caché) como implementación de referencia que los tests
      usan de oráculo.
- [x] **H-15 — Checkout accesible desde la UI.** Clic derecho sobre una rama local
      → "Cambiar a …", con el mismo diálogo de confirmación antes de descartar trabajo.
      Antes el backend, el diálogo y el comando existían pero nada los alcanzaba.
- [x] **H-16 — Sin efectos secundarios durante el render de la tabla.**
- [x] **H-17 — Progreso de clone acotado y `last_used` real del caché.**
- [x] **H-18 — Estado del watcher fiel.**
- [x] **H-19 — Convención de idioma explícita.**
- [x] **H-20 — Cobertura exigida por zona.** Piso global 90/80/88/90 y umbrales propios
      para `state/` y `components/` además del 90 % de `graph-layout`. La suite pasó de 174 a
      291 tests y de 79 % a 94.6 % de líneas (Resizer, CommitSearch, GitHubPicker, la capa
      `lib/ipc`, session, layout, refs y AppShell estaban por debajo del 65 %).
- [x] **H-21 — Documentación sincronizada.** `ARCHITECTURE.md` (runtime, secretos, CSP,
      paginado, errores), ADR 0003, `docs/SNAPSHOT.md` y este archivo, que llevaba desde el
      2026-09-09 sin reflejar el trabajo posterior (arriba, Fase P).
- [x] **H-22 — La suite E2E de cambios locales pasa.** No era la app: cada `$`/click
      esperaba un timeout de 5 s del `@wdio/tauri-service` (busca `window.__TAURI__`, que la
      app no expone), así que un `waitUntil` de 20 s hacía 2-3 iteraciones y fallaba en el
      primer lanzamiento. Cambiar a la única ventana en `before` lo desactiva: las 6 specs
      pasan en ~30 s (antes, más de 15 min). Además el spec tenía un `await` faltante que
      hacía que "la vista se cierra" no pudiera cumplirse nunca, y su paso "se refresca"
      pasaba sin comprobar nada.

---

---

## ✅ Release v0.1.0 — trabajo completado

> Ejecutado con el skill `/release`. Ver `CLAUDE.md` para el procedimiento completo.

- [x] **R-1 — Auditar y decidir versión.** Sin tags previos en `main`; 61 commits en
      `dev` (24 `feat`, 12 `test`, 11 `docs`, 5 `chore`, 4 `fix`, 3 `ci`, 1 `refactor`,
      1 `perf`). Primera release, y la versión ya estaba fijada en el plan aprobado:
      **v0.1.0**.

- [x] **R-2 — CHANGELOG a `0.1.0`.** `[Unreleased]` renombrado a
      `## [0.1.0] — 2026-09-08`, con un `[Unreleased]` vacío arriba. Verificado que el
      `awk` de `release.yml` extrae las 16 viñetas de la sección.

- [x] **R-3 — Commit de release.** Último commit de `dev` antes del PR, con el
      CHANGELOG y el estado del README.
      *Hallazgos durante la ejecución:* el PR de un intento de release anterior seguía
      abierto y su `quality` nunca había corrido completo — cada fix exponía el
      siguiente. (1) `repository_tests.rs` probaba la ACL del webview mock contra
      `http://tauri.localhost` en Windows y Linux; en la práctica el mock solo acepta
      `tauri://localhost` en macOS y Linux, y `http://tauri.localhost` únicamente en
      Windows. (2) A Windows le faltaba `.gitattributes`: el checkout con
      `core.autocrlf=true` reventaba `prettier --check` en 104 archivos. (3) Al
      `webkit2gtk-driver` no instalado en el runner de Linux (E2E queda mudo, sin poder
      ejecutar scripts en el WebView). (4) `cargo test` en Windows moría con
      `STATUS_ENTRYPOINT_NOT_FOUND`: el binario de test no lleva el manifest de Windows
      que `tauri-build` sí embebe en el binario de la app — se genera aparte y se
      embebe con `/MANIFEST:EMBED` para ambos. (5) El fixture de
      `crates/gitcanvas-core/tests/support` heredaba `core.autocrlf` del runner; fijado
      a `false` para que un checkout sea siempre byte-exacto. (6) `tsx` (el loader de
      TypeScript de los specs E2E) trae `keepNames: true` fijo en esbuild, así que
      `browser.execute()` con una función con nombre revienta con
      `__name is not defined` en el navegador; hace falta un polyfill de `window.__name`
      antes de cada spec. (7) El fixture sintético de E2E solo tenía 3 commits;
      `collapse.spec.ts` y `screenshots.spec.ts` esperaban al menos 10 (fueron escritos
      para correr con `GITCANVAS_E2E_REPO` apuntando a un repo real). (8) A
      `critical-path.spec.ts` le faltaba el `before()` que sí tienen los otros tres
      specs, así que corría antes de que la ventana terminara de montar.
      (9) Con esos ocho arreglos, el primer lanzamiento de la app dentro de un proceso
      de `wdio run` funcionaba siempre; el segundo en adelante a veces no — el frontend
      llama a `core.invoke`, Rust responde (`success: true` en el log), pero la promesa
      del lado JS nunca resuelve y la ventana se queda sin repositorio abierto.
      `specFileRetries` no lo arreglaba (un reintento relanza el proceso de la app, no
      el proceso de Node que lo orquesta, así que hereda el mismo estado roto).
      Reproducía igual en macOS y en el Linux de CI. Resuelto en la raíz: cada archivo
      de spec corre en su propio proceso `wdio run` (`scripts/run-e2e.sh`), así que
      cada uno recibe el único lanzamiento que `@wdio/tauri-service` deja bien
      inicializado. Confirmado en 3 corridas limpias, local y en CI: 4/4 specs en
      verde. Sin impacto en producción de cualquier forma — `tauri-plugin-wdio-webdriver`
      solo existe bajo `--features e2e`, nunca en un build de release.
      → `chore: release v0.1.0` · `test(ipc): fix the mocked origin for repository
      command tests` · `ci: force lf line endings so windows checkout matches prettier`
      · `ci: install webkit2gtk-driver so the e2e suite can drive the webview` ·
      `ci: exclude the workspace from windows defender before building` · `ci: embed
      the windows manifest in test binaries to fix STATUS_ENTRYPOINT_NOT_FOUND` ·
      `test(ipc): match the mock webview origin windows actually resolves` ·
      `test(core): pin the fixture repo's autocrlf so checkouts are byte-exact` ·
      `test(e2e): polyfill esbuild's __name helper for browser.execute callbacks` ·
      `test(e2e): wait for the commit history instead of a fixed pause` · `test(e2e):
      grow the fixture repository and retry a spec that races the IPC bridge` ·
      `test(e2e): run each spec file in its own wdio process`

---

- [x] **R-4 — PR `dev → main`.** Abrir, esperar `quality` verde, **esperar aprobación de
      David**, y mergear con `--merge` (nunca squash ni rebase).
      *Estado remoto (2026-10-05):* [PR #1](https://github.com/dcardenasl/gitcanvas/pull/1)
      ya está abierta. El último `dev-check` y la matriz `quality` (2026-09-26, SHA
      `7f24bb6`) terminaron en fallo en los primeros 2–6 segundos, sin registrar pasos; GitHub
      no ofrece logs. No se puede inferir una causa de código ni aprobar el merge con esta
      evidencia. Cuando la rama del PR contenga los arreglos requeridos y CI genere nuevos
      resultados, esperar `quality` verde y aprobación de David antes del merge.
      *Cierre (2026-10-12):* [PR #1](https://github.com/dcardenasl/gitcanvas/pull/1) mergeada con merge commit `59d8d73` (cabeza `476a687`) tras `quality` verde en Linux, macOS y Windows ([run 37857601442](https://github.com/dcardenasl/gitcanvas/actions/runs/37857601442)). El cambio posterior del workflow de release salió por la [PR #8](https://github.com/dcardenasl/gitcanvas/pull/8) (`47d81da`, `quality` [37859421455](https://github.com/dcardenasl/gitcanvas/actions/runs/37859421455) verde).

- [x] **R-5 — Tag y GitHub Release.** `v0.1.0` solo sobre `main`; `release.yml` crea el
      Release extrayendo la sección del CHANGELOG. Nunca `gh release create` a mano.
      *Cierre (2026-10-12):* tag `v0.1.0` sobre `47d81da` (ancestro de `main`); el workflow `release` ([37863154001](https://github.com/dcardenasl/gitcanvas/actions/runs/37863154001)) validó, creó el Release y publicó los instaladores de Linux (`.AppImage`, `.deb`, `.rpm`), macOS (`.dmg` x64 y aarch64, `.app.tar.gz`) y Windows (`.msi`, `-setup.exe`).

- [x] **R-6 — Actualizar la ficha del asset.** `docs/ASSET.md` y `docs/SNAPSHOT.md`:
      versión, repositorio, estado del build por componente y log de avances.
      *Cierre (2026-10-12):* `ASSET.md` y `SNAPSHOT.md` reflejan v0.1.0 publicado, H2 cerrada y la
      internacionalización en la PR #9.
      → `docs(asset): record the v0.1.0 release in the asset sheet`

## ✅ Completado

- **Fase G — Bootstrap del repositorio** (6/6). Repositorio creado con `main` como punto
  de partida y `dev` como rama de trabajo, remoto privado en GitHub, y el guard local que
  impide pushear a `main`.

- **Fase 0 — Cimientos** (11/11, una de mantenimiento posterior). El esqueleto completo funciona antes de la primera línea
  de lógica de negocio: workspace Rust con la frontera del dominio aplicada por el
  compilador, TypeScript estricto con la frontera del graph-layout aplicada por ESLint,
  lints que deniegan `unwrap`/`expect`/`panic`, el pipeline de contratos tipados con su
  chequeo de drift, hook de estilo limitado a los archivos staged, y los tres workflows
  de CI.
  **Cada frontera se verificó rompiéndola a propósito una vez.**
  *Verificación de cierre:* `cargo fmt --check` limpio · `cargo clippy --all-targets
  --all-features -- -D warnings` limpio · `cargo test --workspace` 3 tests en verde ·
  `bindings.ts` sin drift · typecheck, lint y format del frontend limpios.

- **Fase 2 — Layout del graph y render** (9/9). El núcleo de valor del proyecto: layout
  reanudable, render SVG sobre filas virtualizadas en un único contenedor de scroll, y
  paginación por cursor. Verificado contra ci4-website-suite hash por hash, y con
  p95 = 47,9 ms sobre 10.000 commits empaquetados.

- **Fase 1 — Motor de datos Git** (11/11, una de rendimiento). Validación canónica,
  historial paginado, refs, IPC y logging implementados y probados. Comparación real
  de 50 commits con `git log` sin diferencias. p95 del lector IPC de 19 ms con
  10.000 objetos sueltos y 2 ms empaquetados; primera lectura en frío de objetos
  sueltos de 376 ms, documentada sin confundirla con el p95.
  Evidencia y reproducción: [`docs/verification/phase-1.md`](docs/verification/phase-1.md).

---

## ✅ Fase H2 — Endurecimiento post-auditoría (46/46; 38 cierres con commit; H2-34–41 en `437ff07`)

> Plan de referencia: [`docs/plan/2026-10-04-plan-de-endurecimiento.md`](docs/plan/2026-10-04-plan-de-endurecimiento.md).
> Se conservan las descripciones, verificaciones y mensajes de commit registrados al
> completar cada tarea.

### H2-0 — Desbloqueo del hook

- [x] **H2-0 — Excluir el artefacto de brag del análisis.** Añadir `brag-output/` a
      `.gitignore`, `.prettierignore` y a `ignores` de `eslint.config.js` (o mover el
      artefacto fuera del repositorio si la configuración vigente lo aconseja). Confirmar
      que el hook `./pre-commit` pasa con el directorio generado presente.
      → `chore: ignore generated brag output`

### H2-1 — Correctitud y seguridad

- [x] **H2-1 — Acotar los diffs de commits.** `get_commit_diff` devuelve metadatos para
      todos los archivos y solo materializa el parche del archivo seleccionado. Los diffs
      con más de 5.000 rutas fallan de forma tipada antes de detectar renombres; las
      expansiones respetan el límite duro de 16 MiB y se marcan `TooLarge` si lo exceden.
      `FileDiffView` ya envía el archivo solicitado y los snapshots no piden un parche.
      *Verificado:* `cargo test -p gitcanvas-core --test diff`, `cargo test -p gitcanvas-core
      --lib`, binding exportado, `npm run typecheck`, tests Vitest de `diff`, `FileDiffView`
      e IPC con Node 22 (48 tests), `./pre-commit`.
      → `fix(diff): bound commit diff reads`
- [x] **H2-2 — Asegurar lecturas del worktree.** Se rechazan symlinks internos y externos,
      cualquier segmento `.git`, rutas fuera del root canónico y cambios de identidad entre
      la apertura y la lectura; el resolver usa `ActiveRepo::path()`.
      *Verificado:* `cargo test -p gitcanvas-core --test worktree` (8 tests) y
      `cargo test -p gitcanvas-core --lib` (21 tests).
      → `fix(worktree): validate paths and reject symlinks`
- [x] **H2-3 — Clasificar rutas del watcher correctamente.** La clasificación inspecciona
      solo componentes relativos al directorio de metadata, no nombres de carpetas padre.
      *Verificado:* test de `config`, `refs/heads/main` e `index.lock` bajo una ruta cuyo
      ancestro se llama `refs`; `cargo test -p gitcanvas-core --lib` (22 tests) y
      `cargo clippy -p gitcanvas-core --all-targets -- -D warnings`.
      → `fix(watch): classify paths relative to metadata`
- [x] **H2-4 — Endurecer cliente REST de GitHub.** `ureq::Agent` fija timeout global de
      30 s y conexión de 10 s; 401, falta de scopes, 403 por rate limit y 429 tienen
      diagnósticos distintos. El límite de 1.000 repositorios devuelve `truncated` y se
      explica en el selector. `with_base_url` está oculto en docs y valida HTTPS salvo IP
      loopback/localhost.
      *Verificado:* 9 tests de `github_api`, 24 tests core, contrato TypeScript regenerado,
      typecheck y 40 tests de GitHubPicker/IPC; pruebas de timeout config, status, truncado
      y rechazo de URLs HTTP externas.
      → `fix(github): bound requests and classify api limits`
- [x] **H2-5 — Hacer segura la concurrencia de clone y cache.** Locks advisory entre
      procesos por entrada, staging único con limpieza RAII y recuperación de parciales
      huérfanos bajo el lock; retención vuelve a leer el estado bajo lock, conserva tanto
      el clon nuevo como el repo activo y acumula fallos de borrado sin borrar esa entrada.
      *Verificado:* `cargo test -p gitcanvas-core --lib` (24 tests, incluido clone concurrente
      y lectura concurrente de caché), `cargo test -p gitcanvas-core --test cache` (12 tests),
      `cargo clippy -p gitcanvas-core --all-targets -- -D warnings`, binding regenerado,
      `npm run typecheck`, 40 tests Vitest de GitHubPicker/IPC y `./pre-commit`.
      → `fix(github): serialize clone cache mutations`
- [x] **H2-6 — Rechazar blobs demasiado grandes antes de leerlos.** `blob.size()` se
      comprueba antes de llamar a `content()` tanto para contenido de commit como de index;
      la política compartida conserva la omisión `TooLarge` inicial y el error tipado al
      exceder el tope de expansión, con ruta y límite en el mensaje.
      *Verificado:* `cargo test -p gitcanvas-core --test blob` (6 tests),
      `cargo test -p gitcanvas-core --test worktree` (9 tests, incluye staged por encima
      del límite de expansión), `cargo clippy -p gitcanvas-core --all-targets -- -D warnings`
      y `./pre-commit`.
      → `fix(core): check blob sizes before reading content`
- [x] **H2-7 — Centralizar errores del dominio.** `AppError` incorpora `Auth`, `Network`
      y `Conflict`; las conversiones centralizan errores `git2` y `keyring`, con helper
      `from_git2_remote` en operaciones remotas. Acciones, clone, credenciales y REST
      propagan categorías operativas; `KIND_SUMMARY` muestra cada una en español.
      *Verificado:* 26 tests core, 10 `github_api`, 17 `actions`; binding regenerado y diff
      limitado a las tres variantes; `npm run typecheck`, 46 tests Vitest focalizados,
      `cargo clippy -p gitcanvas-core --all-targets -- -D warnings` y `./pre-commit`.
      → `refactor(errors): centralize domain error mapping`
- [x] **H2-8 — Corregir acciones y límites latentes del core.** Pull actualiza la rama con
      `reference_matching` contra el OID que leyó; `history::insert` omite snapshots que
      no caben (preservando la entrada válida previa), y el shift del backoff satura con
      `checked_shl` antes de multiplicar la duración.
      *Verificado:* `cargo test -p gitcanvas-core --lib` (28 tests, incluye presupuesto 0,
      reemplazo sobredimensionado y 40 reintentos), `cargo test -p gitcanvas-core --test
      actions` (17 tests, fast-forward incluido), Clippy core y `./pre-commit`.
      → `fix(core): guard history insertion and retry shifts`
- [x] **H2-9 — Corregir ciclo de vida del watcher.** El reemplazo y eliminación de watchers
      se destruyen dentro de `runtime::write`; las generaciones se avanzan monotónicamente,
      `unwatch` invalida la generación pendiente y los starts viejos no reemplazan repos más
      nuevos.
      *Verificado:* `cargo test -p gitcanvas --lib commands::watch::tests` (3 pruebas de
      cambio/unwatch concurrentes), `cargo clippy -p gitcanvas --all-targets -- -D warnings`
      y `./pre-commit`.
      → `fix(watch): invalidate stale watcher generations`
- [x] **H2-10 — Aplicar gates de lectura y timeout a runtime.** El listado de GitHub usa el
      gate de lectura reintentable; la espera por un slot de lectura o escritura vence a
      los 30 s con `ResourceLimitExceeded`, sin bloquear indefinidamente.
      *Verificado:* `cargo test -p gitcanvas --lib commands::runtime::tests` (4 pruebas de
      capacidad, timeout, lectura durante escritura saturada y reintentos),
      `cargo clippy -p gitcanvas --all-targets -- -D warnings` y `./pre-commit`.
      → `fix(runtime): gate repository listing and bound permission waits`
- [x] **H2-11 — Restringir operaciones a repositorios permitidos.** `AllowedRepos` guarda
      paths canónicos autorizados al abrir, al resolver el repositorio de arranque o al
      clonar. `with_repo` exige autorización y centraliza la apertura para los 14 comandos
      de lectura, acciones y watcher; `validate_repository` sigue siendo un validador de
      candidatos y no concede acceso. Regla 7 de `CLAUDE.md` alineada con la decisión.
      *Verificado:* `cargo test -p gitcanvas --lib` (19 tests, incluyendo rechazo IPC antes
      de open, autorización posterior y alias canónico), `cargo clippy -p gitcanvas
      --all-targets -- -D warnings`, bindings sin cambios y `./pre-commit`.
      → `refactor(commands): centralize allowed repository access`
- [x] **H2-12 — Normalizar token GitHub en backend y frontend.** Se recorta antes de
      verificar y guardar, y se normalizan tokens existentes al leer. `has_token` retorna
      `Result<bool>`: ausencia es `false`; errores del keychain se propagan y la interfaz
      los explica en vez de aparentar una sesión cerrada. La firma IPC ya era `Result<bool>`;
      bindings regenerados sin cambio de contrato.
      *Verificado:* 3 tests de credenciales, bindings actualizados, `npm run typecheck`,
      41 tests Vitest GitHubPicker/IPC, Clippy core y Tauri, `./pre-commit`.
      → `fix(github): trim tokens and propagate keyring errors`
- [x] **H2-13 — Alinear reglas de secretos y repositorios.** Reglas 7 y 10 de `CLAUDE.md`
      describen la allowlist y la única entrada IPC del PAT. `ARCHITECTURE.md`, ADR 0003 y
      el plan rector reflejan el mismo límite; eliminadas las afirmaciones de que el token
      nunca cruza IPC.
      *Verificado:* búsqueda de afirmaciones contradictorias en reglas, arquitectura,
      ADRs y planes; revisión del diff documental y `git diff --check`.
      → `docs: clarify repository and token boundary rules`
- [x] **H2-14 — Corregir parsing de hunks.** El parser descarta cabeceras solo antes del
      primer `@@`; `--- x` tras el inicio se conserva como una eliminación cuyo contenido
      real es `-- x`.
      *Verificado:* `npm run typecheck`, `npx vitest run src/components/DiffViewer/parse.test.ts`
      (18 tests), `./pre-commit` y `git diff --check`.
      → `fix(diff): preserve hunk lines beginning with dashes`
- [x] **H2-15 — Corregir estados y errores de vistas de diff e historial.** La expansión
      usa `expandedFilePath` tanto para diffs como para contenido completo; lecturas de
      archivos locales se habilitan solo tras obtener una revisión. Los errores de lectura
      local quedan en la selección como alertas explícitas. Un fallo de página adicional
      conserva la tabla y permite reintentar desde un banner.
      *Verificado:* `npm run typecheck`; `npx vitest run src/components/FileDiffView/FileDiffView.test.tsx src/components/AppShell/HistoryView.test.tsx` (25 tests); `./pre-commit`.
      → `fix(ui): preserve diff and history data on page errors`
- [x] **H2-16 — Añadir frontera de error global localizada.** `main.tsx` monta un
      `ErrorBoundary` por fuera de `StrictMode`; los errores de render muestran un fallback
      en español con reinicio y sin exponer el error interno.
      *Verificado:* `npm run typecheck`, `npx vitest run src/components/ErrorBoundary/ErrorBoundary.test.tsx` (1 test), `./pre-commit`.
      → `feat(ui): add a localized application error boundary`
- [x] **H2-17 — Hacer fiable la inicialización del repositorio en vivo.** El listener se
      instala antes de `watch`; generaciones únicas viven a nivel de módulo y el cleanup
      espera al inicio antes de invalidarlo. Estados degradados usan resúmenes españoles;
      `errors.ts` expone `isAppErrorKind` y un mensaje seguro para categorías desconocidas.
      *Verificado:* `npm run typecheck`; `npx vitest run src/state/liveRepository.test.ts src/lib/errors.test.ts` (20 tests); `./pre-commit`.
      → `fix(live): make watcher startup and errors reliable`
- [x] **H2-18 — Completar idioma y acceso por teclado.** `index.html` declara español.
      La lista de commits es tabulable y ofrece foco roving, flechas, Home/End,
      PageUp/PageDown y menú de contexto con Shift+F10/tecla de menú; las ramas locales
      exponen el checkout por el mismo menú accesible por teclado.
      *Verificado:* `npm run typecheck`; `npx vitest run src/components/CommitTable/CommitTable.test.tsx src/components/Sidebar/Sidebar.test.tsx` (31 tests); `./pre-commit`.
      → `feat(ui): complete keyboard navigation and localization`

### Reglas con guardia automática

- [x] **H2-19 — Proteger invariantes de comandos y estado.** Tests AST de `src-tauri`
      comprueban que todo `#[tauri::command]` usa `read`/`write` (excepciones requieren
      nombre y motivo), que `tauri::State` no contiene `Repository`/`ActiveRepo`, y que
      `collect_commands!` coincide sin duplicados con todos los comandos declarados. La
      prueba IPC despacha handlers seguros con payload incompleto; `forget_github_token`,
      `has_github_token` y `list_github_repositories` se validan en el registry pero no se
      ejecutan para evitar borrar/consultar credenciales del host o acceder a la red.
      Se corrigieron comentarios obsoletos sobre la selección de repositorio y el límite
      IPC del token.
      *Verificado:* `cargo fmt --all -- --check`; `cargo test -p gitcanvas --lib` (22 tests); `cargo clippy -p gitcanvas --all-targets -- -D warnings`.
      → `test(tauri): enforce command and ipc invariants`
- [x] **H2-20 — Ampliar guardias Clippy.** `Cargo.toml` deniega `todo`, `unimplemented`,
      `dbg_macro`, `print_stdout/stderr`, `string_slice`, efectos aritméticos, métodos
      prohibidos y `missing_docs` en Rust. `clippy.toml` prohíbe crear procesos externos
      y dormir hilos. Se resolvieron diagnósticos con aritmética saturada/verificada,
      esperas condicionadas, documentación pública y bindings regenerados. Excepciones
      estrechas y comentadas para backoff, salida de Cargo, error previo al logger y
      herramienta manual ignorada.
      *Verificado:* `cargo fmt --all -- --check`, `cargo test --workspace` (todos pasan;
      2 comparaciones manuales ignoradas por diseño), `cargo clippy --workspace --all-targets
      -- -D warnings`, `./pre-commit` y `git diff --check`.
      → `chore(rust): enforce additional workspace lint rules`
- [x] **H2-21 — Cerrar fronteras ESLint y TSDoc.** ESLint prohíbe importaciones dinámicas,
      tipos `import()` y llamadas `require()` dentro de `graph-layout`; se conserva la
      prohibición de imports estáticos externos. `eslint-plugin-jsdoc` valida tags y exige
      descripciones en exports públicos TypeScript, sin tipos redundantes de parámetros
      o retornos. Se documentaron los exports existentes.
      *Verificado:* `npm run lint`, `npm run typecheck`, tests de `graph-layout` (12),
      `./pre-commit`; sondas rechazaron dinámico `import()`, import type, `require()` y
      una interfaz pública sin TSDoc.
      → `chore(ts): enforce graph imports and public api docs`
- [x] **H2-22 — Tipar y validar todos los proyectos TypeScript.** Añadidos
      `typecheck:e2e` y `typecheck:node`; ambos workflows de CI ejecutan ambos junto al
      typecheck principal. E2E y `wdio.conf.ts` aplican `noUncheckedIndexedAccess` y
      `exactOptionalPropertyTypes`; ESLint habilita `no-floating-promises` para E2E. Las
      configs Node comprueban JS mediante `allowJs`/`checkJs`. Quitado `--passWithNoTests`.
      *Hallazgo:* el grabador manual, ahora en `tools/demo/record-video.ts`, depende de un
      checkout hermano de `bitacora-engine`, ausente en CI; H2-43 lo aisló del proyecto E2E
      y de las comprobaciones automáticas. Se corrigieron siete accesos E2E con validación
      explícita.
      *Verificado:* los tres typechecks, `npm run lint`, `npm run format:check`,
      `./pre-commit`, `npm run test` y `npm run test:coverage` (38 archivos, 317 tests;
      cobertura statements 93,11 %, branches 86,31 %, functions 93,25 %, lines 93,89 %).
      Sonda confirmó el rechazo/aceptación de promesas WebDriver según manejo; búsqueda sin
      resultados de `--passWithNoTests`.
      → `ci: typecheck e2e and node projects`
- [x] **H2-23 — Hacer útil el hook de pre-commit y validar mensajes.** ESLint y Prettier
      se ejecutan solo sobre archivos staged compatibles; ante fallo se conserva el
      diagnóstico original y se añade una indicación de corrección. Rust mantiene
      `cargo fmt --check`. Añadido `commit-msg`, sincronizado mediante el instalador.
      *Hallazgo:* ESLint aplicaba reglas tipadas a JS sin servicios TypeScript; se
      desactivaron solo las reglas tipadas para JavaScript común. El idioma e imperativo
      del asunto siguen siendo convenciones documentadas, no comprobaciones mecánicas.
      *Verificado:* `bash -n` en hooks; `npm run lint`, `npm run typecheck:node`,
      `npm run format:check`, `./pre-commit`; sondas de staged/unstaged, diagnósticos de
      Prettier y aceptación/rechazo de formato, tipo, mayúscula, punto final, menciones,
      trailers y cuerpos multilinea. Caso sin staged validado en Bash 3.2. La cifra
      histórica de 2,05 s quedó etiquetada como medida del hook original.
      → `chore(hooks): validate staged files and commit messages`
- [x] **H2-24 — Endurecer workflows y releases.** Añadidos `deny.toml`, comprobaciones
      `cargo deny` y `cargo audit` con herramientas fijadas/cacheadas, y actualizaciones
      semanales de Cargo, npm y GitHub Actions mediante Dependabot. Los workflows instalan
      el toolchain desde `rust-toolchain.toml`; `scripts/install-rust-toolchain.py` comprueba
      que la versión fijada (1.98.1) pertenece a la línea declarada en `rust-version`.
      `release.yml` exige que el commit del tag sea ancestro de `main` antes de crear el
      borrador, y el validador comprueba semver y coincidencia de las tres versiones. Notas
      temporales usan `$RUNNER_TEMP`; la configuración declara formatos y macOS mínimo
      (10.13). El E2E de CI reutiliza el frontend ya compilado y solo recompila el binario
      Rust con la feature de WebDriver; el build independiente mantiene su paso de frontend.
      *Hallazgos:* `cargo audit` encontró RUSTSEC-2026-0285 en `rustls`; Cargo.lock se
      actualizó a 0.23.45 y la auditoría ya no reporta vulnerabilidades. Persisten ocho
      avisos transitive (siete crates sin mantenimiento en la cadena de `specta`, Tauri/GTK
      y `urlpattern`, y una advertencia de solidez en GTK); se mantienen visibles, sin
      excepciones. Intentar
      actualizar `tauri-utils` a 2.10.1 hizo fallar el test interno de Tauri 2.11.5 por la
      nueva propiedad `AppConfig.app_directories_override`; se conserva 2.9.3, compatible,
      hasta alinear la versión de Tauri.
      *Verificado:* `cargo fmt --all -- --check`, `cargo test --workspace` (todos pasan;
      2 comparaciones manuales ignoradas por diseño), `cargo clippy --workspace --all-targets
      --all-features -- -D warnings`, `cargo deny check` (advisories, bans, licenses y
      sources pasan), `cargo audit` (532 dependencias, 0 vulnerabilidades), lint/typechecks/
      formato npm, validador de tag (válido e inválido), YAML de workflows/dependabot y
      `tauri build --ci` (genera `.app` y `.dmg` con targets explícitos).
      → `ci: validate dependencies and release metadata`

### UX y rendimiento

### H2-26 — Acotar invalidación de queries y avisos

- [x] **H2-26 — Acotar invalidación de queries y avisos.** Las acciones Git invalidan solo
      `LIVE_QUERIES` del repositorio afectado; los avisos se pueden cerrar y se limpian al
      cambiar de repositorio, incluso si una operación anterior termina tarde. El resultado
      de pull distingue `commit`/`commits`.
      *Verificado en sandbox aislado y offline:* `Actions.test.tsx` (13 tests); junto con las
      demás suites de H2-26 a H2-32, 153 tests Vitest aprobados y `npm run typecheck`.
      → `fix(ui): scope live query invalidation`

### H2-27 — Centralizar query keys y refresh en vivo

- [x] **H2-27 — Centralizar query keys y refresh en vivo.** Las claves de historial, refs,
      worktree, diffs, archivos, árboles y GitHub viven en `queryKeys`; `invalidateLive()`
      aplica alcance metadata/worktree/ambos y prefijos para todas las páginas locales.
      Watcher, actualización manual y acciones Git usan el helper.
      *Verificado en sandbox aislado y offline:* `queryKeys.test.ts` (4 tests), las suites
      relacionadas del frontend y `npm run typecheck`; 153 tests Vitest aprobaron en total.
      → `refactor(ui): centralize query keys and live invalidation`

### H2-28 — Reducir trabajo de paginación de historial

- [x] **H2-28 — Reducir trabajo de paginación de historial.** Al invalidar metadata se
      conserva la página punta y las páginas antiguas vuelven a cargarse bajo demanda.
      `useHistory` mantiene un índice memoizado por SHA, compartido por AppShell, HistoryView
      y CommitTable; `fetchNextPage` conserva identidad mientras sus condiciones no cambien.
      *Verificado en sandbox aislado y offline:* `HistoryView.test.tsx` (6),
      `CommitTable.test.tsx` (19), `AppShell.test.tsx` (16) y `queryKeys.test.ts` (4);
      la ejecución combinada de H2-26 a H2-32 aprobó 153 tests y typecheck.
      → `perf(history): bound pages and index commits`

### H2-29 — Evitar selecciones obsoletas de AppShell

- [x] **H2-29 — Evitar selecciones obsoletas de AppShell.** La búsqueda del repositorio de
      inicio se ignora si la selección cambió mientras esperaba y se cancela al desmontar.
      Un reveal agotado limpia la selección huérfana sin borrar una selección más nueva.
      *Verificado en sandbox aislado y offline:* `AppShell.test.tsx` (16) y
      `session.test.ts` (16); 153 tests Vitest y `npm run typecheck` aprobados en conjunto.
      → `fix(ui): ignore stale repository and reveal selections`

### H2-30 — Corregir teclado y ergonomía de controles

- [x] **H2-30 — Corregir teclado y ergonomía de controles.** Resizer restaura el `userSelect`
      previo incluso al desmontar, filtra botones y punteros ajenos y restablece su tamaño
      inicial. ContextMenu mantiene el callback actual, navega con flechas/Home/End y devuelve
      el foco al opener; Escape cierra FileDiffView.
      *Verificado en sandbox aislado y offline:* `Resizer.test.tsx` (11),
      `ContextMenu.test.tsx` (8) y `FileDiffView.test.tsx` (19); 153 tests Vitest y
      `npm run typecheck` aprobados en conjunto.
      → `fix(ui): restore focus and keyboard control behavior`

### H2-31 — Acotar y tematizar GraphCanvas

- [x] **H2-31 — Acotar y tematizar GraphCanvas.** GraphCanvas limita el SVG a las filas
      visibles y vecinas, con un filtro por grupo de fila. Las paletas clara y oscura mantienen
      contraste mínimo 4.5:1 y siguen el tema resuelto, incluido el tema del sistema.
      *Verificado en sandbox aislado y offline:* `GraphCanvas.test.tsx` (7),
      `colors.test.ts` (4) y `themePreferences.test.ts` (4); 153 tests Vitest y
      `npm run typecheck` aprobados en conjunto.
      → `perf(graph): bound canvas rendering and theme colors`

### H2-32 — Mejorar búsqueda y fechas

- [x] **H2-32 — Mejorar búsqueda y fechas.** Los formateadores `Intl.DateTimeFormat` se
      reutilizan en una caché acotada; el formato español muestra el año. La búsqueda usa
      `useDeferredValue`, expone el estado pendiente y no navega con resultados obsoletos.
      Se corrigió la aserción de locale `en-GB` para aceptar el año que incluye la salida.
      *Verificado en sandbox aislado y offline:* `format.test.ts` (10),
      `CommitSearch.test.tsx` (7) y `match.test.ts` (9); 153 tests Vitest y
      `npm run typecheck` aprobados en conjunto.
      → `perf(ui): defer search and reuse date formatters`

### H2-33 — Unificar límites de core y debounce

- [x] **H2-33 — Unificar límites de core y debounce.** `get_commit_diff` obtiene los totales
      con `diff.stats()` y calcula las métricas por archivo sin materializar `Patch`; solo el
      parche solicitado se construye. El fingerprint incorpora incrementalmente HEAD, índice,
      status y metadatos, sin crear un buffer proporcional al repositorio. Historial y
      worktree comparten el rechazo tipado de límites inválidos; el watcher usa settle de
      250 ms con máximo de 2 s. Se eliminaron conversiones redundantes y resta temporal no
      comprobada que Clippy encontró durante la verificación.
      *Verificado en sandbox aislado y offline:* 34 tests unitarios de core, 8 de diff,
      10 de historial y 11 de worktree; `cargo clippy -p gitcanvas-core --all-targets
      --offline --locked -- -D warnings`; `cargo fmt --all -- --check`.
      *Reconciliado:* commit local `03077dd`. Verificación aislada de ese snapshot:
      formato, 34 tests unitarios, 8 de diff, 6 de watcher, 11 de worktree y Clippy
      `--all-targets -- -D warnings` pasaron en offline.
      → `perf(core): bound fingerprints and watcher debounce`

### H2-34 — Completar idioma del frontend

- [x] **H2-34 — Completar idioma del frontend.** RepositoryPicker delega en `userMessage()`
      y elimina su tabla local de errores; los mensajes de error comparten `KIND_SUMMARY`.
      Acciones, pull/push, árbol de trabajo y GitHub usan etiquetas en español.
      *Verificado en sandbox aislado y offline:* `RepositoryPicker.test.tsx` (8),
      `GitHubPicker.test.tsx` (15), `Actions.test.tsx` (13),
      `WorkingTreeDetailPanel.test.tsx` (7), `errors.test.ts` (8), `ipc/index.test.ts` (24);
      `npm run typecheck`. 75 tests aprobados.
      → `fix(i18n): align remaining frontend messages`

### H2-35 — Consolidar modelos y helpers de frontend

- [x] **H2-35 — Consolidar modelos y helpers de frontend.** `ChangedFile` y `compareNames`
      tienen una definición compartida; tabla y grafo comparten geometría e intervalos
      visibles; `safeStorage` absorbe fallos de storage; las vistas usan `DiffStat`,
      `FolderIcon` y `RetryError`; los paneles comparten `selectedFileSource`. Se retiraron
      exports sin consumidores e imports duplicados. `InspectorEmpty` no existía en el árbol.
      Al confirmarse que no tenían consumidores frontend, se eliminaron `validateRepository`
      y `getCloneCacheStatus` de la UI, IPC, comandos Tauri, registro, tests y bindings.
      Los bindings se regeneraron con la prueba Rust; no se editaron manualmente.
      *Verificado en sandbox aislado y offline:* 53 tests de siete suites frontend específicas
      (incluidos tests nuevos de `safeStorage`), y 121 tests de 12 suites al repetir junto con
      H2-34; `npm run typecheck`; `cargo test -p gitcanvas --lib` (23 tests, incluidos
      despacho IPC y bindings); `cargo fmt --all -- --check`; `cargo clippy -p gitcanvas
      --all-targets --offline --locked -- -D warnings`.
      Se corrigieron mocks de paginación que disparaban consultas `undefined` o repetían
      elementos, y sus regresiones quedaron sin warnings en la ejecución limpia.
      → `refactor(ui): consolidate file and display helpers`

### H2-36 — Compartir tokens y primitivos de estilo

- [x] **H2-36 — Compartir tokens y primitivos de estilo.** `App.css` define tokens comunes
      de espacio, radio, tipografía y foco; `src/styles/primitives.css` centraliza `.button`
      y `.state`. Los estilos de árbol/lista se separaron de `CommitDetailPanel.css` a
      `ChangedFilesBrowser.css`. Las anchuras iniciales 220/310 se derivan de `SIDEBAR` y
      `INSPECTOR` en `state/layout.ts`, inyectadas siempre como variables CSS. Los valores
      visuales existentes se conservaron al sustituirlos por tokens.
      *Verificado en sandbox aislado y offline:* 121 tests Vitest de 12 suites del conjunto
      H2-34/35; `npm run typecheck`, `npm run typecheck:e2e`, `npm run typecheck:node`,
      `npm run lint` y `npm run format:check`.
      → `refactor(styles): centralize design tokens and primitives`

### H2-37 — Reducir duplicación y superficie pública de core

- [x] **H2-37 — Reducir duplicación y superficie pública de core.** `FileDiff` reutiliza
      `FileDiffSummary`; `FileContent` y `WorktreeFileContent` comparten
      `FileContentFields`. Los campos compartidos se aplanan en JSON y el test de bindings
      genera las intersecciones TypeScript sin editar a mano `bindings.ts`. Los resultados
      de inserciones/borrados del working tree usan un solo fold saturado; `ContentRead` y
      `DiffOmission::TooLarge` ya compartían la omisión de contenido y se mantuvieron como
      una sola representación. La explicación de los outcomes internamente etiquetados vive
      en la documentación del módulo `actions`. Se estrechó visibilidad de helpers usados
      solo dentro de core y se mantuvo público lo requerido por Tauri o integración.
      Se eliminó el `clone_url` redundante del flujo GitHub → UI → IPC → Tauri; el backend
      deriva y valida la URL canónica desde `full_name`. Se quitó `serde_json` duplicado de
      `dev-dependencies` (sigue como dependencia normal) y push usa una conexión sin una
      consulta previa separada al remoto; conserva el rechazo no fast-forward y no fuerza.
      *Hallazgos:* `get_commit_diff`/`get_commits` son consumidos por Tauri y no son solo
      helpers de tests. `HistoryReader::with_budget` también se usa desde una prueba de
      integración; `cfg(test)` sobre él haría que esa prueba no compile. Se mantuvo
      documentado y disponible para esos consumidores.
      *Verificado en sandbox aislado y offline:* 37 tests unitarios de core, 6 de contenido,
      8 de diff, 11 de worktree, 17 de acciones, 12 de caché y 23 de Tauri; 52 tests Vitest,
      `npm run typecheck`, regeneración de bindings, `cargo fmt --all -- --check` y
      `cargo clippy -p gitcanvas-core --all-targets --offline --locked -- -D warnings`.
      La suite completa de core se intentó; 10 tests de `github_api` no pudieron abrir
      sockets locales porque el sandbox de seguridad los deniega. Las suites focalizadas
      que ejercitan este cambio sí pasaron.
      → `refactor(core): consolidate diff types and internal APIs`

### H2-38 — Completar documentación de API

- [x] **H2-38 — Completar documentación de API.** Se documentaron los estados, acciones,
      invariantes de selección y helpers exportados en `src/state/session.ts`, incluidos sus
      parámetros y resultados. `src/components/ChangedFilesBrowser/tree.ts` explica los
      discriminadores, rutas relativas, orden estable, ids y conteos de archivos, además del
      contrato de `buildFileTree`. Los helpers compartidos e IPC ya tienen TSDoc específico.
      La raíz del workspace mantiene `missing_docs = deny`, que exige Rustdoc en cada API y
      campo público del core.
      *Verificado en sandbox aislado y offline:* `npm run lint`, `npm run typecheck` y
      `npm run format:check`; `cargo clippy -p gitcanvas-core --all-targets --offline
      --locked -- -D warnings` comprueba también el lint Rust `missing_docs`.
      → `docs(api): document public rust and typescript interfaces`


### H2-39 — Compartir utilidades de tests frontend

- [x] **H2-39 — Compartir utilidades de tests frontend.** `src/test/test-utils.tsx`
      centraliza un QueryClient sin reintentos, su wrapper/render helper y mocks IPC
      tipados. Se adoptó en suites de AppShell, historial, selectores de repositorio,
      paneles de commit/diff, GitHub, Sidebar, Actions y estado; todos los tests que crean
      QueryClient ahora comparten la configuración. Las suites afectadas consultan controles
      por roles/nombres accesibles y verifican elementos, estado accesible, valores y
      resultados concretos en vez de clases o `toBeDefined()` débiles. La estructura de
      `GraphCanvas` conserva consultas DOM para validar sus paths SVG decorativos con
      `aria-hidden`; `ConfirmDialog` conserva una comprobación de clase para validar
      explícitamente el estilo destructivo.
      *Verificado en sandbox aislado y offline:* `npm run typecheck`, `npm run lint`,
      `npm run format:check`; 16 suites Vitest focalizadas, 155 tests aprobados. También
      pasó `git diff --check`.
      → `test(ui): share accessible component test utilities`


### H2-40 — Cubrir flujos frontend y límites omitidos

- [x] **H2-40 — Cubrir flujos frontend y límites omitidos.** `useLiveRepository` ahora
      tiene tests que comprueban el intervalo de reintento degradado de 30 s y la
      invalidación de queries cuando cambia la revisión del fingerprint del working tree.
      `CommitTable` prueba el éxito y rechazo del portapapeles desde el menú y el anuncio
      accesible correspondiente. Se confirmaron las pruebas existentes de estado `Degraded`
      y reintento manual de AppShell, Resizer, reveal de historial, `parseHunks`, expansión
      del árbol de trabajo y límite de 1000 repositorios/10 páginas.
      La paginación GitHub se aisló en `collect_pages`, conservando la llamada HTTP y la
      conversión de respuestas en `list_repositories`; tests sin red verifican el tope
      `MAX_PAGES`, el corte al recibir una página corta y la propagación de errores.
      *Verificado en sandbox aislado y offline:* `npm run typecheck`, `npm run lint`,
      `npm run format:check`; 9 suites frontend focalizadas, 100 tests aprobados;
      3 tests unitarios de paginación; `cargo fmt --all -- --check` y
      `cargo clippy -p gitcanvas-core --all-targets --offline --locked -- -D warnings`.
      La prueba HTTP existente `reports_when_the_thousand_repository_cap_truncates_the_listing`
      se intentó ejecutar, pero el sandbox denegó `TcpListener::bind` con `PermissionDenied`
      en `github_api.rs:40`; no se registra como aprobada y queda disponible para CI.
      → `test(ui): cover live repository and navigation edge cases`


### H2-41 — Corregir pruebas Rust que dan señal falsa

- [x] **H2-41 — Corregir pruebas Rust que dan señal falsa.** Las aserciones de errores de
      push (HEAD separado y remoto ausente), pull separado y payload GitHub inválido ahora
      comprueban variantes `AppError` con `matches!`, sin inspeccionar representaciones
      Debug ni limitarse a `is_err()`. La prueba de límite de blobs del worktree conserva
      el tipo `ResourceLimitExceeded` y comprueba ruta y límite en su mensaje.
      El test de watcher espera que el canal del callback se desconecte al soltar el handle,
      drena eventos anteriores y luego verifica que no se emita otro; el rechazo de una
      ruta que no es repositorio comprueba `InvalidRepository`. La auditoría de fuentes no
      encontró `is_err()` sueltos ni sleeps fijos de test: las únicas pausas restantes son
      el backoff de producción de `retry.rs` y el debounce de watcher.
      El comparador manual de historial y la medición de latencia salieron de
      `tests/history_verification.rs` y ahora son el target explícito
      `benches/history_verification.rs`, fuera de `cargo test` rutinario.
      *Verificado en sandbox aislado y offline:* `cargo fmt --all -- --check`, 40 tests
      unitarios de core, 17 de acciones, 6 de watcher y 11 de worktree; `cargo clippy
      -p gitcanvas-core --all-targets --offline --locked -- -D warnings`; y compilación
      del benchmark con `cargo bench -p gitcanvas-core --bench history_verification --no-run
      --offline --locked`. El benchmark compiló; `rust-objcopy` emitió una advertencia de
      entorno al intentar eliminar símbolos porque faltaba `libLLVM.dylib`.
      La prueba de integración de `github_api` se compiló, pero no pudo ejecutarse porque
      el sandbox denegó `TcpListener::bind` con `PermissionDenied`; no se registra como
      aprobada y queda para CI.
      → `test(core): assert typed outcomes and remove timing races`


### H2-43 — Aislar las herramientas de demo

- [x] **H2-43 — Sacar herramientas de demo del CI/typecheck.** Los dos generadores y el
      recorder WDIO viven en `tools/demo/`; los comandos npm apuntan a sus nuevas rutas y
      calculan la raíz del workspace sin depender del directorio `scripts/` o `e2e/`.
      ESLint y Prettier ignoran el directorio opcional, y los proyectos TypeScript de la app,
      Node y E2E no incluyen el recorder que depende del checkout hermano `bitacora-engine`.
      `GITCANVAS_VIDEO_DIR` configura la carpeta de salida de ambos generadores; el destino
      del recorder es una variable interna (`GITCANVAS_CAPTURE_OUTPUT`). Los errores de
      herramientas están en inglés. README documenta `bitacora-engine`, `edge-tts` (con
      acceso a red para sintetizar voz), `ffmpeg`, `ffprobe`, ImageMagick `magick` y que la
      composición vertical requiere la fuente Arial disponible en macOS.
      *Verificado en sandbox aislado y offline:* `npm run typecheck`, `npm run typecheck:e2e`,
      `npm run typecheck:node`, `npm run lint`, `npm run format:check`; `node --check` de los
      dos `.mjs`; transpilación TypeScript con diagnósticos sintácticos del recorder; y
      comprobación de que los comandos npm apuntan a los tres archivos bajo `tools/demo/`.
      → `chore(demo): isolate recorder tooling and document prerequisites`
      *Reconciliado (2026-10-05):* commit dedicado `5d47af3`. El primer intento fue rechazado
      porque `.git/hooks/pre-commit` era una copia anterior a la exclusión de `tools/demo/`;
      al sincronizar el hook oficial del repositorio, `./pre-commit` pasó sin omitirlo.

### H2-44 — Sincronizar documentos de arquitectura y producto

- [x] **H2-44 — Sincronizar documentos de arquitectura y producto.** `CONTEXT.md` y ADR 0001
      describen el watcher de metadata, el fingerprint del árbol, los límites y las acciones
      Git explícitas. README refleja las rutas de logs por plataforma, el estado del release,
      los comandos de verificación y los requisitos reales de demo; CHANGELOG tiene una sola
      sección `Added` por versión y enlaces de comparación. DESIGN y PRODUCT describen la
      aplicación desktop y su alcance; ASSET y SNAPSHOT reflejan el estado H2/release y el
      punto de continuación. `CLAUDE.md` indexa los documentos y sus reglas 7/10 y CI
      coinciden con el código y los workflows.
      *Verificado (2026-10-05):* inspección de workflows y código fuente para contrastar
      comandos, rutas de logs, políticas del watcher/fingerprint, acciones Git y manejo del
      token. `gh pr view 1 --repo dcardenasl/gitcanvas` confirmó que la PR sigue abierta en
      `7f24bb6` y que los checks disponibles son fallos del 2026-09-26 sin pasos ejecutados.
      El chequeo de enlaces relativos no encontró rutas rotas; `git diff --check` pasó. Los
      archivos Markdown están excluidos intencionalmente de Prettier por `.prettierignore`.
      → `docs: align architecture and product documentation`

### Cierre de H2 (2026-10-12)

- [x] **H2-25 — Reducir permisos Tauri a los usados.** Reemplazar `core:default` por
      `core:event:default` y `dialog:allow-open`; confirmar arranque y E2E multiplataforma.
      *Implementación parcial (2026-10-05):* `capabilities/default.json` ya concede solo
      `core:event:default` y `dialog:allow-open`, coherente con el uso de eventos, comandos
      IPC de la app y selector nativo de carpetas. `quality.yml` ahora ejecuta la suite E2E
      en Linux, macOS y Windows, usando Xvfb solo en Linux; las capturas usan `os.tmpdir()`
      para no asumir `/tmp` en Windows. Se añadió un test de regresión que exige que la
      allowlist sea exactamente esos dos permisos. El JSON y los usos se verificaron por
      inspección estática. *Verificado en sandbox aislado y offline:* `cargo test -p gitcanvas
      --lib default_capability_contains_only_required_permissions --offline --locked` (1 test
      passed; reejecutado en el working tree actual el 2026-10-05, 1 passed). *Smoke local
      (2026-10-05):* la app arrancó con el código actual mediante `tauri dev`, usando
      identificador y `HOME` temporales para aislarla de la instalación abierta; Vite quedó
      listo y el proceso nativo siguió activo hasta su cierre limpio. Queda pendiente la
      evidencia E2E de CI en Linux, macOS y Windows. Las últimas ejecuciones remotas
      disponibles (2026-09-26, SHA
      `7f24bb6`) de [quality](https://github.com/dcardenasl/gitcanvas/actions/runs/36265828914)
      y [dev-check](https://github.com/dcardenasl/gitcanvas/actions/runs/36265828257)
      fallaron antes de registrar pasos y GitHub no tiene logs (`log not found`); no prueban
      el estado del código ni cuentan como resultado multiplataforma. La PR sigue apuntando
      a `7f24bb6`; el checkout local de `dev` contiene commits y cambios posteriores que CI
      todavía no evaluó. El E2E local macOS ha pasado dos veces con `specFileRetries: 0`
      (4 specs/8 tests por corrida), pero no sustituye la evidencia CI en los tres sistemas.
      *Cierre (2026-10-12):* la evidencia multiplataforma que faltaba existe. El run de `quality` [37859421455](https://github.com/dcardenasl/gitcanvas/actions/runs/37859421455) sobre `ec6b837` (incluye todo H2) y el [37857601442](https://github.com/dcardenasl/gitcanvas/actions/runs/37857601442) sobre `476a687` pasaron en Linux, macOS y Windows: `typecheck*`, `lint`, `format:check`, `test:coverage`, `cargo clippy -D warnings`, `cargo test --workspace`, bindings sin deriva, auditoría de dependencias, build del bundle y la suite E2E (Linux con Xvfb; macOS y Windows nativos). Los fallos del 2026-09-26 sobre `7f24bb6` quedan superados.
      → `chore(tauri): narrow application capabilities`

- [x] **H2-42 — Hacer E2E determinista y relevante.** Helper `waitForHistory()`, quitar
      `browser.pause`, usar `os.tmpdir()`, retirar/fusionar specs sin aserciones, desacoplar
      `local-changes` y reducir reintentos conforme a evidencia.
      *Progreso (2026-10-05):* helper común adoptado por los specs de regresión; se
      eliminaron todas las pausas fijas de `e2e/`. `audit.spec.ts` se retiró porque solo
      imprimía observaciones; `screenshots.spec.ts` pasó a `e2e/manual/`, fuera del glob CI,
      conservando capturas mediante esperas observables. `local-changes` recibe por el runner
      un repositorio temporal mínimo propio e ignora `GITCANVAS_E2E_REPO`, evitando modificar
      por accidente el repositorio del usuario. `npm run typecheck:e2e`, ESLint de E2E,
      Prettier y `bash -n scripts/run-e2e.sh` pasan en sandbox aislado. En la revisión
      (2026-10-05) se encontró que un
      `GITCANVAS_E2E_FIXTURE` heredado sin procedencia confiable podía usarse como destino
      de escritura y borrado. `wdio.conf.ts` ahora exige que el hand-off apunte a un hijo
      directo de `os.tmpdir()` con marcador aleatorio dentro de `.git`; la creación limpia
      el temporal ante fallos y el cierre solo elimina un fixture cuyo marcador y token
      coinciden. El token debe tener el formato de UUID y el marcador su tamaño exacto
      antes de leerlo, para rechazar entradas malformadas y evitar lecturas sin límite.
      Cualquier `GITCANVAS_E2E_REPO` externo sigue ignorado en el caso
      `local-changes`. *Verificado (2026-10-05):* `npm run typecheck:e2e` y
      `prettier --check wdio.conf.ts` pasan. `npm run test:e2e:run` pasó en macOS usando
      binario E2E con `HOME` e identificador Tauri temporales: los cuatro specs CI
      (`collapse`, `commit-tree`, `critical-path`, `local-changes`) aprobaron sus 8 tests.
      La spec `local-changes` ahora comprueba el contrato de `FileDiffView`: conserva la
      selección y muestra el error localizado cuando un archivo staged desaparece. Sondas
      de comportamiento confirman que el runner no reutiliza una ruta heredada aun cuando
      su marcador y token tienen formato válido, deja intacto ese directorio no propio y
      elimina su fixture temporal al cerrar.
      La validación del hand-off worker conserva los controles de IPC/ID de WDIO y el
      marcador; la sonda previa confirmó que el worker reutiliza el fixture creado por el
      runner. `@wdio/tauri-service` todavía registra un warning no fatal al limpiar mocks
      después de perder el `sessionId`. El código upstream en `afterSession` intenta restaurar
      mocks sin comprobar si la sesión sigue activa; la última versión publicada consultada
      (1.4.0, 2026-10-05) mantiene ese comportamiento. Se deja visible para reevaluarlo al
      actualizar el servicio, sin silenciar otros diagnósticos.
      ([paquete](https://www.npmjs.com/package/%40wdio/tauri-service),
      [código upstream](https://github.com/webdriverio/desktop-mobile/blob/main/packages/tauri-service/src/service.ts)).
      Se corrigió además la comparación de rutas canónicas de macOS (`/var` frente a
      `/private/var`), que impedía limpiar fixtures propios.
      `specFileRetries` quedó en 0: cada spec corre en su propio proceso WDIO, la ventana se
      selecciona antes de consultar elementos y los tests esperan estado observable. Dos
      corridas completas consecutivas en macOS pasaron sin reintentos (4 specs/8 tests cada
      una; compilación aislada con `HOME` e identificador Tauri temporales). El warning no
      fatal de `@wdio/tauri-service` al limpiar mocks sigue visible después de cada sesión.
      Queda pendiente evidencia CI Linux y Windows. Los checks remotos más recientes
      consultables ([quality](https://github.com/dcardenasl/gitcanvas/actions/runs/36265828914),
      2026-09-26, SHA `7f24bb6`) fallaron sin pasos ni logs; no evalúan el código actual.
      *Cierre (2026-10-12):* la evidencia CI de Linux y Windows que faltaba existe (el warning no fatal de `@wdio/tauri-service` sigue visible y se reevalúa al actualizar el servicio). El run de `quality` [37859421455](https://github.com/dcardenasl/gitcanvas/actions/runs/37859421455) sobre `ec6b837` (incluye todo H2) y el [37857601442](https://github.com/dcardenasl/gitcanvas/actions/runs/37857601442) sobre `476a687` pasaron en Linux, macOS y Windows: `typecheck*`, `lint`, `format:check`, `test:coverage`, `cargo clippy -D warnings`, `cargo test --workspace`, bindings sin deriva, auditoría de dependencias, build del bundle y la suite E2E (Linux con Xvfb; macOS y Windows nativos). Los fallos del 2026-09-26 sobre `7f24bb6` quedan superados.
      → `test(e2e): replace fixed waits with observable conditions`

- [x] **H2-45 — Cerrar trazabilidad de H2.** Revisar conteo/estado de tareas, documentar
      divergencias verificadas frente al plan, commits ya registrados y evidencia final.
      Ejecutar la verificación local definida por el plan y las comprobaciones manuales
      aplicables; registrar fallos ambientales sin declararlos verdes.
      *Reconciliación de commits (2026-10-05):* H2-33 quedó en `03077dd` (`perf(core): bound
      fingerprints and watcher debounce`), H2-34–41 en el commit de integración `437ff07`
      (`refactor: consolidate audited hardening work`) y H2-43 en `5d47af3` (`chore(demo):
      isolate recorder tooling and document prerequisites`). H2-34–41 no tienen un commit
      individual por tarea; se conservaron juntas porque los cambios atraviesan componentes
      compartidos y contratos entre frontend, IPC, bindings, Tauri y core. El conteo debe
      distinguir los 35 cierres con commit dedicado de los 8 IDs cubiertos por el commit de
      integración. El working tree quedó limpio tras `437ff07`.
      *Evidencia integrada actual (2026-10-05):* pasaron `cargo fmt --all --check`,
      `cargo clippy --all-targets --all-features --offline --locked -- -D warnings` y
      `cargo test --workspace --offline --locked` (150 tests: 23 Tauri, 40 unitarios core y
      87 de integración). `npm run test:coverage` pasó 40 suites/343 tests con 94,75% de
      statements, 88,08% de branches, 94,05% de funciones y 95,85% de líneas. También
      pasaron `npm run typecheck`, `typecheck:e2e`, `typecheck:node`, `lint` y `format:check`.
      También pasaron `npm audit --omit=dev --audit-level=high` (sin vulnerabilidades),
      `cargo deny check` y `cargo audit`; `cargo audit` reportó 8 avisos permitidos de
      dependencias sin mantenimiento o un advisory de soundness configurados en la política.
      La primera ejecución completa detectó que `touch_if_cached` canonizaba la raíz pero
      no el repositorio, fallando bajo la ruta `/var` alias de macOS; ambos caminos ahora se
      canonizan y los 12 tests del cache y la suite workspace completa vuelven a pasar. La
      verificación repetida sobre el snapshot integrado `437ff07` pasó con Node 24 (40 suites,
      343 tests; cobertura: 94,75% statements, 88,08% branches, 94,05% funciones y 95,85%
      líneas), typecheck de app/E2E/Node, lint, formato, `cargo fmt`, `cargo test --workspace`
      (150 tests) y Clippy `-D warnings`. Node 20 del shell no cumple `engines >=22` y produce
      un fallo de arranque en undici/jsdom; no usarlo para validar. El smoke de arranque y dos
      corridas E2E de macOS también pasan. En el checkout actual también pasaron
      `npm audit --omit=dev --audit-level=high`, `cargo deny check`, `cargo audit` (8 avisos
      permitidos) y `npm run tauri build -- --ci` en macOS, que produjo `.app` y `.dmg`. La
      PR #1 sigue en `7f24bb6`, con checks fallidos del 2026-09-26; aún no hay CI sobre el
      código local. Falta validar H2-25/H2-42 en los tres sistemas antes de cerrar H2.
      *Cierre (2026-10-12):* conteo final **46/46**: 38 cierres con commit dedicado (35 previos, `ba5b99d` para H2-25, `c8ef381` para H2-42 y este commit para H2-45) y 8 IDs (H2-34–41) integrados en `437ff07`, desviación de la regla de un commit por tarea que queda registrada aquí. La evidencia de CI de H2-25 y H2-42 cubre los tres sistemas, así que la divergencia pendiente de la PR #1 desapareció: esa PR se mergeó en `59d8d73` con `quality` verde, y v0.1.0 está publicado.
      → `docs(tasks): close post-audit hardening`

## ✅ Fase I18N — Internacionalización (6/6)

Plan: sección 3 de `docs/plan/2026-10-08-plan-tres-funcionalidades.md`; decisiones en
`docs/adr/0004-internationalization.md`. Alcance: solo la internacionalización. Verificado en
macOS el 2026-10-12: 402 pruebas, cobertura sobre los umbrales, `tsc`, ESLint, Prettier,
`npm audit --omit=dev` y 4 specs E2E.

- [x] **I18N-1 — Dependencias.** `i18next` 26.4.4 y `react-i18next` 17.0.16; 0
      vulnerabilidades de producción.
      → `build(deps): add i18next and react-i18next for interface localization` (`1212e2b`)

- [x] **I18N-2 — Registro de idiomas y catálogos.** `src/i18n/`: registro único (código BCP
      47, nombre nativo, dirección), catálogos JSON por namespace con claves tipadas desde el
      inglés, resolución Sistema/English/Español antes del primer render, almacén
      `languagePreferences` y `lang`/`dir` del documento. Pruebas de paridad de claves,
      namespaces, interpolaciones, etiquetas y categorías plurales (`Intl.PluralRules`), y de
      un resumen por cada tipo de `AppError`.
      → `feat(i18n): add language registry, typed catalogs and startup resolution` (`0185762`)

- [x] **I18N-3 — Menú de preferencias.** `PreferencesMenu` agrupa tema e idioma tras un botón
      de la barra; `LanguageSelector` se genera desde el registro. Prueba de propiedades CSS
      lógicas para los componentes nuevos.
      *Hallazgo durante la ejecución:* con un selector más, la barra no cabía en la ventana
      mínima de 940 px (en inglés menos aún). Se agruparon las preferencias en un botón.
      → `feat(i18n): add preferences menu with theme and language selectors` (`9395d3a`)

- [x] **I18N-4 — Migrar textos y errores.** Todos los textos visibles salen de los catálogos;
      fechas, números, porcentajes y plurales usan el locale activo. `describeError` y
      `ErrorMessage` muestran un resumen traducido y el diagnóstico original en un detalle
      expandible y copiable; los avisos de `useGitActions` y el estado del watcher guardan
      códigos y parámetros, no frases. Una prueba falla ante cualquier texto literal en JSX.
      El E2E fija el idioma a español desde la interfaz.
      *Hallazgos durante la ejecución:* la columna del grid de `.app-shell` crecía hasta el
      ancho del contenido de la barra y provocaba scroll horizontal (`minmax(0, 1fr)`); la
      barra pasa a poder envolver, y el buscador y el nombre del repositorio ceden ancho
      primero. Los avisos de Pull/Push envuelven en vez de truncar. En esta máquina `npm` es
      un alias a pnpm: se usó la ruta absoluta de npm 10.9.8.
      → `feat(i18n): translate every interface text and structured backend error` (`530127f`)

- [x] **I18N-5 — Documentación.** ADR 0004, ARCHITECTURE, README, PRODUCT, DESIGN, CLAUDE.md
      (regla del idioma de la interfaz) y CHANGELOG (`[Unreleased]`).
      → `docs(i18n): record language, catalog and error decisions in adr 0004` (`5ef7116`)

- [x] **I18N-6 — Verificar la internacionalización en Linux y Windows.** Obtener una corrida
      de `quality` sobre el código vigente y confirmar `test:coverage`, `typecheck*`, `lint` y
      E2E en los tres sistemas. *Verificado localmente solo en macOS (2026-10-12):* 402
      pruebas, cobertura, `tsc` (app, e2e y node), ESLint, Prettier y 4 specs E2E. Riesgos
      cubiertos por inspección: mayúsculas de imports contra el disco, finales de línea
      (`.gitattributes`), icono SVG en lugar del glifo ⚙, y fijación del idioma del E2E
      mediante `change` en el `<select>` en vez de clic en su popup nativo. Sin verificar: el
      renderizado de `Intl` (`style: unit`, porcentajes) en WebKitGTK y WebView2, y la barra a
      940 px en esos motores.
      *Cierre (2026-10-12):* el run de `quality` [38282515780](https://github.com/dcardenasl/GitCanvas/actions/runs/38282515780) sobre `d42dde7` (PR #9) pasó en Linux, macOS y Windows: cobertura, Clippy `-D warnings`, `cargo test --workspace`, bindings sin deriva, bundle y E2E (Linux con Xvfb; macOS y Windows nativos). Publicado como v0.2.0: tag sobre `main` y Release con los instaladores de los tres sistemas.
      → `docs: record the v0.2.0 release and close i18n verification`

## ✅ Auditoría posterior a v0.2.0 (8/8)

Origen: auditoría del 2026-10-13 sobre los commits `a1e0f1f`, `4bf72e9` y `4bf6cd3`.

- [x] **AUD-1 — Versionar el plan de tres funcionalidades.** TASKS, ARCHIVES y SNAPSHOT lo
      enlazan; sin versionar, el enlace se rompía al clonar.
      → `docs(plan): add the three-feature plan referenced by tasks and archives` (`cd73b71`)

- [x] **AUD-2 — Sacar la salida de la revisión de diseño del repositorio.** `.impeccable/`
      es salida de herramienta con rutas de otra máquina; pasa a `.gitignore`.
      → `chore: stop tracking design review output` (`457cb66`)

- [x] **AUD-3 — Alinear dependencias con el runtime.** `@types/node` en la mayor del Node
      de `engines` y CI (22), `@types/hast` declarado (se importa directo), `@wdio/*` en una
      sola mayor y Dependabot agrupado para que no vuelvan a separarse.
      *Hallazgo durante la ejecución:* `@wdio/tauri-service` (1.4.0 y 1.5.0) exige
      `webdriverio ^9`, así que la v10 de `@wdio/mocha-framework` era la incompatible y el
      conjunto vuelve a la v9. `npm audit` completo marca `basic-ftp` en la cadena de
      desarrollo de wdio 9; es una herramienta de pruebas que no se distribuye y la puerta
      de CI audita solo producción.
      → `build(deps): align node types and webdriverio majors with the runtime` (`e7b0dc4`)

- [x] **AUD-4 — Un registro de lenguajes y un resaltador sin restos.** Registro único de
      lenguajes cuyo tipo se deriva de él; gramáticas como `Record` exhaustivo (agregar un
      lenguaje sin gramática no compila); tabla de categorías en lugar de `includes`;
      `kind` tipado con `DiffLine["kind"]`; sin bandera mutable ni rama inerte. Prueba de que
      cada categoría tiene regla de visor y color en ambos temas.
      *Hallazgo durante la ejecución:* `import x from "./a.css?raw"` devuelve una cadena vacía
      en Vitest, así que `logical-css.test.ts` pasaba sin comprobar nada. Se reemplaza por
      `readStylesheet` (lectura de disco que falla si el archivo está vacío); el contenido real
      cumple la regla de propiedades lógicas.
      → `refactor(syntax): derive languages from one registry and type the highlighter` (`06f6b97`)

- [x] **AUD-5 — Resaltar fuera del hilo de la interfaz.** Web Worker clásico con protocolo
      por identificador, cliente con cancelación y recuperación ante fallo, y el hook
      `useSyntaxHighlight` que reemplaza la lógica incrustada en `LineTable`, que recibe un
      único `highlight` en lugar de `path` y `mode` sueltos.
      *Hallazgo durante la ejecución:* en el navegador el worker lanzaba `document is not
      defined`: `decode-named-character-reference` (dependencia de `refractor`) resuelve a una
      entrada con DOM para la condición `browser` y Vite la prefiere a la `worker`. Los tests
      no pueden verlo (sin `Worker`), así que `vite.config.ts` la redirige a la entrada de
      JavaScript puro y un E2E comprueba que aparecen tokens en la aplicación empaquetada
      (pasa en WKWebView con la CSP de producción).
      → `perf(diff): run syntax highlighting in a worker behind a dedicated hook` (`1de93b2`)

- [x] **AUD-6 — Logos del tamaño que se muestran.** Exportes a resolución útil (hasta 4x),
      `BrandLogo` decide el `alt` y el nombre de marca deja de repetirse.
      → `perf(branding): ship logos at display resolution and own the alt text` (`da0036a`)

- [x] **AUD-7 — Documentar la decisión.** ADR 0005, ARCHITECTURE y DESIGN (tokens
      `--syntax-*`, lenguajes soportados y cómo agregar uno).
      → `docs(syntax): record highlighting decisions in adr 0005` (`6f88da3`)

- [x] **AUD-8 — CHANGELOG con el formato del proyecto.**
      → `docs(changelog): name the components in unreleased entries` (`1a7048f`)

*Cierre (2026-10-13):* typecheck (app, e2e y node), ESLint, Prettier, 500 pruebas con
cobertura, `npm audit --omit=dev` y los 4 specs E2E en macOS (WKWebView, CSP de producción)
pasan. Sin verificar todavía en Linux y Windows: el worker clásico y la prueba E2E nueva
corren por primera vez en la próxima corrida de `quality`.
