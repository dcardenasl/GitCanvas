## Veredicto: PASS

**Tarea:** EL-21
**Revisión:** r2
**Baseline revisado:** `b3a527a0e6fddabf8bcd002fa5116ffcae5ff949..85328d3ee07da966888fc5ac98a356ba79075c75`
**Alcance:** `e2e/remote-setup.spec.ts`, `src/components/AppShell/AppShell.css`, `src/components/Toolbar/Actions.css`, `src/components/Toolbar/Toolbar.test.tsx`, `src/components/Toolbar/Toolbar.tsx`, `src/i18n/locales/en/repoSetup.json`, `src/i18n/locales/es/repoSetup.json`, `src/state/repoSetup.test.tsx`.

### Contexto recibido

- Plan y aceptación: EL-21 (Carril S, plan `docs/plan/2026-12-16-v0.11-implementacion.md`), criterios C1 y C2.
- Diff y baseline: diff de `b3a527a0e6fddabf8bcd002fa5116ffcae5ff949..85328d3ee07da966888fc5ac98a356ba79075c75` (commit revisado `85328d3ee07da966888fc5ac98a356ba79075c75`); todos los archivos modificados están dentro del alcance declarado.
- Contexto adicional del entorno QA: lectura directa en solo lectura de los archivos del alcance en el worktree (`Toolbar.tsx`, `Toolbar.test.tsx`, `Actions.css`, `AppShell.css`, `AppShell.tsx`, `repoSetup.test.tsx`, `e2e/remote-setup.spec.ts`); no se ejecutó ningún comando en esta sesión.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | para URL HTTPS y SSH se ve `dueño/repositorio` y el `title` contiene la URL completa; una URL sin ese formato se muestra entera; Pruebas: `npm test && npm run typecheck && npm run lint`. | Implementación en `src/components/Toolbar/Toolbar.tsx:245-255` (`shortRemote`), `src/components/Toolbar/Toolbar.tsx:286-292` (`RemoteControls`), `src/i18n/locales/en/repoSetup.json:11` y `src/i18n/locales/es/repoSetup.json:11` (`originLabel: "origin"`). Pruebas y aserciones: `src/components/Toolbar/Toolbar.test.tsx:21-31` (`shows owner/repository and keeps the full URL in the title`, `expect(line?.getAttribute("title")).toContain(LONG_URL)` en línea 29), `src/components/Toolbar/Toolbar.test.tsx:33-42` (`derives owner/repository from %s` para HTTPS con/sin `.git`, `git@github.com:acme/app.git` y `ssh://git@github.com/acme/app.git`, `expect(line?.getAttribute("title")).toContain(url)` en línea 41), `src/components/Toolbar/Toolbar.test.tsx:44-47` (`shows a URL without that shape whole`, `expect(screen.getByText("/srv/git/app.git")).toBeTruthy()` en línea 46) y `src/state/repoSetup.test.tsx:216-222` (`with origin shows its URL without an editable field`, `expect(screen.getByText("ana/repo")).toBeTruthy()` en línea 219). Salida del runner para `npm test && npm run typecheck && npm run lint`: código 0 (120 archivos / 1172 pruebas en verde, `tsc --noEmit` y `eslint . --max-warnings=0` sin errores). | PASS | no |
| C2 | el bloque del remoto no fuerza otra fila; Pruebas: `grep -Eq 'flex: 1 1 0' src/components/Toolbar/Actions.css src/components/AppShell/AppShell.css && npm test`. | Regla CSS en `src/components/AppShell/AppShell.css:57-62` (`.toolbar .remote-controls { flex: 1 1 0; min-inline-size: 0; }`) combinada con recorte por elipsis en `src/components/Toolbar/Actions.css:90-96` (`.remote-controls__origin`). Prueba y aserción: `src/components/Toolbar/Toolbar.test.tsx:30` (`expect(line?.className).toContain("remote-controls__origin")`). Salida del runner para `grep -Eq 'flex: 1 1 0' src/components/Toolbar/Actions.css src/components/AppShell/AppShell.css && npm test`: código 0 (coincidencia en `src/components/AppShell/AppShell.css:60` y 120 archivos / 1172 pruebas en verde). | PASS | no |

## Suites

Comandos ejecutados por el runner en el HEAD de la entrega (`85328d3ee07da966888fc5ac98a356ba79075c75`) y adjuntos en el paquete; ninguno fue ejecutado por QA.

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | PASS (runner): `vitest run`, 120 archivos de prueba pasados (120), 1172 pruebas pasadas (1172). |
| `npm run lint` | 0 | PASS (runner): `eslint . --max-warnings=0` sin salida de errores ni advertencias. |
| `npm run typecheck` | 0 | PASS (runner): `tsc --noEmit` sin errores. |
| `grep -Eq 'flex: 1 1 0' src/components/Toolbar/Actions.css src/components/AppShell/AppShell.css` | 0 | PASS (runner): coincidencia encontrada (sin salida estándar por `-q`). |
| `npm test && npm run typecheck && npm run lint` | 0 | PASS (runner): 120 archivos / 1172 pruebas pasadas, `tsc --noEmit` y `eslint . --max-warnings=0` en verde. |
| `grep -Eq 'flex: 1 1 0' src/components/Toolbar/Actions.css src/components/AppShell/AppShell.css && npm test` | 0 | PASS (runner): `grep` en verde y `vitest run` con 120 archivos / 1172 pruebas pasadas. |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | PASS (runner, perfil completo reportado en `cobertura` con `codigo_salida: 0`; salida textual no adjunta en `salidas`). |

### Hallazgos

- Ninguno.

## Observaciones no bloqueantes

- En `src/components/AppShell/AppShell.css:57-62`, `.toolbar .remote-controls` aplica `flex: 1 1 0; min-inline-size: 0;` también cuando `originUrl === null && canConnect` y el bloque renderiza el botón de conectar remoto (`src/components/Toolbar/Toolbar.tsx:275-284`). Como `.toolbar__spacer` también tiene `flex: 1`, conviene confirmar en la verificación visual a 940 px que el botón no se desborda ni recorta cuando no hay remoto configurado.

## Límites y gates pendientes

- No se ejecutaron comandos en esta sesión (modo QA de solo lectura).
- No se adjuntó ejecución de `e2e/remote-setup.spec.ts` ni verificación visual de renderizado real en ventana a 940 px y 1280 px (en ES y EN) para confirmar que la barra permanece en una sola fila con remoto configurado y sin recorte del botón sin remoto.
- Gate propuesto: `V11-VERIFY` — verificar en ventana real / E2E (`e2e/remote-setup.spec.ts`) a 940 px y 1280 px (ES y EN) que `.toolbar` se mantiene en una fila con `origin: dueño/repositorio` y que el estado sin remoto conserva el botón visible sin desbordamiento.

C1: PASS
C2: PASS

```json
{"dcl": "qa/1", "veredicto": "PASS", "criterios": [{"id": "C1", "resultado": "PASS", "responsable": "ninguno", "evidencia": "src/components/Toolbar/Toolbar.tsx:245-255,286-292; src/components/Toolbar/Toolbar.test.tsx:21-47 (expects en líneas 29, 41 y 46); src/state/repoSetup.test.tsx:216-222 (expect en línea 219); runner npm test && npm run typecheck && npm run lint código 0 (120 archivos / 1172 tests)", "accion": "ninguna"}, {"id": "C2", "resultado": "PASS", "responsable": "ninguno", "evidencia": "src/components/AppShell/AppShell.css:57-62 (flex: 1 1 0; min-inline-size: 0); src/components/Toolbar/Actions.css:90-96; src/components/Toolbar/Toolbar.test.tsx:30; runner grep -Eq 'flex: 1 1 0' ... && npm test código 0 (120 archivos / 1172 tests)", "accion": "ninguna"}], "hallazgos": []}
```
