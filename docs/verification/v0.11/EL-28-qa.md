## Veredicto: PASS

**Tarea:** EL-28
**Revisión:** 1
**Baseline revisado:** `45b02a4d24b9e2c47081fc2bf2ccc6a67a171649..28a59a4114c6e9a01e334b65922d223670b971b8`
**Alcance:** `src/components/StashView/metadata.ts`, `src/components/StashView/StashSection.tsx`, `src/components/StashView/StashDetailPanel.tsx`, `src/components/StashView/StashView.test.tsx`

### Contexto recibido

- Plan y aceptación: EL-28 (Carril S, plan v0.11): el stash usa `formatCommitTime` en la lista y el inspector, y el inspector conserva fecha, hora y desfase registrados en el `title` de la fecha. Criterios C1 y C2 con pruebas `npm test && npm run typecheck && npm run lint`.
- Diff y baseline: diff de los 4 archivos de alcance entre el commit inicial `45b02a4d24b9e2c47081fc2bf2ccc6a67a171649` y el commit revisado `28a59a4114c6e9a01e334b65922d223670b971b8`.
- Contexto adicional del entorno QA: lectura de solo lectura de los 4 archivos del alcance y de `src/components/CommitTable/format.ts` para verificar el comportamiento de `formatCommitTime` en fechas no representables; sin ejecución de comandos ni modificaciones.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | la fila y el inspector del stash muestran la fecha igual que `formatCommitTime`; Pruebas: `npm test && npm run typecheck && npm run lint`. | Implementación: `stashDisplayDate` delega en `formatCommitTime(entry.recorded_at) \|\| null` (`src/components/StashView/metadata.ts:5-7`), usado en la fila (`src/components/StashView/StashSection.tsx:150`) y en el inspector (`src/components/StashView/StashDetailPanel.tsx:102`). Pruebas en `src/components/StashView/StashView.test.tsx`: `"shows the history date format in the row and the inspector, keeping the offset in the title"` verifica `expect(row?.textContent).toContain(shown)` (`:828`) y `expect(titled?.textContent).toBe(shown)` (`:836`) con `shown = formatCommitTime(entry.recorded_at)` (`:808`); `"formats recorded offsets and rejects unrepresentable dates"` verifica `expect(stashDisplayDate(stashEntry())).toBe(formatCommitTime(stashEntry().recorded_at))` (`:843-845`) y el caso negativo de fecha no representable `expect(stashDisplayDate(stashEntry({ recorded_at: "999999999999999999" }))).toBeNull()` (`:846-848`). Salida del runner en HEAD: `npm test && npm run typecheck && npm run lint` código 0 (`122 passed`, `1189 passed`, `tsc --noEmit`, `eslint . --max-warnings=0`). | PASS | no |
| C2 | el `title` de la fecha del inspector conserva fecha, hora y desfase registrados; Pruebas: `npm test && npm run typecheck && npm run lint`. | Implementación: `src/components/StashView/StashDetailPanel.tsx:101` asigna `<dd title={stashDate(view.entry) ?? undefined}>`, donde `stashDate` (`src/components/StashView/metadata.ts:10-18`) formatea `YYYY-MM-DD HH:MM:SS ±HH:MM` con fecha, hora y desfase registrados (y devuelve `null` ante fechas no representables). Pruebas en `src/components/StashView/StashView.test.tsx`: `"shows the history date format in the row and the inspector, keeping the offset in the title"` verifica `expect(titled?.getAttribute("title")).toBe(stashDate(entry))` (`:837`) y `expect(titled?.getAttribute("title")).toContain("-03:00")` (`:838`); `"formats recorded offsets and rejects unrepresentable dates"` verifica `expect(stashDate(stashEntry())).toContain("-03:00")` (`:842`) y el caso negativo `expect(stashDate(stashEntry({ recorded_at: "999999999999999999" }))).toBeNull()` (`:849-851`). Salida del runner en HEAD: `npm test && npm run typecheck && npm run lint` código 0 (`122 passed`, `1189 passed`, `tsc --noEmit`, `eslint . --max-warnings=0`). | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | Ejecutado por el runner en HEAD (no ejecutado por QA): `vitest run`, `Test Files 122 passed (122)`, `Tests 1189 passed (1189)`. |
| `npm run lint` | 0 | Ejecutado por el runner en HEAD (no ejecutado por QA): `eslint . --max-warnings=0`, sin errores ni advertencias. |
| `npm run typecheck` | 0 | Ejecutado por el runner en HEAD (no ejecutado por QA): `tsc --noEmit`, sin errores. |
| `npm test && npm run typecheck && npm run lint` | 0 | Ejecutado por el runner en HEAD (no ejecutado por QA): `vitest run` (`122 passed`, `1189 passed`), `tsc --noEmit` y `eslint . --max-warnings=0` en verde. |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | Perfil completo informado por el runner en `cobertura` con `codigo_salida: 0` (no ejecutado por QA; salida textual no adjunta en `salidas`). |

### Hallazgos

- Ninguno.

## Límites y gates pendientes

- En esta revisión de QA de tarea no se ejecutó ningún comando ni suite localmente; todos los resultados de comandos corresponden a las salidas y metadatos adjuntos por el runner en el HEAD de la entrega.
- El perfil completo (`npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace`) figura en `cobertura` con `codigo_salida: 0`, sin log textual adjunto en `salidas` (no afecta la aceptación de EL-28, que es únicamente frontend).
- Gates `Vxx-VERIFY` propuestos: Ninguno.

C1: PASS
C2: PASS

```json
{"dcl": "qa/1", "veredicto": "PASS", "criterios": [{"id": "C1", "resultado": "PASS", "responsable": "ninguno", "evidencia": "src/components/StashView/metadata.ts:5-7, src/components/StashView/StashSection.tsx:150, src/components/StashView/StashDetailPanel.tsx:102 y pruebas en src/components/StashView/StashView.test.tsx:828,836,843-848 verifican que fila e inspector usan formatCommitTime y manejan fechas no representables; runner pasó npm test && npm run typecheck && npm run lint con código 0", "accion": "ninguna"}, {"id": "C2", "resultado": "PASS", "responsable": "ninguno", "evidencia": "src/components/StashView/StashDetailPanel.tsx:101 y src/components/StashView/metadata.ts:10-18 exponen fecha, hora y desfase en title mediante stashDate; pruebas en src/components/StashView/StashView.test.tsx:837-838,842,849-851 lo verifican y el runner pasó npm test && npm run typecheck && npm run lint con código 0", "accion": "ninguna"}], "hallazgos": []}
```
