# GitCanvas: Snapshot

> Actualizado: 2026-11-30 · Lo escribe `cerrar-sesion`; lo lee `abrir-sesion` y `./dcl hoy`.
> Mantenerlo corto: esto no es un registro, es la forma de retomar en frío.

## Dónde quedé

v0.9.0 está publicada. v0.10 está en curso; plan, ADR 0016/0017 y alcance aprobados. MV-13 y MV-14 están cerradas. MV-3 sigue abierta con QA r4 PARTIAL (C6 incompleto); el Director autorizó dos pruebas adicionales, pero el extra aún no está registrado. MV-15 sigue PARTIAL con C6 sin demostrar y MV-19 está planificada, bloqueada hasta integrar MV-15 con QA PASS y limpiar su worktree. `dev` está por delante de `origin/dev`. Esta sesión no cambió código; `radar/riesgos.md` y `runs/2026-11-30-revision/MV-3-director-r4.md` siguen sin seguimiento.

## Próximo paso

Retomar MV-3 solo cuando el ciclo DCL operativo admita el proveedor Codex que David indicó para Constructor y QA, con QA independiente y límite de presupuesto verificable; después exigir PASS C1–C6 antes de abrir MV-4. No empezar MV-19 mientras MV-15 no tenga QA PASS, integración y limpieza.

## Bloqueos

El launcher DCL disponible en `/Users/davidcardenas/Developer/dcl-os` aún rechaza Constructor y QA con Codex por ser el mismo proveedor. También limita por tiempo, pero no aplica un tope efectivo de tokens; la autorización del Director para el complemento MV-3 exige QA de proveedor distinto y un límite medible de 8k/6k. El launcher consultado no contiene el INW que David indicó haber completado.

## Decisiones pendientes de David

(ninguna para completar el plan v0.10; el alcance y el orden ya están aprobados.)

## Verificado y no verificado

- Verificado en esta sesión: `python3 .dcl/dcl.py doc-check` → `doc-check: todo en orden`; `TASKS.md`, QA r4 de MV-3 y QA r5 de MV-15; estado limpio de ambos worktrees de tarea; la instrucción vigente de David es Codex para todos los agentes. El launcher DCL actual impone proveedor distinto y solo un límite temporal. `sesion_inicio` se registró como `be376001a5e0a358`; el primer intento falló por rol inválido y no escribió evento.
- Verificado previamente: PR #24 y release v0.9.0 publicados; las suites documentadas para v0.9 pasaron según `docs/verification/v0.9.md`.
- No verificado: las suites de implementación no se ejecutaron; la autorización adicional de MV-3 no se registró ni se inició un ciclo; los informes/radar locales no se han integrado al historial; no se localizó en el launcher consultado la actualización INW mencionada por David.

## Comandos para retomar

```bash
git branch --show-current
git log --oneline -5
git status -sb
python3 .dcl/dcl.py doc-check
git status -sb
sed -n '20,45p' TASKS.md
```
