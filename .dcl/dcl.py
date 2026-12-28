#!/usr/bin/env python3
"""dcl: herramientas del kit de proceso DCL. Solo biblioteca estandar.

Subcomandos:
  doc-check      valida ROADMAP, TASKS, ARCHIVES, planes, ADR y verificaciones
  release-check  valida un tag contra manifiestos, CHANGELOG y rama main
  gate-report    lista gates abiertos con su edad en versiones
  workflow-check verifica que los workflows de GitHub solo corran en PR a main y en tags
  process-init   instala el kit en un proyecto (solo desde el repo dcl-os)
  evento         añade un evento de sesión (JSONL, solo adición) en .dcl/eventos/, fuera de Git
  evento-check   valida archivos JSONL de eventos de sesión contra el schema dcl.evento/1
  etapa          añade un registro dcl.etapa/1 en .dcl/etapas/ (local, fuera de Git; SG-3)
  etapa-check    valida registros dcl.etapa/1 (sin archivos: todos los de .dcl/etapas/)
  remediacion    registra una apertura, corrección, commit o cierre de ciclo
  remediacion-check valida los registros dcl.remediacion/1
  remediacion-abierto consulta el único ciclo abierto de una tarea
  commit-registrar registra un commit de commit-flow o del integrador (H10)
  commit-check   lista commits de dev sin registro (H10)
  commit-squash-check evalúa si HEAD es candidato seguro para squash con lo staged

La configuracion vive en .dcl/config.json (generada por process-init desde un perfil)
o se pasa con --config (JSON, o YAML si PyYAML esta disponible).
No modifica nunca documentos del proyecto: solo lee y reporta (salvo process-init, que no pisa archivos).
"""
from __future__ import annotations

import argparse
import fnmatch
import glob
import json
import os
import re
import secrets
import shutil
import subprocess
import sys
from datetime import datetime as _datetime, timedelta as _timedelta, timezone as _timezone
from pathlib import Path

DEFAULT_DOC = {
    "roadmap": "ROADMAP.md",
    "tasks": "TASKS.md",
    "archives": "ARCHIVES.md",
    "planes": "docs/plan/*.md",
    "verificaciones": "docs/verification/*.md",
    "adrs": "docs/adr/*.md",
    "primera_version_con_plantilla": 1,
}
DEFAULT_MAIN_BRANCH = "main"
# Eventos que no consumen CI por sí solos: se disparan a mano o los llama otro workflow.
CI_SAFE_EVENTS = {"workflow_dispatch", "workflow_call"}
# Filtros de un evento que el verificador lee; el resto de las claves anidadas (inputs, etc.) se ignora.
TRIGGER_FILTERS = {"branches", "branches-ignore", "tags", "tags-ignore", "paths", "paths-ignore", "types"}
SEP = r"[:\u2014\u2013-]"
VER_RE = re.compile(r"v(\d+)\.(\d+)")
PLAN_SECTIONS = [
    "origen y alcance vigente",
    "contexto observado en el código",
    "decisiones",
    "contrato técnico",
    "matriz de aceptación",
    "tareas y dependencias",
    "riesgos y criterios de cierre",
]
VERIF_SECTIONS = ["suites", "límites y gates pendientes"]
ADR_STATUS = re.compile(
    r"^(proposed|accepted|superseded|propuesto|aceptado|reemplazado)\b", re.I
)
STATE_OK = re.compile(r"^(planificada|publicada v\d+\.\d+\.\d+)$", re.I)


# ----------------------------------------------------------------- utilidades
import contextlib as _contextlib
import threading as _threading


class _RegistroLock:
    """Cerrojo entre procesos asociado a la identidad de una raíz DCL."""
    def __init__(self):
        self._local = _threading.local()

    @staticmethod
    def identidad(root: Path):
        root_stat = root.stat()
        return (root_stat.st_dev, root_stat.st_ino)

    @staticmethod
    def validar_identidad(root: Path, identidad) -> None:
        try:
            actual = _RegistroLock.identidad(root)
        except OSError as error:
            raise ErrorContrato("la raíz de registros fue retirada; no se escribe") from error
        if actual != identidad:
            raise ErrorContrato("la raíz de registros cambió durante el cierre; no se escribe")

    @property
    def _dueños(self):
        if not hasattr(self._local, "dueños"):
            self._local.dueños = {}
        return self._local.dueños

    @_contextlib.contextmanager
    def __call__(self, raiz):
        import fcntl
        try:
            root = Path(raiz).resolve(strict=True)
        except OSError as error:
            raise ErrorContrato("la raíz de registros no existe; no se escribe") from error
        clave = str(root)
        dueño = self._dueños.get(clave)
        if dueño is not None:
            dueño["profundidad"] += 1
            try:
                self.validar_identidad(root, dueño["identidad"])
                yield
            finally:
                dueño["profundidad"] -= 1
            return
        if not root.is_dir():
            raise ErrorContrato("la raíz de registros no existe; no se escribe")
        try:
            identidad = self.identidad(root)
            import hashlib
            import stat
            import tempfile
            carpeta = Path(tempfile.gettempdir()) / f"dcl-registros-{os.getuid()}"
            carpeta.mkdir(mode=0o700, exist_ok=True)
            estado_carpeta = carpeta.lstat()
            if not stat.S_ISDIR(estado_carpeta.st_mode) or estado_carpeta.st_uid != os.getuid():
                raise ErrorContrato("el directorio temporal de cerrojos no es privado")
            os.chmod(carpeta, 0o700)
            ruta_lock = carpeta / f"{identidad[0]}-{identidad[1]}-{hashlib.sha256(os.fsencode(root)).hexdigest()}.lock"
            fd = os.open(ruta_lock, os.O_RDWR | os.O_CREAT | getattr(os, "O_NOFOLLOW", 0), 0o600)
        except OSError as error:
            raise ErrorContrato("la raíz de registros fue retirada; no se escribe") from error
        try:
            fcntl.flock(fd, fcntl.LOCK_EX)
            self.validar_identidad(root, identidad)
            dueño = {"identidad": identidad, "profundidad": 1, "fd": fd}
            self._dueños[clave] = dueño
            try:
                yield
            finally:
                self._dueños.pop(clave, None)
        finally:
            os.close(fd)


registro_lock = _RegistroLock()


def load_yaml(text: str):
    """Lee YAML. PyYAML solo hace falta en dcl-os (perfiles y portfolio), nunca en un proyecto instalado."""
    try:
        import yaml  # type: ignore
    except ModuleNotFoundError:
        sys.exit("falta PyYAML. En dcl-os usa el lanzador `./dcl ...` (crea .venv con requirements.txt) "
                 "o ejecuta `scripts/bootstrap.sh`.")
    return yaml.safe_load(text)


def load_config(root: Path, config_path: str | None) -> dict:
    p = Path(config_path) if config_path else root / ".dcl" / "config.json"
    cfg: dict = {}
    if p.exists():
        text = p.read_text(encoding="utf-8")
        if p.suffix in (".yaml", ".yml"):
            cfg = load_yaml(text) or {}
        else:
            cfg = json.loads(text)
    doc = dict(DEFAULT_DOC)
    doc.update(cfg.get("doc_check", {}) or {})
    cfg["doc_check"] = doc
    return cfg


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8", errors="replace") if path.exists() else ""


def slug(heading: str) -> str:
    s = heading.strip().lower()
    s = re.sub(r"[^\w\s-]", "", s, flags=re.UNICODE)
    return re.sub(r"\s", "-", s)


def headings(text: str):
    """Devuelve (nivel, texto) de encabezados fuera de bloques de codigo."""
    out, fence = [], False
    for line in text.splitlines():
        if line.strip().startswith("```"):
            fence = not fence
            continue
        if fence:
            continue
        m = re.match(r"^(#{1,6})\s+(.*?)\s*$", line)
        if m:
            out.append((len(m.group(1)), m.group(2)))
    return out


def strip_comments(text: str) -> str:
    return re.sub(r"<!--.*?-->", "", text, flags=re.S)


def parse_roadmap(text: str):
    """Filas de la tabla de secuencia: [(major, minor, estado, titulo)]."""
    rows = []
    for line in strip_comments(text).splitlines():
        m = re.match(r"^\|\s*v(\d+)\.(\d+)\s*\|(.*)$", line)
        if not m:
            continue
        cells = [c.strip().strip("*").strip() for c in m.group(3).split("|")]
        titulo = cells[0] if cells else ""
        estado = cells[1] if len(cells) > 1 else ""
        rows.append((int(m.group(1)), int(m.group(2)), estado, titulo))
    return rows


def published(rows):
    out = []
    for ma, mi, estado, _ in rows:
        if re.match(r"^publicada\b", estado, re.I):
            out.append((ma, mi))
    return out


class Report:
    def __init__(self):
        self.errors: list[str] = []
        self.warnings: list[str] = []

    def err(self, rule, msg):
        self.errors.append(f"[{rule}] {msg}")

    def warn(self, rule, msg):
        self.warnings.append(f"[{rule}] {msg}")


# ------------------------------------------------------------------ doc-check
SNAPSHOT_SECTIONS = (
    "Dónde quedé", "Próximo paso", "Bloqueos", "Decisiones pendientes de David",
    "Verificado y no verificado", "Comandos para retomar",
)


def doc_check(root: Path, cfg: dict) -> Report:
    d = cfg["doc_check"]
    first = int(d.get("primera_version_con_plantilla", 1))
    rep = Report()

    rm_path = root / d["roadmap"]
    if not rm_path.exists():
        rep.err("R0", f"falta {d['roadmap']}")
        return rep
    rows = parse_roadmap(read(rm_path))
    if not rows:
        rep.err("R1", f"{d['roadmap']}: no se encontró la tabla de secuencia (filas '| vX.Y | ...')")
        return rep

    # R1: tabla consecutiva, estados permitidos, orden publicada/planificada
    seen = set()
    prev = None
    for ma, mi, estado, titulo in rows:
        key = (ma, mi)
        if key in seen:
            rep.err("R1", f"versión repetida en el roadmap: v{ma}.{mi}")
        seen.add(key)
        if not STATE_OK.match(estado):
            rep.err("R1", f"v{ma}.{mi}: estado no permitido '{estado}' (usa Planificada o Publicada vX.Y.Z)")
        if prev and prev[0] == ma and mi != prev[1] + 1 and key not in (prev,):
            rep.err("R1", f"salto en la secuencia: v{prev[0]}.{prev[1]} seguido de v{ma}.{mi}")
        prev = key
    seen_planned = False
    for ma, mi, estado, _ in rows:
        if re.match(r"^planificada", estado, re.I):
            seen_planned = True
        elif re.match(r"^publicada", estado, re.I) and seen_planned:
            rep.err("R1", f"v{ma}.{mi} está Publicada después de una Planificada")

    pub = published(rows)
    pub_set = set(pub)

    # R2: TASKS sin cola de versiones publicadas; IDs unicos
    tasks_text = strip_comments(read(root / d["tasks"]))
    if (root / d["tasks"]).exists():
        for lvl, h in headings(tasks_text):
            m = re.match(r"^v(\d+)\.(\d+)\b", h)
            if m and (int(m.group(1)), int(m.group(2))) in pub_set:
                rep.err("R2", f"{d['tasks']}: la cola de v{m.group(1)}.{m.group(2)} sigue ahí pero está Publicada (debe ir a {d['archives']})")
        ids: dict[str, int] = {}
        id_re = re.compile(r"^\s*- \[[ xX~]\] \*\*([A-Za-z][A-Za-z0-9._-]*?)(?:: |\s+[\u2014\u2013-]\s+|\*\*)")
        for line in tasks_text.splitlines():
            m = id_re.match(line)
            if m:
                ids[m.group(1)] = ids.get(m.group(1), 0) + 1
        for i, n in ids.items():
            if n > 1:
                rep.err("R2", f"{d['tasks']}: ID de tarea repetido '{i}' ({n} veces)")
    else:
        rep.warn("R2", f"no existe {d['tasks']}")

    # R3: ARCHIVES con sección por versión publicada e índice válido
    ar_path = root / d["archives"]
    if ar_path.exists():
        ar = strip_comments(read(ar_path))
        hs = headings(ar)
        slugs = {slug(h) for _, h in hs}
        for ma, mi in pub:
            if mi < first and ma == 0:
                continue
            if not any(re.match(rf"^v?{ma}\.{mi}\b", h) for _, h in hs):
                rep.err("R3", f"{d['archives']}: falta la sección de v{ma}.{mi}")
        in_code = False
        for line in ar.splitlines():
            if line.strip().startswith("```"):
                in_code = not in_code
            if in_code:
                continue
            for m in re.finditer(r"\[[^\]]+\]\(#([^)]+)\)", line):
                if m.group(1) not in slugs:
                    rep.err("R3", f"{d['archives']}: el índice enlaza a '#{m.group(1)}' que no existe")
    elif pub:
        rep.err("R3", f"falta {d['archives']} pero hay versiones publicadas")

    # R4: planes y verificaciones
    def version_of(name: str):
        m = VER_RE.search(name)
        return (int(m.group(1)), int(m.group(2))) if m else None

    for f in sorted(glob.glob(str(root / d["planes"]))):
        v = version_of(Path(f).name)
        if not v or (v[0] == 0 and v[1] < first):
            continue
        hs = [h.lower() for _, h in headings(strip_comments(read(Path(f))))]
        for sec in PLAN_SECTIONS:
            if not any(h.startswith(sec) for h in hs):
                rep.err("R4", f"{Path(f).name}: falta la sección '{sec}'")
    for f in sorted(glob.glob(str(root / d["verificaciones"]), recursive=True)):
        # Las verificaciones por versión viven en subdirectorios vX.Y/ y pueden
        # tener nombres descriptivos sin repetir la versión en el archivo.
        v = version_of(str(Path(f).relative_to(root)))
        if not v or (v[0] == 0 and v[1] < first):
            continue
        hs = [h.lower() for _, h in headings(strip_comments(read(Path(f))))]
        for sec in VERIF_SECTIONS:
            if not any(h.startswith(sec) for h in hs):
                rep.err("R4", f"{Path(f).name}: falta la sección '{sec}'")

    # R5: ADR con estado permitido
    for f in sorted(glob.glob(str(root / d["adrs"]))):
        name = Path(f).name
        if not re.match(r"^\d{4}", name):
            continue
        lines = strip_comments(read(Path(f))).splitlines()
        status = None
        for i, line in enumerate(lines):
            if re.match(r"^#{1,3}\s+(status|estado)\s*$", line, re.I):
                for nxt in lines[i + 1:]:
                    if nxt.strip():
                        status = nxt.strip().lstrip("*-_ ").strip()
                        break
                break
        if status is None:  # forma en línea: "- Status: accepted" (cabecera del ADR, primeras 20 líneas)
            for line in lines[:20]:
                m = re.match(r"^\s*(?:[-*]\s*)?\**(?:status|estado)\**\s*:\s*\**\s*(.+?)\s*$", line, re.I)
                if m:
                    status = m.group(1).lstrip("*-_ ").strip()
                    break
        if status is None:
            rep.err("R5", f"{name}: no tiene sección Status/Estado")
        elif not ADR_STATUS.match(status):
            rep.err("R5", f"{name}: estado no permitido '{status[:60]}'")

    # R6 (opcional): README con una sola línea 'Latest'
    if cfg.get("readme_latest") and (root / "README.md").exists():
        n = len(re.findall(r"^##\s+Latest\b", read(root / "README.md"), re.M))
        if n != 1:
            rep.err("R6", f"README.md: se esperaba una sola sección '## Latest', hay {n}")

    # R7: SNAPSHOT.md, si existe, con las secciones del contrato (K2-D17)
    if (root / "SNAPSHOT.md").exists():
        titulos = {m.group(1).strip().lower() for m in re.finditer(r"^#{1,4}\s+(.+)$", read(root / "SNAPSHOT.md"), re.M)}
        for sec in SNAPSHOT_SECTIONS:
            if sec.lower() not in titulos:
                rep.err("R7", f"SNAPSHOT.md: falta la sección '{sec}'")

    check_tasks_registro(root, cfg, rep)
    return rep


# R8 (DCL-REG-3, ADR 0025): filas de TASKS frente al registro de estado, y límites de tamaño.
# Con registro (lo crea la migración DCL-REG-5) los incumplimientos son errores; sin registro son avisos.
TASKS_MAX_LINEAS = 250
TASKS_MAX_FILA = 1200
MARCA_ESTADO = {" ": "abierta", "x": "hecha", "X": "hecha", "~": "limitada"}
FILA_R8 = re.compile(r"^\s*- \[([ xX~])\] \*\*([A-Za-z0-9][A-Za-z0-9._-]*)")


def registro_estado_path(root: Path, cfg: dict) -> Path:
    return root / ".dcl" / "estado" / f"{cfg.get('nombre', '')}.json"


def check_tasks_registro(root: Path, cfg: dict, rep: Report) -> None:
    d = cfg["doc_check"]
    ruta = root / d["tasks"]
    if not ruta.exists():
        return
    lineas = read(ruta).splitlines()
    reg = registro_estado_path(root, cfg)
    con_registro = reg.exists()
    sev = rep.err if con_registro else rep.warn
    if len(lineas) > TASKS_MAX_LINEAS:  # aviso: un error aquí impedía planificar una sola tarea nueva
        rep.warn("R8", f"{d['tasks']}: {len(lineas)} líneas (límite {TASKS_MAX_LINEAS}); archiva filas cerradas")
    for n, linea in enumerate(lineas, 1):
        if FILA_R8.match(linea) and len(linea) > TASKS_MAX_FILA:
            sev("R8", f"{d['tasks']}:{n}: fila de {len(linea)} caracteres (límite {TASKS_MAX_FILA})")
        # ADR 0025, enmienda 2026-12-03: la nota de cierre vive en docs/tareas/cierres-con-limite.md, nunca bajo la fila.
        if linea.startswith("  Cierre con límite"):
            rep.err("R8", f"{d['tasks']}:{n}: nota de cierre dentro de TASKS.md; va en docs/tareas/cierres-con-limite.md")
    if not con_registro:
        rep.warn("R8", "sin registro de estado: consistencia fila/registro pendiente de la migración (DCL-REG-5)")
        return
    try:
        tareas = json.loads(reg.read_text(encoding="utf-8")).get("tareas", {})
    except (OSError, ValueError) as error:
        rep.err("R8", f"{reg}: registro ilegible ({error})")
        return
    for n, linea in enumerate(lineas, 1):
        m = FILA_R8.match(linea)
        if not m:
            continue
        tid, esperado, real = m.group(2), MARCA_ESTADO[m.group(1)], tareas.get(m.group(2))
        if real is None and esperado == "abierta":  # fila recién planificada: `worktree crear` la registra
            rep.warn("R8", f"{d['tasks']}:{n}: {tid} aún no está en el registro (se registra al crear su worktree)")
        elif real is None:
            rep.err("R8", f"{d['tasks']}:{n}: {tid} no está en el registro")
        elif real != esperado:
            rep.err("R8", f"{d['tasks']}:{n}: {tid} es '{esperado}' en la fila y '{real}' en el registro")
# ---------------------------------------------------------------- gate-report
def gate_report(root: Path, cfg: dict, max_age: int = 2):
    d = cfg["doc_check"]
    rows = parse_roadmap(read(root / d["roadmap"]))
    pub = published(rows)
    latest = max((mi for ma, mi in pub), default=None)
    text = strip_comments(read(root / d["tasks"]))
    blocks, cur = [], []
    for line in text.splitlines():
        if re.match(r"^\s*- \[[ xX~]\] ", line):
            if cur:
                blocks.append(cur)
            cur = [line]
        elif cur and (line.startswith(" ") or not line.strip()):
            cur.append(line)
        else:
            if cur:
                blocks.append(cur)
            cur = []
    if cur:
        blocks.append(cur)
    gates = []
    for b in blocks:
        body = "\n".join(b)
        m = re.match(r"^\s*- \[([ xX~])\] \*\*([A-Za-z][A-Za-z0-9._-]*)", b[0])
        if m is None or m.group(1).lower() != " ":
            continue
        gid = m.group(2)
        is_version_gate = re.match(r"^[A-Z][A-Z0-9]*-VERIFY(?:-|$)", gid) is not None
        is_named_gate = gid == "A11Y-LECTOR"
        has_pending_marker = "Pendiente, sin evidencia" in body
        if not (is_version_gate or is_named_gate or has_pending_marker):
            continue
        ver = None
        mv = re.match(r"^V(\d+)-VERIFY(?:-|$)", gid)
        if mv:
            ver = int(mv.group(1))
        else:
            vs = [int(x.group(2)) for x in VER_RE.finditer(body)]
            if vs:
                ver = min(vs)
        age = max(0, latest - ver) if (latest is not None and ver is not None) else None
        gates.append({"id": gid, "version_minor": ver, "age": age,
                      "vencido": age is not None and age > max_age})
    return {"ultima_publicada_minor": latest, "max_age": max_age, "gates": gates}


# -------------------------------------------------------------- release-check
def _read_manifest_value(path: Path, tipo: str, clave: str):
    text = read(path)
    if not text:
        return None
    if tipo == "json":
        data = json.loads(text)
        for part in clave.split("."):
            data = data.get(part) if isinstance(data, dict) else None
        return data
    # toml
    try:
        import tomllib  # type: ignore

        data = tomllib.loads(text)
        for part in clave.split("."):
            data = data.get(part) if isinstance(data, dict) else None
        return data
    except ImportError:
        pass
    *sec, key = clave.split(".")
    header = "[" + ".".join(sec) + "]" if sec else None
    in_sec = header is None
    for line in text.splitlines():
        s = line.strip()
        if s.startswith("["):
            in_sec = (s == header) if header else False
            continue
        if in_sec:
            m = re.match(rf'^{re.escape(key)}\s*=\s*"([^"]+)"', s)
            if m:
                return m.group(1)
    return None


def _release_check_base_version(root: Path, version: str, rep: Report) -> None:
    """Versionado de proyectos derivados: BASE_VERSION es una dependencia (tag y SHA completo de la base),
    nunca la versión del proyecto. Solo avisa: los proyectos existentes se normalizan por tarea aparte."""
    bv = root / "BASE_VERSION"
    if not bv.is_file():
        return
    claves = {}
    for linea in read(bv).splitlines():
        linea = linea.strip()
        if linea and not linea.startswith(("#", ";")) and "=" in linea:
            k, v = linea.split("=", 1)
            claves[k.strip()] = v.strip()
    # `tag=` solo si la copia es exactamente ese tag. Un snapshot posterior declara `after_tag=` (el último tag
    # publicado del que desciende) y `commits_after=`. Las copias antiguas (schema=1) guardan el tag en `version=`.
    estable = r"v\d+\.\d+\.\d+"
    version_legada = claves.get("version", "") if re.fullmatch(estable, claves.get("version", "")) else ""
    tag_base = claves.get("tag") or claves.get("after_tag") or version_legada
    if not re.fullmatch(estable, tag_base):
        rep.warn("RC4", f"BASE_VERSION no registra un tag estable vX.Y.Z de la base (tag={claves.get('tag') or 'vacío'}, "
                        f"after_tag={claves.get('after_tag') or 'vacío'}); un derivado declara la base como dependencia con tag y SHA completo")
    if not re.fullmatch(r"[0-9a-f]{40}", claves.get("commit", "")):
        rep.warn("RC4", "BASE_VERSION no registra el SHA completo de la base (commit=<40 hex>)")
    if re.fullmatch(estable, tag_base) and tag_base.lstrip("v") == version:
        rep.warn("RC5", f"la versión del proyecto ({version}) es la misma que el tag de su base ({tag_base}): "
                        "son ejes distintos y comparten número; el proyecto lleva su propio SemVer")


def _release_check_workflow_reintento(root: Path, rep: Report) -> None:
    """RC7: un release que no arranca con el push del tag debe poder relanzarse sobre el mismo tag sin mover el tag
    ni tocar main. Si `release.yml` existe, admite `workflow_dispatch` con la entrada `tag` y la usa."""
    wf = root / ".github" / "workflows" / "release.yml"
    if not wf.is_file():
        return
    lineas = read(wf).splitlines()

    def sangria(linea: str) -> int:
        return len(linea) - len(linea.lstrip())

    def bloque(inicio: int) -> list[str]:
        """Líneas con más sangría que la clave de `inicio` (su cuerpo)."""
        base = sangria(lineas[inicio])
        cuerpo = []
        for linea in lineas[inicio + 1:]:
            if linea.strip() and not linea.lstrip().startswith("#") and sangria(linea) <= base:
                break
            cuerpo.append(linea)
        return cuerpo

    despacho = [i for i, l in enumerate(lineas) if re.match(r"^\s*workflow_dispatch\s*:", l) or re.search(r"\bworkflow_dispatch\b.*\]", l)]
    entrada_tag = False
    if despacho:
        cuerpo = bloque(despacho[0])
        for j, l in enumerate(cuerpo):
            if re.match(r"^\s*inputs\s*:", l):
                sub = bloque(despacho[0] + 1 + j)
                entrada_tag = any(re.match(r"^\s*tag\s*:", s) for s in sub)
    if not despacho or not entrada_tag:
        rep.err("RC7", ".github/workflows/release.yml no admite `workflow_dispatch` con la entrada `tag`: un release que no "
                       "arranca con el push del tag no se puede relanzar sobre el mismo tag (declara `workflow_dispatch.inputs.tag`)")
        return
    if not re.search(r"(github\.event\.inputs\.tag|inputs\.tag)\b", "\n".join(lineas)):
        rep.err("RC7", ".github/workflows/release.yml declara la entrada `tag` pero no la usa (`inputs.tag`): al relanzar "
                       "construiría otra referencia en lugar del tag existente")


def release_check(root: Path, cfg: dict, tag: str, skip_git: bool = False) -> Report:
    rep = Report()
    version = tag[1:] if tag.startswith("v") else tag
    for man in cfg.get("manifiestos", []) or []:
        p = root / man["archivo"]
        if not p.exists():
            if man.get("opcional"):
                continue
            rep.err("RC1", f"falta el manifiesto {man['archivo']}")
            continue
        val = _read_manifest_value(p, man["tipo"], man["clave"])
        if val is None:
            if not man.get("opcional"):
                rep.err("RC1", f"{man['archivo']}: no se encontró {man['clave']}")
        elif val != version:
            rep.err("RC1", f"{man['archivo']}: {man['clave']} es {val}, el tag pide {version}")
    cl = read(root / cfg.get("changelog", "CHANGELOG.md"))
    m = re.search(rf"^## \[{re.escape(version)}\][^\n]*\n(.*?)(?=^## \[|\Z)", cl, re.M | re.S)
    if not m:
        rep.err("RC2", f"CHANGELOG: no existe la sección ## [{version}]")
    elif not m.group(1).strip():
        rep.err("RC2", f"CHANGELOG: la sección [{version}] está vacía")
    _release_check_base_version(root, version, rep)
    # ADR 0025 (enmienda 2026-12-03): antes de publicar, TASKS.md cumple R8 (fila y registro coinciden, sin notas de
    # cierre bajo la fila). Es la última barrera local que no depende de un commit concreto ni de CI.
    if "doc_check" in cfg:
        tareas = Report()
        check_tasks_registro(root, cfg, tareas)
        for mensaje in tareas.errors:  # solo los errores bloquean; los avisos (p. ej. registro pendiente) no
            rep.err("RC6", mensaje)
    _release_check_workflow_reintento(root, rep)
    if not skip_git:
        try:
            r = subprocess.run(["git", "-C", str(root), "merge-base", "--is-ancestor", tag, "main"],
                               capture_output=True, text=True)
            if r.returncode == 1:
                rep.err("RC3", f"el tag {tag} no es ancestro de main")
            elif r.returncode > 1:
                rep.warn("RC3", f"no se pudo comprobar el tag contra main: {r.stderr.strip()[:80]}")
        except FileNotFoundError:
            rep.warn("RC3", "git no disponible")
    return rep


# ------------------------------------------------------------- release-merge
ESPERA_MERGE_SEG = 600  # contrato del plan release-en-verde, punto 2: como máximo 10 minutos


def _gh(args: list[str], root: Path) -> tuple[int, str]:
    try:
        r = subprocess.run(["gh", *args], cwd=str(root), capture_output=True, text=True)
    except FileNotFoundError:
        return 127, "gh no disponible"
    return r.returncode, (r.stdout if r.returncode == 0 else (r.stderr or r.stdout))


def _jobs_requeridos(wf: Path) -> list[list[str]]:
    """Un grupo por job del workflow: [clave, name?]. El job existe si algún nombre del grupo aparece entre los checks."""
    grupos: list[list[str]] = []
    dentro, base = False, 0
    for linea in read(wf).splitlines():
        if not linea.strip() or linea.lstrip().startswith("#"):
            continue
        sang = len(linea) - len(linea.lstrip())
        if re.match(r"^jobs\s*:", linea):
            dentro = True
            continue
        if not dentro:
            continue
        if sang == 0:
            break
        base = base or sang
        if sang == base:
            m = re.match(r"\s*([A-Za-z0-9_-]+)\s*:", linea)
            if m:
                grupos.append([m.group(1)])
        elif sang > base and grupos:
            m = re.match(r"\s*name\s*:\s*['\"]?([^'\"#]+?)['\"]?\s*(#.*)?$", linea)
            if m and len(grupos[-1]) == 1:
                if "${{" not in m.group(1):
                    grupos[-1].append(m.group(1))
                else:
                    plantilla = _plantilla_job(m.group(1))
                    if plantilla is not None:
                        grupos[-1].append(plantilla)
    return grupos


class _PlantillaJob(str):
    """`name` de job con `${{ }}`: calza con los checks que contienen su texto fijo completo, en orden."""

    rx: "re.Pattern[str]"


def _plantilla_job(nombre: str):
    trozos = re.split(r"\$\{\{.*?\}\}", nombre)
    if not "".join(trozos).strip():
        return None  # sin texto fijo no calza con cualquiera: queda solo la clave del job
    p = _PlantillaJob(nombre)
    p.rx = re.compile(r"(?:.* / )?" + ".+?".join(re.escape(t) for t in trozos) + r"(?: \(.*\))?", re.S)
    return p


def _coincide_job(check: str, nombre: str) -> bool:
    if isinstance(nombre, _PlantillaJob):
        return nombre.rx.fullmatch(check) is not None
    return check == nombre or check.startswith(nombre + " (") or check.endswith(" / " + nombre) or (" / " + nombre + " (") in check


def evaluar_checks(checks: list[dict], requeridos: list[list[str]], skipped_ok: tuple[str, ...] = (),
                   estados: list[dict] | None = None) -> tuple[str, list[str]]:
    """Contrato RV punto 2. Devuelve (`ok` | `espera` | `bloquea`, motivos).

    `checks` son los check-runs y `estados` los estados de commit (`context` y `state`) del SHA exacto. Bloquean:
    cero checks, fallo, cancelado y `skipped` no declarado; de un estado de commit, `failure` y `error`. Esperan: lo
    pendiente y los jobs de `quality` que aún no existen (al vencer el plazo tampoco fusionan). Solo `success` (o un
    `skipped` declarado) es verde."""
    estados = estados or []
    if not checks and not estados:
        return "espera", ["no hay ningún check ni estado sobre el commit"]
    bloqueos, esperas = [], []
    for e in estados:
        nombre, st = e.get("context", "?"), e.get("state")
        if st == "success":
            continue
        if st == "pending":
            esperas.append(f"{nombre}: estado pendiente")
        else:
            bloqueos.append(f"{nombre}: estado {st or 'sin resultado'}")
    for c in checks:
        nombre, estado, concl = c.get("name", "?"), c.get("status"), c.get("conclusion")
        if estado != "completed":
            esperas.append(f"{nombre}: {estado or 'pendiente'}")
        elif concl == "success":
            continue
        elif concl == "skipped":
            if nombre not in skipped_ok:
                bloqueos.append(f"{nombre}: skipped no declarado")
        else:
            bloqueos.append(f"{nombre}: {concl or 'sin resultado'}")
    nombres = [c.get("name", "") for c in checks]
    for grupo in requeridos:
        if not any(_coincide_job(n, g) for n in nombres for g in grupo):
            esperas.append(f"falta el job de quality `{grupo[-1]}`")
    if bloqueos:
        return "bloquea", bloqueos
    if esperas:
        return "espera", esperas
    return "ok", []


def _catalogo_jobs(paginas) -> tuple[list[dict], bool]:
    """Une las páginas de `actions/runs/{id}/jobs`. Completo solo si hay jobs y su número iguala `total_count` de todas las páginas."""
    if not isinstance(paginas, list) or not paginas:
        return [], False
    jobs: dict = {}
    totales = set()
    for pag in paginas:
        if not isinstance(pag, dict) or not isinstance(pag.get("jobs"), list) or not isinstance(pag.get("total_count"), int):
            return [], False
        totales.add(pag["total_count"])
        for j in pag["jobs"]:
            if not isinstance(j, dict) or j.get("id") is None:
                return [], False
            jobs[j["id"]] = j
    return list(jobs.values()), len(totales) == 1 and bool(jobs) and len(jobs) == next(iter(totales))


def _id_check_de_job(job: dict):
    m = re.search(r"/check-runs/(\d+)$", job.get("check_run_url") or "")
    return int(m.group(1)) if m else None


def evaluar_run(run: dict | None, jobs: list[dict], completo: bool, checks: list[dict], requeridos: list[list[str]],
                skipped_ok: tuple[str, ...], repo: str, sha: str, ruta: str) -> tuple[str, list[str]]:
    """Exige una ejecución de `quality` identificada por repo, ruta, SHA y run ID, con su catálogo completo de jobs latest.

    Devuelve (`ok` | `espera` | `bloquea`, motivos). Los jobs y sus checks se enlazan por ID; los grupos requeridos solo se
    buscan entre los jobs de ese run. Un run completado en `success` con un grupo ausente bloquea: ya no puede aparecer."""
    if run is None:
        return "espera", ["no hay ninguna ejecución de quality sobre el commit"]
    rid = run.get("id")
    bloqueos, esperas = [], []
    if run.get("head_sha") != sha or (run.get("repository") or {}).get("full_name") != repo or not isinstance(rid, int):
        return "bloquea", [f"la ejecución {rid} de quality no se identifica con {repo}@{sha[:12]}"]
    if run.get("status") != "completed" or run.get("conclusion") == "action_required":
        esperas.append(f"ejecución {rid} de quality: {run.get('conclusion') if run.get('status') == 'completed' else run.get('status') or 'pendiente'}")
    elif run.get("conclusion") != "success":
        bloqueos.append(f"ejecución {rid} de quality: {run.get('conclusion') or 'sin resultado'}")
    if not completo:
        esperas.append(f"catálogo de jobs de la ejecución {rid} incompleto o vacío")
    por_id = {c.get("id"): c for c in checks if c.get("id") is not None}
    for j in jobs:
        nombre = j.get("name", "?")
        if j.get("run_id") != rid or j.get("head_sha") != sha:
            bloqueos.append(f"{nombre}: el job no pertenece a la ejecución {rid} de {sha[:12]}")
            continue
        estado, concl = j.get("status"), j.get("conclusion")
        if estado != "completed":
            esperas.append(f"{nombre}: {estado or 'pendiente'}")
        elif concl == "skipped":
            if nombre not in skipped_ok:
                bloqueos.append(f"{nombre}: skipped no declarado")
        elif concl != "success":
            bloqueos.append(f"{nombre}: {concl or 'sin resultado'}")
        cid = _id_check_de_job(j)
        if cid is None:
            bloqueos.append(f"{nombre}: el job no enlaza con ningún check")
            continue
        c = por_id.get(cid)
        if c is None:
            esperas.append(f"{nombre}: su check {cid} aún no aparece en el commit")
        elif c.get("name") != nombre:
            bloqueos.append(f"{nombre}: el check {cid} se llama {c.get('name')}")
        elif (c.get("status"), c.get("conclusion")) != (estado, concl):
            esperas.append(f"{nombre}: el check {cid} no coincide aún con el job")
    if completo:
        for grupo in requeridos:
            if not any(_coincide_job(j.get("name", ""), g) for j in jobs for g in grupo):
                (bloqueos if run.get("status") == "completed" and run.get("conclusion") == "success" else esperas).append(
                    f"falta el job de quality `{grupo[-1]}` en la ejecución {rid}")
    if bloqueos:
        return "bloquea", bloqueos
    if esperas:
        return "espera", esperas
    return "ok", []


def release_merge(root: Path, cfg: dict, pr: str, skipped_ok: tuple[str, ...] = (), gh=None, dormir=None, reloj=None,
                  espera: int = ESPERA_MERGE_SEG, info=None) -> Report:
    """Fusiona el PR solo con todos los checks y estados de commit del SHA exacto de su head en `success` (plan release-en-verde, punto 2)."""
    import time as _time

    rep = Report()
    gh = gh or (lambda a: _gh(a, root))
    dormir = dormir or _time.sleep
    reloj = reloj or _time.monotonic
    info = info or (lambda m: print(m, flush=True))
    espera = min(espera, ESPERA_MERGE_SEG)
    wf_nombre = (cfg.get("release_merge") or {}).get("workflow", "quality.yml")
    ruta = f".github/workflows/{wf_nombre}"
    wf = root / ".github" / "workflows" / wf_nombre
    if not wf.is_file():
        rep.err("RM1", f"no existe .github/workflows/{wf_nombre}: no hay puerta `quality` que comprobar")
        return rep
    requeridos = _jobs_requeridos(wf)
    if not requeridos:
        rep.err("RM1", f"{wf_nombre} no declara ningún job")
        return rep

    def json_gh(args):
        rc, out = gh(args)
        if rc != 0:
            raise RuntimeError(f"gh {' '.join(args[:3])}: {out.strip()[:160]}")
        return json.loads(out or "null")

    try:
        pr_info = json_gh(["pr", "view", pr, "--json", "headRefOid,headRefName,state"])
        sha, rama = pr_info["headRefOid"], pr_info["headRefName"]
        if pr_info.get("state") != "OPEN":
            rep.err("RM2", f"el PR {pr} no está abierto ({pr_info.get('state')})")
            return rep
        repo = json_gh(["repo", "view", "--json", "nameWithOwner"])["nameWithOwner"]
    except (RuntimeError, KeyError, ValueError) as e:
        rep.err("RM2", f"no se pudo leer el PR {pr}: {e}")
        return rep
    info(f"release-merge: PR {pr} head {sha[:12]}")

    limite = reloj() + espera
    lanzado, aprobados = False, set()
    while True:
        try:
            paginas = json_gh(["api", f"repos/{repo}/commits/{sha}/check-runs?per_page=100", "--paginate", "--slurp"]) or []
            checks = [c for pag in paginas if isinstance(pag, dict) for c in pag.get("check_runs", [])]
            suites = json_gh(["api", f"repos/{repo}/commits/{sha}/check-suites?per_page=100"]) or {}
            estados = (json_gh(["api", f"repos/{repo}/commits/{sha}/status?per_page=100"]) or {}).get("statuses", [])
            paginas_runs = json_gh(["api", f"repos/{repo}/actions/runs?head_sha={sha}&per_page=100", "--paginate", "--slurp"])
            if not isinstance(paginas_runs, list) or not paginas_runs or not all(isinstance(p, dict) and isinstance(p.get("workflow_runs"), list) for p in paginas_runs):
                raise ValueError("respuesta incompleta del catálogo de ejecuciones")
            runs = [r for p in paginas_runs for r in p["workflow_runs"]]
            candidatas = [r for r in runs if (r.get("path") or "") == ruta or (r.get("path") or "").startswith(ruta + "@")]
            run = max(candidatas, key=lambda r: r.get("id") or 0) if candidatas else None
            jobs, completo = [], False
            if run is not None and isinstance(run.get("id"), int):
                jobs, completo = _catalogo_jobs(json_gh(["api", f"repos/{repo}/actions/runs/{run['id']}/jobs?filter=latest&per_page=100",
                                                         "--paginate", "--slurp"]))
        except (RuntimeError, ValueError) as e:
            rep.err("RM2", f"no se pudieron leer los checks de {sha[:12]}: {e}")
            return rep
        for s in suites.get("check_suites", []):
            if s.get("latest_check_runs_count") == 0 and s.get("status") == "completed":
                info(f"release-merge: la suite {(s.get('app') or {}).get('name', '?')} no tiene ningún job; se informa y no cuenta")
        for r in runs:  # lo pausado se aprueba
            if r.get("conclusion") == "action_required" and r["id"] not in aprobados:
                aprobados.add(r["id"])
                rc, out = gh(["api", "-X", "POST", f"repos/{repo}/actions/runs/{r['id']}/approve"])
                info(f"release-merge: aprobación de la ejecución {r['id']}: {'ok' if rc == 0 else out.strip()[:120]}")
        ajenas = [r for r in candidatas if r.get("head_sha") != sha]
        if ajenas:
            rep.err("RM4", f"la ejecución {ajenas[0].get('id')} de {wf_nombre} es de otro commit ({str(ajenas[0].get('head_sha'))[:12]}); no se fusiona")
            return rep
        if not lanzado and not candidatas:  # lo no disparado se lanza
            lanzado = True
            # `workflow_dispatch` solo admite rama o tag como --ref, no un SHA: se fija al SHA comprobando, justo antes,
            # que la rama sigue en él; las consultas posteriores filtran por ese SHA, así que una ejecución sobre otro
            # commit nunca cuenta.
            try:
                punta = json_gh(["api", f"repos/{repo}/git/ref/heads/{rama}"])["object"]["sha"]
            except (RuntimeError, KeyError, TypeError, ValueError) as e:
                rep.err("RM3", f"no se pudo comprobar que {rama} sigue en {sha[:12]} antes de lanzar {wf_nombre}: {e}")
                return rep
            if punta != sha:
                rep.err("RM6", f"la rama {rama} ya no apunta a {sha[:12]} ({punta[:12]}); no se lanza {wf_nombre} ni se fusiona")
                return rep
            rc, out = gh(["workflow", "run", wf_nombre, "--ref", rama])
            if rc != 0:
                rep.err("RM3", f"{wf_nombre} no se disparó sobre {sha[:12]} y no se pudo lanzar con workflow_dispatch: {out.strip()[:160]}")
                return rep
            info(f"release-merge: {wf_nombre} no se había disparado; lanzado con workflow_dispatch sobre {rama} (verificado en {sha[:12]})")
        e1, m1 = evaluar_checks(checks, [], skipped_ok, estados)
        e2, m2 = evaluar_run(run, jobs, completo, checks, requeridos, skipped_ok, repo, sha, ruta)
        if "bloquea" in (e1, e2):
            estado, motivos = "bloquea", [m for e, ms in ((e1, m1), (e2, m2)) if e == "bloquea" for m in ms]
        elif "espera" in (e1, e2):
            estado, motivos = "espera", [m for e, ms in ((e1, m1), (e2, m2)) if e == "espera" for m in ms]
        else:
            estado, motivos = "ok", []
        if estado == "bloquea":
            for m in motivos:
                rep.err("RM4", f"{m} (head {sha[:12]})")
            return rep
        if estado == "ok":
            break
        if reloj() >= limite:
            rep.err("RM5", f"tras {espera // 60} min los checks de {sha[:12]} no terminaron en verde; no se fusiona: " + "; ".join(motivos))
            return rep
        info("release-merge: espera — " + "; ".join(motivos))
        dormir(15)
    try:
        actual = json_gh(["pr", "view", pr, "--json", "headRefOid"])["headRefOid"]
    except (RuntimeError, KeyError, ValueError) as e:
        rep.err("RM2", f"no se pudo releer el head del PR {pr}: {e}")
        return rep
    if actual != sha:
        rep.err("RM6", f"el head del PR cambió ({sha[:12]} a {actual[:12]}) durante la espera; no se fusiona")
        return rep
    rc, out = gh(["pr", "merge", pr, "--merge", "--match-head-commit", sha])
    if rc != 0:
        rep.err("RM7", f"gh pr merge falló: {out.strip()[:200]}")
    else:
        info(f"release-merge: PR {pr} fusionado con --match-head-commit {sha[:12]}")
    return rep


# ------------------------------------------------ archivos gestionados (kit-sync)
from collections import namedtuple  # noqa: E402  (el kit es un único archivo concatenado)

# Un archivo que el kit instala o actualiza en un proyecto. destino: ruta relativa al proyecto. origen: ruta
# relativa a kit/ de la que sale el contenido; None si está vacío (los .gitkeep). modo_escritura: reemplazar (el kit
# lo posee entero), solo_si_existe (solo se actualiza si el proyecto ya lo tiene), clave_config (solo una clave de
# .dcl/config.json) o solo_alta (lo crea el alta y kit-sync no lo toca). en_alta: lo crea process-init.
# ejecutable: se escribe con modo 0755. Tupla con nombre: no depende de sys.modules al cargar el kit.
ArchivoGestionado = namedtuple("ArchivoGestionado", "destino origen modo_escritura en_alta ejecutable", defaults=(True, False))

MODOS_ADOPCION = ("completo", "lite")


def archivos_gestionados(kit: Path, perfil: str, modo: str) -> list[ArchivoGestionado]:
    """Archivos que el kit gestiona para un perfil y un modo de adopción ("completo" o "lite").

    Función pura: solo lee `kit/` y no escribe nada. El orden es el de creación de process-init.
    Lanza FileNotFoundError si el perfil no existe y ValueError si el modo no es válido.
    """
    if modo not in MODOS_ADOPCION:
        raise ValueError(f"modo de adopción desconocido: {modo}")
    lite = modo == "lite"
    prof = load_yaml((kit / "perfiles" / f"{perfil}.yaml").read_text(encoding="utf-8"))
    docs = ["ROADMAP.md", "TASKS.md", "ARCHIVES.md"] if lite else ["ROADMAP.md", "TASKS.md", "ARCHIVES.md", "CHANGELOG.md", "CLAUDE.md"]
    lista = [ArchivoGestionado(name, f"plantillas/{name}", "solo_alta") for name in docs]
    lista.append(ArchivoGestionado("SNAPSHOT.md", "plantillas/SNAPSHOT.md", "solo_alta"))  # K2-D17
    if not lite:  # adopción-lite: sin protocolos, hooks ni CI
        for pf in sorted((kit / "protocolos").glob("*.md")):
            lista.append(ArchivoGestionado(f"docs/protocols/{pf.name}", f"protocolos/{pf.name}", "solo_si_existe"))
        for sub in ("plan", "adr", "verification"):
            lista.append(ArchivoGestionado(f"docs/{sub}/.gitkeep", None, "solo_alta"))
        for h in prof.get("hooks", []):
            lista.append(ArchivoGestionado(f".dcl/hooks/{h}", f"hooks/{h}", "solo_si_existe", ejecutable=True))
        lista.append(ArchivoGestionado(".dcl/install-git-hooks.sh", "hooks/install-git-hooks.sh", "solo_alta", ejecutable=True))
    lista.append(ArchivoGestionado(".dcl/dcl.py", "dcl.py", "reemplazar", ejecutable=True))
    for nombre in ("evento", "remediacion"):  # PP-Q09: copias de los contratos de eventos y remediaciones
        if (kit / "contratos" / f"{nombre}.schema.json").is_file():
            lista.append(ArchivoGestionado(f".dcl/{nombre}.schema.json", f"contratos/{nombre}.schema.json", "reemplazar"))
    if (kit / "contratos" / "etapa.schema.json").is_file():  # el alta aún no lo instala: lo hace kit-sync
        lista.append(ArchivoGestionado(".dcl/etapa.schema.json", "contratos/etapa.schema.json", "reemplazar", en_alta=False))
    lista.append(ArchivoGestionado(".dcl/config.json", f"perfiles/{perfil}.yaml", "clave_config"))
    for wf in ([] if lite else prof.get("workflows", [])):
        if (kit / "workflows" / perfil / wf).exists():
            lista.append(ArchivoGestionado(f".github/workflows/{wf}", f"workflows/{perfil}/{wf}", "solo_alta"))
    return lista


# --------------------------------------------------------------- process-init
def process_init(kit: Path, profile_name: str, target: Path, project: str, today: str, hooks: bool = True, protocols: bool = True, lite: bool = False):
    if lite:  # adopción-lite: solo documentos de estado y configuración; sin hooks, protocolos, CI ni CLAUDE.md
        hooks = protocols = False
    prof_file = kit / "perfiles" / f"{profile_name}.yaml"
    if not prof_file.exists():
        sys.exit(f"perfil no encontrado: {prof_file}")
    prof = load_yaml(prof_file.read_text(encoding="utf-8"))
    created, skipped = [], []

    def put(rel: str, content: str, mode: int | None = None):
        p = target / rel
        if p.exists():
            skipped.append(rel)
            return
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")
        if mode:
            p.chmod(mode)
        created.append(rel)

    subs = {"{{PROYECTO}}": project, "{{FECHA}}": today, "{{ULTIMA_PUBLICADA}}": "ninguna",
            "{{DONDE_QUEDE}}": "Proyecto recién incorporado al kit; sin trabajo de sesión todavía.",
            "{{PROXIMO_PASO}}": "Definir la primera entrega con David (ROADMAP.md).",
            "{{PROXIMA}}": "v0.1", "{{PRIMERA_ENTREGA}}": "(por definir)",
            "{{DESCRIPCION_UNA_LINEA}}": "(describe el proyecto en una línea)",
            "{{COMANDOS_DEL_PERFIL}}": "\n".join(f"- {k}: `{v}`" for k, v in (prof.get("comandos") or {}).items() if v)}

    def render(text: str) -> str:
        for k, v in subs.items():
            text = text.replace(k, v)
        return text

    def contenido(a: ArchivoGestionado) -> str:
        if a.destino == ".dcl/config.json":
            cfg = {k: prof[k] for k in ("nombre", "doc_check", "manifiestos", "comandos", "changelog", "readme_latest") if k in prof}
            cfg["kit_version"] = (kit / "VERSION").read_text(encoding="utf-8").strip()  # K2-D18
            return json.dumps(cfg, indent=2, ensure_ascii=False) + "\n"
        if a.origen is None:  # .gitkeep: archivo vacío
            return ""
        texto = read(kit / a.origen)
        return render(texto) if a.origen.startswith("plantillas/") else texto

    for a in archivos_gestionados(kit, profile_name, "lite" if lite else "completo"):
        if not a.en_alta:  # gestionado por el kit, pero el alta no lo instala (etapa.schema.json)
            continue
        if not hooks and (a.destino.startswith(".dcl/hooks/") or a.destino == ".dcl/install-git-hooks.sh"):  # --no-hooks
            continue
        if not protocols and a.destino.startswith("docs/protocols/"):  # --no-protocols: el proyecto ya tiene los suyos
            continue
        put(a.destino, contenido(a), 0o755 if a.ejecutable else None)
    return created, skipped


# ------------------------------------------------------------- workflow-check
def _flow_list(text: str) -> list[str]:
    inner = text.strip()
    if inner.startswith("["):
        inner = inner[1:inner.rindex("]")] if "]" in inner else inner[1:]
    return [x.strip().strip("'\"") for x in inner.split(",") if x.strip()]


def workflow_triggers(text: str):
    """Eventos de `on:` de un workflow como {evento: {filtro: [valores]}}, o None si la forma no se puede leer.

    Solo biblioteca estandar: cubre las formas habituales (escalar, lista, mapa en bloque y filtros
    en linea o en bloque). Una forma que no entiende devuelve None y el verificador la reporta."""
    lines = []
    for raw in text.splitlines():
        code = re.sub(r"(^|\s)#.*$", "", raw).rstrip()
        if code.strip():
            lines.append(code)
    start = next((i for i, ln in enumerate(lines) if re.match(r"""^(on|"on"|'on')\s*:""", ln)), None)
    if start is None:
        return None
    head = re.sub(r"""^(on|"on"|'on')\s*:\s*""", "", lines[start])
    if head:
        if head.startswith("{"):
            return None
        return {e: {} for e in _flow_list(head)}
    block = []
    for ln in lines[start + 1:]:
        if not ln.startswith((" ", "\t")):
            break
        block.append(ln)
    if not block:
        return None
    indent = len(block[0]) - len(block[0].lstrip())
    events: dict[str, dict] = {}
    current = None
    key = None
    for ln in block:
        pad = len(ln) - len(ln.lstrip())
        body = ln.strip()
        if pad == indent:
            if body.startswith("- "):
                events[body[2:].strip()] = {}
                current = None
                continue
            m = re.match(r"^([\w-]+)\s*:\s*(.*)$", body)
            if not m:
                return None
            current, key = m.group(1), None
            events[current] = {}
            if m.group(2) and m.group(2).startswith("{"):
                return None
            continue
        if current is None:
            return None
        if pad > indent and body.startswith("- "):
            if key is None:
                continue
            events[current].setdefault(key, []).append(body[2:].strip().strip("'\""))
            continue
        m = re.match(r"^([\w-]+)\s*:\s*(.*)$", body)
        if m and pad > indent:
            key = m.group(1) if m.group(1) in TRIGGER_FILTERS else None
            if key is None:
                continue
            if m.group(2):
                events[current][key] = _flow_list(m.group(2))
            else:
                events[current].setdefault(key, [])
    return events


def workflow_check(root: Path, cfg: dict) -> Report:
    """Regla 12: el CI de GitHub corre solo en PR a la rama principal y en tags de release."""
    rep = Report()
    main_branch = cfg.get("rama_principal", DEFAULT_MAIN_BRANCH)
    files = sorted(glob.glob(str(root / ".github" / "workflows" / "*.y*ml")))
    for f in files:
        rel = Path(f).relative_to(root).as_posix()
        events = workflow_triggers(read(Path(f)))
        if events is None:
            rep.err("CI", f"{rel}: no pude leer el bloque `on:`; usa una forma simple o revísalo a mano")
            continue
        for event, flt in events.items():
            if event in CI_SAFE_EVENTS:
                continue
            if event == "push":
                if flt.get("branches") or flt.get("branches-ignore") or not flt.get("tags"):
                    rep.err("CI", f"{rel}: `push` a ramas dispara CI (incluida dev y {main_branch}); "
                              "solo se permite `push` con `tags` de release")
            elif event in ("pull_request", "pull_request_target"):
                if flt.get("branches") != [main_branch]:
                    rep.err("CI", f"{rel}: `{event}` debe filtrar `branches: [{main_branch}]` y nada más; "
                              "un PR hacia dev o sin filtro gasta minutos")
            elif event == "schedule":
                rep.warn("CI", f"{rel}: `schedule` consume minutos de forma periódica; requiere decisión de David")
            else:
                rep.warn("CI", f"{rel}: el evento `{event}` no está cubierto por la política de CI")
    return rep


# ------------------------------------------------- validador de contratos (PP-D08)
# Subconjunto de JSON Schema con biblioteca estandar. Una palabra clave fuera de la lista hace
# fallar al validador de forma explicita: nunca se ignora en silencio.
SCHEMA_ANOTACIONES = {"$schema", "title", "description"}
SCHEMA_PALABRAS = {
    "type", "const", "enum", "pattern", "minLength", "maxLength", "minimum", "maximum",
    "required", "properties", "additionalProperties", "items", "maxItems",
    "$defs", "$ref",
}
SCHEMA_TIPOS = ("object", "array", "string", "integer", "boolean")
_DEF_NOMBRE = re.compile(r"^[A-Za-z0-9_-]+$")
_REF_LOCAL = re.compile(r"^#/\$defs/([A-Za-z0-9_-]+)$")
_MAX_REF_PROFUNDIDAD = 32


class ErrorContrato(Exception):
    """Schema no soportado o ilegible, o uso incorrecto del comando de eventos."""


def _nombre_ref(ref: str, ruta: str) -> str:
    if not isinstance(ref, str):
        raise ErrorContrato(f"{ruta}: $ref debe ser una cadena")
    m = _REF_LOCAL.fullmatch(ref)
    if not m:
        raise ErrorContrato(f"{ruta}: $ref inválido (solo se admite #/$defs/<nombre>)")
    return m.group(1)


def schema_resolver(schema: dict, raiz: dict | None = None) -> dict:
    """Resuelve referencias locales `#/$defs/<nombre>` en `schema` contra `raiz`."""
    raiz = raiz if raiz is not None else schema
    actual = schema
    vistos: set[str] = set()
    while isinstance(actual, dict) and "$ref" in actual:
        nombre = _nombre_ref(actual["$ref"], "$")
        if nombre in vistos:
            raise ErrorContrato(f"referencia circular en $defs: {nombre}")
        vistos.add(nombre)
        defs = raiz.get("$defs")
        if not isinstance(defs, dict) or nombre not in defs:
            raise ErrorContrato(f"$ref apunta a definición inexistente: {nombre}")
        actual = defs[nombre]
    return actual


def _revisar_ciclos_ref(nodo, raiz: dict, activos: set[str]) -> None:
    if not isinstance(nodo, dict):
        return
    if "$ref" in nodo:
        nombre = _nombre_ref(nodo["$ref"], "$")
        if nombre in activos:
            raise ErrorContrato(f"referencia circular en $defs: {nombre}")
        activos.add(nombre)
        _revisar_ciclos_ref(raiz["$defs"][nombre], raiz, activos)
        activos.remove(nombre)
        return
    for sub in nodo.get("properties", {}).values():
        _revisar_ciclos_ref(sub, raiz, activos)
    if "items" in nodo:
        _revisar_ciclos_ref(nodo["items"], raiz, activos)


def schema_revisar(schema, ruta: str = "$", raiz: dict | None = None) -> None:
    """Falla si el schema usa algo fuera del subconjunto (palabra clave, tipo o forma)."""
    if not isinstance(schema, dict):
        raise ErrorContrato(f"{ruta}: el schema debe ser un objeto")
    if raiz is None:
        raiz = schema
    extra = sorted(set(schema) - SCHEMA_PALABRAS - SCHEMA_ANOTACIONES)
    if extra:
        raise ErrorContrato(f"{ruta}: palabra clave no soportada: {', '.join(extra)}")
    if "$defs" in schema:
        if ruta != "$":
            raise ErrorContrato(f"{ruta}: $defs solo se permite en la raíz")
        if not isinstance(schema["$defs"], dict):
            raise ErrorContrato(f"{ruta}: $defs debe ser un objeto")
        for nombre, sub in schema["$defs"].items():
            if not isinstance(nombre, str) or not _DEF_NOMBRE.fullmatch(nombre):
                raise ErrorContrato(f"{ruta}.$defs: nombre de definición inválido: {nombre!r}")
            schema_revisar(sub, f"{ruta}.$defs.{nombre}", raiz)
    if "$ref" in schema:
        conflictivas = sorted((set(schema) & SCHEMA_PALABRAS) - {"$ref"})
        if conflictivas:
            raise ErrorContrato(f"{ruta}: $ref no admite otras palabras clave ({', '.join(conflictivas)})")
        nombre = _nombre_ref(schema["$ref"], ruta)
        defs = raiz.get("$defs")
        if not isinstance(defs, dict) or nombre not in defs:
            raise ErrorContrato(f"{ruta}: $ref apunta a definición inexistente: {nombre}")
    if "type" in schema and schema["type"] not in SCHEMA_TIPOS:
        raise ErrorContrato(f"{ruta}: tipo no soportado: {schema['type']!r} (admitidos: {', '.join(SCHEMA_TIPOS)})")
    if "enum" in schema and not isinstance(schema["enum"], list):
        raise ErrorContrato(f"{ruta}: enum debe ser una lista")
    for k in ("minLength", "maxLength", "minimum", "maximum", "maxItems"):
        if k in schema and (type(schema[k]) is not int):
            raise ErrorContrato(f"{ruta}: {k} debe ser un entero")
    if "pattern" in schema:
        if not isinstance(schema["pattern"], str):
            raise ErrorContrato(f"{ruta}: pattern debe ser una cadena")
        try:
            re.compile(schema["pattern"])
        except re.error as e:
            raise ErrorContrato(f"{ruta}: pattern no compila ({e})")
    if "required" in schema and not (isinstance(schema["required"], list) and all(isinstance(x, str) for x in schema["required"])):
        raise ErrorContrato(f"{ruta}: required debe ser una lista de cadenas")
    if "additionalProperties" in schema and not isinstance(schema["additionalProperties"], bool):
        raise ErrorContrato(f"{ruta}: additionalProperties solo admite true o false")
    if "properties" in schema:
        if not isinstance(schema["properties"], dict):
            raise ErrorContrato(f"{ruta}: properties debe ser un objeto")
        for nombre, sub in schema["properties"].items():
            schema_revisar(sub, f"{ruta}.properties.{nombre}", raiz)
    if "items" in schema:
        schema_revisar(schema["items"], f"{ruta}.items", raiz)
    if ruta == "$":
        for nombre, sub in schema.get("$defs", {}).items():
            _revisar_ciclos_ref(sub, raiz, {nombre})
        _revisar_ciclos_ref(schema, raiz, set())


def _tipo_ok(valor, tipo: str) -> bool:
    if tipo == "object":
        return isinstance(valor, dict)
    if tipo == "array":
        return isinstance(valor, list)
    if tipo == "string":
        return isinstance(valor, str)
    if tipo == "boolean":
        return isinstance(valor, bool)
    return isinstance(valor, int) and not isinstance(valor, bool)  # integer


def _json_igual(a, b) -> bool:
    return type(a) is type(b) and a == b  # True no es 1


def schema_validar(valor, schema: dict, ruta: str = "", raiz: dict | None = None, _prof: int = 0) -> list[tuple[str, str]]:
    """Fallos [(campo, motivo)] de `valor` contra `schema`; vacio si es valido.

    Nunca repite el valor en el motivo ni el nombre de una clave extra: un evento mal formado puede
    llevar un secreto en cualquiera de los dos.
    Los patrones se anclan con fullmatch (un salto de linea final no pasa). El schema debe
    haberse revisado antes con schema_revisar."""
    raiz = raiz if raiz is not None else schema
    if "$ref" in schema:
        if _prof >= _MAX_REF_PROFUNDIDAD:
            raise ErrorContrato("profundidad máxima de $ref excedida")
        nombre = _nombre_ref(schema["$ref"], ruta or "$")
        defs = raiz.get("$defs")
        if not isinstance(defs, dict) or nombre not in defs:
            raise ErrorContrato(f"$ref apunta a definición inexistente: {nombre}")
        return schema_validar(valor, defs[nombre], ruta, raiz, _prof + 1)
    campo = ruta or "(raíz)"
    if "type" in schema and not _tipo_ok(valor, schema["type"]):
        return [(campo, f"se esperaba {schema['type']}")]
    errs: list[tuple[str, str]] = []
    if "const" in schema and not _json_igual(valor, schema["const"]):
        errs.append((campo, f"debe ser {schema['const']!r}"))
    if "enum" in schema and not any(_json_igual(valor, x) for x in schema["enum"]):
        errs.append((campo, "debe ser uno de: " + ", ".join(str(x) for x in schema["enum"])))
    if isinstance(valor, str):
        if "minLength" in schema and len(valor) < schema["minLength"]:
            errs.append((campo, f"más corto que {schema['minLength']} caracteres"))
        if "maxLength" in schema and len(valor) > schema["maxLength"]:
            errs.append((campo, f"más largo que {schema['maxLength']} caracteres"))
        if "pattern" in schema and not re.fullmatch(schema["pattern"], valor):
            errs.append((campo, "no cumple el patrón del schema"))
    if isinstance(valor, int) and not isinstance(valor, bool):
        if "minimum" in schema and valor < schema["minimum"]:
            errs.append((campo, f"menor que {schema['minimum']}"))
        if "maximum" in schema and valor > schema["maximum"]:
            errs.append((campo, f"mayor que {schema['maximum']}"))
    if isinstance(valor, list) and "maxItems" in schema and len(valor) > schema["maxItems"]:
        errs.append((campo, f"más de {schema['maxItems']} elementos"))
    if isinstance(valor, list) and "items" in schema:
        for i, el in enumerate(valor):
            errs += schema_validar(el, schema["items"], f"{ruta}[{i}]", raiz, _prof)
    if isinstance(valor, dict):
        props = schema.get("properties", {})
        for req in schema.get("required", []):
            if req not in valor:
                errs.append((f"{ruta}.{req}" if ruta else req, "falta el campo obligatorio"))
        for clave, sub in valor.items():
            destino = f"{ruta}.{clave}" if ruta else clave
            if clave in props:
                errs += schema_validar(sub, props[clave], destino, raiz, _prof)
            elif schema.get("additionalProperties") is False:
                # el nombre de una clave extra lo controla quien escribe el evento: no se repite
                errs.append((f"{ruta}.campo_extra" if ruta else "campo_extra", "campo no permitido"))
    return errs


# ------------------------------------------------------------ eventos de sesion
EVENTO_SCHEMA_CANDIDATOS = ("contracts/evento.schema.json", ".dcl/evento.schema.json")
EVENTO_DIR = ".dcl/eventos"
_TS_RFC3339 = re.compile(
    r"([0-9]{4})-([0-9]{2})-([0-9]{2})T([0-9]{2}):([0-9]{2}):([0-9]{2})(?:\.([0-9]{1,9}))?"
    r"(?:Z|([+-])([0-9]{2}):([0-9]{2}))"
)


def ts_parsear(ts: str):
    """`ts` RFC 3339 con zona y fecha real como datetime en UTC, o None. Limite declarado: el segundo 60
    (salto) se rechaza y la fracción se trunca a microsegundos."""
    m = _TS_RFC3339.fullmatch(ts)
    if not m:
        return None
    a, mo, d, h, mi, s = (int(x) for x in m.groups()[:6])
    micro = int((m.group(7) or "0")[:6].ljust(6, "0"))
    try:
        base = _datetime(a, mo, d, h, mi, s, micro)
    except ValueError:
        return None
    if m.group(8) is None:
        return base.replace(tzinfo=_timezone.utc)
    hh, mm = int(m.group(9)), int(m.group(10))
    if hh > 23 or mm > 59:
        return None
    desfase = _timedelta(hours=hh, minutes=mm) * (1 if m.group(8) == "+" else -1)
    try:
        return (base - desfase).replace(tzinfo=_timezone.utc)
    except OverflowError:
        return None


def ts_valido(ts: str) -> bool:
    """RFC 3339 con zona y fecha real (ver ts_parsear)."""
    return ts_parsear(ts) is not None


def raiz_de_proyecto(inicio: Path) -> Path:
    """Raíz del proyecto desde `inicio` hacia arriba (H2): el primer ancestro con `.dcl/config.json` o,
    si ninguno lo tiene, el primero con `.git`. Sin ninguno falla: nunca se escribe en un directorio
    cualquiera."""
    inicio = inicio.resolve()
    cadena = [inicio, *inicio.parents]
    for marca, es_valida in ((".dcl/config.json", Path.is_file), (".git", Path.exists)):
        for d in cadena:
            if es_valida(d / marca):
                return d
    raise ErrorContrato(
        "no encuentro la raíz del proyecto (ningún directorio superior tiene .dcl/config.json ni .git); "
        "ejecuta desde dentro del proyecto o pasa --root")


def evento_schema_ruta(root: Path, explicito: str | None = None) -> Path:
    """`contracts/` (fuente, en dcl-os) primero; si no, la copia instalada en `.dcl/`. Si el proyecto
    leído no tiene ninguno (p. ej. `./dcl evento --root otro`), el que acompaña a este `dcl.py`."""
    if explicito:
        return Path(explicito)
    aqui = Path(__file__).resolve().parent
    candidatos = [root / rel for rel in EVENTO_SCHEMA_CANDIDATOS]
    candidatos += [aqui.parent / EVENTO_SCHEMA_CANDIDATOS[0], aqui / "evento.schema.json"]
    for ruta in candidatos:
        if ruta.is_file():
            return ruta
    raise ErrorContrato(
        "no encuentro el schema de eventos (contracts/evento.schema.json ni .dcl/evento.schema.json); "
        "reinstala el kit o pasa --schema"
    )


def evento_schema_cargar(root: Path, explicito: str | None = None) -> dict:
    ruta = evento_schema_ruta(root, explicito)
    try:
        schema = json.loads(ruta.read_text(encoding="utf-8"))
    except OSError as e:
        raise ErrorContrato(f"no pude leer el schema {ruta}: {e.strerror or type(e).__name__}")
    except RecursionError:
        raise ErrorContrato(f"no pude leer el schema {ruta}: anidación excesiva")
    except ValueError as e:
        raise ErrorContrato(f"no pude leer el schema {ruta}: {e}")
    schema_revisar(schema)
    return schema


def evento_validar(evento, schema: dict) -> list[tuple[str, str]]:
    """Schema, fecha de `ts` real (H3) y la regla «intento 0 solo en sesion_inicio», que no cabe en
    el subconjunto del validador. La aplican igual `evento-check` y el emisor (gate PP-VERIFY-INTENTO0)."""
    errs = schema_validar(evento, schema)
    if not isinstance(evento, dict):
        return errs
    ts = evento.get("ts")
    if isinstance(ts, str) and "ts" not in {c for c, _ in errs} and not ts_valido(ts):
        errs.append(("ts", "no es una fecha RFC 3339 real"))
    if type(evento.get("intento")) is int and evento["intento"] == 0 and evento.get("tipo") != "sesion_inicio":
        errs.append(("intento", "0 solo se admite en sesion_inicio"))
    return errs


def json_estricto(texto: str):
    """json.loads que rechaza claves repetidas y NaN/Infinity (un campo no se puede esconder)."""
    def pares(items):
        d: dict = {}
        for k, v in items:
            if k in d:
                raise ValueError("clave repetida")
            d[k] = v
        return d

    def constante(c):
        raise ValueError(f"constante no JSON: {c}")

    return json.loads(texto, object_pairs_hook=pares, parse_constant=constante)


# DCL-REG-11: el diario tipado `dcl.diario/1` es el formato que se escribe; `dcl.evento/1` sigue leyéndose.
# Los lectores trabajan siempre con la forma `dcl.evento/1`: `evento_normalizar` convierte la línea nueva a ella.
DIARIO_ESQUEMA = "dcl.diario/1"
DIARIO_TIPO_POR_LEGADO = {
    "sesion_inicio": "sesion", "sesion_fin": "sesion", "latido": "sesion",
    "tarea_inicio": "tarea", "tarea_fin": "tarea", "revision_fin": "revision", "bloqueo": "ciclo",
}
DIARIO_CAMPOS_DATOS = ("herramienta", "rol", "modelo", "esfuerzo", "intento", "resultado", "ref_evidencia", "fuente")


def evento_a_diario(evento: dict) -> dict:
    """Línea `dcl.diario/1` de un evento `dcl.evento/1`. Conserva el tipo original y todos sus campos."""
    tipo = DIARIO_TIPO_POR_LEGADO.get(evento.get("tipo"))
    if tipo is None:
        raise ValueError(f"tipo de evento sin equivalencia en el diario: {evento.get('tipo')!r}")
    return {"schema": DIARIO_ESQUEMA, "ts": evento["ts"], "proyecto": evento["proyecto"], "tipo": tipo,
            "sesion": evento["sesion"], "tarea": evento["tarea"],
            "datos": {"tipo_original": evento["tipo"], **{c: evento[c] for c in DIARIO_CAMPOS_DATOS}}}


def evento_desde_diario(linea: dict) -> dict:
    """Forma `dcl.evento/1` de una línea `dcl.diario/1`. Lanza ValueError si le falta el tipo original."""
    datos = linea.get("datos")
    if not isinstance(datos, dict) or datos.get("tipo_original") not in DIARIO_TIPO_POR_LEGADO:
        raise ValueError("línea del diario sin tipo original reconocible")
    return {"schema": "dcl.evento/1", "ts": linea.get("ts"), "proyecto": linea.get("proyecto"),
            "sesion": linea.get("sesion"), "tarea": linea.get("tarea"), "tipo": datos["tipo_original"],
            **{c: datos.get(c) for c in DIARIO_CAMPOS_DATOS}}


def evento_normalizar(evento):
    """Forma `dcl.evento/1` para cualquier línea de evento o de diario; el resto se devuelve tal cual."""
    if isinstance(evento, dict) and evento.get("schema") == DIARIO_ESQUEMA:
        return evento_desde_diario(evento)
    return evento


def evento_check(archivos, schema: dict) -> tuple[list[str], int]:
    """([«archivo:línea: campo: motivo»], eventos leídos). Una línea en blanco se ignora.

    Un archivo ilegible o con anidación que el analizador no soporta impide comprobar: lanza
    ErrorContrato (el comando sale con 2), distinto de un evento inválido (1)."""
    fallos: list[str] = []
    leidos = 0
    for archivo in archivos:
        try:
            crudo = Path(archivo).read_bytes()
        except OSError as e:
            raise ErrorContrato(f"{archivo}: no se puede leer ({e.strerror or type(e).__name__})")
        for n, linea in enumerate(crudo.split(b"\n"), 1):
            if not linea.strip():
                continue
            leidos += 1
            try:
                evento = json_estricto(linea.decode("utf-8"))
            except RecursionError:
                raise ErrorContrato(f"{archivo}:{n}: (json): anidación excesiva, no se puede analizar")
            except (ValueError, UnicodeDecodeError) as e:
                fallos.append(f"{archivo}:{n}: (json): {type(e).__name__}: {str(e)[:80]}")
                continue
            try:
                evento = evento_normalizar(evento)
            except ValueError as e:
                fallos.append(f"{archivo}:{n}: (diario): {e}")
                continue
            for campo, motivo in evento_validar(evento, schema):
                fallos.append(f"{archivo}:{n}: {campo}: {motivo}")
    return fallos, leidos


def _evento_gitignore(carpeta: Path) -> None:
    """`*` dentro de .dcl/eventos/: los eventos no ensucian el arbol del proyecto. No pisa uno existente."""
    try:
        fd = os.open(carpeta / ".gitignore", os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o644)
    except FileExistsError:
        return
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        f.write("*\n")


def _evento_archivos(carpeta: Path, sesion: str) -> list[str]:
    if not carpeta.is_dir():
        return []
    rx = re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}-.+-" + re.escape(sesion) + r"\.jsonl")
    return sorted(n for n in os.listdir(carpeta) if rx.fullmatch(n))


def evento_emitir(root: Path, schema: dict, *, tipo: str, proyecto: str, herramienta: str, rol: str,
                  tarea: str = "-", intento: int | None = None, resultado: str = "n/a",
                  ref_evidencia: str = "-", modelo: str = "no verificado", esfuerzo: str = "no verificado",
                  sesion: str | None = None, fuente: str = "declarada", ahora=None) -> tuple[Path, dict]:
    """Valida y añade una línea al archivo de la sesión. Si el evento es inválido no escribe nada.

    `sesion_inicio` crea el archivo en modo exclusivo (nunca pisa uno existente); los demás tipos
    solo añaden a un archivo que ya existe, y nunca lo reescriben. Todo fallo de entorno (enlace
    simbólico, carpeta que es un archivo, permisos) sale como ErrorContrato, nunca como traceback."""
    ahora = ahora or _datetime.now(_timezone.utc)
    with registro_lock(root):
        sin_sesion = tipo != "sesion_inicio" and not sesion
        if tipo == "sesion_inicio":
            sesion = sesion or secrets.token_hex(8)
        elif sin_sesion:
            sesion = "00000000"  # marcador solo para validar el resto; se corta antes de escribir
        evento = {
            "schema": schema.get("properties", {}).get("schema", {}).get("const"),
            "ts": ahora.astimezone(_timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "proyecto": proyecto, "sesion": sesion, "herramienta": herramienta, "rol": rol,
            "modelo": modelo, "esfuerzo": esfuerzo, "tarea": tarea,
            "intento": (0 if tipo == "sesion_inicio" else 1) if intento is None else intento,
            "tipo": tipo, "resultado": resultado, "ref_evidencia": ref_evidencia, "fuente": fuente,
        }
        errs = evento_validar(evento, schema)
        if errs:
            lineas = []
            for campo, motivo in errs:
                desc = schema.get("properties", {}).get(campo.split(".")[0], {}).get("description")
                lineas.append(f"{campo}: {motivo}" + (f" ({desc})" if desc else ""))
            raise ErrorContrato("evento inválido, no se escribió nada:\n  " + "\n  ".join(lineas))
        if sin_sesion:
            raise ErrorContrato("este tipo de evento necesita --sesion (el id que imprimió sesion_inicio)")

        carpeta = root / EVENTO_DIR
        for ruta in (root / ".dcl", carpeta):
            if ruta.is_symlink():
                raise ErrorContrato(f"{ruta.relative_to(root)} es un enlace simbólico; no escribo ahí")
        if carpeta.exists() and not carpeta.is_dir():
            raise ErrorContrato(f"{EVENTO_DIR} existe y no es una carpeta; no escribo ahí")
        sufijo = f"-{proyecto}-{herramienta}-{sesion}.jsonl"
        linea = (json.dumps(evento_a_diario(evento), ensure_ascii=False, separators=(", ", ": ")) + "\n").encode("utf-8")
        try:
            existentes = _evento_archivos(carpeta, sesion)
            if tipo == "sesion_inicio":
                if existentes:
                    raise ErrorContrato(f"la sesión {sesion} ya existe ({existentes[0]}); no se sobrescribe")
                carpeta.mkdir(parents=True, exist_ok=True)
                _evento_gitignore(carpeta)
                destino = carpeta / (evento["ts"][:10] + sufijo)
                try:
                    fd = os.open(destino, os.O_WRONLY | os.O_CREAT | os.O_EXCL | getattr(os, "O_NOFOLLOW", 0), 0o600)
                except FileExistsError:
                    raise ErrorContrato(f"la sesión {sesion} ya existe; no se sobrescribe")
            else:
                propios = [n for n in existentes if n.endswith(sufijo) and n[10:] == sufijo]
                if not propios:
                    raise ErrorContrato(
                        f"no hay sesion_inicio para la sesión {sesion} de {proyecto}/{herramienta}; no se crea un archivo huérfano")
                destino = carpeta / propios[0]
                if destino.is_symlink():
                    raise ErrorContrato("el archivo de la sesión es un enlace simbólico; no escribo ahí")
                _evento_gitignore(carpeta)
                fd = os.open(destino, os.O_WRONLY | os.O_APPEND | getattr(os, "O_NOFOLLOW", 0))
            try:
                escrito = 0
                while escrito < len(linea):  # una sola llamada en la practica: la línea no se parte entre sesiones
                    escrito += os.write(fd, linea[escrito:])
            finally:
                os.close(fd)
        except OSError as e:
            raise ErrorContrato(f"no pude escribir en {EVENTO_DIR}: {e.strerror or type(e).__name__}")
        return destino, evento


# ------------------------------------------------------ etapas de tarea (dcl.etapa/1)
ETAPA_SCHEMA_CANDIDATOS = ("contracts/etapa.schema.json", ".dcl/etapa.schema.json")
ETAPA_DIR = ".dcl/etapas"
ETAPA_CLAVE = ("tarea", "etapa", "intento", "sesion")  # base de unicidad (SG-3)
ETAPA_INTENTO_CORRECCION = 2  # intento ≥ 2 solo en la etapa correccion (ADR 0021)


class EtapaRechazada(ErrorContrato):
    """Registro de etapa inválido o duplicado: no se escribió nada. Sale con 1, como un evento inválido."""


def etapa_schema_ruta(root: Path, explicito: str | None = None) -> Path:
    """`contracts/` (fuente, en dcl-os) primero; si no, la copia en `.dcl/`, y la que acompaña a este `dcl.py`."""
    if explicito:
        return Path(explicito)
    aqui = Path(__file__).resolve().parent
    candidatos = [root / rel for rel in ETAPA_SCHEMA_CANDIDATOS]
    candidatos += [aqui.parent / ETAPA_SCHEMA_CANDIDATOS[0], aqui / "etapa.schema.json"]
    for ruta in candidatos:
        if ruta.is_file():
            return ruta
    raise ErrorContrato(
        "no encuentro el schema de etapas (contracts/etapa.schema.json ni .dcl/etapa.schema.json); "
        "reinstala el kit o pasa --schema"
    )


def etapa_schema_cargar(root: Path, explicito: str | None = None) -> dict:
    ruta = etapa_schema_ruta(root, explicito)
    try:
        schema = json.loads(ruta.read_text(encoding="utf-8"))
    except OSError as e:
        raise ErrorContrato(f"no pude leer el schema {ruta}: {e.strerror or type(e).__name__}")
    except RecursionError:
        raise ErrorContrato(f"no pude leer el schema {ruta}: anidación excesiva")
    except ValueError as e:
        raise ErrorContrato(f"no pude leer el schema {ruta}: {e}")
    schema_revisar(schema)
    if schema.get("properties", {}).get("schema", {}).get("const") != "dcl.etapa/1":
        raise ErrorContrato(f"el schema {ruta} no es dcl.etapa/1")
    return schema


def etapa_reglas(registro, schema: dict) -> list[tuple[str, str]]:
    """Schema del registro y la regla «intento ≥ 2 solo en correccion», que el subconjunto no expresa.
    La aplican igual `etapa-check` y el emisor."""
    errs = schema_validar(registro, schema)
    if not isinstance(registro, dict):
        return errs
    intento = registro.get("intento")
    if type(intento) is int and intento >= ETAPA_INTENTO_CORRECCION and registro.get("etapa") != "correccion":
        errs.append(("intento", "2 a 6 solo en la etapa correccion"))
    return errs


def _etapa_clave(registro: dict) -> str:
    """Commit añade su SHA literal a la clave; las etapas restantes conservan la clave histórica."""
    campos = ETAPA_CLAVE + (("commit",) if registro.get("etapa") == "commit" else ())
    return json.dumps([registro.get(k, "-") for k in campos], ensure_ascii=False)


def _etapa_existentes(carpeta: Path) -> dict:
    """clave -> «archivo:línea» de los registros ya escritos.

    Un histórico ilegible o malformado impide garantizar la unicidad; la emisión falla sin escribir.
    `etapa-check` sigue siendo quien diagnostica las líneas inválidas individualmente.
    """
    vistos: dict[str, str] = {}
    if not carpeta.is_dir():
        return vistos
    for archivo in sorted(carpeta.glob("*.jsonl")):
        try:
            texto = archivo.read_text(encoding="utf-8")
        except (OSError, UnicodeDecodeError) as e:
            raise ErrorContrato(f"{ETAPA_DIR}/{archivo.name}: no se puede leer ({getattr(e, 'strerror', None) or type(e).__name__})")
        for n, linea in enumerate(texto.splitlines(), 1):
            if not linea.strip():
                continue
            try:
                registro = json_estricto(linea)
            except (ValueError, RecursionError) as e:
                raise ErrorContrato(f"{ETAPA_DIR}/{archivo.name}:{n}: histórico JSON inválido; no puedo comprobar unicidad") from e
            if isinstance(registro, dict) and all(k in registro for k in ETAPA_CLAVE):
                vistos.setdefault(_etapa_clave(registro), f"{archivo.name}:{n}")
    return vistos


def etapa_check(archivos, schema: dict) -> tuple[list[str], int]:
    """([«archivo:línea: campo: motivo»], registros leídos). Una línea en blanco se ignora.

    Además de schema y regla de intento, marca duplicados por (tarea, etapa, intento, sesión),
    añadiendo commit solo para etapa=commit. Un archivo ilegible impide comprobar: lanza ErrorContrato
    (sale con 2), distinto de un registro inválido (1)."""
    fallos: list[str] = []
    leidos = 0
    vistos: dict[str, str] = {}
    for archivo in archivos:
        try:
            crudo = Path(archivo).read_bytes()
        except OSError as e:
            raise ErrorContrato(f"{archivo}: no se puede leer ({e.strerror or type(e).__name__})")
        for n, linea in enumerate(crudo.split(b"\n"), 1):
            if not linea.strip():
                continue
            leidos += 1
            try:
                registro = json_estricto(linea.decode("utf-8"))
            except RecursionError:
                raise ErrorContrato(f"{archivo}:{n}: (json): anidación excesiva, no se puede analizar")
            except (ValueError, UnicodeDecodeError) as e:
                fallos.append(f"{archivo}:{n}: (json): {type(e).__name__}: {str(e)[:80]}")
                continue
            errs = etapa_reglas(registro, schema)
            for campo, motivo in errs:
                fallos.append(f"{archivo}:{n}: {campo}: {motivo}")
            if not errs:
                clave = _etapa_clave(registro)
                if clave in vistos:
                    fallos.append(f"{archivo}:{n}: registro: duplicado de {vistos[clave]} (misma clave condicional de etapa)")
                else:
                    vistos[clave] = f"{archivo}:{n}"
    return fallos, leidos


def etapa_emitir(root: Path, schema: dict, *, proyecto: str, version: str, tarea: str, etapa: str, rol: str,
                 herramienta: str, sesion: str, intento: int = 1, resultado: str = "n/a",
                 modelo: str = "no verificado", esfuerzo: str = "no verificado", commit: str = "-",
                 ref_evidencia: str = "-", fuente: str = "declarada", ahora=None) -> tuple[Path, dict]:
    """Valida y añade un registro al archivo de la etapa. Si es inválido o duplicado no escribe nada.

    Un registro que viene de git se escribe como `observada` (decisión de coordinación de v0.3): el
    emisor no lee git, así que quien llama pasa `fuente=observada`. Nunca escribe `derivada`."""
    ahora = ahora or _datetime.now(_timezone.utc)
    with registro_lock(root):
        registro = {
            "schema": "dcl.etapa/1",
            "ts": ahora.astimezone(_timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "proyecto": proyecto, "version": version, "tarea": tarea, "etapa": etapa, "rol": rol,
            "herramienta": herramienta, "modelo": modelo, "esfuerzo": esfuerzo, "sesion": sesion,
            "intento": intento, "resultado": resultado, "commit": commit, "ref_evidencia": ref_evidencia,
            "fuente": fuente,
        }
        errs = etapa_reglas(registro, schema)
        if errs:
            lineas = [f"{campo}: {motivo}" for campo, motivo in errs]
            raise EtapaRechazada("etapa inválida, no se escribió nada:\n  " + "\n  ".join(lineas))

        carpeta = root / ETAPA_DIR
        for ruta in (root / ".dcl", carpeta):
            if ruta.is_symlink():
                raise ErrorContrato(f"{ruta.relative_to(root)} es un enlace simbólico; no escribo ahí")
        if carpeta.exists() and not carpeta.is_dir():
            raise ErrorContrato(f"{ETAPA_DIR} existe y no es una carpeta; no escribo ahí")
        try:
            vistos = _etapa_existentes(carpeta)
            clave = _etapa_clave(registro)
            if clave in vistos:
                raise EtapaRechazada(
                    f"etapa: registro duplicado (misma clave condicional de etapa, ya en {ETAPA_DIR}/{vistos[clave]}); "
                    "no se escribió nada")
            carpeta.mkdir(parents=True, exist_ok=True)
            destino = carpeta / f"{registro['ts'][:10]}-{proyecto}-{sesion}.jsonl"
            linea = (json.dumps(registro, ensure_ascii=False, separators=(", ", ": ")) + "\n").encode("utf-8")
            fd = os.open(destino, os.O_WRONLY | os.O_CREAT | os.O_APPEND | getattr(os, "O_NOFOLLOW", 0), 0o600)
            try:
                escrito = 0
                while escrito < len(linea):
                    escrito += os.write(fd, linea[escrito:])
            finally:
                os.close(fd)
        except OSError as e:
            raise ErrorContrato(f"no pude escribir en {ETAPA_DIR}: {e.strerror or type(e).__name__}")
        return destino, registro


# ---------------------------------------------- ciclos de remediacion (dcl.remediacion/1)
import stat as _stat

REMEDIACION_SCHEMA_CANDIDATOS = ("contracts/remediacion.schema.json", ".dcl/remediacion.schema.json")
REMEDIACION_DIR = ".dcl/remediaciones"
REMEDIACION_MAX_ARCHIVOS = 1000
REMEDIACION_MAX_BYTES = 10 * 1024 * 1024
REMEDIACION_MAX_LINEA = 64 * 1024


def _remediacion_orden(r: dict) -> tuple:
    origen = r.get("_origen", "")
    archivo, _, linea = origen.rpartition(":")
    try:
        n = int(linea)
    except ValueError:
        archivo, n = origen, 2**31 - 1
    return (str(r.get("proyecto")), str(r.get("tarea")),
            ts_parsear(r["ts"]) or _datetime.max.replace(tzinfo=_timezone.utc), archivo, n)


def remediacion_schema_ruta(root: Path, explicito: str | None = None) -> Path:
    if explicito:
        return Path(explicito)
    aqui = Path(__file__).resolve().parent
    for ruta in [root / rel for rel in REMEDIACION_SCHEMA_CANDIDATOS] + [
        aqui.parent / REMEDIACION_SCHEMA_CANDIDATOS[0], aqui / "remediacion.schema.json"
    ]:
        if ruta.is_file():
            return ruta
    raise ErrorContrato("no encuentro el schema de remediación; reinstala el kit o pasa --schema")


def remediacion_schema_cargar(root: Path, explicito: str | None = None) -> dict:
    ruta = remediacion_schema_ruta(root, explicito)
    try:
        schema = json.loads(ruta.read_text(encoding="utf-8"))
    except (OSError, ValueError, RecursionError) as e:
        raise ErrorContrato(f"no pude leer el schema de remediación: {type(e).__name__}")
    schema_revisar(schema)
    if schema.get("properties", {}).get("schema", {}).get("const") != "dcl.remediacion/1":
        raise ErrorContrato("el schema no es dcl.remediacion/1")
    return schema


def remediacion_validar(registro, schema: dict) -> list[tuple[str, str]]:
    errores = schema_validar(registro, schema)
    if not isinstance(registro, dict):
        return errores
    ts = registro.get("ts")
    if isinstance(ts, str) and "ts" not in {c for c, _ in errores} and not ts_valido(ts):
        errores.append(("ts", "no es una fecha RFC 3339 real"))
    accion, rol, resultado = registro.get("accion"), registro.get("rol"), registro.get("resultado")
    if accion in ("apertura", "cierre") and rol != "qa":
        errores.append(("rol", "apertura y cierre solo admiten qa"))
    if accion == "correccion" and rol in ("qa", "validador"):
        errores.append(("rol", "correccion no admite qa ni validador"))
    if rol == "validador":
        errores.append(("rol", "validador no participa en ciclos"))
    if accion == "apertura" and resultado not in ("parcial", "rechazada"):
        errores.append(("resultado", "apertura requiere parcial o rechazada"))
    if accion == "cierre" and resultado not in ("aprobada", "parcial", "rechazada", "escalar"):
        errores.append(("resultado", "resultado no permitido para cierre"))
    if accion == "commit" and registro.get("commit") == "-":
        errores.append(("commit", "commit requiere SHA"))
    if accion != "commit" and registro.get("commit") != "-":
        errores.append(("commit", "solo commit admite SHA"))
    if accion == "commit" and registro.get("sesion") != "-":
        errores.append(("sesion", "commit requiere sesion '-'"))
    if accion != "commit" and registro.get("sesion") == "-":
        errores.append(("sesion", "esta acción requiere sesión"))
    return errores


def _remediacion_clave(registro: dict) -> tuple:
    return tuple(registro[k] for k in ("proyecto", "tarea", "ciclo", "accion", "sesion", "commit"))


def _remediacion_leer(root: Path, schema: dict, archivos=None) -> tuple[list[dict], list[str]]:
    carpeta = root / REMEDIACION_DIR
    if carpeta.is_symlink():
        raise ErrorContrato(f"{REMEDIACION_DIR} es un enlace simbólico; no se lee")
    rutas = [Path(p) for p in archivos] if archivos else sorted(carpeta.glob("*.jsonl")) if carpeta.is_dir() else []
    if len(rutas) > REMEDIACION_MAX_ARCHIVOS:
        raise ErrorContrato("se excede el máximo de archivos de remediación")
    registros, errores, bytes_leidos = [], [], 0
    for ruta in rutas:
        try:
            fd = os.open(ruta, os.O_RDONLY | getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_NONBLOCK", 0))
            with os.fdopen(fd, "rb") as f:
                if not _stat.S_ISREG(os.fstat(f.fileno()).st_mode):
                    raise ErrorContrato(f"{ruta}: no es un archivo regular")
                datos = f.read(REMEDIACION_MAX_BYTES - bytes_leidos + 1)
        except OSError as e:
            raise ErrorContrato(f"{ruta}: no se puede leer ({e.strerror or type(e).__name__})")
        bytes_leidos += len(datos)
        if bytes_leidos > REMEDIACION_MAX_BYTES:
            raise ErrorContrato("se excede el máximo de bytes de remediación")
        for n, linea in enumerate(datos.splitlines(), 1):
            if not linea.strip():
                continue
            if len(linea) > REMEDIACION_MAX_LINEA:
                errores.append(f"{ruta}:{n}: línea excede 64 KiB")
                continue
            try:
                reg = json_estricto(linea.decode("utf-8"))
            except (ValueError, UnicodeDecodeError, RecursionError) as e:
                errores.append(f"{ruta}:{n}: JSON inválido ({type(e).__name__})")
                continue
            validar = remediacion_validar(reg, schema)
            errores.extend(f"{ruta}:{n}: {c}: {m}" for c, m in validar)
            if isinstance(reg, dict) and not validar:
                reg = dict(reg)
                reg["_origen"] = f"{ruta}:{n}"
                registros.append(reg)
    return registros, errores


def remediacion_reglas(registros: list[dict]) -> list[str]:
    """Comprueba las invariantes por tarea, en orden determinista por ts, archivo y línea."""
    errores, abiertos, ciclos = [], {}, {}
    claves = set()
    ordenados = sorted(registros, key=_remediacion_orden)
    for r in ordenados:
        clave, tarea = _remediacion_clave(r), (r.get("proyecto"), r.get("tarea"))
        ciclo = (r.get("proyecto"), r.get("tarea"), r.get("ciclo"))
        if clave in claves:
            errores.append(f"{r['_origen']}: registro duplicado")
        claves.add(clave)
        accion = r.get("accion")
        previo = ciclos.get(ciclo)
        if accion == "apertura":
            if previo is not None:
                errores.append(f"{r['_origen']}: segunda apertura del ciclo")
            elif tarea in abiertos:
                errores.append(f"{r['_origen']}: otro ciclo sigue abierto")
            else:
                ciclos[ciclo] = {"apertura": r, "cierre": None}
                abiertos[tarea] = ciclo
            continue
        if previo is None:
            errores.append(f"{r['_origen']}: acción sin apertura conocida")
        elif previo["cierre"] is not None:
            errores.append(f"{r['_origen']}: acción posterior al cierre")
        elif accion == "cierre":
            if ts_parsear(r["ts"]) < ts_parsear(previo["apertura"]["ts"]):
                errores.append(f"{r['_origen']}: cierre anterior a apertura")
            else:
                previo["cierre"] = r
                abiertos.pop(tarea, None)
    return errores


def remediacion_check(archivos, schema: dict, root: Path | None = None) -> tuple[list[str], int]:
    if archivos:
        registros, fallos = _remediacion_leer(Path.cwd() if root is None else root, schema, archivos)
    else:
        registros, fallos = _remediacion_leer(Path.cwd() if root is None else root, schema)
    fallos.extend(remediacion_reglas(registros))
    return fallos, len(registros)


def _remediacion_archivos(carpeta: Path) -> list[Path]:
    if carpeta.is_symlink():
        raise ErrorContrato(f"{REMEDIACION_DIR} es un enlace simbólico; no escribo ahí")
    if carpeta.exists() and not carpeta.is_dir():
        raise ErrorContrato(f"{REMEDIACION_DIR} existe y no es una carpeta")
    return sorted(carpeta.glob("*.jsonl")) if carpeta.is_dir() else []


def remediacion_emitir(root: Path, schema: dict, *, proyecto: str, tarea: str, accion: str, rol: str,
                       herramienta: str, sesion: str, resultado: str = "n/a", ciclo: str | None = None,
                       commit: str = "-", modelo: str = "no verificado", esfuerzo: str = "no verificado",
                       ref_evidencia: str = "-", ahora=None) -> tuple[Path, dict]:
    with registro_lock(root):
        return _remediacion_emitir_sin_cerrojo(
            root, schema, proyecto=proyecto, tarea=tarea, accion=accion, rol=rol, herramienta=herramienta,
            sesion=sesion, resultado=resultado, ciclo=ciclo, commit=commit, modelo=modelo,
            esfuerzo=esfuerzo, ref_evidencia=ref_evidencia, ahora=ahora)


def _remediacion_emitir_sin_cerrojo(root: Path, schema: dict, *, proyecto: str, tarea: str, accion: str, rol: str,
                       herramienta: str, sesion: str, resultado: str = "n/a", ciclo: str | None = None,
                       commit: str = "-", modelo: str = "no verificado", esfuerzo: str = "no verificado",
                       ref_evidencia: str = "-", ahora=None) -> tuple[Path, dict]:
    ahora = ahora or _datetime.now(_timezone.utc)
    if accion == "apertura":
        ciclo = secrets.token_hex(8)
    elif not ciclo:
        raise ErrorContrato("esta acción requiere --ciclo")
    registro = {"schema": "dcl.remediacion/1", "ts": ahora.astimezone(_timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%fZ"),
                "proyecto": proyecto, "tarea": tarea, "ciclo": ciclo, "accion": accion, "rol": rol,
                "herramienta": herramienta, "modelo": modelo, "esfuerzo": esfuerzo, "sesion": sesion,
                "resultado": resultado, "commit": commit, "ref_evidencia": ref_evidencia, "fuente": "declarada"}
    errores = remediacion_validar(registro, schema)
    if errores:
        raise ErrorContrato("remediación inválida, no se escribió nada:\n  " + "\n  ".join(f"{c}: {m}" for c, m in errores))
    carpeta = root / REMEDIACION_DIR
    try:
        archivos = _remediacion_archivos(carpeta)
        existentes, lectura = _remediacion_leer(root, schema)
        if lectura:
            raise ErrorContrato("hay registros inválidos; ejecuta remediacion-check antes de escribir")
        if remediacion_reglas(existentes):
            raise ErrorContrato("hay vínculos inconsistentes; ejecuta remediacion-check antes de escribir")
        destino = carpeta / f"{registro['ts'][:10]}-{proyecto}-{sesion}.jsonl"
        linea_nueva = 1
        if destino.exists() or destino.is_symlink():
            try:
                fd_lectura = os.open(destino, os.O_RDONLY | getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_NONBLOCK", 0))
                with os.fdopen(fd_lectura, "rb") as f:
                    if not _stat.S_ISREG(os.fstat(f.fileno()).st_mode):
                        raise ErrorContrato("el archivo de sesión no es regular; no escribo")
                    linea_nueva += sum(1 for _ in f)
            except OSError as e:
                raise ErrorContrato(f"no pude leer archivo de sesión: {e.strerror or type(e).__name__}")
        candidato = [*existentes, {**registro, "_origen": f"{destino}:{linea_nueva}"}]
        reglas = remediacion_reglas(candidato)
        # La secuencia cierre + nueva apertura en una sesión se escribe como dos llamadas explícitas;
        # no hay inferencia ni apertura automática.
        if reglas:
            raise ErrorContrato("remediación rechazada, no se escribió nada:\n  " + "\n  ".join(reglas))
        carpeta.mkdir(parents=True, exist_ok=True)
        gitignore = carpeta / ".gitignore"
        try:
            fd = os.open(gitignore, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o644)
            with os.fdopen(fd, "w", encoding="utf-8") as f:
                f.write("*\n")
        except FileExistsError:
            pass
        linea = (json.dumps(registro, ensure_ascii=False, separators=(", ", ": ")) + "\n").encode("utf-8")
        fd = os.open(destino, os.O_WRONLY | os.O_CREAT | os.O_APPEND | getattr(os, "O_NOFOLLOW", 0)
                     | getattr(os, "O_NONBLOCK", 0), 0o600)
        try:
            if not _stat.S_ISREG(os.fstat(fd).st_mode):
                raise ErrorContrato("el archivo de sesión no es regular; no escribo")
            os.fchmod(fd, 0o600)
            escrito = 0
            while escrito < len(linea):
                escrito += os.write(fd, linea[escrito:])
        finally:
            os.close(fd)
    except OSError as e:
        raise ErrorContrato(f"no pude escribir en {REMEDIACION_DIR}: {e.strerror or type(e).__name__}")
    return destino, registro


def remediacion_abierto(root: Path, schema: dict, proyecto: str, tarea: str) -> str:
    registros, errores = _remediacion_leer(root, schema)
    errores.extend(remediacion_reglas(registros))
    if errores:
        raise ErrorContrato("hay registros inválidos; ejecuta remediacion-check")
    abiertos = {}
    for r in sorted(registros, key=_remediacion_orden):
        if r["proyecto"] == proyecto and r["tarea"] == tarea:
            if r["accion"] == "apertura":
                abiertos[r["ciclo"]] = True
            elif r["accion"] == "cierre":
                abiertos.pop(r["ciclo"], None)
    if len(abiertos) != 1:
        raise ErrorContrato("remediación rechazada: se esperaba exactamente un ciclo abierto")
    return next(iter(abiertos))
# H10: registro local de los commits creados por `commit-flow` o por el integrador. Vive en el directorio git
# (`<git-dir>/dcl-commits/<sha>.json`) y no ensucia el árbol. Es detección, no prevención: un commit directo
# aparece en la siguiente comprobación. Única implementación: `src/dcl_os/commits.py` la carga desde aquí.
COMMIT_CARPETA = "dcl-commits"
COMMIT_ORIGENES = ("commit-flow", "integrador")
COMMIT_DECISORES = ("David",)


class ErrorCommits(ValueError):
    """Entrada de registro inválida o git no disponible."""


def _commit_git(cwd, *args):
    r = subprocess.run(["git", "-C", str(cwd), *args], capture_output=True, text=True, check=False)
    if r.returncode != 0:
        raise ErrorCommits(f"git {' '.join(args[:2])}: {r.stderr.strip() or 'falló'}")
    return r.stdout.strip()


def commit_registrar(root, sha, origen):
    """Escribe la entrada de un commit creado por un camino autorizado. Devuelve la ruta escrita."""
    if origen not in COMMIT_ORIGENES:
        raise ErrorCommits(f"origen no admitido: {origen}")
    if not re.fullmatch(r"[0-9a-f]{40}", sha or ""):
        raise ErrorCommits("el SHA debe tener 40 caracteres")
    asunto = _commit_git(root, "log", "-1", "--format=%s", sha)
    carpeta = Path(root) / _commit_git(root, "rev-parse", "--git-path", COMMIT_CARPETA)
    carpeta.mkdir(parents=True, exist_ok=True)
    destino = carpeta / f"{sha}.json"
    destino.write_text(json.dumps({"sha": sha, "asunto": asunto, "origen": origen}, ensure_ascii=False) + "\n",
                       encoding="utf-8")
    return destino


def commit_excepcionar(root, sha, decide, motivo, evidencia):
    """Registra aprobación explícita sin modificar el origen real del commit."""
    if not re.fullmatch(r"[0-9a-f]{40}", sha or ""):
        raise ErrorCommits("el SHA debe tener 40 caracteres")
    try:
        _commit_git(root, "merge-base", "--is-ancestor", sha, "dev")
    except ErrorCommits:
        raise ErrorCommits("el SHA debe pertenecer a dev")
    if decide not in COMMIT_DECISORES:
        raise ErrorCommits("--decide debe ser David")
    if not isinstance(motivo, str) or not motivo.strip():
        raise ErrorCommits("el motivo no puede estar vacío")
    ruta = Path(evidencia or "")
    if ruta.is_absolute() or not evidencia or ".." in ruta.parts:
        raise ErrorCommits("la evidencia debe ser una ruta relativa versionada")
    asunto = _commit_git(root, "log", "-1", "--format=%s", sha)
    try:
        blob = _commit_git(root, "rev-parse", f"HEAD:{ruta.as_posix()}")
        worktree_blob = _commit_git(root, "hash-object", str(Path(root) / ruta))
    except ErrorCommits:
        raise ErrorCommits("la evidencia debe existir y estar versionada en HEAD")
    if blob != worktree_blob:
        raise ErrorCommits("la evidencia del árbol de trabajo difiere de la versión registrada en HEAD")
    carpeta = Path(root) / _commit_git(root, "rev-parse", "--git-path", COMMIT_CARPETA)
    carpeta.mkdir(parents=True, exist_ok=True)
    destino = carpeta / f"{sha}.json"
    if destino.exists():
        actual = json.loads(destino.read_text(encoding="utf-8"))
        if actual.get("origen") not in COMMIT_ORIGENES and actual.get("origen") != "directo":
            raise ErrorCommits("el registro existente tiene un origen inválido")
        origen = actual["origen"]
    else:
        origen = "directo"
    registro = {"sha": sha, "asunto": asunto, "origen": origen, "excepcion": {
        "decide": decide, "motivo": motivo.strip(), "evidencia": ruta.as_posix(), "evidencia_sha": blob}}
    destino.write_text(json.dumps(registro, ensure_ascii=False) + "\n", encoding="utf-8")
    return destino


def commit_sin_registro(root, rama="dev", ventana=30):
    """Commits recientes de `rama` sin entrada de registro. Solo lectura."""
    carpeta = Path(root) / _commit_git(root, "rev-parse", "--git-path", COMMIT_CARPETA)
    faltan = []
    for sha in filter(None, _commit_git(root, "rev-list", f"--max-count={ventana}", rama).splitlines()):
        archivo = carpeta / f"{sha}.json"
        registro = None
        if archivo.is_file():
            try:
                registro = json.loads(archivo.read_text(encoding="utf-8"))
            except (OSError, ValueError):
                registro = None
        if registro and isinstance(registro.get("excepcion"), dict):
            exc = registro["excepcion"]
            try:
                actual = _commit_git(root, "rev-parse", f"HEAD:{exc['evidencia']}")
            except (ErrorCommits, KeyError):
                actual = ""
            if (actual == exc.get("evidencia_sha") and registro.get("sha") == sha
                    and registro.get("origen") == "directo" and exc.get("decide") == "David"
                    and str(exc.get("motivo", "")).strip()):
                continue
            registro = None
        if not registro:
            faltan.append({"sha": sha, "asunto": _commit_git(root, "log", "-1", "--format=%s", sha)})
    return faltan


def commit_clasificar(root, rama="dev", ventana=30):
    carpeta = Path(root) / _commit_git(root, "rev-parse", "--git-path", COMMIT_CARPETA)
    excepciones, faltan = [], []
    for sha in filter(None, _commit_git(root, "rev-list", f"--max-count={ventana}", rama).splitlines()):
        archivo = carpeta / f"{sha}.json"
        try:
            registro = json.loads(archivo.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            faltan.append({"sha": sha, "asunto": _commit_git(root, "log", "-1", "--format=%s", sha)})
            continue
        exc = registro.get("excepcion")
        if isinstance(exc, dict):
            try:
                actual = _commit_git(root, "rev-parse", f"HEAD:{exc['evidencia']}")
            except (ErrorCommits, KeyError):
                actual = ""
            if (actual == exc.get("evidencia_sha") and registro.get("sha") == sha
                    and registro.get("origen") == "directo" and exc.get("decide") == "David"
                    and str(exc.get("motivo", "")).strip()):
                excepciones.append({"sha": sha, "asunto": registro.get("asunto", ""), "origen": "directo",
                                    "decide": exc["decide"], "motivo": exc["motivo"],
                                    "evidencia": exc["evidencia"], "evidencia_sha": exc["evidencia_sha"]})
                continue
        if registro.get("sha") != sha or registro.get("origen") not in COMMIT_ORIGENES:
            faltan.append({"sha": sha, "asunto": _commit_git(root, "log", "-1", "--format=%s", sha)})
    return excepciones, faltan


def _squash_resultado(candidato, motivo, rama, head_sha="", head_asunto="",
                      archivos_head=None, archivos_staged=None, archivos_comunes=None):
    return {
        "candidato": candidato,
        "motivo": motivo,
        "rama": rama,
        "head_sha": head_sha,
        "head_asunto": head_asunto,
        "archivos_head": archivos_head or [],
        "archivos_staged": archivos_staged or [],
        "archivos_comunes": archivos_comunes or [],
    }


def _citado_en_verificaciones(root, head_sha):
    carpeta = Path(root) / "docs" / "verification"
    if not carpeta.is_dir():
        return None
    patron = re.compile(rf"\b({re.escape(head_sha[:7])}[0-9a-f]*)\b")
    for archivo in sorted(carpeta.rglob("*.md")):
        try:
            texto = archivo.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue
        for m in patron.finditer(texto):
            if head_sha.startswith(m.group(1)):
                return archivo.relative_to(root).as_posix()
    return None


def commit_squash_check(root, rama="dev"):
    """Evalúa de solo lectura si HEAD en `rama` es candidato seguro para squash con lo staged."""
    root = Path(root)
    rama_actual = _commit_git(root, "branch", "--show-current")
    if not rama_actual or rama_actual != rama:
        return _squash_resultado(
            False, f"la rama actual ({rama_actual or 'detached'}) no es {rama}", rama
        )
    r_head = subprocess.run(
        ["git", "-C", str(root), "rev-parse", "--verify", "HEAD"],
        capture_output=True, text=True, check=False,
    )
    if r_head.returncode != 0:
        return _squash_resultado(False, "el repositorio no tiene HEAD", rama)
    head_sha = r_head.stdout.strip()
    head_asunto = _commit_git(root, "log", "-1", "--format=%s", "HEAD")

    padres = _commit_git(root, "rev-list", "--parents", "-n", "1", "HEAD").split()
    if len(padres) > 2:
        return _squash_resultado(False, "HEAD es un commit de merge", rama, head_sha, head_asunto)

    remotas = [line.strip() for line in _commit_git(root, "branch", "-r", "--contains", "HEAD").splitlines() if line.strip()]
    if remotas:
        return _squash_resultado(
            False, f"HEAD ya está publicado en remoto ({remotas[0]})", rama, head_sha, head_asunto
        )

    tags = [line.strip() for line in _commit_git(root, "tag", "--points-at", "HEAD").splitlines() if line.strip()]
    if tags or re.match(r"^chore(\([^)]*\))?:\s*release\b", head_asunto, re.I):
        return _squash_resultado(
            False, "HEAD es un commit de release o tiene un tag", rama, head_sha, head_asunto
        )

    carpeta_commits = Path(root) / _commit_git(root, "rev-parse", "--git-path", COMMIT_CARPETA)
    reg_head = carpeta_commits / f"{head_sha}.json"
    if reg_head.is_file():
        try:
            if json.loads(reg_head.read_text(encoding="utf-8")).get("origen") == "integrador":
                return _squash_resultado(
                    False, "HEAD es una integración de tarea (integrador)", rama, head_sha, head_asunto
                )
        except (OSError, ValueError):
            pass

    archivos_head = sorted(
        filter(None, _commit_git(root, "diff-tree", "--no-commit-id", "--name-only", "-r", "--root", "HEAD").splitlines())
    )
    if "TASKS.md" in archivos_head:
        r_head_tasks = subprocess.run(
            ["git", "-C", str(root), "show", "--format=", "-U0", "HEAD", "--", "TASKS.md"],
            capture_output=True, text=True, check=False,
        )
        if r_head_tasks.returncode == 0 and re.search(r"^\+(?!\+\+).*\[x\]", r_head_tasks.stdout, re.M):
            return _squash_resultado(
                False, "HEAD cierra una tarea ([x] en TASKS.md)", rama, head_sha, head_asunto
            )

    citado_en = _citado_en_verificaciones(root, head_sha)
    if citado_en:
        return _squash_resultado(False, f"HEAD está citado en {citado_en}", rama, head_sha, head_asunto)

    archivos_staged = sorted(
        filter(None, _commit_git(root, "diff", "--cached", "--name-only").splitlines())
    )
    if not archivos_staged:
        return _squash_resultado(
            False, "no hay archivos en stage (ejecuta git add antes de comprobar)",
            rama, head_sha, head_asunto,
        )

    if "TASKS.md" in archivos_staged:
        diff_tasks = _commit_git(root, "diff", "--cached", "-U0", "--", "TASKS.md")
        if re.search(r"^\+(?!\+\+).*\[x\]", diff_tasks, re.M):
            return _squash_resultado(
                False, "el cambio en stage cierra una tarea ([x] en TASKS.md)",
                rama, head_sha, head_asunto, archivos_staged=archivos_staged,
            )

    archivos_comunes = sorted(set(archivos_staged) & set(archivos_head))
    if not archivos_comunes:
        return _squash_resultado(
            False, "los archivos en stage no coinciden con los de HEAD",
            rama, head_sha, head_asunto, archivos_head, archivos_staged,
        )
    return _squash_resultado(
        True,
        f"HEAD es local y comparte {len(archivos_comunes)} archivo(s) con stage",
        rama, head_sha, head_asunto, archivos_head, archivos_staged, archivos_comunes,
    )


# ----------------------------------------------------------------------- main
def print_report(rep: Report, ok_msg: str) -> int:
    for w in rep.warnings:
        print("aviso", w)
    for e in rep.errors:
        print("error", e)
    if rep.errors:
        print(f"\n{len(rep.errors)} error(es)")
        return 1
    print(ok_msg)
    return 0


# ---------------------------------------------------------------------------
# tarea-check: convención de id de tarea en el asunto del commit (ADR 0003)
# ---------------------------------------------------------------------------

_TC_ID = r"[A-Za-z][A-Za-z0-9._-]*"
_TC_ASUNTO = re.compile(rf"^(?P<base>.*?\S)(?P<ids>\s+\[{_TC_ID}\](?:\s*\[{_TC_ID}\])*)\s*$")
# Formatos: tarea `**ID: ...`, casilla de gate `**ID:**` seguida de cualquier cosa, incluido nada (PP-51a),
# `**ID** ...` y `**ID** — ...`.
# Falso positivo conocido, sin corregir: una negrita-etiqueta con dos puntos en una línea [x], como
# `- [x] **Nota:** texto`, se toma por un id de tarea. Si esa línea se marca [x] nueva, tarea-check exige
# que `Nota` exista como id en TASKS.md o ARCHIVES.md.
_TC_TAREA = re.compile(r"^\s*- \[(?P<m>[ xX~])\] \*\*(?P<id>" + _TC_ID + r"?)(?:: |:\*\*|\s+[—–-]\s+|\*\*)")
# Palabras que el hook commit-msg bloquea; un id que las contenga no podría citarse.
_TC_RESERVADAS = ("anthropic", "co-authored", "generated with")
_TC_ARBOL_VACIO = "4b825dc642cb6eb9a060e54bf8d69288fbbc9904"


class ErrorEntorno(Exception):
    """El comando no pudo ejecutarse por el entorno (no es una violación de la regla)."""


def _tc_git(root: Path, *args: str) -> subprocess.CompletedProcess:
    try:
        return subprocess.run(["git", *args], cwd=root, capture_output=True, text=True, encoding="utf-8")
    except (OSError, ValueError) as e:
        raise ErrorEntorno(f"no puedo ejecutar git: {type(e).__name__}") from e


def _tc_ids(texto: str) -> dict[str, bool]:
    """Ids de tarea del texto y si están marcados."""
    out: dict[str, bool] = {}
    for linea in strip_comments(texto).splitlines():
        m = _TC_TAREA.match(linea)
        if m:
            out[m.group("id")] = m.group("m") in "xX"
    return out


def _tc_reservado(i: str) -> bool:
    bajo = i.lower()
    return any(p in bajo for p in _TC_RESERVADAS) or "ai" in re.split(r"[._-]", bajo)


def _tc_ref_error(i: str, pos: int | None = None) -> str:
    if "claude" in i.lower() or _tc_reservado(i):
        return f"en la posición {pos}" if pos is not None else "con nombre de proveedor"
    return f"[{i}]"


def _tc_indice(root: Path, ruta: str) -> str | None:
    """Contenido de `ruta` en el índice; si no está allí, en disco; si no existe, None."""
    r = _tc_git(root, "show", f":./{ruta}")
    if r.returncode == 0:
        return r.stdout
    p = root / ruta
    if p.is_file():
        try:
            return p.read_text(encoding="utf-8")
        except (OSError, UnicodeDecodeError) as e:
            raise ErrorEntorno(f"no puedo leer {ruta}: {type(e).__name__}") from e
    return None


def tarea_check(root: Path, cfg: dict, mensaje: Path, amend: bool = False) -> tuple[int, list[str]]:
    """Devuelve (código, líneas). 0 correcto, 1 violación de la regla. Lanza ErrorEntorno si no puede
    ejecutarse. Los textos no repiten las palabras que bloquea el hook (PL-D24)."""
    try:
        crudo = mensaje.read_text(encoding="utf-8")
    except (OSError, UnicodeDecodeError) as e:
        raise ErrorEntorno(f"no puedo leer el archivo del mensaje: {type(e).__name__}") from e
    lineas = [l for l in crudo.splitlines() if not l.startswith("#") and l.strip()]
    asunto = lineas[0].strip() if lineas else ""
    if asunto.startswith(("Merge ", "Revert ")):
        return 0, ["tarea-check: merge o revert, sin comprobación de tarea"]

    d = cfg["doc_check"]
    if _tc_git(root, "rev-parse", "--git-dir").returncode != 0:
        raise ErrorEntorno("el directorio no es un repositorio git")
    tareas = _tc_indice(root, d["tasks"])
    if tareas is None:
        raise ErrorEntorno(f"no existe {d['tasks']}")
    existentes = set(_tc_ids(tareas))
    archivo = _tc_indice(root, d["archives"])
    if archivo is not None:
        existentes |= set(_tc_ids(archivo))
    # DCL-REG-4: el integrador mueve la fila cerrada a docs/tareas/<versión>.md en el mismo commit. Sin leer ese
    # archivo, el commit de integración citaba un id que ya no estaba en TASKS.md y el hook lo rechazaba siempre.
    for ruta_archivo in _tc_git(root, "ls-files", "--", "docs/tareas/*.md").stdout.splitlines():
        contenido = _tc_indice(root, ruta_archivo)
        if contenido is not None:
            existentes |= set(_tc_ids(contenido))

    # Base de comparación: el padre del commit que se crea (HEAD~1 con --amend; árbol vacío si no hay padre).
    base = "HEAD~1" if amend else "HEAD"
    if _tc_git(root, "rev-parse", "--verify", "--quiet", f"{base}^{{commit}}").returncode != 0:
        base = None
    previo = ""
    if base:
        r = _tc_git(root, "show", f"{base}:./{d['tasks']}")
        previo = r.stdout if r.returncode == 0 else ""
    antes = _tc_ids(previo)
    ahora = _tc_ids(tareas)
    nuevas_marcas = sorted(i for i, hecho in ahora.items() if hecho and not antes.get(i, False))

    m = _TC_ASUNTO.match(asunto)
    citados = re.findall(rf"\[({_TC_ID})\]", m.group("ids")) if m else []
    errores: list[str] = []
    for n, i in enumerate(citados, 1):
        if _tc_reservado(i):
            errores.append(f"el id número {n} del asunto usa una palabra reservada por el hook de mensajes; elige otro prefijo")
    for i in sorted(set(i for i, _ in ahora.items() if i not in antes and _tc_reservado(i))):
        errores.append(f"{d['tasks']}: hay un id nuevo con una palabra reservada por el hook de mensajes; elige otro prefijo")
        break
    if not errores:
        vistos: set[str] = set()
        for pos, i in enumerate(citados, 1):
            if i in vistos:
                ref = _tc_ref_error(i, pos) if "claude" in i.lower() else f"[{i}]"
                errores.append(f"el id {ref} está repetido en el asunto")
            vistos.add(i)
            if i not in existentes:
                ref = _tc_ref_error(i, pos) if "claude" in i.lower() else f"[{i}]"
                errores.append(f"el id {ref} no existe en {d['tasks']} ni en {d['archives']}")
        for i in nuevas_marcas:
            if i not in citados:
                if "claude" in i.lower():
                    errores.append("el diff marca [x] en una fila con nombre de proveedor y el asunto no cita su id")
                else:
                    errores.append(f"el diff marca [x] en {i} y el asunto no cita [{i}]")
    if errores:
        return 1, [f"tarea-check: {e}" for e in errores]
    if citados:
        return 0, [f"tarea-check: ids citados y existentes: {', '.join(citados)}"]
    return 0, ["tarea-check: el commit no marca tareas y no cita ninguna"]


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="dcl", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)

    def common(p):
        p.add_argument("--root", default=".")
        p.add_argument("--config", default=None)

    p = sub.add_parser("doc-check"); common(p)
    p = sub.add_parser("release-check"); common(p)
    p.add_argument("tag"); p.add_argument("--skip-git", action="store_true")
    p = sub.add_parser("release-merge", help="fusiona el PR solo si todos los checks y estados de commit de su head terminan en success"); common(p)
    p.add_argument("pr"); p.add_argument("--skipped-ok", action="append", default=[], help="check que puede terminar en skipped (repetible)")
    p.add_argument("--espera", type=int, default=ESPERA_MERGE_SEG, help="segundos máximos de espera (tope 600)")
    p = sub.add_parser("workflow-check"); common(p)
    p = sub.add_parser("gate-report"); common(p)
    p.add_argument("--max-age", type=int, default=2); p.add_argument("--json", action="store_true")
    p = sub.add_parser("process-init")
    p.add_argument("--profile", required=True); p.add_argument("--target", required=True)
    p.add_argument("--name", required=True); p.add_argument("--kit", default=str(Path(__file__).parent))
    p.add_argument("--date", default=None)
    p.add_argument("--no-protocols", action="store_true", help="no copia los protocolos del kit (el proyecto tiene los suyos)")
    p.add_argument("--no-hooks", action="store_true", help="no instala los hooks del kit (el proyecto gestiona los suyos)")
    p.add_argument("--lite", action="store_true", help="adopción-lite: solo ROADMAP, TASKS, ARCHIVES, SNAPSHOT y .dcl/; sin hooks, protocolos ni CI")

    p = sub.add_parser("evento-check", help="valida archivos JSONL de eventos contra el schema dcl.evento/1")
    p.add_argument("archivos", nargs="+"); p.add_argument("--root", default="."); p.add_argument("--schema", default=None)
    p = sub.add_parser("evento", help="añade un evento al archivo JSONL de la sesión (.dcl/eventos/, fuera de Git)")
    p.add_argument("tipo", help="sesion_inicio, tarea_inicio, latido, tarea_fin, revision_fin, bloqueo o sesion_fin")
    p.add_argument("--proyecto", required=True); p.add_argument("--herramienta", required=True,
                   help="codex, claude o antigravity; nunca se infiere del entorno")
    p.add_argument("--rol", required=True)
    p.add_argument("--tarea", required=True, help="id de la tarea de TASKS.md; `-` explícito significa sin tarea declarada")
    p.add_argument("--intento", type=int, default=None, help="1 a 2; por defecto 0 en sesion_inicio y 1 en los demás")
    p.add_argument("--resultado", default="n/a"); p.add_argument("--ref-evidencia", dest="ref_evidencia", default="-")
    p.add_argument("--modelo", default="no verificado"); p.add_argument("--esfuerzo", default="no verificado")
    p.add_argument("--sesion", default=None, help="id de sesión; obligatorio salvo en sesion_inicio, que lo genera")
    p.add_argument("--fuente", default="declarada", help="solo declarada; la fuente observada la registra el hook")
    p.add_argument("--schema", default=None)
    p.add_argument("--root", default=None, help="raíz del proyecto; por defecto, la primera con .dcl/config.json o .git hacia arriba")
    p = sub.add_parser("remediacion-check", help="valida registros dcl.remediacion/1")
    p.add_argument("archivos", nargs="*"); p.add_argument("--root", default=None); p.add_argument("--schema", default=None)
    p = sub.add_parser("remediacion-abierto", help="imprime el id del único ciclo abierto de una tarea")
    p.add_argument("--proyecto", required=True); p.add_argument("--tarea", required=True)
    p.add_argument("--root", default=None); p.add_argument("--schema", default=None)
    p = sub.add_parser("remediacion", help="añade un registro dcl.remediacion/1 local")
    p.add_argument("accion", choices=("apertura", "correccion", "commit", "cierre"))
    p.add_argument("--proyecto", required=True); p.add_argument("--tarea", required=True)
    p.add_argument("--ciclo", default=None); p.add_argument("--rol", required=True)
    p.add_argument("--herramienta", required=True, choices=("codex", "claude", "antigravity"))
    p.add_argument("--sesion", default="-"); p.add_argument("--resultado", default="n/a")
    p.add_argument("--commit", default="-"); p.add_argument("--modelo", default="no verificado")
    p.add_argument("--esfuerzo", default="no verificado"); p.add_argument("--ref-evidencia", dest="ref_evidencia", default="-")
    p.add_argument("--root", default=None); p.add_argument("--schema", default=None)

    p = sub.add_parser("etapa-check", help="valida registros dcl.etapa/1 (sin archivos: todos los de .dcl/etapas/)")
    p.add_argument("archivos", nargs="*"); p.add_argument("--root", default=None); p.add_argument("--schema", default=None)
    p = sub.add_parser("etapa", help="añade un registro dcl.etapa/1 en .dcl/etapas/ (local, fuera de Git)")
    p.add_argument("--proyecto", required=True); p.add_argument("--version", required=True,
                   help="vX.Y o `-` si la tarea no pertenece a una versión")
    p.add_argument("--tarea", required=True, help="id de la tarea de TASKS.md; `-` no se admite en una etapa")
    p.add_argument("--etapa", required=True, help="plan, arquitectura, implementacion, qa, correccion, validacion o commit")
    p.add_argument("--rol", required=True); p.add_argument("--herramienta", required=True,
                   help="codex, claude o antigravity; nunca se infiere del entorno")
    p.add_argument("--sesion", required=True, help="id de sesión (hexadecimal) o `-`")
    p.add_argument("--intento", type=int, default=1, help="1 a 6; 2 a 6 solo en la etapa correccion")
    p.add_argument("--resultado", default="n/a"); p.add_argument("--modelo", default="no verificado")
    p.add_argument("--esfuerzo", default="no verificado"); p.add_argument("--commit", default="-")
    p.add_argument("--ref-evidencia", dest="ref_evidencia", default="-")
    p.add_argument("--fuente", default="declarada", help="solo declarada; un registro de git lo escribe su función directa, no la CLI")
    p.add_argument("--schema", default=None)
    p.add_argument("--root", default=None, help="raíz del proyecto; por defecto, la primera con .dcl/config.json o .git hacia arriba")
    p = sub.add_parser("tarea-check", help="comprueba el id de tarea en el asunto del commit (lo llama el hook commit-msg)")
    p.add_argument("--mensaje", required=True, help="archivo con el mensaje del commit")
    p.add_argument("--amend", action="store_true", help="evalúa contra HEAD~1 (commit --amend)")
    p.add_argument("--root", default="."); p.add_argument("--config", default=None)
    p = sub.add_parser("commit-registrar", help="registra un commit de commit-flow o del integrador (H10)")
    p.add_argument("--cwd", required=True); p.add_argument("--sha", required=True)
    p.add_argument("--origen", required=True, choices=COMMIT_ORIGENES)
    p = sub.add_parser("commit-excepcionar", help="registra una excepción H10 aprobada por David")
    p.add_argument("--cwd", default="."); p.add_argument("--sha", required=True)
    p.add_argument("--decide", required=True); p.add_argument("--motivo", required=True)
    p.add_argument("--evidencia", required=True)
    p = sub.add_parser("commit-check", help="clasifica commits H10 registrados, exceptuados y pendientes")
    p.add_argument("--cwd", required=True); p.add_argument("--rama", default="dev"); p.add_argument("--ventana", type=int, default=30)
    p = sub.add_parser("commit-squash-check", help="evalúa si HEAD en la rama actual es candidato seguro para squash")
    p.add_argument("--cwd", default="."); p.add_argument("--rama", default="dev")

    a = ap.parse_args(argv)
    if a.cmd == "commit-registrar":
        try:
            destino = commit_registrar(Path(a.cwd).resolve(), a.sha, a.origen)
        except ErrorCommits as e:
            print(json.dumps({"estado": "fallido", "error": str(e)}, ensure_ascii=False))
            return 2
        print(json.dumps({"estado": "registrado", "archivo": str(destino)}, ensure_ascii=False))
        return 0
    if a.cmd == "commit-excepcionar":
        try:
            destino = commit_excepcionar(Path(a.cwd).resolve(), a.sha, a.decide, a.motivo, a.evidencia)
        except ErrorCommits as e:
            print(json.dumps({"estado": "fallido", "error": str(e)}, ensure_ascii=False))
            return 2
        print(json.dumps({"estado": "excepcion_registrada", "archivo": str(destino)}, ensure_ascii=False))
        return 0
    if a.cmd == "commit-check":
        try:
            excepciones, faltan = commit_clasificar(Path(a.cwd).resolve(), a.rama, a.ventana)
        except ErrorCommits as e:
            print(json.dumps({"estado": "fallido", "error": str(e)}, ensure_ascii=False))
            return 2
        estado = "sin_registro" if faltan else "con_excepciones" if excepciones else "limpio"
        print(json.dumps({"estado": estado, "excepciones": excepciones, "commits": faltan},
                         ensure_ascii=False, indent=2))
        return 0 if not faltan else 1
    if a.cmd == "commit-squash-check":
        try:
            res = commit_squash_check(Path(a.cwd).resolve(), a.rama)
        except ErrorCommits as e:
            print(json.dumps({"estado": "fallido", "error": str(e)}, ensure_ascii=False))
            return 2
        print(json.dumps(res, ensure_ascii=False, indent=2))
        return 0
    if a.cmd == "tarea-check":
        try:
            root = Path(a.root).resolve()
            code, out = tarea_check(root, load_config(root, a.config), Path(a.mensaje), a.amend)
        except (ErrorEntorno, OSError, ValueError) as e:
            print(f"tarea-check: no se pudo ejecutar: {e}", file=sys.stderr)
            return 2
        if code:  # silencio en éxito
            print("\n".join(out), file=sys.stderr)
        return code
    if a.cmd == "evento" and a.fuente == "observada":
        # SG-6 (SG-D06): `observada` la escribe solo el adaptador del hook (evento_emitir). Por CLI, un agente
        # podría declararse observado, y eso invalida la procedencia de activa y sin_senal.
        print("evento: la CLI solo admite --fuente declarada; la fuente observada la registra el hook, "
              "y no se escribió nada.", file=sys.stderr)
        return 1
    if a.cmd in ("evento-check", "evento"):
        try:
            root = raiz_de_proyecto(Path.cwd()) if a.root is None else Path(a.root).resolve()
            schema = evento_schema_cargar(root, a.schema)
            if a.cmd == "evento-check":
                fallos, leidos = evento_check(a.archivos, schema)
                for f in fallos:
                    print(f)
                if fallos:
                    print(f"\n{len(fallos)} fallo(s) en {leidos} evento(s)")
                    return 1
                print(f"evento-check: {leidos} evento(s) válidos")
                return 0
            _, ev = evento_emitir(
                root, schema, tipo=a.tipo, proyecto=a.proyecto, herramienta=a.herramienta, rol=a.rol,
                tarea=a.tarea, intento=a.intento, resultado=a.resultado, ref_evidencia=a.ref_evidencia,
                modelo=a.modelo, esfuerzo=a.esfuerzo, sesion=a.sesion, fuente=a.fuente)
        except ErrorContrato as e:
            print(f"{a.cmd}: {e}", file=sys.stderr)
            return 1 if str(e).startswith("evento inválido") else 2
        except OSError as e:
            print(f"{a.cmd}: error de entrada o salida: {e.strerror or type(e).__name__}", file=sys.stderr)
            return 2
        print(ev["sesion"])
        return 0
    if a.cmd == "etapa" and a.fuente == "observada":
        # SG-6 (SG-D06): por CLI, `etapa` solo declara. El registro de git (SG-D11) lo escribe la función directa
        # `etapa_emitir`; una etapa declarada como observada por un agente invalidaría la procedencia.
        print("etapa: --fuente observada no se admite por CLI, solo --fuente declarada; un registro de git "
              "lo escribe su función directa. No se escribió nada.", file=sys.stderr)
        return 1
    if a.cmd in ("etapa-check", "etapa"):
        try:
            root = raiz_de_proyecto(Path.cwd()) if a.root is None else Path(a.root).resolve()
            schema = etapa_schema_cargar(root, a.schema)
            if a.cmd == "etapa-check":
                archivos = a.archivos
                if not archivos:
                    carpeta = root / ETAPA_DIR
                    archivos = sorted(str(p) for p in carpeta.glob("*.jsonl")) if carpeta.is_dir() else []
                fallos, leidos = etapa_check(archivos, schema)
                for f in fallos:
                    print(f)
                if fallos:
                    print(f"\n{len(fallos)} fallo(s) en {leidos} registro(s)")
                    return 1
                print(f"etapa-check: {leidos} registro(s) válidos")
                return 0
            destino, _ = etapa_emitir(
                root, schema, proyecto=a.proyecto, version=a.version, tarea=a.tarea, etapa=a.etapa, rol=a.rol,
                herramienta=a.herramienta, sesion=a.sesion, intento=a.intento, resultado=a.resultado,
                modelo=a.modelo, esfuerzo=a.esfuerzo, commit=a.commit, ref_evidencia=a.ref_evidencia,
                fuente=a.fuente)
        except EtapaRechazada as e:
            print(f"etapa: {e}", file=sys.stderr)
            return 1
        except ErrorContrato as e:
            print(f"{a.cmd}: {e}", file=sys.stderr)
            return 2
        except OSError as e:
            print(f"{a.cmd}: error de entrada o salida: {e.strerror or type(e).__name__}", file=sys.stderr)
            return 2
        print(f"{ETAPA_DIR}/{destino.name}")
        return 0
    if a.cmd in ("remediacion", "remediacion-check", "remediacion-abierto"):
        try:
            root = raiz_de_proyecto(Path.cwd()) if a.root is None else Path(a.root).resolve()
            schema = remediacion_schema_cargar(root, a.schema)
            if a.cmd == "remediacion-check":
                fallos, leidos = remediacion_check(a.archivos, schema, root)
                for fallo in fallos:
                    print(fallo)
                if fallos:
                    print(f"\n{len(fallos)} fallo(s) en {leidos} registro(s)")
                    return 1
                print(f"remediacion-check: {leidos} registro(s) válidos")
                return 0
            if a.cmd == "remediacion-abierto":
                print(remediacion_abierto(root, schema, a.proyecto, a.tarea))
                return 0
            destino, reg = remediacion_emitir(root, schema, proyecto=a.proyecto, tarea=a.tarea,
                accion=a.accion, rol=a.rol, herramienta=a.herramienta, sesion=a.sesion,
                resultado=a.resultado, ciclo=a.ciclo, commit=a.commit, modelo=a.modelo,
                esfuerzo=a.esfuerzo, ref_evidencia=a.ref_evidencia)
        except ErrorContrato as e:
            print(f"{a.cmd}: {e}", file=sys.stderr)
            return 1 if str(e).startswith("remediación inválida") or str(e).startswith("remediación rechazada") else 2
        except OSError as e:
            print(f"{a.cmd}: error de entrada o salida: {e.strerror or type(e).__name__}", file=sys.stderr)
            return 2
        print(reg["ciclo"] if a.accion == "apertura" else f"{REMEDIACION_DIR}/{destino.name}")
        return 0
    if a.cmd == "process-init":
        import datetime
        today = a.date or datetime.date.today().isoformat()
        created, skipped = process_init(Path(a.kit), a.profile, Path(a.target), a.name, today, hooks=not a.no_hooks, protocols=not a.no_protocols, lite=a.lite)
        print(f"creados: {len(created)}")
        for c in created:
            print("  +", c)
        for s in skipped:
            print("  = ya existía, no se tocó:", s)
        return 0

    root = Path(a.root).resolve()
    cfg = load_config(root, a.config)
    if a.cmd == "doc-check":
        return print_report(doc_check(root, cfg), "doc-check: todo en orden")
    if a.cmd == "workflow-check":
        return print_report(workflow_check(root, cfg), "workflow-check: el CI solo corre en PR a main y en tags")
    if a.cmd == "release-check":
        return print_report(release_check(root, cfg, a.tag, a.skip_git), f"release-check {a.tag}: todo en orden")
    if a.cmd == "release-merge":
        return print_report(release_merge(root, cfg, a.pr, tuple(a.skipped_ok), espera=a.espera), f"release-merge {a.pr}: fusionado")
    if a.cmd == "gate-report":
        rpt = gate_report(root, cfg, a.max_age)
        if a.json:
            print(json.dumps(rpt, indent=2, ensure_ascii=False))
            return 0
        ultima = "ninguna" if rpt["ultima_publicada_minor"] is None else f"0.{rpt['ultima_publicada_minor']}"
        print(f"Última versión publicada: {ultima}  (umbral: {rpt['max_age']} versiones)")
        for g in rpt["gates"]:
            edad = "edad desconocida" if g["age"] is None else f"{g['age']} versiones"
            flag = "  VENCIDO: decisión de David pendiente" if g["vencido"] else ""
            print(f"- {g['id']}: {edad}{flag}")
        if not rpt["gates"]:
            print("Sin gates abiertos.")
        return 0
    return 2


if __name__ == "__main__":
    sys.exit(main())
