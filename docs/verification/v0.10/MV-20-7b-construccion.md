# MV-20-7b — evidencia de construcción

Este registro conserva evidencia observada por el Constructor. No emite veredicto QA.

## Criterios de aceptación

| Criterio | Prueba / comprobación | Evidencia observada |
|---|---|---|
| C1 — MV20-T1: `.md` y `.markdown` ofrecen Render/Código en Versión anterior y guardada, sin distinguir mayúsculas. | `vista_previa_markdown_en_stash_por_lado` en la suite focalizada. | Incluye `README.MD` y `guide.MARKDOWN`, verifica ambos lados y modos, contenido y petición por lado. Suite focal: 12/12 tests pasaron. |
| C2 — MV19-D04: estado omitido sin `role="region"` interno ni texto residual. | `stash_omitido_muestra_aviso_sin_render`, ahora con consulta de regiones anidadas dentro de la región del archivo y aserción del centinela `# residual content`. | Suite focal: 12/12 tests pasaron. Una primera consulta global de `region` falló porque la interfaz contiene regiones legítimas para listas y paneles; se acotó la aserción al contenedor `README.md`, y la nueva ejecución pasó. |
| C3 — MV20-T3: lectura Markdown de ambos lados no usa el worktree vivo. | `stash_lado_seleccionado_sin_worktree_vivo` y `vista_previa_markdown_en_stash_por_lado`. | Ambos casos conservan aserciones separadas `not.toHaveBeenCalled()` para `getWorktreeSnapshot` y `getWorktreeFileDiff`. La suite focal pasó. No se ejecutó una inyección temporal de llamadas para medir sensibilidad. |

## Comandos observados

| Comando | Resultado |
|---|---|
| `npm test -- src/components/StashView/StashView.test.tsx` | Código 0 en la ejecución final; 1 archivo y 12/12 tests pasaron. |
| `npm test && npm run lint` (`comandos.rapido`) | Código 0; 109 archivos y 1037/1037 tests pasaron; ESLint terminó con `--max-warnings=0`. |
| `npm run typecheck` | Código 0; `tsc --noEmit` terminó sin errores. |
| `npm run format:check` | Código 0; todos los archivos pasan Prettier. |
| `python3 .dcl/dcl.py doc-check` | Código 0 antes y después de crear este informe; salida final: `doc-check: todo en orden`. |

No se ejecutó `npm test && cargo test --workspace`; no forma parte de los comandos de aceptación entregados para esta tarea.
