# MV-21b — verificación independiente

**Veredicto: PARTIAL**  
**SHA revisado:** `c4347fd0d2aa7187dfcfa0ade5786257eb34ef3f`  
**Checkout exacto:** `/tmp/gitcanvas-mv21b-qa`, limpio. QA no ejecutó comandos ni modificó
archivos; revisó el diff y las salidas entregadas.

## Resultado

C1–C5 pasan en la revisión del código y pruebas: credenciales aisladas, respuestas IPC sin
secretos, `State` privado exacto, selección REST por host y callbacks Git por proveedor y
alcance, incluidos rechazos de host, SSH y agotamiento. C6 queda PARTIAL.

Las suites Rust, Clippy y fmt fueron reportadas como PASS. También se reportaron npm test,
typecheck, formato y doc-check, pero faltan salidas íntegras identificables de cada comando.
No se recibió evidencia de `npm run lint`, `git diff --exit-code -- src/bindings.ts` ni
`git diff --check`.

## Gates abiertos

- `V10-VERIFY-MV21B-PROCEDENCIA`: falta el manifiesto y respaldo requerido
  `runs/2026-11-30-revision/MV-21-procedencia.md` en el checkout revisado.
- `V10-VERIFY-MV21B-COMANDOS`: aportar salidas identificables para lint, bindings y
  diff-check.

La evidencia funcional no reemplaza estos gates. MV-21b no se marca PASS ni se integra por
este informe.
