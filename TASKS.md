# TASKS — GitCanvas

> Fuente de verdad del trabajo **pendiente**. Convenciones y contexto para sesiones nuevas:
> [`CLAUDE.md`](CLAUDE.md). Todo lo completado, con su evidencia, está en
> [`ARCHIVES.md`](ARCHIVES.md). Secuencia de versiones:
> [roadmap](ROADMAP.md).

**Estado al 2026-12-21.** v0.10.2 está en cierre de release tras completar RP-0 a RP-5. David aprobó el 2026-12-27 el plan de escrituras locales y los ADR 0020 y 0021.

**Estado de trabajo:** rama `dev`. Se preservan sin seguimiento `docs/audits/evidence/`,
`docs/media/`, `install-backups/` y `tools/demo/record-v05*`; no agregarlos a commits. No
crear tags ni publicar como parte de la implementación; los bumps son del flujo `/release`.

## Siguiente paso

Ejecutar la cola de v0.11 en el orden listado, empezando por EL-1.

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

- [ ] **V010-VERIFY-CR-G2-REMOTE-SETUP — Conexión y primer push con GitHub real.**
      **Pendiente, sin evidencia:** creación/conexión y primer push contra cuenta GitHub real y CITTVM. La demo nativa y E2E usan repositorios temporales; no prueban un servicio real.
- [ ] **V010-VERIFY-REMOTE-SETUP-PREVIOUS — Comparar el recorrido con v0.10.1.**
      **Pendiente, sin evidencia:** ejecutar en la versión anterior el caso 10 y registrar visualmente la ausencia de los controles. La revisión de v0.10.1 documenta el defecto, pero no es una comparación nativa.

### v0.11: Escrituras locales seguras

Plan: [docs/plan/2026-12-16-v0.11-implementacion.md](docs/plan/2026-12-16-v0.11-implementacion.md). Plan y ADR 0020 y 0021 aprobados por David el 2026-12-27. Revisado el 2026-12-27: la cola va en orden de ejecución, con EL-13 nueva y sin renumerar.

- [x] **EL-0: Plan, ADR 0020 y 0021, roadmap y cola.** Carril M. Plan: [v0.11](docs/plan/2026-12-16-v0.11-implementacion.md). Archivos: `docs/plan/2026-12-16-v0.11-implementacion.md`, `docs/adr/0020-recovery-records-and-object-identity.md`, `docs/adr/0021-local-stash-and-branch-writes.md`, `ROADMAP.md`, `TASKS.md`. Aceptación: (1) el plan, los dos ADR y la cola existen y `doc-check` pasa; Pruebas: `npx vitest run src/docs`. → `docs(plan): plan the v0.11 local stash and branch writes [EL-0]`
- [~] **EL-1: Núcleo: registro de recuperación.** Carril M. Plan: [v0.11](docs/plan/2026-12-16-v0.11-implementacion.md). Depende de: EL-0. Archivos: `crates/gitcanvas-core/src/recovery.rs`, `crates/gitcanvas-core/src/lib.rs`, `crates/gitcanvas-core/tests/recovery.rs`, `src-tauri/src/data_dir.rs`, `crates/gitcanvas-core/src/history.rs`, `crates/gitcanvas-core/src/refs.rs`, `crates/gitcanvas-core/src/releases/list.rs`. Aceptación: (1) el registro acepta una entrada de descarte o eliminación con tipo, SHA, nombre o mensaje y fecha; Pruebas: `cargo test -p gitcanvas-core --test recovery -- --exact records_entry_with_kind_sha_name_and_date`. (2) con más de 20 entradas se retira la más antigua; Pruebas: `cargo test -p gitcanvas-core --test recovery -- --exact keeps_only_the_latest_twenty`. (3) una entrada cuyo objeto ya no existe queda marcada no recuperable; Pruebas: `cargo test -p gitcanvas-core --test recovery -- --exact marks_collected_object_as_unrecoverable`. (4) un archivo ilegible se aparta, se informa y se empieza uno nuevo; Pruebas: `cargo test -p gitcanvas-core --test recovery -- --exact ignores_an_unreadable_record`. (5) dos repositorios distintos tienen registros aislados y los worktrees de uno lo comparten; Pruebas: `cargo test -p gitcanvas-core --test recovery -- --exact isolates_records_by_common_directory`. (6) cada entrada crea una referencia en `refs/gitcanvas/recovery/` y su objeto sobrevive a un `gc`; Pruebas: `cargo test -p gitcanvas-core --test recovery -- --exact recovery_ref_keeps_the_object_through_gc`. (7) al salir del registro o deshacerse, la referencia se borra; Pruebas: `cargo test -p gitcanvas-core --test recovery -- --exact evicted_and_undone_entries_drop_their_ref`. (8) si no se puede escribir la referencia o la entrada, se devuelve un error que impide la operación; Pruebas: `cargo test -p gitcanvas-core --test recovery -- --exact refuses_when_the_record_cannot_be_written`. (9) las referencias de recuperación no aparecen en el gráfico ni en los listados; Pruebas: `cargo test -p gitcanvas-core --test recovery -- --exact recovery_refs_are_hidden_from_history_and_lists`. → `feat(core): keep a local recovery record for dropped stashes and deleted branches [EL-1]`
- [ ] **EL-17: Diálogos de stash fuera del encabezado de la barra lateral.** Carril S. Plan: [v0.11](docs/plan/2026-12-16-v0.11-implementacion.md). Depende de: EL-15. Diseño: los diálogos que abre `StashActions` hoy se montan dentro de `.sidebar__label` y heredan mayúsculas y espaciado. Se montan fuera de ese contenedor (portal a `document.body` o hermano de la cabecera), y el diálogo de guardar apila etiqueta y campo como los demás formularios (`remote-dialog__field` y `remote-dialog__input`). El foco sigue volviendo al botón de tres puntos. Archivos: `src/components/StashView/StashActions.tsx`, `src/components/StashView/StashActions.test.tsx`, `src/components/StashView/SaveStashDialog.tsx`, `src/components/StashView/SaveStashDialog.test.tsx`, `src/components/StashView/StashSection.tsx`, `src/components/StashView/StashView.css`. Aceptación: (1) una prueba comprueba que el diálogo de guardar abierto desde la cabecera no desciende de `.sidebar__label`; Pruebas: `npm test && npm run typecheck && npm run lint`. (2) el campo de mensaje usa las clases de campo comunes; Pruebas: `grep -q 'remote-dialog__input' src/components/StashView/SaveStashDialog.tsx && npm test`. → `fix(ui): mount stash dialogs outside the sidebar heading [EL-17]`
- [ ] **EL-18: Filtros del stash con estilo y estado seleccionado.** Carril S. Plan: [v0.11](docs/plan/2026-12-16-v0.11-implementacion.md). Depende de: EL-15. Diseño: el control segmentado solo tiene estilo bajo `.file-diff__head`. El estilo base de `.segmented` y `.segmented__option` (incluido `aria-pressed="true"` y el foco) pasa a `src/styles/primitives.css`; la vista de diff se ve igual y el grupo de filtros del stash usa `segmented` además de `stash-detail__modes`, con las cuatro opciones legibles en el ancho mínimo del inspector. Archivos: `src/styles/primitives.css`, `src/components/FileDiffView/FileDiffView.css`, `src/components/StashView/StashView.css`, `src/components/StashView/StashDetailPanel.tsx`, `src/components/StashView/StashView.test.tsx`. Aceptación: (1) el estilo segmentado es común y marca la opción elegida; Pruebas: `grep -Eq '^\.segmented__option\[aria-pressed="true"\]' src/styles/primitives.css && npm test`. (2) una prueba comprueba que el grupo de filtros usa `segmented` y que la opción elegida tiene `aria-pressed`; Pruebas: `npm test && npm run typecheck && npm run lint`. → `fix(ui): style the stash file filters and show the selected one [EL-18]`
- [ ] **EL-19: Explicar por qué no se puede eliminar una rama abierta en otro worktree.** Carril S. Plan: [v0.11](docs/plan/2026-12-16-v0.11-implementacion.md). Depende de: EL-15. Diseño: el núcleo ya rechaza el borrado, pero el diálogo solo muestra el error genérico de conflicto. La barra lateral ya sabe qué worktree usa la rama: al elegir «Eliminar rama…» sobre una de ellas, el diálogo nombra el worktree, dice que hay que cambiar de rama allí, no pide la vista previa ni muestra el botón de eliminar, y solo permite cerrar. No cambia el núcleo. Archivos: `src/components/Sidebar/Sidebar.tsx`, `src/components/Sidebar/Sidebar.test.tsx`, `src/components/Sidebar/BranchActions.tsx`, `src/components/Sidebar/BranchActions.test.tsx`, `src/state/branchWrites.ts`, `src/i18n/locales/en/refs.json`, `src/i18n/locales/es/refs.json`. Aceptación: (1) para una rama usada por otro worktree el diálogo nombra el worktree, no llama a la vista previa y no ofrece eliminar; Pruebas: `npm test && npm run typecheck && npm run lint`. (2) una rama sin worktree conserva la confirmación actual; Pruebas: `npm test && npm run typecheck && npm run lint`. → `fix(ui): explain why a branch held by a worktree cannot be deleted [EL-19]`
- [ ] **EL-20: La URL del remoto no rompe la barra superior.** Carril S. Plan: [v0.11](docs/plan/2026-12-16-v0.11-implementacion.md). Depende de: EL-15. Diseño: con origin configurado la barra muestra la URL completa y crece en alto. La línea queda en una sola fila, con tamaño de texto de la barra, recortada con puntos suspensivos y con la URL completa en `title` junto a la nota actual; la barra no cambia de alto respecto de un proyecto sin remoto a 1280 y a 940 de ancho. Archivos: `src/components/Toolbar/Toolbar.tsx`, `src/components/Toolbar/Toolbar.test.tsx`, `src/components/Toolbar/Actions.css`, `src/components/AppShell/AppShell.css`. Aceptación: (1) una prueba comprueba que el título contiene la URL completa; Pruebas: `npm test && npm run typecheck && npm run lint`. (2) el estilo recorta la línea; Pruebas: `grep -rq 'text-overflow: ellipsis' src/components/Toolbar/Actions.css && npm test`. → `fix(ui): truncate the origin url in the toolbar [EL-20]`

### Entregas posteriores

v0.9 contribuyentes/releases → v0.10 proveedores, Markdown y crear/conectar repositorios →
parche de conexión y primer push → v0.11 escrituras locales seguras (base de escrituras,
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
