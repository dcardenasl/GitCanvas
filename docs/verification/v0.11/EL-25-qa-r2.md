## Veredicto: FAIL

**Tarea:** EL-25
**Revisión:** 2
**Baseline revisado:** `f0f7f7ec8d547ac40897c5cf4ef93d780ee301d7..68c642f8e603218ee21ea26a575cc7d9ca899bf7`
**Alcance:** `e2e/health.ts`, `eslint.config.js`, `src-tauri/src/e2e_renderer.rs`, `src-tauri/src/e2e_renderer_errors.js`, `src-tauri/src/lib.rs`, `src/e2e/health.test.ts`, `src/e2e/rendererErrors.test.ts`, `tsconfig.e2e.json`, `wdio.conf.ts`

### Contexto recibido

- Plan y aceptación: EL-25 (Carril S, plan `docs/plan/2026-12-16-v0.11-implementacion.md`), criterios C1..C4 entregados en el paquete DCL.
- Diff y baseline: commit revisado `68c642f8e603218ee21ea26a575cc7d9ca899bf7` sobre commit inicial `f0f7f7ec8d547ac40897c5cf4ef93d780ee301d7`.
- Contexto adicional del entorno QA: revisión de solo lectura sin ejecución de comandos; se inspeccionaron únicamente el diff recibido, las salidas adjuntas por el runner y la lectura directa de los archivos en alcance para confirmar números de línea.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | el archivo del script, evaluado dos veces con el mismo `sessionStorage`, conserva errores previos y captura `error`, `unhandledrejection`, `console.error` y `console.warn`, con tope de 50; Pruebas: `npm test`. | `src/e2e/rendererErrors.test.ts`: pruebas `"captures errors, rejections, console.error and console.warn"` (`expect(page.window.__gitcanvasE2EErrors).toEqual(...)`, línea 42; `expect(page.logged).toEqual(...)`, línea 49), `"keeps earlier errors when evaluated again with the same storage"` (`expect(second.window.__gitcanvasE2EErrors).toEqual(["before reload"])`, línea 57; `expect(third.window.__gitcanvasE2EErrors).toEqual(["before reload", "after reload"])`, línea 60) y `"stops recording at 50 messages"` (`expect(first.window.__gitcanvasE2EErrors).toHaveLength(50)`, línea 70; `expect(second.window.__gitcanvasE2EErrors).toHaveLength(50)`, línea 73). Implementación en `src-tauri/src/e2e_renderer_errors.js:5-42`. Salida del runner: `npm test` código 0 (122 archivos, 1183 pruebas). | PASS | no |
| C2 | `mochaHooks.afterAll` de `e2e/health.ts` rechaza si falta la captura, hay errores, hay overlay, falta `.app-shell` o el título no dice GitCanvas; resuelve si está sana; `wdio.conf.ts` lo carga con `mochaOpts.require`, sin hook `after`; Pruebas: `npm test`. | Defecto en `e2e/health.ts:14-23` (`HEALTH_SCRIPT`), `e2e/health.ts:25-30` (`Health`) y `e2e/health.ts:48-61` (`mochaHooks.afterAll`): no se lee ni valida `document.title` para exigir que contenga `"GitCanvas"`. Además, `src/e2e/health.test.ts:14-65` no simula `document.title` ni prueba el rechazo cuando el título no dice `GitCanvas`. (El resto —captura faltante, errores, overlay, `.app-shell`, carga por `mochaOpts.require` y ausencia de `async after(`— sí está cubierto en `src/e2e/health.test.ts:41-79`.) | FAIL | sí |
| C3 | la configuración E2E compila; Pruebas: `npm run typecheck:e2e`. | `tsconfig.e2e.json:15` incluye `"e2e/health.ts"`. Salida del runner: `npm run typecheck:e2e` (`tsc --noEmit -p tsconfig.e2e.json`) código 0, PASS. | PASS | no |
| C4 | `e2e_renderer`, registrado en `lib.rs` solo con la característica `e2e`, instala el script con `js_init_script` y este define `__gitcanvasE2EErrors`; Pruebas: `PATH="$HOME/.cargo/bin:$PATH" cargo test -p gitcanvas --features e2e --lib -- --exact e2e_renderer::tests::the_capture_script_is_installed_as_an_init_script`. | `src-tauri/src/lib.rs:20-21` y `src-tauri/src/lib.rs:420-425` declaran y registran `e2e_renderer::init()` únicamente bajo `#[cfg(feature = "e2e")]`. `src-tauri/src/e2e_renderer.rs:12-19` incluye `e2e_renderer_errors.js` y lo instala con `.js_init_script(CAPTURE_SCRIPT.to_owned())`. Prueba `e2e_renderer::tests::the_capture_script_is_installed_as_an_init_script` en `src-tauri/src/e2e_renderer.rs:26-32` (`assert!(CAPTURE_SCRIPT.contains("__gitcanvasE2EErrors"))`, línea 29; `assert!(source.contains(".js_init_script(CAPTURE_SCRIPT"))`, línea 31). Salida del runner: código 0 (`1 passed; 0 failed`). | PASS | no |

## Suites

Todas las ejecuciones siguientes corresponden a salidas adjuntas por el runner en el HEAD de la entrega; QA no ejecutó comandos en esta revisión.

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | PASS (runner): `vitest run` — 122 archivos de prueba pasados, 1183 pruebas pasadas. |
| `npm run lint` | 0 | PASS (runner): `eslint . --max-warnings=0` sin errores ni advertencias. |
| `npm run typecheck` | 0 | PASS (runner): `tsc --noEmit` sin errores. |
| `npm run typecheck:e2e` | 0 | PASS (runner): `tsc --noEmit -p tsconfig.e2e.json` sin errores. |
| `PATH="$HOME/.cargo/bin:$PATH" cargo test -p gitcanvas --features e2e --lib -- --exact e2e_renderer::tests::the_capture_script_is_installed_as_an_init_script` | 0 | PASS (runner): `test e2e_renderer::tests::the_capture_script_is_installed_as_an_init_script ... ok` (`1 passed; 0 failed`). |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | PASS (perfil completo reportado por el runner en `cobertura`, sin log textual adjunto en `salidas`). |

### Hallazgos

- **Bloqueante (H1) — Criterio C2:** En `e2e/health.ts:14-23`, `HEALTH_SCRIPT` no devuelve `document.title`, la interfaz `Health` en `e2e/health.ts:25-30` no incluye `title` y `mochaHooks.afterAll` en `e2e/health.ts:48-61` no rechaza cuando el título del documento no contiene `"GitCanvas"` (validación que sí existía en el hook `after` eliminado de `wdio.conf.ts`). Impacto: una ventana con título corrupto o en blanco pasaría el chequeo de salud incumpliendo C2. Siguiente acción: el Constructor debe incluir `title: document.title` en `HEALTH_SCRIPT` y en `Health`, y hacer que `mochaHooks.afterAll` rechace cuando `!health.title.includes("GitCanvas")`.
- **Bloqueante (H2) — Criterio C2:** En `src/e2e/health.test.ts:7-65`, `installBrowser` no define `document.title` (por ejemplo con valor sano por defecto `"GitCanvas"`) ni existe una prueba que verifique que `mochaHooks.afterAll` rechaza cuando el título no dice `"GitCanvas"`. Impacto: el criterio C2 queda sin cobertura automatizada para la condición del título. Siguiente acción: el Constructor debe actualizar `installBrowser` para exponer `document.title` y añadir una prueba en `src/e2e/health.test.ts` que compruebe el rechazo cuando el título no contiene `"GitCanvas"`.

## Límites y gates pendientes

- QA no ejecutó comandos ni pruebas en esta revisión; los resultados de suites provienen únicamente de las salidas adjuntas por el runner.
- Las pruebas ejecutadas son unitarias/typecheck; no se adjuntó ejecución de una corrida E2E real contra el binario Tauri con `--features e2e` y `browser.refresh()` confirmando el código de salida distinto de 0 en Mocha. Gate propuesto: `V11-VERIFY` — ejecutar la suite E2E real con la característica `e2e` habilitada y confirmar que el chequeo de salud sobrevive a una recarga y falla la corrida ante un error de renderer.

C1: PASS
C2: FAIL
C3: PASS
C4: PASS

```json
{"dcl": "qa/1", "veredicto": "FAIL", "criterios": [{"id": "C1", "resultado": "PASS", "responsable": "ninguno", "evidencia": "src/e2e/rendererErrors.test.ts:42,49,57,60,70,73 y src-tauri/src/e2e_renderer_errors.js:5-42 verifican captura de error, unhandledrejection, console.error, console.warn, persistencia entre evaluaciones en sessionStorage y tope de 50 (npm test código 0).", "accion": "ninguna"}, {"id": "C2", "resultado": "FAIL", "responsable": "constructor", "evidencia": "e2e/health.ts:14-30 y e2e/health.ts:48-61 omiten leer y validar que document.title contenga \"GitCanvas\"; src/e2e/health.test.ts:7-65 no expone document.title ni prueba el rechazo cuando el título no dice GitCanvas.", "accion": "Incluir title: document.title en HEALTH_SCRIPT y en Health, rechazar en mochaHooks.afterAll si !health.title.includes(\"GitCanvas\") y agregar la prueba correspondiente en src/e2e/health.test.ts."}, {"id": "C3", "resultado": "PASS", "responsable": "ninguno", "evidencia": "tsconfig.e2e.json:15 incluye e2e/health.ts y npm run typecheck:e2e terminó con código 0 en salidas del runner.", "accion": "ninguna"}, {"id": "C4", "resultado": "PASS", "responsable": "ninguno", "evidencia": "src-tauri/src/lib.rs:20-21,420-425 registra e2e_renderer::init() solo con #[cfg(feature = \"e2e\")]; src-tauri/src/e2e_renderer.rs:12-19,26-32 instala e2e_renderer_errors.js con js_init_script y la prueba the_capture_script_is_installed_as_an_init_script pasó con código 0.", "accion": "ninguna"}], "hallazgos": [{"id": "H1", "criterio": "C2", "bloqueante": true, "responsable": "constructor", "detalle": "e2e/health.ts:14-61 no lee document.title ni rechaza en mochaHooks.afterAll cuando el título no contiene \"GitCanvas\"."}, {"id": "H2", "criterio": "C2", "bloqueante": true, "responsable": "constructor", "detalle": "src/e2e/health.test.ts:7-65 no simula document.title en installBrowser ni prueba el rechazo de mochaHooks.afterAll cuando el título no dice GitCanvas."}]}
```
