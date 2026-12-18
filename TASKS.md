# TASKS — GitCanvas

> Fuente de verdad del trabajo **pendiente**. Convenciones y contexto para sesiones nuevas:
> [`CLAUDE.md`](CLAUDE.md). Todo lo completado, con su evidencia, está en
> [`ARCHIVES.md`](ARCHIVES.md). Secuencia de versiones:
> [roadmap](ROADMAP.md).

**Estado al 2026-12-17:** v0.4–v0.10.0 publicadas. El patch v0.10.1 (rediseño UI/UX de Nuevo repositorio) tiene su cola completada en `dev`, con verificación automatizada y pendiente de revisión visual / publicación (`dcl-release`). v0.11 (escrituras locales seguras: stash y ramas locales) tiene plan y cola a la espera de aprobación.

**Estado de trabajo:** rama `dev`. Se preservan sin seguimiento `docs/audits/evidence/`,
`docs/media/`, `install-backups/` y `tools/demo/record-v05*`; no agregarlos a commits. No
crear tags ni publicar como parte de la implementación; los bumps son del flujo `/release`.

## Siguiente paso

La cola de **v0.10.1** (`NR-UI-0`–`NR-UI-3`) está completada en `dev` ([verificación v0.10.1](docs/verification/v0.10.1.md)); queda lista para revisión visual (`V0101-VERIFY-VISUAL`) y publicación mediante `/release` (`dcl-release`) cuando David decida. Después sigue **v0.11** (escrituras locales seguras: stash y ramas locales), cuyo [plan](docs/plan/2026-12-16-v0.11-implementacion.md) y ADR 0020 y 0021 esperan aprobación antes de `EL-1`. Tags, remotos, fetch y diferencias pasan a v0.12; preparar archivos y crear commits a v0.13.

## Gates abiertos y seguimiento histórico

### Gates externos y seguimiento histórico (sin evidencia)

Verificaciones que no se pudieron ejecutar o documentar; conservan su plan de origen y no
bloquean el desarrollo de v0.9.

- [x] **V010-VERIFY-MV1-DOCS — Re-contrastar con docs.gitlab.com las URL y campos de «Hallazgos de MV-1».**
      **Completado 2026-11-30:** contraste en vivo de rutas, campos, scopes y límites oficiales; los límites locales y puntos que la documentación no especifica quedan distinguidos explícitamente. [Evidencia](docs/verification/tasks/MV-1-live-docs-2026-11-30.md).
- [ ] **V010-VERIFY-PRUEBAS-GITLAB — Pruebas que faltan en las rutas GitLab.**
      **Pendiente, sin evidencia:** truncado de notas GitLab, caché ante 429 y sin red, redirección a host ajeno con proveedor GitLab, límite de 8 MiB en el listado, respuesta IPC de los comandos de token GitLab y esquema v1 de una escritura GitHub de v0.10. Lista en [verificación v0.10](docs/verification/v0.10.md). No bloquea; recomendado antes de la siguiente versión.
- [ ] **V010-VERIFY-SMOKE-GITLAB-REAL — Smoke contra gitlab.com real.**
      **Pendiente, sin evidencia:** listado de releases de un proyecto público y de uno privado con token, 401, 403 y 404 reales, `fetch_tag`, descarga de zip y de adjunto, y 429 con caché. Casos 1, 10, 13, 16, 17, 24, 26, 27 y 33.
- [x] **V010-VERIFY-E2E-NATIVO — E2E nativo sobre el código actual.**
      **Completado 2026-12-15:** el perfil E2E nativo pasó 14 de 14 en dos corridas completas seguidas sobre `d127dbf` con la corrección del arnés `66b6484`. Los dos fallos previos (`file-history` y `graph.spec.ts`) eran de la prueba y del arnés, no del producto; la causa de `graph.spec.ts` ya existía en `95aa63f`. Detalle en [verificación v0.10](docs/verification/v0.10.md).
- [ ] **V010-VERIFY-PLATAFORMAS — Windows y Linux.**
      **Pendiente, sin evidencia:** diálogos de descarga, rutas y WebView en Windows y Linux.
- [ ] **V010-VERIFY-LECTOR-PANTALLA — Lector de pantalla real.**
      **Pendiente, sin evidencia:** VoiceOver, NVDA u Orca sobre la vista previa y el detalle de release (caso 51).
- [ ] **V010-VERIFY-VISUAL — Capturas a 940×600.**
      **Pendiente, sin evidencia:** inglés y español, tema claro y oscuro, tras la unificación del visor (caso 51).
- [ ] **V010-VERIFY-RENDIMIENTO — Presupuesto de Markdown en producción.**
      **Pendiente, sin evidencia:** `npm run benchmark:markdown:ssr` en un build de producción y fallback a Código sobre el umbral (caso 59).
- [ ] **V09-VERIFY-CR15-DOWNLOAD-PLATFORMS — Diálogo y no sobrescritura por plataforma.**
      **Pendiente, sin evidencia:** Parcial: el bundle 0.9.0 consultó GitHub real y guardó/renombró un asset de v0.8.0 en
      macOS, con SHA-256 coincidente. Falta comprobar la confirmación de sobrescritura en
      macOS y probar destino/renombrado/no sobrescritura en Linux y Windows. La matriz
      automatizada pasó en Ubuntu, macOS y Windows, pero no cubre esos diálogos reales.
      Evidencia macOS: [`seguimiento ARM64`](docs/verification/v0.9-macos-arm64-followup.md).
- [ ] **V09-VERIFY-CR17-LIVE-GITHUB — Smoke de la release publicada.**
      **Pendiente, sin evidencia:** La app 0.9.0 ya consultó GitHub real y abrió notas/Full Changelog de v0.8.0; también
      descargó un asset y comprobó su SHA-256. Tras publicar v0.9.0, falta repetir la consulta
      desde la app contra esa release, comprobar el chip estable, sus notas/adjuntos y verificar
      el SHA-256 de un asset. El gate sigue abierto hasta contar con ese smoke test.
- [ ] **V09-VERIFY-CR17-UIR05-RESTART — Persistencia tras reinicio de la app.**
      **Pendiente, sin evidencia:** Cerrar y reabrir la app instalada después de plegar Autores y Releases en una raíz;
      confirmar que cada preferencia se restaure solo para esa raíz y que la selección del
      autor/énfasis no se pierda. Serialización/restauración sí tiene cobertura automatizada;
      falta el smoke test del proceso instalado.
- [ ] **V09-VERIFY-CR17-UIR08-FOCUS-SCROLL — Retorno interactivo de foco y scroll.**
      **Pendiente, sin evidencia:** Verificar abrir/cerrar detalle y retorno a la fila con teclado/clic, conservando scroll,
      en EN/ES × claro/oscuro a 940×600 y 1440×900. E2E ya acredita Escape y retorno de foco
      en un recorrido; las capturas acreditan estados visuales, no la matriz completa de
      interacción/scroll.
- [ ] **V09-VERIFY-CR17-ASSET-RESOURCES — Descarga grande y recuperación de recursos.**
      **Pendiente, sin evidencia:** En la app instalada, descargar o cancelar un asset de 80 MiB o más del release v0.8.0
      (por ejemplo `GitCanvas_0.8.0_amd64.AppImage`, 83,077,624 bytes) y confirmar que una
      consulta y una descarga pequeña posteriores siguen funcionando y no conservan recursos
      de la transferencia. Los límites y cancelación tienen tests con fixtures; este escenario
      nativo grande aún no se ejecutó.
- [ ] **A11Y-LECTOR — Lector de pantalla real y recorridos manuales (aceptado sin verificar).**
      **Pendiente, sin evidencia:** Sin sesión real con VoiceOver, NVDA u Orca. Decisión de David del 2026-11-16: aceptar
      como no verificado y documentarlo en Known limitations; no volver a pedir esta decisión.
      Los roles/estados automatizados no sustituyen una prueba con lector real.
- [ ] **WS-17 — Conciliar verificación y publicación de v0.3.0 (seguimiento histórico).**
      *Actualización 2026-10-19:* v0.3.0 y v0.3.1 ya publicadas; CI de v0.3.1 verde.
      GRF-0 debe conciliar evidencia y comprobaciones manuales antes de cerrar el ID.
      El alcance original se conserva a continuación como registro histórico.
      **Alcance original:** Corrida de `quality` sobre
      `dev` (matriz de tres sistemas, cobertura, Clippy, bindings sin deriva, E2E nativos) y
      validación manual del flujo de pestañas en cada sistema; en macOS, también ⌘O y ⌘W.
      Después, `/release` (versión confirmada con David).
      *Alcance autorizado (2026-10-14):* solo implementación y commits locales; push,
      PR, release y matriz remota quedan fuera. Esta tarea sigue abierta deliberadamente.
      *Evidencia local:* macOS; 706 pruebas frontend (95,17% statements, 96,61% líneas;
      todos los umbrales por módulo pasan), 204 pruebas Rust con todas las features;
      cinco specs/doce pruebas E2E, incluidos temas y 200 favoritos a 940×600. Tipos de
      frontend/E2E/config, lint, formato, Clippy estricto y bindings sin deriva.
      Compilación de producción completada en macOS, sin generar instaladores.
      `npm audit --omit=dev --audit-level=high` informa cero vulnerabilidades;
      `cargo deny` y `cargo audit` terminan correctamente, conservando ocho avisos
      transitivos permitidos por la política existente (incluido glib, dependiente de Tauri
      en Linux). No se relajan lints ni políticas para esta entrega.
      → `docs: close the workspace series and record the v0.3.0 verification`

### Patch v0.10.1: Rediseño de Nuevo repositorio

Plan: [docs/plan/2026-12-17-v0.10.1-implementacion.md](docs/plan/2026-12-17-v0.10.1-implementacion.md). Carril M, previo a v0.11. Plan aprobado por David el 2026-12-17.

- [x] **NR-UI-0: Plan, roadmap y cola de v0.10.1.** Carril M. Plan: [v0.10.1](docs/plan/2026-12-17-v0.10.1-implementacion.md). Archivos: `docs/plan/2026-12-17-v0.10.1-implementacion.md`, `ROADMAP.md`, `TASKS.md`. Aceptación: (1) el plan, el registro en roadmap y la cola existen y `doc-check` + `src/docs` pasan; Pruebas: `npx vitest run src/docs`. → `docs(plan): plan the v0.10.1 new repository UI redesign [NR-UI-0]`
- [x] **NR-UI-1: Flujo y estado del diálogo Nuevo repositorio.** Carril M. Plan: [v0.10.1](docs/plan/2026-12-17-v0.10.1-implementacion.md). Depende de: NR-UI-0. Archivos: `src/components/AppShell/AppShell.tsx`, `src/components/ProjectLibrary/ProjectLibrary.tsx`, `src/components/NewRepository/NewRepositoryDialog.tsx`, `src/state/repoSetup.ts`, `src/i18n/locales/en/repoSetup.json`, `src/i18n/locales/es/repoSetup.json`, `src/components/NewRepository/NewRepositoryDialog.test.tsx`, `src/components/NewRepository/NewRepositoryFlow.test.tsx`, `src/components/ProjectLibrary/ProjectLibrary.test.tsx`. Aceptación: (1) botón en Home y fuera de `ProjectLibrary`; (2) sin `git init` al abrir/cancelar; (3) modo solo local sin red; (4) modo GitHub con «Otra organización…» condicional y recuperación sin doble init ni doble POST (casos C1–C8, C10); Pruebas: `npm test`. → `fix(ui): defer git init and clarify modes in new repository flow [NR-UI-1]`
- [x] **NR-UI-2: Estilos, jerarquía visual, teclado y capturas.** Carril M. Plan: [v0.10.1](docs/plan/2026-12-17-v0.10.1-implementacion.md). Depende de: NR-UI-1. Archivos: `src/components/NewRepository/NewRepositoryDialog.css`, `src/components/NewRepository/NewRepositoryDialog.tsx`, `src/components/NewRepository/NewRepositoryFlow.test.tsx`. Aceptación: (1) CSS lógico propio legible en ambos temas a 940×600; (2) recorrido completo con teclado y foco visible; (3) capturas comparativas frente a v0.10.0 en EN/ES × claro/oscuro (casos C9–C12); Pruebas: `npm test && npm run lint`. → `style(ui): polish new repository dialog layout and keyboard flow [NR-UI-2]`
- [x] **NR-UI-3: Verificación y cierre documental de v0.10.1.** Carril S. Plan: [v0.10.1](docs/plan/2026-12-17-v0.10.1-implementacion.md). Depende de: NR-UI-2. Archivos: `docs/verification/v0.10.1.md`, `CHANGELOG.md`, `TASKS.md`, `ROADMAP.md`. Aceptación: (1) suites locales en verde, evidencia visual comparativa y `doc-check` sin errores (casos C1–C12); Pruebas: `npx vitest run src/docs`. → `docs(verification): add v0.10.1 verification [NR-UI-3]`
- [x] **NR-UI-4: Cuentas y vinculación guiada en Preferencias.** Carril M. Depende de: NR-UI-3. Archivos: `src/components/PreferencesMenu/AccountsControl.tsx`, `src/components/PreferencesMenu/PreferencesMenu.css`, `src/i18n/locales/en/shell.json`, `src/i18n/locales/es/shell.json`, `src/components/PreferencesMenu/AccountsControl.test.tsx`. Aceptación: (1) estado conectado limpio con opción Cambiar/Olvidar; (2) enlace directo a GitHub/GitLab para generar token; (3) invalidación de caché React Query al guardar/borrar; Pruebas: `npm test`. → `feat(ui): add guided token linking and sync account state [NR-UI-4]`
- [x] **NR-UI-5: Buscador, filtros y vinculación guiada en Clonar de GitHub.** Carril M. Depende de: NR-UI-4. Archivos: `src/components/GitHubPicker/GitHubPicker.tsx`, `src/components/GitHubPicker/GitHubPicker.css`, `src/i18n/locales/en/github.json`, `src/i18n/locales/es/github.json`, `src/components/GitHubPicker/GitHubPicker.test.tsx`, `src/i18n/logical-css.test.ts`. Aceptación: (1) sin destello durante carga; (2) buscador, filtro por propietario/visibilidad y Actualizar; (3) enlace directo a crear token; Pruebas: `npm test`. → `feat(ui): add search, filters and guided linking to GitHub picker [NR-UI-5]`
- [x] **NR-UI-6: Diálogo Conectar remoto con selector GitHub y cierre v0.10.1.** Carril M. Depende de: NR-UI-5. Archivos: `src/components/Toolbar/Toolbar.tsx`, `src/components/Toolbar/RemoteControls.css`, `src/components/NewRepository/NewRepositoryDialog.tsx`, `src/i18n/locales/en/repoSetup.json`, `src/i18n/locales/es/repoSetup.json`, `src/state/repoSetup.test.tsx`, `docs/verification/v0.10.1.md`, `CHANGELOG.md`. Aceptación: (1) selector de repo de GitHub + URL manual en Conectar remoto; (2) enlace de token en error de NewRepositoryDialog; (3) suites y `doc-check` en verde; Pruebas: `npm test`. → `feat(ui): redesign connect remote dialog with GitHub repository picker [NR-UI-6]`
- [x] **NR-UI-7: Jerarquía de botones, alineación en Home y profundidad visual en Clonar.** Carril S. Depende de: NR-UI-6. Archivos: `src/styles/primitives.css`, `src/components/AppShell/AppShell.css`, `src/components/ProjectLibrary/ProjectLibrary.css`, `src/components/GitHubPicker/GitHubPicker.tsx`, `src/components/GitHubPicker/GitHubPicker.css`, `src/components/PreferencesMenu/AccountsControl.tsx`, `src/components/NewRepository/NewRepositoryDialog.tsx`, `src/components/Toolbar/Toolbar.tsx`, `src/components/Toolbar/RemoteControls.css`, `docs/verification/v0.10.1.md`. Aceptación: (1) variantes `.button--accent` y `.button--danger-subtle`; (2) Home centrado en 940×600 y 1440×900; (3) `GitHubPicker` con contraste y badges semánticos; Pruebas: `npm test && npm run lint`. → `style(ui): refine button hierarchy, home alignment and GitHub clone layout [NR-UI-7]`

### v0.11: Escrituras locales seguras

Plan: [docs/plan/2026-12-16-v0.11-implementacion.md](docs/plan/2026-12-16-v0.11-implementacion.md). ADR 0020 y 0021 en `Proposed` hasta que David apruebe el plan. La cola empieza solo después de esa aprobación.

- [x] **EL-0: Plan, ADR 0020 y 0021, roadmap y cola.** Carril M. Plan: [v0.11](docs/plan/2026-12-16-v0.11-implementacion.md). Archivos: `docs/plan/2026-12-16-v0.11-implementacion.md`, `docs/adr/0020-recovery-records-and-object-identity.md`, `docs/adr/0021-local-stash-and-branch-writes.md`, `ROADMAP.md`, `TASKS.md`. Aceptación: (1) el plan, los dos ADR y la cola existen y `doc-check` pasa; Pruebas: `npx vitest run src/docs`. → `docs(plan): plan the v0.11 local stash and branch writes [EL-0]`
- [ ] **EL-1: Núcleo: registro de recuperación.** Carril M. Plan: [v0.11](docs/plan/2026-12-16-v0.11-implementacion.md). Depende de: EL-0. Archivos: `crates/gitcanvas-core/src/recovery.rs`, `crates/gitcanvas-core/src/lib.rs`, `crates/gitcanvas-core/tests/recovery.rs`, `src-tauri/src/data_dir.rs`. Aceptación: (1) descartar o eliminar guarda una entrada con tipo, SHA, nombre o mensaje y fecha; Pruebas: `cargo test -p gitcanvas-core --test recovery -- --exact records_entry_with_kind_sha_name_and_date`. (2) con más de 20 entradas se retira la más antigua; Pruebas: `cargo test -p gitcanvas-core --test recovery -- --exact keeps_only_the_latest_twenty`. (3) una entrada cuyo objeto ya no existe queda marcada no recuperable; Pruebas: `cargo test -p gitcanvas-core --test recovery -- --exact marks_collected_object_as_unrecoverable`. (4) un archivo ilegible se ignora, se informa y no bloquea; Pruebas: `cargo test -p gitcanvas-core --test recovery -- --exact ignores_an_unreadable_record`. (5) dos repositorios distintos tienen registros aislados y los worktrees de uno lo comparten; Pruebas: `cargo test -p gitcanvas-core --test recovery -- --exact isolates_records_by_common_directory`. → `feat(core): keep a local recovery record for dropped stashes and deleted branches [EL-1]`
- [ ] **EL-2: Núcleo: guardar stash.** Carril M. Plan: [v0.11](docs/plan/2026-12-16-v0.11-implementacion.md). Depende de: EL-0. Archivos: `crates/gitcanvas-core/src/stash_write.rs`, `crates/gitcanvas-core/src/lib.rs`, `crates/gitcanvas-core/tests/stash_write.rs`. Aceptación: (1) guardar con cambios rastreados y mensaje crea el stash y deja el árbol limpio; Pruebas: `cargo test -p gitcanvas-core --test stash_write -- --exact save_tracked_changes_with_message`. (2) guardar sin cambios devuelve NothingToStash y no escribe; Pruebas: `cargo test -p gitcanvas-core --test stash_write -- --exact save_without_changes_is_refused`. (3) con la casilla de no rastreados apagada esos archivos siguen en disco; Pruebas: `cargo test -p gitcanvas-core --test stash_write -- --exact save_leaves_untracked_files_by_default`. (4) con la casilla encendida los no rastreados se guardan y salen del disco; Pruebas: `cargo test -p gitcanvas-core --test stash_write -- --exact save_includes_untracked_files_on_request`. (5) un mensaje vacío usa el nombre de la rama; Pruebas: `cargo test -p gitcanvas-core --test stash_write -- --exact save_defaults_the_message_to_the_branch`. (6) un repositorio sin commits se rechaza sin escribir; Pruebas: `cargo test -p gitcanvas-core --test stash_write -- --exact save_on_unborn_head_is_refused`. → `feat(core): save all working changes as a stash [EL-2]`
- [ ] **EL-3: Núcleo: aplicar stash con simulación previa.** Carril L. Plan: [v0.11](docs/plan/2026-12-16-v0.11-implementacion.md). Depende de: EL-2. Archivos: `crates/gitcanvas-core/src/stash_write.rs`, `crates/gitcanvas-core/tests/stash_write.rs`. Aceptación: (1) aplicar sin solapes aplica los cambios y conserva el stash; Pruebas: `cargo test -p gitcanvas-core --test stash_write -- --exact apply_without_overlap_keeps_the_stash`. (2) un conflicto de contenido se rechaza con sus rutas y el árbol queda idéntico; Pruebas: `cargo test -p gitcanvas-core --test stash_write -- --exact apply_refuses_a_content_conflict_without_touching_the_tree`. (3) cambios locales que se pisarían se rechazan con sus rutas y el árbol queda idéntico; Pruebas: `cargo test -p gitcanvas-core --test stash_write -- --exact apply_refuses_overlapping_local_changes`. (4) archivos no rastreados que colisionan se rechazan y el árbol queda idéntico; Pruebas: `cargo test -p gitcanvas-core --test stash_write -- --exact apply_refuses_untracked_collisions`. (5) un SHA que ya no está en esa posición devuelve Changed y no escribe; Pruebas: `cargo test -p gitcanvas-core --test stash_write -- --exact apply_refuses_a_stale_sha`. (6) desde un worktree vinculado se aplica en el worktree activo; Pruebas: `cargo test -p gitcanvas-core --test stash_write -- --exact apply_targets_the_active_worktree`. → `feat(core): apply a stash after simulating the merge in memory [EL-3]`
- [ ] **EL-4: Núcleo: aplicar y quitar, e index.lock.** Carril M. Plan: [v0.11](docs/plan/2026-12-16-v0.11-implementacion.md). Depende de: EL-3. Archivos: `crates/gitcanvas-core/src/stash_write.rs`, `crates/gitcanvas-core/tests/stash_write.rs`. Aceptación: (1) aplicar y quitar con éxito retira el stash de la lista; Pruebas: `cargo test -p gitcanvas-core --test stash_write -- --exact pop_removes_the_stash_after_applying`. (2) si la aplicación se rechaza el stash no se quita; Pruebas: `cargo test -p gitcanvas-core --test stash_write -- --exact pop_keeps_the_stash_when_refused`. (3) si quitar falla tras aplicar bien, el stash queda y se informa; Pruebas: `cargo test -p gitcanvas-core --test stash_write -- --exact pop_reports_a_failed_removal`. (4) un index.lock ajeno se informa como operación en curso y no se borra; Pruebas: `cargo test -p gitcanvas-core --test stash_write -- --exact foreign_index_lock_is_reported_and_kept`. → `feat(core): apply and drop a stash only after the apply is verified [EL-4]`
- [ ] **EL-5: Núcleo: descartar stash y deshacer.** Carril M. Plan: [v0.11](docs/plan/2026-12-16-v0.11-implementacion.md). Depende de: EL-1, EL-3. Archivos: `crates/gitcanvas-core/src/stash_write.rs`, `crates/gitcanvas-core/tests/stash_write.rs`. Aceptación: (1) descartar elimina el stash y lo registra con mensaje y SHA; Pruebas: `cargo test -p gitcanvas-core --test stash_write -- --exact drop_removes_and_records_the_stash`. (2) con otros worktrees que lo ven se avisa que el stash es compartido; Pruebas: `cargo test -p gitcanvas-core --test stash_write -- --exact drop_warns_about_other_worktrees`. (3) descartar con un SHA obsoleto se rechaza sin escribir; Pruebas: `cargo test -p gitcanvas-core --test stash_write -- --exact drop_refuses_a_stale_sha`. (4) deshacer devuelve el stash como el más reciente; Pruebas: `cargo test -p gitcanvas-core --test stash_write -- --exact undo_drop_restores_the_newest_stash`. (5) deshacer con el objeto ya recogido se rechaza como no recuperable; Pruebas: `cargo test -p gitcanvas-core --test stash_write -- --exact undo_drop_refuses_a_collected_object`. → `feat(core): drop a stash with a recoverable undo [EL-5]`
- [ ] **EL-6: Núcleo: crear y renombrar ramas.** Carril M. Plan: [v0.11](docs/plan/2026-12-16-v0.11-implementacion.md). Depende de: EL-0. Archivos: `crates/gitcanvas-core/src/branches.rs`, `crates/gitcanvas-core/src/lib.rs`, `crates/gitcanvas-core/tests/branches.rs`. Aceptación: (1) crear desde HEAD deja la rama sin checkout y sin upstream; Pruebas: `cargo test -p gitcanvas-core --test branches -- --exact create_from_head_without_checkout`. (2) crear desde un commit seleccionado apunta a ese commit; Pruebas: `cargo test -p gitcanvas-core --test branches -- --exact create_from_a_selected_commit`. (3) un nombre inválido o duplicado se rechaza sin escribir; Pruebas: `cargo test -p gitcanvas-core --test branches -- --exact create_refuses_invalid_or_existing_names`. (4) crear y cambiar con un árbol incompatible deja la rama creada y el checkout rechazado; Pruebas: `cargo test -p gitcanvas-core --test branches -- --exact create_and_switch_reports_a_blocked_checkout`. (5) renombrar conserva el upstream y no toca el remoto; Pruebas: `cargo test -p gitcanvas-core --test branches -- --exact rename_keeps_the_upstream`. (6) renombrar a un nombre existente o inválido se rechaza sin escribir; Pruebas: `cargo test -p gitcanvas-core --test branches -- --exact rename_refuses_invalid_or_existing_names`. → `feat(core): create and rename local branches [EL-6]`
- [ ] **EL-7: Núcleo: eliminar ramas y deshacer.** Carril L. Plan: [v0.11](docs/plan/2026-12-16-v0.11-implementacion.md). Depende de: EL-1, EL-6. Archivos: `crates/gitcanvas-core/src/branches.rs`, `crates/gitcanvas-core/tests/branches.rs`. Aceptación: (1) eliminar una rama ya alcanzable pide solo confirmación simple, la elimina y la registra; Pruebas: `cargo test -p gitcanvas-core --test branches -- --exact delete_a_reachable_branch`. (2) la rama actual y las ramas con checkout en otro worktree se rechazan nombrando el worktree; Pruebas: `cargo test -p gitcanvas-core --test branches -- --exact delete_refuses_current_and_checked_out_branches`. (3) una rama sin fusionar exige confirmación con conteo y SHA de la punta; Pruebas: `cargo test -p gitcanvas-core --test branches -- --exact delete_an_unmerged_branch_needs_confirmation`. (4) al alcanzar el límite del cálculo se trata como sin fusionar y se avisa; Pruebas: `cargo test -p gitcanvas-core --test branches -- --exact unmerged_check_is_conservative_at_its_limit`. (5) eliminar con un SHA de punta obsoleto se rechaza sin escribir; Pruebas: `cargo test -p gitcanvas-core --test branches -- --exact delete_refuses_a_stale_tip`. (6) deshacer recrea la rama en su SHA y se rechaza si el nombre existe; Pruebas: `cargo test -p gitcanvas-core --test branches -- --exact undo_delete_recreates_the_branch`. → `feat(core): delete local branches with protections and undo [EL-7]`
- [ ] **EL-8: Núcleo e IPC: guardar y cambiar, y bindings.** Carril L. Plan: [v0.11](docs/plan/2026-12-16-v0.11-implementacion.md). Depende de: EL-4, EL-5, EL-7. Archivos: `crates/gitcanvas-core/src/stash_write.rs`, `crates/gitcanvas-core/tests/stash_write.rs`, `src-tauri/src/commands/stash_write.rs`, `src-tauri/src/commands/branches.rs`, `src-tauri/src/commands/mod.rs`, `src-tauri/src/lib.rs`, `src/bindings.ts`. Aceptación: (1) guardar y cambiar crea el stash, cambia de rama y deja el árbol limpio; Pruebas: `cargo test -p gitcanvas-core --test stash_write -- --exact save_and_switch_stashes_then_checks_out`. (2) si el cambio falla tras guardar, el stash se conserva y se informa; Pruebas: `cargo test -p gitcanvas-core --test stash_write -- --exact save_and_switch_keeps_the_stash_on_failure`. (3) después de guardar y cambiar no se reaplica nada en la rama destino; Pruebas: `cargo test -p gitcanvas-core --test stash_write -- --exact save_and_switch_never_reapplies`. (4) dos escrituras simultáneas de la app se serializan o la segunda se rechaza por tiempo; Pruebas: `cargo test -p gitcanvas-core --test stash_write -- --exact concurrent_writes_are_serialized`. (5) los bindings están al día y los comandos nuevos pasan la prueba de invariantes; Pruebas: `cargo test -p gitcanvas --lib -- --exact tests::typescript_bindings_are_up_to_date`. → `feat(ipc): expose local stash and branch write commands [EL-8]`
- [ ] **EL-9: Interfaz: stash.** Carril M. Plan: [v0.11](docs/plan/2026-12-16-v0.11-implementacion.md). Depende de: EL-8. Archivos: `src/state/stashWrites.ts`, `src/state/stashWrites.test.tsx`, `src/components/StashView/StashActions.tsx`, `src/components/StashView/StashActions.test.tsx`, `src/components/StashView/index.ts`, `src/i18n/locales/en/stash.json`, `src/i18n/locales/es/stash.json`. Aceptación: (1) el inspector y la fila del stash ofrecen guardar, aplicar, aplicar y quitar y descartar; Pruebas: `npm test`. (2) descartar pide confirmación con el mensaje y el SHA y devuelve el foco al cerrar; Pruebas: `npm test`. (3) el deshacer solo se ofrece mientras el objeto existe; Pruebas: `npm test`. (4) todas las cadenas existen en español e inglés y las acciones se operan con teclado; Pruebas: `npm test`. → `feat(ui): save, apply, pop and drop stashes with undo [EL-9]`
- [ ] **EL-10: Interfaz: ramas y guardar y cambiar.** Carril M. Plan: [v0.11](docs/plan/2026-12-16-v0.11-implementacion.md). Depende de: EL-8. Archivos: `src/state/branchWrites.ts`, `src/state/branchWrites.test.tsx`, `src/components/Sidebar/BranchActions.tsx`, `src/components/Sidebar/BranchActions.test.tsx`, `src/components/Toolbar/Toolbar.tsx`, `src/i18n/locales/en/refs.json`, `src/i18n/locales/es/refs.json`. Aceptación: (1) se puede crear una rama desde el commit seleccionado o HEAD, con casilla opcional para cambiar; Pruebas: `npm test`. (2) renombrar y eliminar muestran sus rechazos y la confirmación con conteo y SHA de la punta; Pruebas: `npm test`. (3) el checkout bloqueado ofrece guardar y cambiar con mensaje editable y casilla de no rastreados; Pruebas: `npm test`. (4) todas las cadenas existen en español e inglés y las acciones se operan con teclado; Pruebas: `npm test`. → `feat(ui): create, rename and delete branches and save before switching [EL-10]`
- [ ] **EL-11: Recorridos E2E nativos.** Carril M. Plan: [v0.11](docs/plan/2026-12-16-v0.11-implementacion.md). Depende de: EL-9, EL-10. Archivos: `e2e/stash-writes.spec.ts`, `e2e/branch-writes.spec.ts`, `wdio.conf.ts`. Aceptación: (1) el recorrido guardar, aplicar y aplicar y quitar pasa en el E2E nativo; Pruebas: `npm run test:e2e:run`. (2) el recorrido descartar y deshacer pasa en el E2E nativo; Pruebas: `npm run test:e2e:run`. (3) el recorrido crear, renombrar, eliminar y deshacer una rama pasa en el E2E nativo; Pruebas: `npm run test:e2e:run`. (4) el recorrido guardar y cambiar pasa en el E2E nativo; Pruebas: `npm run test:e2e:run`. → `test(e2e): cover the stash and branch write flows [EL-11]`
- [ ] **EL-12: Verificación y cierre documental.** Carril S. Plan: [v0.11](docs/plan/2026-12-16-v0.11-implementacion.md). Depende de: EL-11. Archivos: `docs/verification/v0.11.md`, `docs/verification/v0.10-crear-y-conectar.md`, `docs/SNAPSHOT.md`, `CHANGELOG.md`, `TASKS.md`, `ROADMAP.md`. Aceptación: (1) la verificación tiene `## Suites` y `## Límites y gates pendientes`, con los gates sin evidencia declarados; Pruebas: `npx vitest run src/docs`. → `docs(verification): add v0.11 verification [EL-12]`

### Entregas posteriores

v0.9 contribuyentes/releases → v0.10 proveedores, Markdown y crear/conectar repositorios →
v0.11 escrituras locales seguras (base de escrituras,
stash y ramas locales) → v0.12 tags, remotos, fetch y diferencias → v0.13 preparar/crear commits. Objetivos de
planificación, sin fechas ni bumps. Desglosar cada entrega al prepararla siguiendo el
roadmap y los acuerdos existentes. Crear o retirar worktrees sigue reservado sin versión.

### Mejoras pendientes de planificación

Sin elementos pendientes fuera de las colas activas.

## Cómo se usa este archivo

- **Una tarea = un commit.** El ID de la tarea es estable para siempre: no se renumera
  nunca, y si se cancela se deja `~~tachada~~` con el motivo.
- **Cada tarea se marca `[x]` en el mismo commit que la implementa.** Nunca por lotes al
  final: el valor del archivo es que su estado sea cierto en cualquier punto del
  historial, para que una sesión nueva haga `git pull` y sepa exactamente dónde está.
- Cuando aparece algo que el plan no previó, se anota bajo la tarea con
  `*Hallazgo durante la ejecución:*`. Eso evita que la próxima sesión repita el error.
- La flecha `→` de cada tarea es el mensaje de commit exacto que le corresponde.
- Ciclo completo (cómo nace una cola, cuándo pasa a `ARCHIVES.md`, gates externos):
  [protocolo de trabajo](docs/protocolo-trabajo.md).

---
