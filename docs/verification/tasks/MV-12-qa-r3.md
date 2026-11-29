## Veredicto: PASS

**Tarea:** MV-12
**Revisión:** 3 (reanudación tras QA r2, `docs/verification/tasks/MV-12-qa-r2.md`)
**Baseline revisado:** `93b4d96..64ac56f`
**Alcance:** Casos 42–47, 49 y 50 de la matriz; `isMarkdownPath`; reutilización de `markdownLinks.ts`; textos EN/ES; commit y marca en `TASKS.md`. Incluye las pruebas añadidas en r3 para H-A, H-B y H-C.

### Contexto recibido

- Plan y aceptación: aceptación en prosa del paquete y matriz 42–50 tal como la resume el paquete y el informe r1. No releí el plan en esta revisión.
- Diff y baseline: `93b4d96..64ac56f`. Desde r2 (`815b27e`→`64ac56f`), el commit `64ac56f` cambia solo `src/components/Markdown/Markdown.test.tsx` (+83/−6). El código del componente no cambió desde `815b27e`.
- Contexto adicional del entorno QA: ninguno. El árbol estaba limpio tras las pruebas (`git status` vacío).
- Nota de ejecución: los primeros intentos de `npm run …` salieron con código 1 por el alias a pnpm (`This project is configured to use npm`). No cuentan como resultado. Repetí los comandos con `command npm`, que es lo que indica el paquete. Los logs quedaron en `/private/tmp/claude-501/-Users-davidcardenas-Developer-Tauri-GitCanvas-worktrees-MV-12/384bfef8-c572-4cce-850f-55e91e8c1a36/scratchpad/`.

### Criterios de aceptación

| Criterio | Evidencia directa | Resultado |
|---|---|---|
| Caso 42: GFM (tablas, tareas, tachado, autolinks) | «renders GFM tables, task lists, strike-through and autolinks»: pasa. Comprueba `table`, `input[type=checkbox]`, `del` y botón del autolink | PASS |
| Caso 43: sin script/iframe/object/embed/style/img/form ni `on*` en el DOM; aviso de HTML | «keeps HTML inert…» (HTML en bloque) y «removes inline HTML from paragraphs and reports it» (`texto <img onerror=…> fin` y `<span onclick=x>a</span>`): ambos pasan. Comprueban DOM, `fetch` no llamado y el aviso con «HTML» | PASS |
| Caso 44: ningún `img` para relativas, remotas o `data:`; marcador con alt y destino | «shows every image…» (`file`) y «shows GitLab images…» (`release-gitlab`): pasan. Sin `img`; marcadores con alt y destino; sin `fetch` ni `openExternalUrl` | PASS |
| Caso 44 en GitHub (v0.9) | «keeps GitHub release images hidden as in v0.9»: pasa | PASS |
| Caso 45: https absoluto es botón y solo llama a `openExternalUrl` tras clic | «opens only absolute credential-free HTTPS links after activation»: pasa. Sin llamada antes del clic; tras el clic, `https://example.com/` | PASS |
| Caso 46: resto de esquemas y relativos como texto, sin botón | Mismo test: para cada caso (relativo, ancla, `mailto:`, `http:`, `javascript:`, con credenciales) comprueba texto y destino exacto en `.release-detail__link-text`, y que hay un único botón | PASS |
| Caso 47: ninguna llamada a `openExternalUrl` ni red al renderizar | Sin llamada antes del clic. `fetch` espiado en fixtures de HTML, imágenes (`file` y `release-gitlab`) y enlaces. Límite: el espía cubre solo el `fetch` global | PASS (con límite) |
| Caso 49: notas GitHub v0.9 con mismo render y enlaces | `ReleaseDetailView.test.tsx` (5/5) y `markdownLinks.test.ts` (5/5) pasan sin cambios. «preserves GitHub relative links…» pasa | PASS |
| Caso 50: notas GitLab con relativos como texto | «preserves GitHub relative links and shows GitLab relatives as text»: `../compare/v1` y `/uploads/image.png` aparecen con texto y destino exacto; 0 botones | PASS |
| `isMarkdownPath` | 8 casos pasan: `README.MD`, `notas.Markdown`, `folder/file.md`, `.markdown` sí; `readme.mdx`, `md.txt`, `folder.md/file`, cadena vacía no | PASS |
| MV-D27/D30/D31/D32 implementados; `markdownLinks.ts` reutilizado sin moverse | `git diff --stat 93b4d96..64ac56f` no lista `markdownLinks.ts`. `index.tsx` importa `resolveMarkdownLink`. `resolveAbsoluteHttps` acepta solo https y rechaza credenciales | PASS (inspección + pruebas) |
| Textos EN/ES | Claves `htmlNotShown` e `imageWithoutAlt` en `en/releases.json` y `es/releases.json`. Ninguna prueba renderiza el texto en ES | PASS (solo inspección) |
| Commit y marca en `TASKS.md` | `c76d511` contiene `[x]` en `TASKS.md:29` con el asunto exacto `refactor(ui): share a safe markdown renderer [MV-12]`. El hallazgo de ejecución está anotado | PASS |

### Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm run typecheck` (ejecutado como `command npm run typecheck`) | 0 | `tsc --noEmit` sin errores |
| `npm run lint` (`command npm`) | 0 | `eslint . --max-warnings=0` sin avisos |
| `npm run format:check` (`command npm`) | 0 | «All matched files use Prettier code style!» |
| `npm test` (`command npm`) | 0 | 109 archivos, 1016 pruebas, todas pasan. El fallo de `ARCHIVES.md` de r1 ya no aparece |
| `python3 .dcl/dcl.py doc-check` | 0 | «doc-check: todo en orden» |
| `npx vitest run src/components/Markdown src/components/TagsReleasesPanel --reporter=verbose` (adicional, dirigida) | 0 | 5 archivos, 35 pruebas, todas pasan |

Los comandos del paquete se ejecutaron por separado, no encadenados, para registrar cada código de salida.

### Hallazgos

- Ninguno bloqueante.
- **Baja (proceso): tres commits con el mismo asunto en la rama.** Evidencia: `c76d511`, `815b27e` y `64ac56f` llevan `refactor(ui): share a safe markdown renderer [MV-12]`. Impacto: la historia tiene varios commits para una tarea. La instrucción H-D de r3 pide integrarlos en `dev` como uno solo, y eso aún no ha ocurrido. QA no puede verificarlo en esta rama. Siguiente acción: el Constructor integra en `dev` como un solo commit sin reescribir la historia de `tarea/MV-12`. David aprueba la forma final.
- **Baja: espía de red parcial (caso 47).** Evidencia: solo se espía `fetch` global. Impacto: XHR u otras vías de red no quedan probadas en el renderizado. Siguiente acción: cubrir en la verificación de app real (gate abajo).
- **Cerrados desde r2 con evidencia directa:** H-A (`release-gitlab` con imagen relativa, remota y `data:`), H-B (HTML en línea dentro de párrafo) y H-C (texto y destino por enlace en casos 46 y 50). Cerrado también G1 de r1: `npm test` sale con 0.

### Límites y gates pendientes

- No ejecuté la app real, el webview ni E2E. `openExternalUrl` está simulado en las pruebas y el IPC real de Tauri no se verificó. Gate propuesto: `V10-VERIFY-OPEN-LINK-IPC`.
- No verifiqué visualmente temas claro y oscuro, ES/EN visibles ni la ventana mínima 940×600. Caso 51 y MV-D34 quedan fuera de esta tarea. Gate: `V10-VERIFY-MARKDOWN-VISUAL` (MV-16, ya propuesto como G4 en r1).
- Red al renderizar: el espía cubre solo `fetch` global. Gate propuesto: `V10-VERIFY-RENDER-NO-NETWORK` (el G3 de r1 sigue abierto en su parte de app real).
- Textos ES: no hay prueba de render en ES. Solo inspección de claves. Gate propuesto: `V10-VERIFY-MARKDOWN-I18N-ES` (baja).
- Esquemas de enlace distintos de `https:` (`vbscript:`, `file:`, `data:` como enlace): no hay prueba de componente para ellos. Quedan cubiertos por inspección de `resolveAbsoluteHttps`, que solo acepta https.
- Integración en `dev` (H-D): pendiente. Gate propuesto: `V10-VERIFY-MV12-SINGLE-COMMIT` (Mantenedor, antes del cierre de versión).
- Gates de r2 `V10-VERIFY-GITLAB-IMAGE-MARKER`, `V10-VERIFY-INLINE-HTML` y `V10-VERIFY-GITLAB-RELATIVE-TEXT`: cubiertos por pruebas automatizadas que pasan. Propongo no incorporarlos a `TASKS.md`.
- No hice prueba de mutación: no comprobé que las pruebas fallen si se rompe el componente. No modifiqué archivos, en línea con el modo de solo lectura.
