## Veredicto: PASS

**Tarea:** EL-20
**Revisión:** 1
**Baseline revisado:** `b31d7fcea76d422a9f14569523b38e08d63914b5..07ca849391ddcb52dd00b6f0043101aea64c10f4`
**Alcance:** Revisión de solo lectura del diff, los archivos de alcance (`src/components/AppShell/AppShell.css`, `src/components/Toolbar/Actions.css`, `src/components/Toolbar/Toolbar.test.tsx`, `src/components/Toolbar/Toolbar.tsx`) y las salidas de pruebas adjuntas por el runner para la tarea EL-20.

### Contexto recibido

- Plan y aceptación: **EL-20** (Carril S, plan `v0.11`): mantener la línea de la URL de `origin` en una sola fila al tamaño de texto de la barra, recortada con puntos suspensivos y con la URL completa en `title` junto a la nota actual, sin aumentar el alto de la barra a 1280 y 940 de ancho. Criterios `C1` y `C2` con `resultado_mecanico: PASS`.
- Diff y baseline: commit inicial `b31d7fcea76d422a9f14569523b38e08d63914b5` hasta el commit revisado `07ca849391ddcb52dd00b6f0043101aea64c10f4`, modificando los 4 archivos declarados en `alcance`.
- Contexto adicional del entorno QA: lectura de los 4 archivos de `alcance` y de archivos relacionados (`src/components/Toolbar/RemoteControls.css`, `src/components/Toolbar/Actions.tsx`, `src/components/AppShell/AppShell.tsx`) en modo de solo lectura; ningún comando ejecutado por QA.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | una prueba comprueba que el título contiene la URL completa; Pruebas: `npm test && npm run typecheck && npm run lint`. | En `src/components/Toolbar/Toolbar.tsx:270-276`, `<p className="remote-controls__origin" title={`${originUrl ?? ""} — ${t("connect.originNote")}`}>` incluye la URL completa y la nota en `title`. En `src/components/Toolbar/Toolbar.test.tsx:21-27`, la prueba `"puts the full URL and the note in the title"` verifica en la línea 25 `expect(line?.getAttribute("title")).toContain(LONG_URL)`. El runner ejecutó `npm test && npm run typecheck && npm run lint` con código `0` (120 archivos de prueba, 1167 pruebas pasadas, `tsc --noEmit` y `eslint . --max-warnings=0` sin errores). | PASS | no |
| C2 | el estilo recorta la línea; Pruebas: `grep -rq 'text-overflow: ellipsis' src/components/Toolbar/Actions.css && npm test`. | En `src/components/Toolbar/Actions.css:87-101`, `.remote-controls` fija `min-inline-size: 0` y `.remote-controls__origin` define `margin: 0; overflow: hidden; font-size: var(--font-size-ui); text-overflow: ellipsis; white-space: nowrap;` (con `.remote-controls__origin code { font-size: inherit; }`). En `src/components/AppShell/AppShell.css:57-62`, `.toolbar .remote-controls` aplica `flex: 0 1 20ch; min-inline-size: 8ch;` para acotar el ancho en la barra. En `src/components/Toolbar/Toolbar.test.tsx:26`, la prueba `"puts the full URL and the note in the title"` aserta `expect(line?.className).toContain("remote-controls__origin")`. El runner ejecutó `grep -rq 'text-overflow: ellipsis' src/components/Toolbar/Actions.css && npm test` con código `0` (120 archivos, 1167 pruebas pasadas). | PASS | no |

## Suites

Todas las ejecuciones siguientes fueron realizadas por el runner sobre el HEAD de la entrega (`07ca849391ddcb52dd00b6f0043101aea64c10f4`) y revisadas a partir de `salidas` y `cobertura`; QA no ejecutó comandos.

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | PASS (runner): Vitest v5.0.0, 120 archivos de prueba pasados (120), 1167 pruebas pasadas (1167). |
| `npm run lint` | 0 | PASS (runner): `eslint . --max-warnings=0` sin advertencias ni errores. |
| `npm run typecheck` | 0 | PASS (runner): `tsc --noEmit` sin errores. |
| `grep -rq 'text-overflow: ellipsis' src/components/Toolbar/Actions.css` | 0 | PASS (runner): coincidencia encontrada (sin salida). |
| `npm test && npm run typecheck && npm run lint` | 0 | PASS (runner): 120 archivos de prueba pasados (1167 pruebas), `tsc --noEmit` y `eslint . --max-warnings=0` en verde. |
| `grep -rq 'text-overflow: ellipsis' src/components/Toolbar/Actions.css && npm test` | 0 | PASS (runner): `grep` en verde y 120 archivos de prueba pasados (1167 pruebas). |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | PASS (runner, perfil completo reportado en `cobertura` con `codigo_salida: 0`; la salida detallada de `cargo test --workspace` no venía adjunta en `salidas`). |

### Hallazgos

Ninguno.

## Observaciones no bloqueantes

- En `src/components/Toolbar/Toolbar.test.tsx:21-27`, el nombre de la prueba indica `"puts the full URL and the note in the title"`, pero las aserciones solo comprueban `LONG_URL` y la clase `remote-controls__origin` (no verifican la presencia de `connect.originNote`, aunque `src/components/Toolbar/Toolbar.tsx:272` sí concatena ambos).
- En `src/components/AppShell/AppShell.css:57-62`, `.toolbar .remote-controls` fija `flex: 0 1 20ch; min-inline-size: 8ch;` de forma incondicional, incluso cuando se muestra el botón de conectar remoto (`originUrl === null && canConnect`) en lugar de la línea `.remote-controls__origin`. Si se quiere evitar que ese `flex-basis` afecte al botón cuando no hay remoto, conviene acotarlo al estado con `.remote-controls__origin`.
- Los estilos de `.remote-controls` y `.remote-controls__origin` viven en `src/components/Toolbar/Actions.css:87-101`, mientras `src/components/Toolbar/Toolbar.tsx:9` importa `./RemoteControls.css`. En `AppShell.tsx:392-403` funciona porque `Actions` se renderiza junto a `RemoteControls`, pero `RemoteControls` queda acoplado implícitamente a que `Actions.css` esté cargado.

## Límites y gates pendientes

- QA no ejecutó comandos ni pruebas en esta revisión; toda la evidencia de ejecución corresponde a las salidas y códigos de salida entregados por el runner para el commit `07ca849391ddcb52dd00b6f0043101aea64c10f4`.
- La salida detallada del perfil completo (`npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace`) no se incluyó en `salidas`, solo su `codigo_salida: 0` en `cobertura`.
- La condición de diseño de que la barra superior no cambia de alto respecto de un proyecto sin remoto a 1280 px y 940 px de ancho no está verificada por pruebas automatizadas (`jsdom` no calcula layout CSS ni reflow). Gate propuesto: `V11-VERIFY` — comprobar manualmente en la aplicación a 1280 px y 940 px de ancho que, con un remoto `origin` de URL larga, la barra superior mantiene el mismo alto que en un proyecto sin remoto, la URL se recorta con puntos suspensivos en una sola línea y el tooltip (`title`) muestra la URL completa junto a la nota.

C1: PASS
C2: PASS

```json
{"dcl": "qa/1", "veredicto": "PASS", "criterios": [{"id": "C1", "resultado": "PASS", "responsable": "ninguno", "evidencia": "src/components/Toolbar/Toolbar.test.tsx:21-27 (prueba \"puts the full URL and the note in the title\", aserción expect(line?.getAttribute(\"title\")).toContain(LONG_URL) en línea 25) y src/components/Toolbar/Toolbar.tsx:270-276; runner ejecutó `npm test && npm run typecheck && npm run lint` con código 0 (120 archivos, 1167 pruebas pasadas).", "accion": "ninguna"}, {"id": "C2", "resultado": "PASS", "responsable": "ninguno", "evidencia": "src/components/Toolbar/Actions.css:87-101 (.remote-controls__origin con overflow: hidden, text-overflow: ellipsis, white-space: nowrap y font-size: var(--font-size-ui)), src/components/AppShell/AppShell.css:57-62 (.toolbar .remote-controls con flex: 0 1 20ch y min-inline-size: 8ch), src/components/Toolbar/Toolbar.test.tsx:26 (expect(line?.className).toContain(\"remote-controls__origin\")); runner ejecutó `grep -rq 'text-overflow: ellipsis' src/components/Toolbar/Actions.css && npm test` con código 0.", "accion": "ninguna"}], "hallazgos": []}
```
