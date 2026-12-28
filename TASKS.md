# TASKS — GitCanvas

> Fuente de verdad del trabajo **pendiente**. Convenciones y contexto para sesiones nuevas:
> [`CLAUDE.md`](CLAUDE.md). Todo lo completado, con su evidencia, está en
> [`ARCHIVES.md`](ARCHIVES.md). Secuencia de versiones:
> [roadmap](ROADMAP.md).

**Estado al 2026-12-28.** v0.11.0 (stash y ramas locales) está en cierre de release. Su cola se archivó en [`ARCHIVES.md`](ARCHIVES.md); los límites están en la [verificación v0.11](docs/verification/v0.11.md).

**Estado de trabajo:** rama `dev`. Se preservan sin seguimiento `docs/audits/evidence/`,
`docs/media/`, `install-backups/` y `tools/demo/record-v05*`; no agregarlos a commits. No
crear tags ni publicar como parte de la implementación; los bumps son del flujo `/release`.

## Siguiente paso

Planificar v0.12 cuando David confirme que sigue siendo la próxima entrega.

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

### v0.11: arreglos de la CI del release (PR #33)

- [ ] **EL-31: Dependencias sin avisos de seguridad.** Carril S. Plan: [v0.11](docs/plan/2026-12-16-v0.11-implementacion.md). Diseño: la CI falla por RUSTSEC-2026-0724 (`zbus` 5.19.0, corregido en 5.19.1) y RUSTSEC-2026-0706 (`git2` 0.21.0, corregido en 0.22). Subir `zbus` en el lock y `git2` a 0.22 con las mismas features, ajustar el código solo si la API lo exige y anotarlo en `CHANGELOG.md` bajo `[0.11.0]`, sección Security. No añadir excepciones en `deny.toml`. Archivos: `Cargo.toml`, `Cargo.lock`, `CHANGELOG.md`, `crates/gitcanvas-core/src/`, `src-tauri/src/`, `crates/gitcanvas-core/tests/`. Aceptación: (1) `cargo deny` no informa vulnerabilidades ni avisos de unsound; Pruebas: `PATH="$HOME/.cargo/bin:$PATH" cargo deny check`. (2) el núcleo sigue pasando sus pruebas; Pruebas: `PATH="$HOME/.cargo/bin:$PATH" cargo test -p gitcanvas-core`. → `fix(deps): update zbus and git2 past their advisories [EL-31]`
- [ ] **EL-32: Los repositorios de prueba no convierten finales de línea.** Carril S. Plan: [v0.11](docs/plan/2026-12-16-v0.11-implementacion.md). Diseño: en Windows `core.autocrlf=true` hace que `branch-writes.spec.ts:158` lea CRLF. `createFixtureRepository` fija `core.autocrlf=false` en cada repositorio de prueba. Archivos: `wdio.conf.ts`, `src/e2e/fixtures.test.ts`. Aceptación: (1) una prueba comprueba que la creación del repositorio de prueba fija `core.autocrlf` en `false` antes de escribir archivos; Pruebas: `npm test && npm run lint && npm run typecheck`. → `test(e2e): keep line endings stable in fixture repositories [EL-32]`
- [ ] **EL-33: La captura de errores nombra la llamada IPC que falla.** Carril S. Plan: [v0.11](docs/plan/2026-12-16-v0.11-implementacion.md). Diseño: en Windows la CI registra `JSON error: invalid type: null, expected u32` sin decir qué llamada lo produce. El script de captura, solo presente con la feature `e2e`, envuelve `window.fetch` y, cuando una respuesta IPC fallida contiene `JSON error`, registra el comando y el mensaje. No registra los errores de aplicación esperados ni consume la respuesta original. Archivos: `src-tauri/src/e2e_renderer_errors.js`, `src/e2e/rendererErrors.test.ts`. Aceptación: (1) una respuesta IPC fallida con `JSON error` queda registrada con el nombre del comando y la respuesta sigue legible; una fallida sin ese texto o una correcta no se registran; Pruebas: `npm test && npm run lint && npm run typecheck`. → `test(e2e): name the IPC command behind renderer JSON errors [EL-33]`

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
