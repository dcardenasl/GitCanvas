# MV-21b — verificación independiente

**Veredicto: PASS**

**SHA revisado:** `c4347fd0d2aa7187dfcfa0ade5786257eb34ef3f`
**Baseline:** `80912471d498b10fd3f35c985f4ad12a3fed2ce9`
**Checkout revisado:** `/tmp/gitcanvas-mv21b-qa`, limpio.

## Resultado

C1–C6 pasan. QA revisó el diff y la matriz: aislamiento de credenciales, respuestas IPC
sin secretos, `State` privado exacto, selección REST por host, callbacks Git por proveedor
y alcance, rechazos de host y SSH, y agotamiento PAT+SSH.

Las evidencias entregadas para Rust, Clippy, formato, npm, typecheck, lint, doc-check,
bindings y `diff-check` son PASS. QA no reejecutó comandos ni modificó archivos.

## Procedencia y preservación

El manifiesto [`MV-21-procedencia.md`](../../../runs/2026-11-30-revision/MV-21-procedencia.md)
traza los diez archivos de la fuente a la candidata. El bundle Git de MV-3 fue verificado
y conserva la rama archivada con QA r1–r5; el tarball con SHA256 preserva eventos, etapas y
el único respaldo de código existente (intento 1). Los intentos 2–5 no tienen respaldos
de código disponibles; este límite queda explícito y no bloquea el requisito de preservar
los informes y registros verificables.

No quedan gates propuestos por QA. Este PASS permite integrar MV-21b conforme al flujo del
proyecto.
