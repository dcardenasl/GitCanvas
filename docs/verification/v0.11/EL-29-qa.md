## Veredicto: PASS

**Tarea:** EL-29
**Revisión:** 1
**Baseline revisado:** `3904669e18006f53351c36c2b4b9bb506864127c..4b2a7ebd4aff0a9a181b6fd4e645d6dba8ecd699`
**Alcance:** Revisión de QA en modo solo lectura sobre los archivos del commit `4b2a7ebd4aff0a9a181b6fd4e645d6dba8ecd699` (`src/components/TagsReleasesPanel/TagsReleasesPanel.tsx`, `src/components/TagsReleasesPanel/TagsReleasesPanel.test.tsx`, `src/i18n/locales/es/releases.json`, `src/i18n/locales/en/releases.json`, `src/state/repoSetup.ts`, `src/state/repoSetup.test.tsx`, más verificación de claves en `src/state/releases.ts` sin cambios en el diff).

### Contexto recibido

- Plan y aceptación: EL-29 (Carril S, plan `v0.11`, depende de EL-28) con criterios C1 (`UnsupportedSource` muestra aviso neutro `role="status"` traducido, sin alerta ni botón de reintentar, sin alterar otros errores) y C2 (al conectar `origin` se invalidan las consultas de releases del repositorio).
- Diff y baseline: diff completo del paquete entre `3904669e18006f53351c36c2b4b9bb506864127c` y `4b2a7ebd4aff0a9a181b6fd4e645d6dba8ecd699`, más salidas del runner en el HEAD de la entrega.
- Contexto adicional del entorno QA: lectura directa (solo lectura) de los 7 archivos del alcance y de `src/components/TagsReleasesPanel/TagsReleasesPanel.css` para confirmar números de línea, estilos neutros de `.tags-releases-panel__notice` y coincidencia exacta de claves de consulta en `src/state/releases.ts`. No se ejecutó ningún comando en esta revisión.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | con `UnsupportedSource` no hay alerta ni botón de reintentar y sí un aviso de estado traducido; Pruebas: `npm test && npm run typecheck && npm run lint`. | Código: `src/components/TagsReleasesPanel/TagsReleasesPanel.tsx:56` (`unsupportedSource`), `:102-106` (`<p className="tags-releases-panel__notice" role="status">{t("unsupportedSource")}</p>`), `:107-111` (`!unsupportedSource` oculta `role="alert"`), `:112-123` (`!unsupportedSource` oculta el botón de reintentar); traducciones en `src/i18n/locales/es/releases.json:6` y `src/i18n/locales/en/releases.json:6`; estilo neutro (`--ink-muted`) en `src/components/TagsReleasesPanel/TagsReleasesPanel.css:104-110`. Prueba: `src/components/TagsReleasesPanel/TagsReleasesPanel.test.tsx:220-231` (`shows a neutral status instead of an error for an unsupported source`), aserciones `expect(screen.queryByRole("alert")).toBeNull()` (`:226`), `expect(screen.queryByRole("button", { name: /Reintentar/ })).toBeNull()` (`:227`) y `expect(screen.getByText(/no tiene un proveedor de releases compatible/)).toBeTruthy()` (`:228-230`). Salidas del runner: `npm test` (122/122 archivos, 1191/1191 tests, código 0), `npm run typecheck` (código 0), `npm run lint` (código 0). | PASS | no |
| C2 | tras conectar `origin` la consulta de releases del repositorio queda invalidada; Pruebas: `npm test && npm run typecheck && npm run lint`. | Código: `src/state/repoSetup.ts:225-236` (`invalidateReleaseQueries` invalida `["releases", repositoryPath]`, `["cached-releases", repositoryPath]` y `["release-source", repositoryPath]`, coincidentes con `src/state/releases.ts:17-18,174`) invocado desde `useConnectOrigin` en `onSuccess` (`src/state/repoSetup.ts:248-255`). Prueba: `src/state/repoSetup.test.tsx:158-180` (`invalidates the release queries after connecting origin`), aserción `expect(queryClient.getQueryState(["releases", "/r"])?.isInvalidated).toBe(true)` (`:175-179`). Salidas del runner: `npm test` (122/122 archivos, 1191/1191 tests, código 0), `npm run typecheck` (código 0), `npm run lint` (código 0). | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | Reportado por el runner en `salidas`: Vitest v5.0.0, 122 passed (122) archivos, 1191 passed (1191) tests. |
| `npm run lint` | 0 | Reportado por el runner en `salidas`: `eslint . --max-warnings=0` sin errores ni advertencias. |
| `npm run typecheck` | 0 | Reportado por el runner en `salidas`: `tsc --noEmit` sin errores. |
| `npm test && npm run typecheck && npm run lint` | 0 | Reportado por el runner en `salidas`: 122/122 archivos, 1191/1191 tests, `tsc --noEmit` y `eslint . --max-warnings=0` en verde. |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | Reportado por el runner en `cobertura` (`perfil_completo`, código de salida 0; sin salida detallada adjunta en `salidas`). |

### Hallazgos

- Ninguno

## Observaciones no bloqueantes

- En `src/components/TagsReleasesPanel/TagsReleasesPanel.test.tsx:228-230`, la prueba verifica la presencia del texto traducido mediante `getByText`, sin comprobar explícitamente `role="status"` (aunque el componente sí lo declara en `src/components/TagsReleasesPanel/TagsReleasesPanel.tsx:103`).
- En `src/state/repoSetup.ts:229-233`, `invalidateReleaseQueries` duplica los literales de las claves `["releases", ...]`, `["cached-releases", ...]` y `["release-source", ...]` en lugar de reutilizar `releaseQueryKey` desde `src/state/releases.ts`; actualmente coinciden de forma exacta, pero conviene mantenerlos sincronizados si cambian las claves en `releases.ts`.

## Límites y gates pendientes

- QA no ejecutó comandos ni suites en esta revisión (modo de solo lectura según procedimiento de QA de tarea); todos los resultados de `Suites` corresponden a ejecuciones previas del runner recibidas en `salidas` y `cobertura`.
- El `perfil_completo` (`npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace`) figura con `codigo_salida: 0` en `cobertura`, pero su salida textual completa no vino adjunta en `salidas`.
- No se proponen gates `Vxx-VERIFY` pendientes para EL-29: los criterios C1 y C2 cuentan con evidencia automatizada directa en `salidas`.

C1: PASS
C2: PASS

```json
{"dcl": "qa/1", "veredicto": "PASS", "criterios": [{"id": "C1", "resultado": "PASS", "responsable": "ninguno", "evidencia": "src/components/TagsReleasesPanel/TagsReleasesPanel.tsx:56,102-123; src/components/TagsReleasesPanel/TagsReleasesPanel.test.tsx:220-231 ('shows a neutral status instead of an error for an unsupported source', aserciones en lineas 226-230); src/i18n/locales/es/releases.json:6 y src/i18n/locales/en/releases.json:6; salidas del runner: npm test (122/122 archivos, 1191/1191 tests, codigo 0), npm run typecheck (codigo 0), npm run lint (codigo 0).", "accion": "ninguna"}, {"id": "C2", "resultado": "PASS", "responsable": "ninguno", "evidencia": "src/state/repoSetup.ts:225-236,248-255; src/state/repoSetup.test.tsx:158-180 ('invalidates the release queries after connecting origin', asercion en lineas 175-179); claves alineadas con src/state/releases.ts:17-18,174; salidas del runner: npm test (122/122 archivos, 1191/1191 tests, codigo 0), npm run typecheck (codigo 0), npm run lint (codigo 0).", "accion": "ninguna"}], "hallazgos": []}
```
