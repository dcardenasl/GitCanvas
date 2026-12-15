## Veredicto: PARTIAL

**Tarea:** MV-12
**Revisión:** 2 (reanudación tras QA r1, `docs/verification/tasks/MV-12-qa.md`)
**Baseline revisado:** `93b4d96..815b27e`
**Alcance:** Casos 42–47, 49 y 50 de la matriz; `isMarkdownPath`; reutilización de `markdownLinks.ts`; i18n EN/ES; commit y marca en `TASKS.md`. Se ejecutaron los comandos del paquete y las pruebas dirigidas al componente. Los comandos se ejecutaron por separado para registrar cada código de salida.

### Contexto recibido

- Plan y aceptación: sección MV-12 de `docs/plan/2026-11-29-v0.10-implementacion.md` (matriz casos 42–60), más la aceptación en prosa del paquete.
- Diff y baseline: `93b4d96..815b27e`. Commits de la tarea: `c76d511` (implementación inicial) y `815b27e` (corrección de H2/H3 de r1), ambos con el asunto de la flecha. El último commit cambia `Markdown/index.tsx` (+13/−6) y `Markdown.test.tsx` (+23).
- Contexto adicional del entorno QA: ninguno. Árbol limpio antes y después de las pruebas (`git status` vacío). La salida verbose de vitest se redirigió a un archivo temporal fuera del proyecto.

### Criterios de aceptación

| Criterio | Evidencia directa | Resultado |
|---|---|---|
| Caso 42: GFM (tablas, tareas, tachado, autolinks) renderizado | `Markdown.test.tsx` › «renders GFM tables, task lists, strike-through and autolinks»: pasa | PASS |
| Caso 43: sin script/iframe/object/embed/style/img/form ni `on*` en el DOM; aviso de HTML | «keeps HTML inert and reports HTML nodes present in react-markdown 10»: pasa. Fixture en bloque HTML; comprueba DOM, `fetch` no llamado y texto con «HTML». Ver H-B (HTML en línea sin prueba) | PASS (solo HTML en bloque) |
| Caso 44: ningún `img` para relativas, remotas o `data:`; marcador con alt y destino (política `file`) | «shows every image as inert alt text with its destination»: pasa. Marcadores `local ./a.png`, `remote https://e.test/a.png`, `data data:image/png,x`; sin `fetch` ni `openExternalUrl` | PASS (política `file`) |
| Caso 44 para `release-gitlab` (MV-D32, pedido por H2) | Ninguna prueba usa `release-gitlab` con imágenes. Código: `index.tsx:171-172` muestra marcador para cualquier política salvo `release-github` | NO VERIFICADO (ver H-A) |
| Caso 45: https absoluto es botón y solo llama a `openExternalUrl` tras clic | «opens only absolute credential-free HTTPS links after activation»: pasa. Sin llamada antes del clic; tras clic, `https://example.com/` | PASS |
| Caso 46: relativos, anclas, `mailto:`, `http:`, `javascript:` y con credenciales como texto sin botón | Mismo test: pasa. Solo un botón en el DOM. El texto de cada esquema se comprueba con una regex global (`length > 0`), no por enlace (ver H-C) | PASS (aserción débil en texto) |
| Caso 47: ninguna llamada a `openExternalUrl` ni red al renderizar | Espía de `fetch` y `openExternalUrl` en los fixtures de HTML, imágenes, GitHub-imagen y enlaces (líneas 39–124 de la prueba). Cubre H3 de r1 | PASS (solo espía de `fetch` global) |
| Caso 49: notas GitHub v0.9 con mismo render y enlaces | `ReleaseDetailView.test.tsx` (5/5), `markdownLinks.test.ts` (5/5) pasan sin cambios. «keeps GitHub release images hidden as in v0.9»: pasa (imágenes ocultas, sin marcador). Cubre H2 de r1 | PASS |
| Caso 50: notas GitLab con relativos como texto, sin botón | «rejects relatives for GitLab»: pasa (`queryByRole("button")` es `null`). No comprueba que el texto aparezca (ver H-C) | PASS (aserción débil) |
| `isMarkdownPath`: `README.MD`, `notas.Markdown` sí; `readme.mdx`, `md.txt` no | 8 casos de `isMarkdownPath` en `Markdown.test.tsx`: pasan | PASS |
| MV-D27/D30/D31/D32 implementados; `markdownLinks.ts` reutilizado sin mover | `git diff --stat 93b4d96..815b27e` no lista `markdownLinks.ts`. `resolveAbsoluteHttps` solo acepta https y rechaza credenciales | PASS (inspección + pruebas) |
| Textos EN/ES | Claves `htmlNotShown` e `imageWithoutAlt` en `en/releases.json` y `es/releases.json`. Ninguna prueba las usa en ES | PASS (solo inspección) |
| Commit y marca en `TASKS.md` | `TASKS.md:29` tiene `[x]` y el asunto exacto `refactor(ui): share a safe markdown renderer [MV-12]`; el hallazgo de ejecución está anotado. Ver H-D | PASS |

### Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm run typecheck` | 0 | `tsc --noEmit` sin errores |
| `npm run lint` | 0 | `eslint . --max-warnings=0` sin avisos |
| `npm run format:check` | 0 | «All matched files use Prettier code style!» |
| `npm test` | 0 | 109 archivos, 1014 pruebas pasan. El fallo de `src/docs/trabajo.test.ts` de r1 ya no aparece en este HEAD |
| `python3 .dcl/dcl.py doc-check` | 0 | «doc-check: todo en orden» |
| `npx vitest run src/components/Markdown src/components/TagsReleasesPanel --reporter=verbose` (adicional, dirigida) | 0 | 5 archivos, 33 pruebas pasan |

### Hallazgos

- **H-A (media, bloquea PASS): caso 44 para `release-gitlab` sin prueba.** Evidencia: la prueba de imágenes usa solo `policy="file"` (`Markdown.test.tsx`, bloque «shows every image…»). H2 de r1 pedía fijar el marcador para `file` y `release-gitlab`. Impacto: el marcador de MV-D32 en notas GitLab no está verificado. Siguiente acción: el Constructor añade una prueba con `policy="release-gitlab"` con imagen relativa, remota y `data:`.
- **H-B (baja): HTML en línea sin prueba.** Evidencia: el fixture de HTML es una línea que empieza con `<script>`, así que CommonMark la trata como bloque HTML. No hay prueba con HTML dentro de un párrafo (`texto <img onerror=…> fin`). Impacto: `removeHtml` recorre los hijos, pero el comportamiento en línea no está fijado. Siguiente acción: añadir un fixture en línea al caso 43.
- **H-C (baja): aserciones de texto débiles en casos 46 y 50.** Evidencia: caso 46 usa `getAllByText(regex).length > 0`, que no comprueba cada esquema. Caso 50 solo comprueba la ausencia de botón. Impacto: que los relativos de GitLab se vean como texto con su destino no queda fijado. Siguiente acción: comprobar el texto y el destino de cada enlace.
- **H-D (baja, proceso): dos commits con el mismo asunto para una tarea.** Evidencia: `c76d511` y `815b27e` tienen el mismo asunto. MV-12 pide «una tarea = un commit». Impacto: la historia tiene dos commits para una tarea. Siguiente acción: David decide si lo deja así (la reanudación pedía un commit nuevo) o lo unifica antes del cierre. No reescribir historia sin su aprobación.

### Límites y gates pendientes

- No ejecuté la app real, webview ni E2E. `openExternalUrl` está simulado en las pruebas; el IPC real de Tauri no se verificó. Gate propuesto: `V10-VERIFY-OPEN-LINK-IPC`.
- No verifiqué visualmente (temas claro y oscuro, ES/EN visibles, ventana mínima 940×600). Caso 51 y MV-D34 quedan fuera de esta tarea. Gate: `V10-VERIFY-MARKDOWN-VISUAL` (pendiente de MV-16, ya propuesto en r1 como G4).
- Gate para H-A: `V10-VERIFY-GITLAB-IMAGE-MARKER`. Pendiente hasta que exista la prueba de `release-gitlab`.
- Gate para H-B: `V10-VERIFY-INLINE-HTML`. Pendiente de la prueba de HTML en línea.
- Gate para H-C: `V10-VERIFY-GITLAB-RELATIVE-TEXT`. Pendiente de aserciones de texto por enlace.
- Cerrados desde r1: G1 (ARCHIVES, `npm test` sale con 0), G2 (imágenes GitHub ocultas, fijado por prueba). G3 (sin red en renderizado) queda cubierto para HTML, imágenes y enlaces; el caso `release-gitlab` depende de H-A.
- Límite de la prueba de red: el espía es el `fetch` global. No cubre otras vías de red (por ejemplo, XHR); no es evidencia de ausencia total de red.
