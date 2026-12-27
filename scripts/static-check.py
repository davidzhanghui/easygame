#!/usr/bin/env python3
"""EasyGame 静态检查脚本（零第三方依赖，仅用 Python 标准库 + node --check）。

用法：
  .venv/bin/python scripts/static-check.py --all
  .venv/bin/python scripts/static-check.py --staged
  .venv/bin/python scripts/static-check.py --files path1 path2 ...

检查项：
  1. 禁止提交路径（.DS_Store / .commandcode / .venv / .wrangler / node_modules）与文件体积限制
  2. Git 合并冲突标记（<<<<<<< / ======= / >>>>>>>）
  3. 疑似私钥/令牌/密钥正则匹配
  4. 语法检查（JS/CJS 用 node --check，Python 用 ast.parse，JSON 用 json.loads）与残留 debugger;
  5. 纯本地资源校验（拒绝外链资源 URL，校验本地引用存在）
  6. HTML ?v=<sha1[:8]> 静态资源缓存 hash 一致性（对齐 scripts/bump-versions.py）
  7. 反回归守卫（禁止重复 three*.js、禁止 games/*/*.js 使用 ctx.filter、禁止 .bg-orbs 内 filter: blur）
  8. 测试 fixture 注入锚点（部分游戏 game.js 结尾须匹配 })();）
"""
from __future__ import annotations

import argparse
import ast
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

FORBIDDEN_PARTS = {".DS_Store", ".commandcode", ".venv", ".wrangler", "node_modules"}
EXCLUDED_WALK_PARTS = {".git", ".venv", ".wrangler", ".commandcode", "node_modules"}

MAX_GAME_ASSET_BYTES = 2 * 1024 * 1024
MAX_OTHER_BYTES = 25 * 1024 * 1024

TEXT_SUFFIXES = {
    ".html", ".htm", ".css", ".js", ".cjs", ".mjs", ".py", ".json",
    ".md", ".txt", ".xml", ".svg", ".yml", ".yaml", ".toml", ".sh",
}

REF_VERSION = re.compile(
    r'(?P<attr>\b(?:src|href)=")(?P<path>[^"?#]+\.(?:js|css))(?:\?v=(?P<ver>[^"]*))?(?P<end>")'
)

SECRET_PATTERNS = [
    ("私钥块", re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----")),
    ("GitHub Token (ghp_)", re.compile(r"\bghp_[A-Za-z0-9]{30,}\b")),
    ("GitHub PAT (github_pat_)", re.compile(r"\bgithub_pat_[A-Za-z0-9_]{30,}\b")),
    ("AWS Access Key", re.compile(r"\bAKIA[0-9A-Z]{16}\b")),
    ("疑似 API Key (sk-)", re.compile(r"\bsk-[A-Za-z0-9]{20,}\b")),
]

FIXTURE_GAMES = {
    "tetris",
    "breakout",
    "bubble-dragon",
    "pacman",
    "super-mario-bros",
    "galaga",
    "kart-racer",
}

RESOURCE_LINK_RELS = {"stylesheet", "preload", "icon", "modulepreload"}
THREE_NAME_RE = re.compile(r"^three([.-].+)?\.js$", re.IGNORECASE)
DEBUGGER_RE = re.compile(r"^\s*debugger\s*;?\s*$")
CTX_FILTER_RE = re.compile(r"\.filter\s*=\s*['\"]")
FIXTURE_TAIL_RE = re.compile(r"\}\)\(\);\s*$")

HTML_COMMENT_RE = re.compile(r"<!--.*?-->", re.DOTALL)
CSS_COMMENT_RE = re.compile(r"/\*.*?\*/", re.DOTALL)
SCRIPT_BODY_RE = re.compile(r"(<script\b[^>]*>).*?(</script>)", re.IGNORECASE | re.DOTALL)
STYLE_BLOCK_RE = re.compile(r"<style\b[^>]*>(.*?)</style>", re.IGNORECASE | re.DOTALL)
TAG_ATTR_RE = re.compile(
    r'\b([a-zA-Z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|\'([^\']*)\'|([^\s>]+))'
)
OPEN_TAG_RE = re.compile(r"<(script|link|img|audio|video|source)\b([^>]*)>", re.IGNORECASE)
CSS_IMPORT_RE = re.compile(r"""@import\s+(?:url\(\s*)?['"]?([^'")\s;]+)""", re.IGNORECASE)
CSS_URL_RE = re.compile(r"""url\(\s*['"]?([^'")]+?)['"]?\s*\)""", re.IGNORECASE)
CSS_RULE_RE = re.compile(r"([^{}]+)\{([^{}]*)\}")


def display_path(path: Path) -> str:
    try:
        return path.resolve().relative_to(ROOT).as_posix()
    except ValueError:
        return str(path)


def is_in_repo(path: Path) -> bool:
    try:
        path.resolve().relative_to(ROOT)
        return True
    except ValueError:
        return False


def digest(path: Path) -> str:
    return hashlib.sha1(path.read_bytes()).hexdigest()[:8]


def git_lines(*args: str) -> list[str]:
    proc = subprocess.run(
        ["git", "-C", str(ROOT), *args],
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"git {' '.join(args)} 失败: {proc.stderr.strip()}")
    return [line.strip() for line in proc.stdout.splitlines() if line.strip()]


def collect_all_files() -> list[Path]:
    tracked = git_lines("ls-files")
    untracked = git_lines("ls-files", "--others", "--exclude-standard")
    seen: set[str] = set()
    result: list[Path] = []
    for rel in [*tracked, *untracked]:
        if rel in seen:
            continue
        seen.add(rel)
        p = ROOT / rel
        if not p.is_file():
            continue
        rel_parts = Path(rel).parts
        if any(part in EXCLUDED_WALK_PARTS for part in rel_parts):
            continue
        result.append(p)
    return sorted(result)


def collect_staged_files() -> list[Path]:
    rels = git_lines("diff", "--cached", "--name-only", "--diff-filter=ACMR")
    result: list[Path] = []
    for rel in rels:
        p = ROOT / rel
        if p.is_file():
            result.append(p)
    return result


def is_probably_binary(data: bytes) -> bool:
    return b"\x00" in data[:8192]


def is_external_url(val: str) -> bool:
    low = val.lower()
    if low.startswith(("data:", "blob:", "mailto:", "javascript:", "#")):
        return False
    if "w3.org" in low:
        return False
    return low.startswith(("http://", "https://", "//"))


def parse_attrs(raw: str) -> dict[str, str]:
    attrs: dict[str, str] = {}
    for m in TAG_ATTR_RE.finditer(raw):
        key = m.group(1).lower()
        val = m.group(2) if m.group(2) is not None else (m.group(3) if m.group(3) is not None else m.group(4))
        attrs[key] = val or ""
    return attrs


def resolve_local_ref(source_file: Path, ref: str) -> Path | None:
    clean = ref.split("?", 1)[0].split("#", 1)[0].strip()
    if not clean:
        return None
    if clean.startswith("/"):
        return (ROOT / clean.lstrip("/")).resolve()
    return (source_file.parent / clean).resolve()


def check_css_refs(path: Path, css_text: str, errors: list[str], label: str) -> None:
    stripped = CSS_COMMENT_RE.sub("", css_text)
    refs: list[tuple[str, str]] = []
    for m in CSS_IMPORT_RE.finditer(stripped):
        refs.append(("@import", m.group(1).strip()))
    for m in CSS_URL_RE.finditer(stripped):
        refs.append(("url()", m.group(1).strip()))

    for kind, val in refs:
        if not val or val.startswith(("#", "data:", "blob:")) or "${" in val:
            continue
        if is_external_url(val):
            errors.append(f"[外链资源] {label}: CSS {kind} 引用了外部地址 {val}")
            continue
        if val.startswith(("http://", "https://", "//")):
            continue
        target = resolve_local_ref(path, val)
        if target is not None and not target.is_file():
            errors.append(f"[断链资源] {label}: CSS {kind} 引用不存在 {val}")


def check_bg_orbs_blur(css_text: str, errors: list[str], label: str) -> None:
    stripped = CSS_COMMENT_RE.sub("", css_text)
    for m in CSS_RULE_RE.finditer(stripped):
        selector, body = m.group(1), m.group(2)
        if ".bg-orbs" in selector and re.search(r"filter\s*:\s*blur\(", body, re.IGNORECASE):
            errors.append(f"[性能回归] {label}: .bg-orbs 规则禁止使用 filter: blur()")


def check_html_refs(path: Path, html_text: str, errors: list[str], label: str) -> None:
    no_comments = HTML_COMMENT_RE.sub("", html_text)
    for sm in STYLE_BLOCK_RE.finditer(no_comments):
        check_css_refs(path, sm.group(1), errors, label)
        check_bg_orbs_blur(sm.group(1), errors, label)

    # 仅保留 <script> 开始标签属性，避免把内联 JS 字符串误判为 HTML 标签
    safe_html = SCRIPT_BODY_RE.sub(r"\1\2", no_comments)
    for m in OPEN_TAG_RE.finditer(safe_html):
        tag = m.group(1).lower()
        attrs = parse_attrs(m.group(2))
        ref = ""
        if tag == "link":
            rels = set(attrs.get("rel", "").lower().split())
            if not (rels & RESOURCE_LINK_RELS):
                continue
            ref = attrs.get("href", "").strip()
        else:
            ref = attrs.get("src", "").strip()

        if not ref or ref.startswith(("#", "data:", "blob:")) or "${" in ref:
            continue
        if is_external_url(ref):
            errors.append(f"[外链资源] {label}: <{tag}> 引用了外部地址 {ref}")
            continue
        if ref.startswith(("http://", "https://", "//")):
            continue
        target = resolve_local_ref(path, ref)
        if target is not None and not target.is_file():
            errors.append(f"[断链资源] {label}: <{tag}> 引用不存在 {ref}")


def check_html_versions(html_path: Path, errors: list[str]) -> None:
    label = display_path(html_path)
    text = html_path.read_text(encoding="utf-8", errors="replace")
    no_comments = HTML_COMMENT_RE.sub("", text)
    safe_html = SCRIPT_BODY_RE.sub(r"\1\2", no_comments)
    for m in REF_VERSION.finditer(safe_html):
        ref = m.group("path")
        ver = m.group("ver")
        if re.match(r"^(?:[a-z]+:)?//", ref):
            continue
        target = (html_path.parent / ref).resolve()
        if not target.is_file():
            continue
        expected = digest(target)
        if ver != expected:
            actual = ver if ver is not None else "(缺失)"
            errors.append(
                f"[缓存版本] {label}: {ref} 当前 ?v={actual}，应为 ?v={expected}"
                f"（请运行 .venv/bin/python scripts/bump-versions.py）"
            )


def check_file(path: Path, errors: list[str], checked_versions: set[Path]) -> None:
    label = display_path(path)
    in_repo = is_in_repo(path)
    rel_parts = Path(label).parts if in_repo else (path.name,)
    suffix = path.suffix.lower()
    is_vendor_three = in_repo and label == "assets/vendor/three.min.js"
    is_self = in_repo and label == "scripts/static-check.py"

    # 1. 禁止路径 & 文件体积
    bad_parts = [part for part in rel_parts if part in FORBIDDEN_PARTS]
    if bad_parts:
        errors.append(f"[禁止路径] {label}: 命中禁提交路径 {', '.join(bad_parts)}")

    try:
        size = path.stat().st_size
    except OSError as exc:
        errors.append(f"[读取失败] {label}: {exc}")
        return

    limit = (
        MAX_GAME_ASSET_BYTES
        if (in_repo and rel_parts and rel_parts[0] in {"games", "assets"})
        else MAX_OTHER_BYTES
    )
    if size > limit:
        errors.append(
            f"[文件过大] {label}: {size / (1024 * 1024):.2f} MB 超过阈值 {limit // (1024 * 1024)} MB"
        )

    # 7a. 反回归：禁止重复 three*.js
    if THREE_NAME_RE.match(path.name) and not is_vendor_three:
        errors.append(
            f"[重复依赖] {label}: 禁止存放多余 Three.js 副本，请统一引用 assets/vendor/three.min.js"
        )

    # 判断是否读取文本
    if suffix not in TEXT_SUFFIXES and path.name not in {"pre-commit", "pre-push"}:
        return

    raw = path.read_bytes()
    if is_probably_binary(raw):
        return
    text = raw.decode("utf-8", errors="replace")

    # 2. Git 冲突标记
    if not is_self and not is_vendor_three:
        for lineno, line in enumerate(text.splitlines(), 1):
            if line.startswith("<<<<<<< ") or line.startswith(">>>>>>> ") or line == "=======":
                errors.append(f"[冲突标记] {label}:{lineno}: 残留 Git 合并冲突标记 {line[:24]}")
                break

    # 3. 疑似密钥/令牌
    if not is_self and not is_vendor_three:
        for rule_name, pattern in SECRET_PATTERNS:
            if pattern.search(text):
                errors.append(f"[敏感信息] {label}: 命中 {rule_name}")

    # 4. 语法检查 & debugger;
    if suffix in {".js", ".cjs", ".mjs"} and not is_vendor_three:
        proc = subprocess.run(
            ["node", "--check", str(path)],
            capture_output=True,
            text=True,
            check=False,
        )
        if proc.returncode != 0:
            first_err = (proc.stderr or proc.stdout).strip().splitlines()[:3]
            msg = " | ".join(line.strip() for line in first_err if line.strip())
            errors.append(f"[JS语法] {label}: {msg or 'node --check 失败'}")

        if not path.name.endswith(".min.js"):
            for lineno, line in enumerate(text.splitlines(), 1):
                if DEBUGGER_RE.match(line):
                    errors.append(f"[调试语句] {label}:{lineno}: 残留 debugger;")

    elif suffix == ".py":
        try:
            ast.parse(text, filename=label)
        except SyntaxError as exc:
            errors.append(f"[PY语法] {label}:{exc.lineno}: {exc.msg}")

    elif suffix == ".json":
        try:
            json.loads(text)
        except json.JSONDecodeError as exc:
            errors.append(f"[JSON语法] {label}:{exc.lineno}:{exc.colno}: {exc.msg}")

    # 5. 纯本地资源 & 断链检查（覆盖站点 HTML 与所有 CSS）
    is_site_html = (
        suffix == ".html"
        and (
            not in_repo
            or label == "index.html"
            or (len(rel_parts) == 3 and rel_parts[0] == "games" and rel_parts[2] == "index.html")
        )
    )
    if is_site_html:
        check_html_refs(path, text, errors, label)
        if in_repo and path.resolve() not in checked_versions:
            checked_versions.add(path.resolve())
            check_html_versions(path, errors)
    elif suffix == ".css":
        check_css_refs(path, text, errors, label)
        check_bg_orbs_blur(text, errors, label)

    # 7b. 反回归：禁止 games/*/*.js 使用 ctx.filter =
    is_game_js = suffix == ".js" and not is_vendor_three and (
        (in_repo and len(rel_parts) >= 3 and rel_parts[0] == "games")
        or (not in_repo and suffix == ".js")
    )
    if is_game_js and not path.name.endswith(".min.js"):
        for lineno, line in enumerate(text.splitlines(), 1):
            stripped = line.lstrip()
            if stripped.startswith(("//", "*")):
                continue
            if CTX_FILTER_RE.search(line):
                errors.append(f"[性能回归] {label}:{lineno}: 禁止使用 canvas ctx.filter =")

    # 8. 测试 fixture 锚点检查
    if (
        in_repo
        and len(rel_parts) == 3
        and rel_parts[0] == "games"
        and rel_parts[1] in FIXTURE_GAMES
        and rel_parts[2] == "game.js"
    ):
        if not FIXTURE_TAIL_RE.search(text):
            errors.append(
                f"[Fixture锚点] {label}: 结尾须保持匹配 /\\}})\\(\\);\\s*$/（回归测试脚本依赖）"
            )


def all_html_pages() -> list[Path]:
    pages = [ROOT / "index.html", *sorted((ROOT / "games").glob("*/index.html"))]
    return [p for p in pages if p.is_file()]


def main() -> int:
    parser = argparse.ArgumentParser(description="EasyGame 静态检查")
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--all", action="store_true", help="扫描全仓库文件（默认）")
    group.add_argument("--staged", action="store_true", help="仅扫描 Git 暂存区文件")
    group.add_argument("--files", nargs="+", help="显式指定待检查文件路径")
    args = parser.parse_args()

    try:
        if args.staged:
            files = collect_staged_files()
            mode_label = "staged"
        elif args.files:
            files = [Path(f).resolve() for f in args.files]
            mode_label = "files"
        else:
            files = collect_all_files()
            mode_label = "all"
    except RuntimeError as exc:
        print(f"✗ {exc}", file=sys.stderr)
        return 1

    errors: list[str] = []
    checked_versions: set[Path] = set()

    for path in files:
        if not path.exists():
            errors.append(f"[缺失文件] {path}")
            continue
        check_file(path, errors, checked_versions)

    # staged 模式下如果改了任何 assets/ 或 games/ 下的 js/css，全量校验所有 HTML ?v=
    need_full_versions = args.all or (not args.staged and not args.files)
    if args.staged and not need_full_versions:
        for path in files:
            rel = display_path(path)
            if rel.startswith(("assets/", "games/")) and path.suffix.lower() in {".js", ".css"}:
                need_full_versions = True
                break

    if need_full_versions:
        for page in all_html_pages():
            if page.resolve() not in checked_versions:
                checked_versions.add(page.resolve())
                check_html_versions(page, errors)

    if errors:
        print(f"✗ 静态检查失败（模式: {mode_label}，扫描 {len(files)} 个文件，发现 {len(errors)} 个问题）:", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        return 1

    print(f"✓ 静态检查通过（模式: {mode_label}，扫描 {len(files)} 个文件，0 个问题）")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
