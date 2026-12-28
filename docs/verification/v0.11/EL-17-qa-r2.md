## Veredicto: PASS

**Tarea:** EL-17
**Revisión:** 2
**Baseline revisado:** `99b9069158948b526edb4191e77df94fb345c73f..0d22a307f98d0d9a003a6ba9180cd07373670307`
**Alcance:** Criterios C1 y C2 de la aceptación de EL-17, con revisión del diff y lectura de los archivos citados. No es verificación de versión.

### Contexto recibido

- Plan y aceptación: EL-17, carril S, "Diálogos de stash fuera del encabezado de la barra lateral". Criterios (1) y (2), con sus pruebas, tomados del paquete.
- Diff y baseline: diff entregado (`@texto-literal-1`) sobre `99b9069..0d22a30`. Archivos leídos para confirmar líneas: `src/components/StashView/StashActions.tsx`, `src/components/StashView/SaveStashDialog.tsx`, `src/components/StashView/StashActions.test.tsx`.
- Contexto adicional del entorno QA: ninguno. No ejecuté comandos; solo lectura de archivos con herramientas de lectura. Las salidas de las pruebas son las que adjuntó el runner en `salidas`.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | una prueba comprueba que el diálogo de guardar abierto desde la cabecera no desciende de `.sidebar__label`; Pruebas: `npm test && npm run typecheck && npm run lint`. | Prueba `src/components/StashView/StashActions.test.tsx:396-416`, «mounts the save dialog outside .sidebar__label». Renderiza `StashActions variant="header"` dentro de `<div className="sidebar__label">`, abre «Guardar cambios como stash» y aserta en la línea 411: `expect(dialog.closest(".sidebar__label")).toBeNull()`. La aserción discrimina: si el diálogo quedara dentro de la cabecera, `closest` devolvería el contenedor y la prueba fallaría. El código lo garantiza en `src/components/StashView/StashActions.tsx:148-159`, donde el diálogo de guardar se monta con `createPortal(..., document.body)`. Salidas del runner: `npm test` 119 archivos / 1162 pruebas en verde; `npm run typecheck` código 0; `npm run lint` código 0 (`--max-warnings=0`). | PASS | no |
| C2 | el campo de mensaje usa las clases de campo comunes; Pruebas: `grep -q 'remote-dialog__input' src/components/StashView/SaveStashDialog.tsx && npm test`. | Código: `src/components/StashView/SaveStashDialog.tsx:54` aplica `className="remote-dialog__field"` a la etiqueta y `src/components/StashView/SaveStashDialog.tsx:59` `className="remote-dialog__input"` al `<input>`; el `<p>` envolvente se elimina, así que la etiqueta apila como los demás formularios. Prueba: `src/components/StashView/StashActions.test.tsx:412-414`, aserta `expect(screen.getByLabelText("Mensaje").className).toContain("remote-dialog__input")`. Esta aserción es la que comprueba el render; el `grep` solo confirma que la cadena aparece en el archivo. Salidas del runner: `grep -q 'remote-dialog__input' …` código 0; `npm test` en verde. | PASS | no |

## Suites

Ninguna suite fue ejecutada por mí en esta revisión. Las filas siguientes son las salidas que adjuntó el runner, registradas tal cual.

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` (perfil completo, ejecutado por el runner antes de QA) | 0 | Salida con binarios de prueba de `tests/*.rs` y doc-tests de `gitcanvas_lib` y `gitcanvas_core`. La salida adjunta no incluye líneas de resumen de `cargo test` (`test result`); el código 0 es lo único que demuestra. No se usa como evidencia de C1 ni C2. |
| `npm test` (runner, en el HEAD de la entrega) | 0 | Test Files 119 passed (119); Tests 1162 passed (1162). |
| `npm run typecheck` (runner) | 0 | `tsc --noEmit` sin errores. |
| `npm run lint` (runner) | 0 | `eslint . --max-warnings=0` sin avisos. |
| `grep -q 'remote-dialog__input' src/components/StashView/SaveStashDialog.tsx` (runner) | 0 | Sin salida; la cadena está presente. |
| `npm test && npm run typecheck && npm run lint` (runner) | 0 | Las tres etapas en verde, con los mismos resultados que las filas anteriores. |
| `grep -q 'remote-dialog__input' src/components/StashView/SaveStashDialog.tsx && npm test` (runner) | 0 | `grep` sin salida y `npm test` en verde (119 archivos / 1162 pruebas). |

### Hallazgos

- Ninguno bloqueante. Ambos criterios cumplen su prueba y el código del diff no tiene defectos visibles dentro de la aceptación.

## Observaciones no bloqueantes

- **Archivos del diseño sin cambios:** el diseño de EL-17 lista `src/components/StashView/StashSection.tsx` y `src/components/StashView/StashView.css` como archivos afectados, pero el diff no los toca. El desplazamiento de mayúsculas y espaciado queda resuelto por el portal, no por CSS. No es un criterio; lo dejo anotado para que el Constructor confirme que no faltaba un cambio.
- **Foco al cerrar:** el diseño pide que el foco vuelva al botón de tres puntos. `src/components/StashView/StashActions.tsx:71-77` lo implementa en `close()`, pero ninguna prueba del diff lo comprueba. No está en la aceptación, así que no bloquea.
- **Diálogo de descarte sin prueba de portal:** el diálogo de descarte (`StashActions.tsx:160-184`) también se monta en `document.body`, pero no hay prueba que compruebe que queda fuera de `.sidebar__label`.
- **`BranchFromStashDialog` sin portal:** `src/components/StashView/StashActions.tsx:316-327` sigue dentro de `.stash-actions__status`. Si ese bloque aparece en la cabecera, el mismo problema de herencia podría repetirse. No hay evidencia de que esté en la cabecera.
- **Fuerza de la prueba C2 en `grep`:** el `grep` solo confirma presencia textual. La comprobación real del render es la aserción de `StashActions.test.tsx:412-414`.

## Límites y gates pendientes

- No verifiqué visualmente en una ventana real ni el estilo heredado de `.sidebar__label`; solo la pertenencia del nodo al DOM mediante la prueba. Gate propuesto: **V11-VERIFY (EL-17: revisión visual de la cabecera con el diálogo de guardar abierto)**.
- No verifiqué que el foco vuelva al botón de tres puntos al cerrar el diálogo. Gate propuesto: **V11-VERIFY (EL-17: prueba de foco al cerrar el diálogo de guardar y el de descarte desde la cabecera)**.
- No verifiqué el portal del diálogo de descarte ni `BranchFromStashDialog`. Gate propuesto: **V11-VERIFY (EL-17: cobertura de portal para descarte y para el diálogo de ramificación)**.

C1: PASS
C2: PASS

```json
{"dcl": "qa/1", "veredicto": "PASS", "criterios": [{"id": "C1", "resultado": "PASS", "responsable": "ninguno", "evidencia": "src/components/StashView/StashActions.test.tsx:396-416 (prueba «mounts the save dialog outside .sidebar__label», aserción en línea 411: expect(dialog.closest(\".sidebar__label\")).toBeNull()); src/components/StashView/StashActions.tsx:148-159 (createPortal a document.body); salidas del runner: npm test 1162/1162, typecheck 0, lint 0", "accion": "ninguna"}, {"id": "C2", "resultado": "PASS", "responsable": "ninguno", "evidencia": "src/components/StashView/SaveStashDialog.tsx:54 (label.remote-dialog__field) y :59 (input.remote-dialog__input); src/components/StashView/StashActions.test.tsx:412-414 (expect(screen.getByLabelText(\"Mensaje\").className).toContain(\"remote-dialog__input\")); salida del runner: grep código 0", "accion": "ninguna"}], "hallazgos": []}
```
