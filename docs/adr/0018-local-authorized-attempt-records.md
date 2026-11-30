# ADR 0018: Local records for explicitly authorized attempts

## Status

Accepted — 2026-11-30. Scoped to GitCanvas's local DCL kit under David's
instruction to complete the authorized task branches. This decision does not
authorize an attempt beyond the existing ledger or claim compatibility with
DCL OS.

## Context

The local event and stage schemas limit `intento` to three. The existing
MV-3 authorization ledger permits a fifth global attempt, with no sixth
authorized. Representing that attempt as one would lose its identity;
writing five without changing the schemas would create invalid records.

The two record types also have different existing constraints. Session events
can identify a task attempt throughout its execution. Stage records permit
`intento >= 2` only for `correccion`; a QA stage uses one. Expanding the numeric
range alone does not make `qa,intento=5` valid. The local emitters validate
record structure, dates and uniqueness, but do not grant attempt authorization.

The durable concern is the meaning and compatibility of persisted process
records. Product IPC, Git data and credentials are outside this decision.

## Decision

**Bounded representation.** Expand the local `dcl.evento/1` and `dcl.etapa/1`
schemas to an absolute maximum of six. Ordinary attempts remain one through
three. Representing four through six requires independently established
authorization before execution. Event zero remains valid only for
`sesion_inicio`; stages still start at one. Reject values above six.

**Separate authorization.** A structurally valid record is not permission to
dispatch work. The coordinator must reconcile the existing task history and
authorization ledger before dispatch, and preserve the actual authorized
maximum. For MV-3 that maximum is five, despite the schema's capacity to
represent six. This change neither edits existing authorizations nor resets,
transfers or reconstructs historical consumption. Missing or contradictory
history must be reported rather than inferred as zero.

**Preserve stage semantics.** Keep the rule that stage ordinals of two or more
are restricted to `correccion`. Keep the existing stage uniqueness key,
including its conditional commit component. For global attempt five, task
events carry five and its correction stage carries five. An independent QA
stage retains one under the existing stage contract; that one is not a new
global attempt or a reset of the task counter. Do not submit a QA stage with
five or change all stage semantics implicitly.

**Explicit correlation.** Before dispatch, create a local manifest for the
global attempt and reference it through `ref_evidencia` from the associated
events and stages. Record the project and task, global ordinal, exact
authorization reference, authorized maximum, baseline SHA, and the mapping of
each role/session/stage to that global ordinal. Append the candidate SHA,
command evidence and independent QA result as they become known, preserving
prior revisions or an append-only history. Declare absent evidence as pending;
do not invent sessions, measurements or results. Preserve the manifest with
the task's local records when retiring its worktree. The manifest correlates
evidence; it does not become another source of authorization or another
counter. For MV-3 it must explicitly map `qa,intento=1` to global attempt five.

**Compatibility boundary.** Keep the current schema identifiers and record
fields: this is a local numeric-domain extension, not a claim of universal
compatibility. Existing valid records remain unchanged and readable by the
updated local kit. Older readers whose maximum is three reject new records
four through six. Identify the local kit revision in the manifest and use the
matching schemas for validation. Do not silently rewrite records, alter old
readers, or describe the extension as installed in DCL OS. Any future kit
refresh must reconcile this local adaptation explicitly.

**Verification.** Cover both validators and emitters with temporary-directory
tests: accepted boundary values; rejection above six, of booleans and negative
values; event-zero rules; corrections two through six; rejection of noncorrection
stages with ordinals above one; rejected emission without writes; duplicate
stage rejection; and validation of historical one-through-three records.
Exercise event five and correction five through emission and their respective
check commands. Verify that these operations do not change authorization or
historical backup files. Independently verify the manifest mapping and the
authorized task maximum before dispatch.

## Alternatives considered

- Renumber the fifth attempt as one: rejected because it obscures task history.
- Write five into the old format without validation: rejected because it leaves
  invalid evidence that the supported check commands cannot verify.
- Make every stage use the global ordinal: rejected for this repair because
  it changes the existing stage contract and requires a separate migration.
- Change DCL OS: outside this GitCanvas-only adaptation.

## Consequences

The authorized fifth attempt can be recorded without weakening the absolute
ceiling or changing the meaning of historical stages. Authorization remains
an operational check separate from record validation. Numeric validity alone
cannot prevent an unauthorized dispatch; evidence must not claim otherwise.

Older readers cannot validate the extended range. The local kit therefore
carries a documented compatibility difference, and manifests must remain
available with the evidence. The coordinator must distinguish the global
attempt ordinal from the QA stage ordinal when reporting or counting work.
An ADR acceptance and implementation review precede use of the new schemas.
