## Veredicto: PARTIAL

**Tarea:** MV-12
**Revisión:** 1 (la revisión recibida en esta sesión; el paquete no indica ronda)
**Baseline revisado:** `bb768880286f619dd97f59354943e73d3d71b2ec..c76d511c7ababbcdb45fdac1d436b435b9e5cb0d`
**Alcance:** Casos 42–47, 49 y 50 de la matriz; `isMarkdownPath`; reutilización de `markdownLinks.ts`; i18n EN/ES; commit y marca en `TASKS.md`. Se ejecutaron los comandos del paquete y pruebas dirigidas al componente. No se revisó la suite completa más allá de lo que devuelve `npm test`.

### Contexto recibido

- Plan y aceptación: `docs/plan/2026-11-29-v0.10-implementacion.md`, sección MV-12, decisiones MV-D26 a MV-D32 y matriz (casos 42–50, líneas 437–445). El paquete añade la aceptación en prosa.
- Diff y baseline: `bb768880..c76d511`. Un único commit `c76d511 refactor(ui): share a safe markdown renderer [MV-12]` con 7 archivos. El asunto coincide con la flecha de `TASKS.md`.
- Contexto adicional del entorno QA: ninguno. Se ejecutó en el worktree `/Users/davidcardenas/Developer/Tauri/GitCanvas-worktrees/MV-12`. Antes de las pruebas el árbol estaba limpio y lo sigue estando después.

### Criterios de aceptación

| Criterio | Evidencia directa | Resultado |
|---|---|---|
| Caso 42: GFM (tablas, tareas, tachado, autolinks) renderizado | `Markdown.test.tsx` › «renders GFM tables, task lists, strike-through and autolinks»: pasa. Comprueba `table`, `input[type=checkbox]`, `del` y botón del autolink | PASS |
| Caso 43: sin script/iframe/object/embed/style/img/form ni `on*` en el DOM; aviso de HTML | «keeps HTML inert and reports HTML nodes present in react-markdown 10»: pasa. Comprueba el DOM, que `fetch` no se llame y que aparezca el texto con «HTML». Confirma que el plugin remark detecta nodos `html` sin `rehype-raw` | PASS |
| Caso 44: ningún `img` para relativas, remotas o `data:`; marcador con alt y destino | «shows every image as inert alt text with its destination»: pasa. Marcadores `local ./a.png`, `remote https://e.test/a.png`, `data data:image/png,x` | PASS |
| Caso 45: https absoluto es botón y solo llama a `openExternalUrl` tras clic | «opens only absolute credential-free HTTPS links after activation»: pasa. Sin llamada antes del clic; tras el clic, `https://example.com/` | PASS |
| Caso 46: relativos, anclas, `mailto:`, `http:`, `javascript:` y con credenciales como texto sin botón | Mismo test: pasa. Solo hay un botón en el DOM, y el resto aparece como texto con su destino | PASS |
| Caso 47: ninguna llamada a `openExternalUrl` ni red al renderizar | `openExternalUrl` no se llama antes del clic (mismo test). La red se comprueba solo en el caso HTML (`fetch` espiado). No hay prueba de red para enlaces ni imágenes | PASS (cobertura parcial, ver H3) |
| Caso 49: notas GitHub v0.9 con mismo render y enlaces | Enlaces: `ReleaseDetailView.test.tsx` (5/5) y `markdownLinks.test.ts` (5/5) pasan sin cambios; «preserves GitHub relative-link behavior» pasa. Render: el código base usaba `img: () => null` en GitHub y ahora usa marcador de texto (`Markdown/index.tsx:171`) | PARTIAL, ver H2 |
| Caso 50: notas GitLab con relativos como texto | «rejects relatives for GitLab»: pasa (`queryByRole("button")` es `null`) | PASS |
| `isMarkdownPath`: `README.MD` y `notas.Markdown` sí; `readme.mdx` y `md.txt` no | Pruebas `isMarkdownPath` (8 casos): pasan | PASS |
| MV-D27/D30/D31/D32 implementados; `markdownLinks.ts` reutilizado sin mover | Inspección del diff: `markdownLinks.ts` no aparece modificado; `resolveAbsoluteHttps` solo acepta https y rechaza credenciales (vía `resolveMarkdownLink`) | PASS (inspección) |
| Textos EN/ES | Claves `htmlNotShown` e `imageWithoutAlt` presentes en `en/releases.json` y `es/releases.json` | PASS (inspección) |
| Commit y `TASKS.md` | Un commit; asunto igual a la flecha; `[x]` marcado y hallazgo anotado en el mismo commit | PASS |

### Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm run typecheck` (`tsc --noEmit`) | 0 | Sin errores |
| `npm run lint` (`eslint . --max-warnings=0`) | 0 | Sin avisos |
| `npm run format:check` (`prettier --check .`) | 0 | Todos los archivos con el estilo |
| `npm test` (`vitest run`) | 1 | 1013 pruebas: 1012 pasan, 1 falla. Falla `src/docs/trabajo.test.ts` › ARCHIVES.md › «archives every published version from v0.8 on»: `expected [9] to deeply equal []` (la versión 9 no está archivada) |
| `python3 .dcl/dcl.py doc-check` | 0 | «todo en orden» |
| Adicional: `npx vitest run src/components/Markdown src/components/TagsReleasesPanel --reporter=verbose` | No registrado con precisión (la salida se canalizó y el código no se capturó) | 5 archivos y 32 pruebas, todas pasan |

Nota: el comando del paquete encadena con `&&`, así que en una sola ejecución se detendría en `npm test`. Lo ejecuté cada comando por separado para que `doc-check` también quedara registrado.

### Hallazgos

- **H1 (media, fuera del alcance de MV-12): `npm test` sale con código 1.** Evidencia: falla `src/docs/trabajo.test.ts` (ARCHIVES.md, versión 9). Impacto: el gate completo del paquete no queda en verde en este commit. El diff no toca `ARCHIVES.md`, `src/docs/` ni `package.json` (comprobado con `git diff --stat`), así que la falla es heredada del baseline. Esta inferencia no está confirmada: no ejecuté la prueba en `bb768880`. Siguiente acción: el Mantenedor decide si acepta el fallo como previo o lo resuelve en otra tarea; ver gate G1.

- **H2 (media, requiere decisión): caso 49 pide «mismo render» que v0.9, pero las imágenes de las notas GitHub cambian.** Evidencia: en el base, `ReleaseDetailView.tsx:391` tenía `img: () => null` (las imágenes no se mostraban). Ahora `SafeMarkdown` renderiza un marcador de texto con alt y destino para todas las notas, incluidas las de GitHub (`Markdown/index.tsx:171`). MV-D32 lo exige en general, pero ninguna prueba cubre el render de imágenes en notas GitHub. Impacto: diferencia visible respecto a v0.9 que no está verificada. Siguiente acción: David o el Arquitecto confirman si el marcador también aplica a GitHub. Si no, el Constructor añade una política que oculte imágenes en `release-github` y una prueba.

- **H3 (baja): la prueba de no-red del caso 47 es parcial.** Evidencia: `fetch` solo se espía en el caso HTML; no hay aserción de red para imágenes ni enlaces. Impacto: la afirmación de «ninguna petición al renderizar» solo queda probada en un fixture. Siguiente acción: el Constructor añade la aserción de red a los fixtures de imágenes y enlaces.

### Límites y gates pendientes

- **G1 — `V10-VERIFY-ARCHIVES-V09`:** confirmar que `ARCHIVES.md` registra la versión 9 publicada y que `npm test` sale con 0 antes del cierre de versión. Lo verifica el Mantenedor o la tarea que corrija ARCHIVES.
- **G2 — `V10-VERIFY-GITHUB-NOTES-IMAGES`:** confirmar que las notas GitHub de v0.9 muestran marcador de imagen (cambio aceptado) o se ocultan como antes. Lo decide David o el Arquitecto.
- **G3 — `V10-VERIFY-RENDER-NO-NETWORK`:** comprobar que renderizar cualquier fixture (imágenes, enlaces, HTML) no genera peticiones de red ni llamadas a `openExternalUrl`. Verificado solo en el caso HTML y en el caso de enlaces antes del clic.
- **G4 — `V10-VERIFY-MARKDOWN-VISUAL`:** no verificado en navegador o webview: apariencia de la vista en ambos temas, idiomas ES y EN visibles, y ventana mínima 940×600 (MV-D34). Pertenece a MV-16. No ejecuté ninguna comprobación visual.
- No ejecuté la prueba ARCHIVES en el baseline (ver H1).
- No ejecuté E2E ni pruebas con la app real.
