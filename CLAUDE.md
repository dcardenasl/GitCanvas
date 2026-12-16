# CLAUDE.md — GitCanvas

Contexto para retomar este proyecto sin la conversación previa. Escrito para que
cualquier modelo o sesión nueva pueda continuar sin repetir decisiones ya cerradas.

## Qué es

Cliente Git visual estilo GitKraken, enfocado en el **graph de branches y commits**.
Tauri v2 + Rust (`git2`) para los datos, React/TypeScript para el layout del graph y
el render SVG. El graph es el núcleo de valor: todo lo demás está subordinado a él.

## Cómo retomar en frío

1. Leer [`TASKS.md`](TASKS.md) → primera tarea sin marcar de la cola vigente.
   El [roadmap de versiones](ROADMAP.md) fija la
   secuencia: v0.6 historial por archivo y v0.7 stash de solo lectura implementados;
   v0.8 vista de imágenes planificada (IMG-1 es la próxima tarea); commits al final
   (objetivo v0.13). Consultar el plan específico de esa tarea antes del plan rector.
2. Leer la sección de esa fase en
   [`docs/plans/2026-09-08-plan-de-implementacion.md`](docs/plans/2026-09-08-plan-de-implementacion.md).
   Trae las decisiones técnicas ya cerradas: no las vuelvas a abrir.
3. `git log --oneline | head -15` → copiar el estilo real del historial antes de
   escribir cualquier mensaje de commit.
4. `git branch --show-current` → tiene que decir `dev`. Si no, `git checkout dev`.

## Documentos de referencia

| Archivo | Qué contiene |
|---|---|
| `TASKS.md` | **Fuente de verdad de ejecución.** Qué falta y qué se descubrió |
| `ARCHIVES.md` | Registro de lo completado, con su evidencia, por versión |
| `CONTEXT.md` | Contexto vigente de arquitectura, observación del repositorio y límites de mutación |
| `docs/plans/2026-09-08-plan-de-implementacion.md` | Plan rector: fases, deltas, ledger de commits |
| `ROADMAP.md` | Orden y alcance de las versiones; se cambia solo con el protocolo y su registro de cambios |
| `docs/protocolo-trabajo.md` | Cómo se llevan TASKS, ARCHIVES, planes, ADR, verificación y gates; lista única de cierre de versión |
| `docs/protocolo-roadmap.md` | Cómo entran funcionalidades al roadmap, cómo se reordena y qué se actualiza al publicar |
| `docs/plan/2026-11-08-v0.7-implementacion.md` | Decisiones del stash de solo lectura, contratos, límites y aceptación de las tareas ST |
| `docs/plan/2026-11-15-v0.8-implementacion.md` | Decisiones del visor de imágenes, contrato, límites, matriz de 24 casos y aceptación de las tareas IMG (ADR 0010) |
| `docs/plan/2026-11-16-v0.9-implementacion.md` | Decisiones de autores y releases, contrato, límites, matriz de 56 casos y aceptación de las tareas CR (ADR 0011 y 0012) |
| `docs/plan/2026-10-08-plan-tres-funcionalidades.md` | Contratos del workspace y de la futura creación de commits; el orden de entrega lo sustituye el roadmap |
| `docs/plan/2026-10-04-plan-de-endurecimiento.md` | Plan de endurecimiento H2 y sus criterios de verificación |
| `docs/PLAN-DESARROLLO.md` | Plan de diseño original. El plan rector lo endurece en 10 puntos (D1–D10) |
| `PRODUCT.md` | Propósito, plataforma, capacidades y límites del producto |
| `DESIGN.md` | Jerarquía visual, tokens e interacciones de la interfaz |
| `docs/adr/` | Decisiones de arquitectura aceptadas y sus consecuencias |
| `docs/ASSET.md` | Ficha del asset y roadmap de producto |
| `docs/SNAPSHOT.md` | Estado de la última sesión |
| `docs/mockup.html` | Referencia visual de la UI. Abrir en el navegador |
| `ARCHITECTURE.md` | Decisiones de arquitectura del código (desde la Fase 0) |

## Reglas de trabajo

### Ramas

- **`main` nunca recibe commits directos.** Su único commit propio es el que la creó.
- **Todo el trabajo va a `dev`.**
- `main` solo cambia por merge de un PR `dev → main`, y ese PR solo lo abre el
  flujo de release.
- `dev` es permanente: nunca se borra después de un merge.
- Las tareas independientes pueden correr en paralelo, dentro del límite de ciclos DCL.
  Cada rama nace de `dev` con sus dependencias ya integradas. Una tarea dependiente no se
  apila sobre la rama de su predecesora: espera su QA `PASS`, integración y limpieza, y luego
  nace desde el `dev` actualizado. El protocolo completo está en
  [`docs/protocolo-trabajo.md`](docs/protocolo-trabajo.md#ramas-de-tarea-y-worktrees).
- Al integrar, retirar la rama y el worktree de esa tarea antes de crear los de sus
  dependientes. Si una tarea queda en `PARTIAL` o cerrada con límite, preservarla sin
  integrar y detener solo sus dependientes; las tareas independientes pueden continuar.

### Mensajes de commit — reglas del skill `/commit-flow`

Aplican **siempre**, se invoque el skill o no.

```bash
git commit -m "type(scope): subject in english"
```

**Una sola línea. Un solo `-m`. En inglés. Imperativo. Minúscula después de los dos
puntos. Sin punto final.** Tipos: `feat fix docs chore refactor test perf style ci build`.
El hook `commit-msg` valida el formato, el tipo permitido, el asunto de una sola línea
y la ausencia de trailers o menciones a Claude, AI o Anthropic.

Prohibido sin excepción:

| ❌ | Por qué |
|---|---|
| Cuerpo del mensaje, o cualquier texto tras la primera línea | Una línea, siempre |
| Cualquier trailer, `Co-Authored-By` incluido | Sin atribución de ningún tipo |
| Mencionar Claude, AI o Anthropic en cualquier parte | Ni en el subject, ni en un trailer, ni en el PR |
| Mensajes en español | El historial va en inglés |
| `--no-verify` | Los hooks detectan problemas reales; se arreglan, no se saltan |
| `--amend` después de que falle un hook | Se crea un commit nuevo |
| `git add .` o `git add -A` | Se nombran los archivos uno por uno |
| Subjects vagos: `fix bug`, `update code` | Qué cambió y dónde |

Nunca, sin confirmación explícita de David: `git reset --hard`, `git clean -fd`,
`git push --force`, `git checkout -- .`.

**Si un hook falla:** mostrar el error, arreglar la causa, y crear un commit nuevo.
Nunca revertir automáticamente con comandos destructivos.

### CHANGELOG

Solo para cambios que un usuario nota: `feat`, `fix`, `perf`. Se saltan `refactor`,
`test`, `chore`, `ci` y docs internos.

Se agrega bajo la versión no publicada que ya exista — **nunca se inventa un número de
versión nuevo**. Los bumps de versión ocurren solo en el release.

Formato del bullet, igual que en `ci4-website-suite`:

```
- **`NombreDeClase` o endpoint** — qué cambió y por qué importa. Una frase, concreta.
```

### Release — skill `/release`

Es la **única** forma en que este proyecto llega a `main`:

1. Auditar: último tag en `main`, `git log main..dev`, estado del CHANGELOG.
2. Versión por SemVer (`feat` → minor, resto → patch; breaking pre-1.0 → minor).
   **Confirmar con David antes de seguir.**
3. Actualizar el README según [`docs/releasing.md`](docs/releasing.md#update-the-readme):
   reemplazar la sección «Latest» y pasar la anterior a Features. Actualizar el roadmap según
   el [protocolo](docs/protocolo-roadmap.md#al-publicar-una-versión): fila `Publicada`, revisar
   las dos entregas siguientes y confirmar la próxima versión con David.
4. Cerrar la versión según la [lista de cierre](docs/protocolo-trabajo.md#3-cierre-de-versión-una-sola-lista):
   archivar su cola de `TASKS.md` en `ARCHIVES.md`, revisar los gates y dejar el ADR y la
   verificación en su estado final.
5. Renombrar `## [Unreleased]` a `## [X.Y.Z] — YYYY-MM-DD` y abrir un `[Unreleased]`
   vacío arriba.
6. `chore: release vX.Y.Z` como **último commit de `dev`**, y push.
7. `gh pr create --base main --head dev`. **Parar y esperar aprobación de David.**
8. `gh pr merge <N> --merge` — nunca `--squash` ni `--rebase`.
9. Tag `vX.Y.Z` **solo sobre `main`**, y push del tag.
10. `release.yml` crea el GitHub Release extrayendo la sección del CHANGELOG.
   **Nunca `gh release create` a mano.** Si falta la sección `## [X.Y.Z]`, el workflow
   falla — no taggear sin ella.

### Otros skills

- **`/auditoria-procesos`** — bitácora del proceso de ejecución con informe en
  `audits/`. Solo si David lo pide explícitamente. No se activa solo.
- **`/code-review`, `/security-review`** — puertas opcionales sobre el diff actual.
  Útiles antes del PR de release; no son parte del flujo obligatorio.

## Reglas técnicas que no se negocian

Cada una está hecha para fallar el build, no para depender de que alguien se acuerde.

1. **`crates/gitcanvas-core` no depende de `tauri`.** Un `use tauri::…` ahí dentro no
   compila. Ese crate es el dominio git puro.
2. **Cero `unwrap`, `expect`, `panic!` e indexación cruda en código de producción
   Rust.** Está denegado a nivel de crate por clippy. Todo error se modela en
   `AppError` y se propaga como `Result`.
3. **Cero `any` en TypeScript**, `strict` + `noUncheckedIndexedAccess` +
   `exactOptionalPropertyTypes` desde el primer commit.
4. **`src/bindings.ts` es generado. Nunca se edita a mano.** Lo produce
   `tauri-specta` desde los tipos de Rust; CI lo regenera y falla si difiere.
5. **`src/lib/graph-layout/` no importa nada de `components/`, `state/`, `bindings.ts`
   ni del DOM.** ESLint lo prohíbe y sus tests corren en `environment: 'node'`.
6. **Todo comando que toca `git2` corre en `tauri::async_runtime::spawn_blocking`.**
   `git2` es bloqueante; sin esto un repo grande congela la UI.
7. **El estado nunca guarda un `git2::Repository` vivo.** `AllowedRepos` conserva solo
   paths canónicos autorizados por `open_repository`, `get_startup_repository` o clone.
   Los comandos que operan sobre un repo pasan por `with_repo`, que exige allowlist y
   construye un `ActiveRepo` nuevo para abrir su propio handle. GitCanvas es de lectura
   para inspección, pero no estrictamente read-only: checkout, pull fast-forward y push
   son acciones explícitas; clone crea una copia propia. Checkout protege cambios
   locales salvo opción explícita de descarte, y push nunca fuerza.
8. **Paginación acotada, con cursor ligado a la revisión que lo emitió.** La historia usa
   SHA + roots congelados; los cambios locales, `revisión:posición`, y rechazan un cursor
   de otra revisión (`StaleCursor`). Solo el árbol de un commit, que es inmutable, pagina
   por offset. Máximo 500 commits por página.
9. **El layout del graph es reanudable.** Cargar la página N+1 no puede reordenar los
   carriles de las páginas anteriores.
10. **El PAT entra por IPC solo al guardarlo**, como argumento de
    `store_github_token`; frontend y Rust eliminan espacios exteriores, Rust lo verifica
    y guarda en el keychain del SO. El backend nunca lo devuelve ni lo vuelve a exponer
    por IPC: las llamadas REST y el callback de `git2` lo leen dentro de Rust. Nunca se
    escribe en un archivo plano.

## Convenciones de código

- **Idioma:** la conversación con David es en español. El idioma de cada documento lo
  decide su audiencia, no su carpeta:
  - **Inglés** — lo que lee el público o un contribuyente: código, comentarios, mensajes
    de commit, CHANGELOG, `README.md`, `PRODUCT.md`, `CONTEXT.md`, `DESIGN.md`,
    `ARCHITECTURE.md`, `docs/adr/`, `docs/releasing.md`, la guía de usuario `docs/v0.5.0.md`
    y la interfaz base.
  - **Español** — el trabajo interno de David: `TASKS.md`, `ARCHIVES.md`, `ROADMAP.md`,
    los planes (`docs/plan/`, `docs/plans/`), las verificaciones (`docs/verification/`), los
    protocolos (`docs/protocolo-*.md`), `docs/ASSET.md` y `docs/SNAPSHOT.md`.
  - Un documento nuevo sigue esta regla desde su primera línea; el contenido existente
    no se traduce por inercia.
- **Idioma de la interfaz:** todo texto que ve el usuario sale de los catálogos de
  `src/i18n/locales/` (inglés base, español), nunca de un literal en el JSX; un test lo
  hace fallar. Los mensajes de error del backend son diagnósticos en inglés: se
  muestran detrás de un resumen traducido por tipo de error (`describeError` y
  `ErrorMessage`), con el original en un detalle expandible. El estado guarda el fallo
  o un código con parámetros, nunca una frase ya traducida. Un idioma nuevo es una
  carpeta de catálogos y una entrada en `src/i18n/languages.ts`
  ([ADR 0004](docs/adr/0004-internationalization.md)). Los errores que el código lanza
  para sí mismo (`throw new Error(…)`) van en inglés.
- **Indentación** (de `~/Developer/AGENTS.md`): 4 espacios en Rust, 2 en JS/TS.
- **Nombres:** `PascalCase` clases y componentes, `camelCase` variables y funciones,
  `kebab-case` archivos web.
- Funciones públicas documentadas: rustdoc en Rust, TSDoc en TypeScript.
- Sin `TODO` sueltos: si algo queda pendiente, va como tarea en `TASKS.md`.

## Workspace

`state/workspace.ts` owns ordered tabs by canonical worktree root and independent
navigation/Git actions. No global single-repository session remains. Every callback
names its originating root. Only the verified active tab observes Git; restored tabs
are presentation data until reopened and authorized. Keep structural persistence,
serialized saves, recoverable tabs and the five-inactive-project cache bound intact.
Do not move synchronous theme/language preferences into the Rust store. Native macOS
menu and page shortcuts call the same workspace actions. E2E runs use temporary Rust
data and private webviews so user sessions and localStorage are never touched.
See ADR 0006 and the WS task evidence. ADR 0007 defines the v0.4 reference snapshot,
pure trajectory layout and durable branch appearance. Graph preferences survive tab
closure; their worktree roots remain presentation identities, never authorization.

## Verificación

**Pre-commit (local):** `cargo fmt --all --check`; ESLint y Prettier sobre archivos frontend staged.

**Antes de push a `dev` (verificación local, no CI automático):** `npm run typecheck`,
`npm run typecheck:e2e`, `npm run typecheck:node`, `npm run lint`,
`npm run format:check`, `npm run test`, `cargo test -p gitcanvas-core`.

El workflow `quality` no se ejecuta en pushes a `dev`: solo en PR a `main` o manualmente.
El hook pre-commit local ejecuta `cargo fmt --all --check` y formato/lint de frontend staged,
no las suites.

**PR `dev → main` (la puerta real, matriz ubuntu/macos/windows):** `npm run typecheck`,
`npm run typecheck:e2e`, `npm run typecheck:node`, `npm run lint`,
`npm run format:check`, `npm run test:coverage`, `cargo fmt --all --check`,
`cargo clippy --all-targets --all-features -- -D warnings`, `cargo test --workspace`,
regeneración de `src/bindings.ts` + `git diff --exit-code`, auditoría de dependencias
de producción (`npm audit --omit=dev --audit-level=high`), `cargo deny check`,
`cargo audit` y `npm run tauri build -- --ci`. E2E corre en Linux con Xvfb y en macOS
y Windows de forma nativa.

**`dev` es rápido, el PR a `main` es la puerta.** No agregues checks pesados al hook de
pre-commit ni al workflow de push: la decisión ya está tomada y explicada.

## Repos de referencia en esta máquina

Leer, nunca modificar:

- `~/Developer/PHP/ci4-website-starter/ci4-website-suite` — modelo de `release.yml`,
  del instalador de hooks, del formato del CHANGELOG y del estilo de `TASKS.md`.
- `~/Developer/PHP/ci4-platform/ci4-admin-starter` — el otro repo que GitCanvas tiene
  que saber abrir y dibujar.
- `~/Developer/AGENTS.md` — convenciones del workspace completo.

## Presupuesto de GitHub Actions

Aplica el protocolo de [`docs/protocols/protocolo-minutos-actions.md`](docs/protocols/protocolo-minutos-actions.md): registra el consumo mensual, conserva la reserva de publicación, dirige Dependabot rutinario a `dev` y, si faltan minutos, continúa localmente con trabajo aprobado de versiones siguientes. No publiques sin los gates completos ni amplíes una versión congelada.
