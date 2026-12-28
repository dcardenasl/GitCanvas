## Veredicto: PASS

**Tarea:** EL-27
**Revisión:** 1
**Baseline revisado:** `099e5d4b16819c446c7cb8ec4616f82fb5f13adb..76966da306e107c02b06a24062d7783411d85ff7`
**Alcance:** Revisión en solo lectura del diff de `EL-27` (8 archivos en `src/components/AppShell/`, `src/components/AuthorPanel/` y `src/i18n/locales/{en,es}/`) y de las salidas adjuntas por el runner.

### Contexto recibido

- Plan y aceptación: `EL-27: Plurales correctos y «padre» traducido` (Carril S, plan `docs/plan/2026-12-16-v0.11-implementacion.md`), criterios `C1` y `C2`.
- Diff y baseline: commit inicial `099e5d4b16819c446c7cb8ec4616f82fb5f13adb`, commit revisado `76966da306e107c02b06a24062d7783411d85ff7`; el diff toca exactamente los 8 archivos declarados en `alcance`, sin cambios ajenos a la tarea.
- Contexto adicional del entorno QA: lectura directa en solo lectura de los 8 archivos del alcance y de `src/i18n/index.ts` para verificar números de línea y configuración de i18next. No se ejecutaron comandos.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | con 1 archivo preparado la fila de cambios locales dice «1 preparado», y con 1 commit el catálogo de autores dice «1 commit revisado» (también en lectura y en pausa); Pruebas: `npm test && npm run typecheck && npm run lint`. | `src/components/AppShell/HistoryView.tsx:111-118` y `src/i18n/locales/es/history.json:17-21` (`staged_one`/`_many`/`_other` con `count`), verificado en `src/components/AppShell/HistoryView.test.tsx:124-150` (`reads one staged file as «1 preparado»`, aserción `expect(await screen.findByText("1 preparado · 2 sin preparar")).toBeTruthy()` en líneas 147-149). `src/components/AuthorPanel/AuthorPanel.tsx:161-167` y `src/i18n/locales/es/authors.json:8-16` (`progress_*`, `complete_*`, `paused_*` con `count`), verificado en `src/components/AuthorPanel/AuthorPanel.test.tsx:117-136` (`uses the singular for a catalog of one commit in every state`, aserciones `expect(screen.getByText("Catálogo completo: 1 commit revisado")).toBeTruthy()` en 121-123, `expect(screen.getByText("Leyendo catálogo de autores: 1 commit leído")).toBeTruthy()` en 129-131 y `expect(screen.getByText("Catálogo pausado después de 1 commit.")).toBeTruthy()` en 133-135). Salidas adjuntas del runner: `npm test && npm run typecheck && npm run lint` con código `0` (122 archivos, 1188 pruebas). | PASS | no |
| C2 | `detail.parent` en español dice «padre»; Pruebas: `npm test && npm run typecheck && npm run lint`. | `src/i18n/locales/es/history.json:12` cambia `"parent": "parent"` a `"parent": "padre"`. Salidas adjuntas del runner: `npm test && npm run typecheck && npm run lint` con código `0` (122 archivos, 1188 pruebas, sin errores de tipos ni lint). | PASS | no |

## Suites

Todas las suites listadas abajo fueron ejecutadas por el runner en el HEAD de la entrega (`76966da306e107c02b06a24062d7783411d85ff7`); QA no ejecutó comandos.

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | Runner: `Test Files 122 passed (122)`, `Tests 1188 passed (1188)` (PASS). |
| `npm run lint` | 0 | Runner: `eslint . --max-warnings=0` sin advertencias ni errores (PASS). |
| `npm run typecheck` | 0 | Runner: `tsc --noEmit` sin errores (PASS). |
| `npm test && npm run typecheck && npm run lint` | 0 | Runner: `122 passed (122)`, `1188 passed (1188)`, `tsc --noEmit` y `eslint . --max-warnings=0` en verde (PASS). |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | Runner (`perfil_completo` en `cobertura`): código de salida `0` (sin log crudo adjunto en `salidas`). |

### Hallazgos

- Ninguno.

## Observaciones no bloqueantes

- Para `C2` (`detail.parent` en `src/i18n/locales/es/history.json:12`), la verificación se apoya en la inspección directa del catálogo JSON y en el paso íntegro de `npm test && npm run typecheck && npm run lint`; el diff no añade una aserción de componente específica para la etiqueta `"padre"`.

## Límites y gates pendientes

- Comandos no ejecutados por QA: ninguno fue ejecutado en esta sesión (procedimiento de QA de tarea en solo lectura); todos los resultados de suites provienen de las salidas adjuntas por el runner.
- El comando de `perfil_completo` (`npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace`) figura en `cobertura` con código de salida `0`, pero su salida textual completa no venía adjunta en `salidas`.
- Gates `Vxx-VERIFY` propuestos: Ninguno.

C1: PASS
C2: PASS

```json
{"dcl": "qa/1", "veredicto": "PASS", "criterios": [{"id": "C1", "resultado": "PASS", "responsable": "ninguno", "evidencia": "src/components/AppShell/HistoryView.test.tsx:147-149 (1 preparado · 2 sin preparar) y src/components/AuthorPanel/AuthorPanel.test.tsx:121-135 (1 commit revisado, 1 commit leído y 1 commit.), respaldados por HistoryView.tsx:111-118, AuthorPanel.tsx:161-167, locales es/en y salida del runner npm test && npm run typecheck && npm run lint (código 0, 122 archivos, 1188 pruebas)", "accion": "ninguna"}, {"id": "C2", "resultado": "PASS", "responsable": "ninguno", "evidencia": "src/i18n/locales/es/history.json:12 (\"parent\": \"padre\") y salida del runner npm test && npm run typecheck && npm run lint (código 0, 122 archivos, 1188 pruebas)", "accion": "ninguna"}], "hallazgos": []}
```
