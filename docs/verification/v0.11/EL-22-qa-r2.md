## Veredicto: PASS

**Tarea:** EL-22
**Revisión:** r2
**Baseline revisado:** `57069aed91539035c1b06e5d628ef9e27255cff9..74a17093e51c5ae8eb26ce6ed39bc804221de08f`
**Alcance:** `src/components/AppShell/AppShell.css`, `src/components/Toolbar/Actions.css`, `src/components/Toolbar/Toolbar.test.tsx`, `src/components/Toolbar/Toolbar.tsx`

### Contexto recibido

- Plan y aceptación: EL-22 (Carril S, plan `v0.11`, depende de EL-21): ocultar `: dueño/repositorio` en `@media (max-width: 1100px)` dentro de `.remote-controls__detail`, fijando `flex: 0 0 auto` en `.remote-controls` para mantener `origin` completo y conservar la URL completa en `title` y el texto de `code` en el DOM.
- Diff y baseline: commit revisado `74a17093e51c5ae8eb26ce6ed39bc804221de08f` sobre commit inicial `57069aed91539035c1b06e5d628ef9e27255cff9`, con cambios en `src/components/AppShell/AppShell.css`, `src/components/Toolbar/Toolbar.tsx` y `src/components/Toolbar/Toolbar.test.tsx`.
- Contexto adicional del entorno QA: revisión en modo de solo lectura sin ejecución de comandos; se leyeron en el workspace los cuatro archivos del alcance (`AppShell.css`, `Actions.css`, `Toolbar.tsx`, `Toolbar.test.tsx`) para verificar especificidad CSS, contexto del DOM y aserciones de prueba.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | `dueño/repositorio` y los dos puntos van en un elemento `remote-controls__detail`, aparte de la etiqueta `origin`; Pruebas: `npm test && npm run typecheck && npm run lint`. | `src/components/Toolbar/Toolbar.tsx:290-294` separa `<span>{t("connect.originLabel")}</span>` de `<span className="remote-controls__detail">{": "}<code>{originUrl === null ? "" : shortRemote(originUrl)}</code></span>` manteniendo `title` con `originUrl` en `<p className="remote-controls__origin">` (`Toolbar.tsx:286-289`). Demostrado por `src/components/Toolbar/Toolbar.test.tsx:33-45` (`"puts the colon and owner/repository in a detail element apart from the label"`): `expect(detail).not.toBeNull()` (L41), `expect(detail?.textContent).toBe(": acme/app")` (L42) y `expect(label.closest(".remote-controls__detail")).toBeNull()` (L44), además de la preservación de `title` en `"shows owner/repository and keeps the full URL in the title"` (`Toolbar.test.tsx:20-31`, `expect(line?.getAttribute("title")).toContain(LONG_URL)` en L29). Salida del runner para `npm test && npm run typecheck && npm run lint`: código 0 (120 archivos / 1173 pruebas PASS, `tsc --noEmit` y `eslint . --max-warnings=0` sin errores). | PASS | no |
| C2 | la regla para ventanas estrechas oculta ese elemento y fija el ancho natural; Pruebas: `grep -q 'max-width: 1100px' src/components/AppShell/AppShell.css && grep -q 'remote-controls__detail' src/components/AppShell/AppShell.css && npm test`. | `src/components/AppShell/AppShell.css:66-74` define `@media (max-width: 1100px)` con `.toolbar .remote-controls { flex: 0 0 auto; }` (misma especificidad y posterior a `.toolbar .remote-controls { flex: 1 1 0; min-inline-size: 0; }` en `AppShell.css:57-62`, por lo que anula el `flex` solo bajo 1100px sin alterar sobre 1100px) y `.toolbar .remote-controls__detail { display: none; }` (sin reglas en conflicto en `src/components/Toolbar/Actions.css:86-101`). Salida del runner para `grep -q 'max-width: 1100px' src/components/AppShell/AppShell.css && grep -q 'remote-controls__detail' src/components/AppShell/AppShell.css && npm test`: código 0 (ambos `grep` exitosos, 120 archivos / 1173 pruebas PASS). | PASS | no |

## Suites

Todas las ejecuciones siguientes fueron realizadas por el runner en el HEAD de la entrega y recibidas en el paquete (QA no ejecutó comandos).

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | PASS — Vitest: 120 test files passed (120), 1173 tests passed (1173). |
| `npm run lint` | 0 | PASS — `eslint . --max-warnings=0` sin errores ni advertencias. |
| `npm run typecheck` | 0 | PASS — `tsc --noEmit` sin errores. |
| `grep -q 'max-width: 1100px' src/components/AppShell/AppShell.css` | 0 | PASS — (sin salida). |
| `grep -q 'remote-controls__detail' src/components/AppShell/AppShell.css` | 0 | PASS — (sin salida). |
| `npm test && npm run typecheck && npm run lint` | 0 | PASS — 120 test files / 1173 tests passed, `tsc --noEmit` y `eslint . --max-warnings=0` OK. |
| `grep -q 'max-width: 1100px' src/components/AppShell/AppShell.css && grep -q 'remote-controls__detail' src/components/AppShell/AppShell.css && npm test` | 0 | PASS — ambos `grep` OK, 120 test files / 1173 tests passed. |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | PASS — perfil completo de integración reportado por el runner en `cobertura` (`codigo_salida: 0`). |

### Hallazgos

- Ninguno.

## Observaciones no bloqueantes

- `src/components/Toolbar/Actions.css` figura en la lista de archivos del plan pero no requirió cambios porque las reglas de layout de la barra y la media query viven en `src/components/AppShell/AppShell.css` y `Actions.css` no define propiedades que entren en conflicto con `.remote-controls__detail`.

## Límites y gates pendientes

- QA no ejecutó comandos en esta sesión (todas las suites provienen de las salidas adjuntas por el runner).
- Las pruebas automatizadas corren en `jsdom` y validan estructura del DOM y presencia de reglas CSS, pero no renderizan el layout real en ventana estrecha (`940px`) ni comprueban visualmente el comportamiento en el WebView de Tauri frente a `> 1100px`. Gate propuesto: `V11-VERIFY` — comprobar visualmente en la app a 940px y >1100px de ancho que en ventana estrecha se muestra `origin` completo en una sola fila (cediendo el buscador) con el `title` intacto y que sobre 1100px se muestra `origin: dueño/repositorio`.

C1: PASS
C2: PASS

```json
{"dcl": "qa/1", "veredicto": "PASS", "criterios": [{"id": "C1", "resultado": "PASS", "responsable": "ninguno", "evidencia": "src/components/Toolbar/Toolbar.tsx:290-294 y src/components/Toolbar/Toolbar.test.tsx:33-45 (expect(detail).not.toBeNull(), expect(detail?.textContent).toBe(\": acme/app\"), expect(label.closest(\".remote-controls__detail\")).toBeNull()); salida del runner para npm test && npm run typecheck && npm run lint con código 0 (1173 tests passed).", "accion": "ninguna"}, {"id": "C2", "resultado": "PASS", "responsable": "ninguno", "evidencia": "src/components/AppShell/AppShell.css:66-74 define @media (max-width: 1100px) con .toolbar .remote-controls { flex: 0 0 auto; } y .toolbar .remote-controls__detail { display: none; }; salida del runner para grep -q 'max-width: 1100px' src/components/AppShell/AppShell.css && grep -q 'remote-controls__detail' src/components/AppShell/AppShell.css && npm test con código 0 (1173 tests passed).", "accion": "ninguna"}], "hallazgos": []}
```
