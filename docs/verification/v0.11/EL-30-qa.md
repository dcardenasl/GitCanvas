## Veredicto: PASS

**Tarea:** EL-30
**Revisión:** 1
**Baseline revisado:** `a50caa0ad969bc0cd843896402378fac5e54cdee..766265f25873c0321d281e88a45107c2b428e227`
**Alcance:** `src/components/StashView/StashDetailPanel.tsx`, `src/components/StashView/StashView.css`, `src/components/StashView/StashView.test.tsx`

### Contexto recibido

- Plan y aceptación: EL-30 (Carril S, plan `v0.11`). El botón «Cerrar stash» del inspector de stash debe usar el mismo icono SVG de aspa que `release-detail__close`, oculto a lectores de pantalla, conservando su texto/nombre accesible, `data-stash-close`, comportamiento y foco actuales, sin alterar los botones «Volver al…».
- Diff y baseline: Commit inicial `a50caa0ad969bc0cd843896402378fac5e54cdee` hasta commit revisado `766265f25873c0321d281e88a45107c2b428e227`; el diff se restringe exactamente a los 3 archivos del alcance.
- Contexto adicional del entorno QA: Lectura en modo de solo lectura de los 3 archivos del alcance y de `src/components/TagsReleasesPanel/ReleaseDetailView.tsx` (líneas 268-278 y 350-360) y `src/components/TagsReleasesPanel/ReleaseDetailView.css` (líneas 67-81) para contrastar la paridad con `release-detail__close`. No se ejecutó ningún comando en esta sesión de QA.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | el botón «Cerrar stash» incluye el icono de aspa oculto a lectores de pantalla y conserva nombre accesible y comportamiento; Pruebas: `npm test && npm run typecheck && npm run lint`. | Código: `src/components/StashView/StashDetailPanel.tsx:83-94` añade la clase `stash-detail__close` y el mismo `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8m0-8-8 8" /></svg>` que `release-detail__close` en `ReleaseDetailView.tsx:268-278,350-360`, conservando `type="button"`, `data-stash-close`, `onClick={close}` y `{t("close")}`; `src/components/StashView/StashView.css:157-171` replica las reglas de `.release-detail__close` y `.release-detail__close svg` (`ReleaseDetailView.css:67-81`). Prueba y aserciones: `src/components/StashView/StashView.test.tsx:164-213` («paginates and opens metadata without choosing a file, retaining global selected metadata»), líneas 204-212: `screen.getByRole("button", { name: "Cerrar stash" })`, `expect(closeIcon?.getAttribute("aria-hidden")).toBe("true")`, `expect(closeButton.hasAttribute("data-stash-close")).toBe(true)`, `await userEvent.click(closeButton)`, `expect(activeNavigation().stash).toBeNull()` y `expect(document.activeElement?.hasAttribute("data-stash-row")).toBe(true)`. Salida del runner en HEAD: `npm test && npm run typecheck && npm run lint` código 0 (122 archivos de prueba, 1191 pruebas PASS; `tsc --noEmit` y `eslint . --max-warnings=0` sin errores ni avisos). | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | Ejecutado por el runner en HEAD: Vitest v5.0.0, 122 archivos de prueba aprobados (122), 1191 pruebas aprobadas (1191). |
| `npm run lint` | 0 | Ejecutado por el runner en HEAD: `eslint . --max-warnings=0` sin errores ni advertencias. |
| `npm run typecheck` | 0 | Ejecutado por el runner en HEAD: `tsc --noEmit` sin errores. |
| `npm test && npm run typecheck && npm run lint` | 0 | Ejecutado por el runner en HEAD: 122 archivos de prueba aprobados (122), 1191 pruebas aprobadas (1191); `tsc --noEmit` y `eslint . --max-warnings=0` exitosos. |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | Perfil completo reportado por el runner en `cobertura.fuentes_disponibles` con `codigo_salida: 0` (salida detallada no adjunta en `salidas`). |

### Hallazgos

- Ninguno.

## Observaciones no bloqueantes

- Ninguna.

## Límites y gates pendientes

- Revisión ejecutada en modo de solo lectura sin ejecutar comandos locales; todas las ejecuciones de pruebas, lint, typecheck y perfil completo corresponden a las salidas y códigos reportados por el runner en el paquete.
- No se inspeccionó el renderizado visual en una ventana Tauri en vivo (solo estructura DOM, atributos accesibles, paridad de SVG/CSS con `release-detail__close` y pruebas unitarias en jsdom/Vitest).
- Gates `Vxx-VERIFY` propuestos: ninguno.

C1: PASS

```json
{"dcl": "qa/1", "veredicto": "PASS", "criterios": [{"id": "C1", "resultado": "PASS", "responsable": "ninguno", "evidencia": "src/components/StashView/StashView.test.tsx:204-212 (prueba «paginates and opens metadata without choosing a file, retaining global selected metadata»), src/components/StashView/StashDetailPanel.tsx:83-94 y src/components/StashView/StashView.css:157-171; runner en HEAD con código 0 en npm test (122 archivos, 1191 pruebas), npm run typecheck y npm run lint", "accion": "ninguna"}], "hallazgos": []}
```
