"""Regression tests for GitCanvas's local DCL attempt-record compatibility."""

from __future__ import annotations

import importlib.util
import shutil
import sys
import tempfile
import unittest
from datetime import datetime, timezone
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
SPEC = importlib.util.spec_from_file_location("gitcanvas_dcl", ROOT / ".dcl" / "dcl.py")
if SPEC is None or SPEC.loader is None:
    raise RuntimeError("could not load the local DCL module")
DCL = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = DCL
SPEC.loader.exec_module(DCL)


class AuthorizedAttemptRecordTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        dcl_dir = self.root / ".dcl"
        dcl_dir.mkdir()
        shutil.copy(ROOT / ".dcl" / "evento.schema.json", dcl_dir)
        shutil.copy(ROOT / ".dcl" / "etapa.schema.json", dcl_dir)
        self.event_schema = DCL.evento_schema_cargar(self.root)
        self.stage_schema = DCL.etapa_schema_cargar(self.root)
        self.session_path, self.session_record = DCL.evento_emitir(
            self.root,
            self.event_schema,
            tipo="sesion_inicio",
            proyecto="gitcanvas",
            herramienta="codex",
            rol="constructor",
            tarea="MV-3",
            ahora=datetime(2026, 11, 30, tzinfo=timezone.utc),
        )
        self.session = self.session_record["sesion"]

    def tearDown(self) -> None:
        self.temp.cleanup()

    def emit_event(self, attempt: int) -> None:
        DCL.evento_emitir(
            self.root,
            self.event_schema,
            tipo="tarea_inicio",
            proyecto="gitcanvas",
            herramienta="codex",
            rol="constructor",
            tarea="MV-3",
            intento=attempt,
            sesion=self.session,
            ahora=datetime(2026, 11, 30, tzinfo=timezone.utc),
        )

    def emit_stage(self, *, stage: str, attempt: int, session: str | None = None):
        return DCL.etapa_emitir(
            self.root,
            self.stage_schema,
            proyecto="gitcanvas",
            version="v0.10",
            tarea="MV-3",
            etapa=stage,
            rol="constructor" if stage == "correccion" else "qa",
            herramienta="codex",
            sesion=session or self.session,
            intento=attempt,
            resultado="completado",
            ahora=datetime(2026, 11, 30, tzinfo=timezone.utc),
        )

    def test_event_checker_accepts_ordinary_and_authorized_boundaries(self) -> None:
        for attempt in (1, 3, 4, 5, 6):
            with self.subTest(attempt=attempt):
                self.emit_event(attempt)

        failures, read = DCL.evento_check([self.session_path], self.event_schema)
        self.assertEqual((failures, read), ([], 6))

    def test_event_checker_rejects_out_of_range_bool_and_zero_outside_session_start(self) -> None:
        template = dict(self.session_record)
        template["tipo"] = "tarea_inicio"
        for attempt in (-1, 7, True, 0):
            with self.subTest(attempt=attempt):
                invalid = dict(template, intento=attempt)
                self.assertTrue(DCL.evento_validar(invalid, self.event_schema))

        before = self.session_path.read_bytes()
        for attempt in (-1, 7, True, 0):
            with self.subTest(emission_attempt=attempt):
                with self.assertRaises(DCL.ErrorContrato):
                    self.emit_event(attempt)
                self.assertEqual(self.session_path.read_bytes(), before)

    def test_stage_checker_accepts_corrections_two_through_six_and_qa_one(self) -> None:
        # Historical ordinals 1–3 remain accepted, and authorized correction
        # ordinals 4–6 are representable without changing QA's stage semantics.
        self.emit_stage(stage="implementacion", attempt=1)
        for attempt in range(2, 7):
            self.emit_stage(stage="correccion", attempt=attempt)
        self.emit_stage(stage="qa", attempt=1, session="a" * 16)

        paths = sorted((self.root / ".dcl" / "etapas").glob("*.jsonl"))
        failures, read = DCL.etapa_check(paths, self.stage_schema)
        self.assertEqual((failures, read), ([], 7))

    def test_stage_checker_rejects_invalid_ordinals_and_qa_retry_ordinal(self) -> None:
        valid, _ = self.emit_stage(stage="correccion", attempt=2)
        record = DCL.json_estricto(valid.read_text(encoding="utf-8").strip())
        invalid_cases = (
            ("correccion", 0),
            ("correccion", 7),
            ("correccion", True),
            ("qa", 2),
            ("implementacion", 6),
        )
        for stage, attempt in invalid_cases:
            with self.subTest(stage=stage, attempt=attempt):
                invalid = dict(record, etapa=stage, intento=attempt)
                self.assertTrue(DCL.etapa_reglas(invalid, self.stage_schema))

    def test_stage_emitter_rejects_invalid_and_duplicate_records_without_writes(self) -> None:
        path, _ = self.emit_stage(stage="correccion", attempt=5)
        before = path.read_bytes()
        for stage, attempt in (("correccion", 0), ("correccion", 7), ("correccion", True), ("qa", 2)):
            with self.subTest(stage=stage, attempt=attempt):
                with self.assertRaises(DCL.EtapaRechazada):
                    self.emit_stage(stage=stage, attempt=attempt)

        with self.assertRaises(DCL.EtapaRechazada):
            self.emit_stage(stage="correccion", attempt=5)
        self.assertEqual(path.read_bytes(), before)


if __name__ == "__main__":
    unittest.main()
