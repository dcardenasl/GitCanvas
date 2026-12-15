# MV-11 — verificación independiente

**Veredicto: PASS**  
**Baseline:** `56d83f3..e293f605e1c72615dd82a42883b632dc32416e8e`  
**Alcance:** casos 20, 24, 25, 28, 31 y 50; detalle GitLab por capacidades.

| Criterio | Resultado | Evidencia revisada |
|---|---|---|
| C1. Último publicado excluye releases próximos | PASS | Pruebas de detalle GitLab verifican la etiqueta y que `upcoming` no la recibe. |
| C2. Tag remoto GitLab se puede traer explícitamente | PASS | Prueba verifica que aparece «Traer v1.0.0» cuando falta el tag local. |
| C3. GitHub no ofrece acción de tag remoto | PASS | `remote_tag_detail: false` oculta el botón. |
| C4. Adjuntos externos abren tras clic y no se descargan | PASS | Prueba verifica ausencia de descarga y llamada a `openExternalUrl` tras clic. |
| C5. Acciones sin capacidad no aparecen | PASS | Descarga y tamaño se ocultan al apagar `asset_download` y `asset_size`. |
| C6. Enlace relativo GitLab queda como texto inerte | PASS | Prueba confirma texto visible sin botón para `../compare/...`. |

**Evidencia de suites recibida:** `cargo test --workspace`, Clippy estricto,
`cargo fmt --all --check`, `npm test` (1.049 pruebas/110 archivos), typecheck,
Prettier y `doc-check`, todos con código 0. Pruebas dirigidas de UI: 22 PASS.
QA no ejecutó comandos.

**Límite:** `npm run lint` completo incluye artefactos de `.dcl/respaldos` y produjo
13.828 errores; ESLint dirigido pasó. No quedan gates de aceptación para MV-11.
