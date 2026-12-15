# MV-7 — verificación independiente

**Veredicto: PASS**  
**Baseline:** `8019de40426291d68c826e01fd9c9225ce8ddc16`.

La cobertura revisada verifica raíces separadas por proveedor, lectura de fixture v0.9,
límites compartidos por entradas y bytes, y concurrencia multiproceso. La prueba
`concurrent_provider_processes_purge_safely_while_readers_observe_complete_entries`
ejecuta escritores GitHub/GitLab y lectores en paralelo, impone timeout y comprueba que
las entradas finales estén completas y dentro del límite.

QA independiente emitió PASS para C1–C4. La dependencia MV-21b sigue registrada en
[MV-4](MV-4-qa.md).

**Seguimiento de dependencia (2026-12-03):** el gate histórico MV-21b referido arriba
quedó resuelto con QA PASS e integración en `dev`; véase [MV-21b](MV-21b-qa.md) y el
[manifiesto](../../../runs/2026-11-30-revision/MV-21-procedencia.md).
