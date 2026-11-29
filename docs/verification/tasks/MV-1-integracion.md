# MV-1: integración en dev

**Decisión del director estratégico, 2026-11-29.** MV-1 usó los 6 intentos de `dcl ciclo` que
permite el protocolo de reanudación (punto 8). Los intentos 1 a 4 fallaron por el entorno (cuota de
Claude; QA Antigravity headless que no ejecuta comandos, punto 10) o por flechas de commit. Los QA r4
y r5 (Claude, con ejecución real) dieron FAIL por hallazgos documentales que se corrigieron en
`e452c1e` y `b502ff8`. El intento 7 no contó: fue un corte de entorno (el worktree no tenía
`node_modules` y el hook no pudo correr; punto 9). El director instaló las dependencias con
`npm ci` y commiteó en `b502ff8` el cambio que el Constructor había dejado listo.

**QA que habilita la integración:** `MV-1-qa-r6.md`, Claude (`claude-haiku-5-5`), ejecución
`49fd6bed9c0fa748` de `dcl agente --rol qa`, sobre `dev...b502ff8`, con comandos ejecutados por
el propio QA. Veredicto: **PASS**. Como la ejecución viene de `dcl agente` y no de `dcl ciclo`, el
comando `worktree integrar` no la acepta. El kit de GitCanvas tampoco tiene ese comando, así que
la integración sigue el procedimiento manual de `commit-flow` («Integrating a task branch into
`dev`»): merge de `dev` en la rama, `comandos.completo` una vez, squash en `dev` y comprobación
de que el árbol coincide.

**Gate abierto:** `V010-VERIFY-MV1-DOCS`. Falta repetir el contraste con docs.gitlab.com antes de MV-17.
