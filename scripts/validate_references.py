import argparse
import json
import subprocess
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import re
import os


# HTML ASSET REFERENCE PARSER

class AssetReferenceParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.references = set()
        self.structure = []
        self.entry_count = 0
        self.inline_scripts = set()
        self.script_text = None

    def fail(self, message):
        line, _ = self.getpos()
        raise ValueError(f"index.html line {line}: {message}")

    def handle_data(self, data):
        if self.script_text is not None:
            self.script_text.append(data)
        elif self.structure[-1:] in (["/body"], ["/html"]) and data.strip():
            self.fail("Unexpected content after document closing tag.")

    def handle_endtag(self, tag):
        if tag in ("html", "head", "body"):
            self.structure.append("/" + tag)
        elif tag == "script" and self.script_text is not None:
            source = "".join(self.script_text).strip()
            self.script_text = None
            if source in self.inline_scripts:
                self.fail("Duplicate inline script.")
            if source:
                self.inline_scripts.add(source)

    def validate_structure(self):
        expected = ["html", "head", "/head", "body", "/body", "/html"]
        if self.structure != expected:
            self.fail("Expected one html, head and body with matching closing tags.")
        if self.entry_count != 1:
            self.fail("Expected exactly one js/app.js module script.")

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if self.structure[-1:] in (["/body"], ["/html"]):
            self.fail(f"Unexpected <{tag}> after document closing tag.")
        if tag in ("html", "head", "body"):
            self.structure.append(tag)

        if tag == "script":
            src = (attributes.get("src") or "").strip()
            kind = (attributes.get("type") or "").strip().lower()
            if src:
                path = normalize_reference(src)
                if path and Path(path) == Path("js/app.js"):
                    if kind != "module":
                        self.fail("js/app.js must use type=module.")
                    self.entry_count += 1
            elif kind in ("", "module", "text/javascript", "application/javascript"):
                self.script_text = []

        if tag in ("script", "img", "source", "audio", "video"):
            self.add_reference(attributes.get("src"))

        elif tag == "link":
            relations = (attributes.get("rel") or "").lower().split()

            supported_relations = {
                "stylesheet",
                "icon",
                "apple-touch-icon",
                "manifest",
                "preload",
                "modulepreload"
            }

            if supported_relations.intersection(relations):
                self.add_reference(attributes.get("href"))

    def add_reference(self, reference):
        if reference and reference.strip():
            self.references.add(reference.strip())

# NORMALIZE LOCAL ASSET REFERENCES

def normalize_reference(reference):
    parsed = urlsplit(reference)

    if parsed.scheme in ("http", "https", "data", "blob"):
        return None

    if parsed.netloc:
        return None

    if parsed.scheme:
        raise ValueError(
            f"Unsupported reference scheme: {reference}"
        )

    path = unquote(parsed.path)

    if not path:
        return None

    if path.startswith("/") or "\\" in path:
        raise ValueError(
            f"Invalid local asset path: {reference}"
        )

    return path

# VERIFY LOCAL ASSET REFERENCES

def verify_reference(root, source_file, reference):
    normalized = normalize_reference(reference)

    if normalized is None:
        return

    root = root.resolve()
    target = (source_file.parent / normalized).resolve()

    if not target.is_relative_to(root):
        raise ValueError(
            f"Reference outside application directory: "
            f"{source_file} -> {reference}"
        )

    if not target.is_file():
        raise FileNotFoundError(
            f"Missing referenced asset: "
            f"{source_file} -> {reference}"
        )

    print(f"Verified: {reference}")

# VALIDATE HTML REFERENCES

def validate_html(root):
    html_file = root / "index.html"

    if not html_file.is_file():
        raise FileNotFoundError(
            f"Application entry point missing: {html_file}"
        )

    parser = AssetReferenceParser()

    parser.feed(html_file.read_text(encoding="utf-8"))
    parser.close()
    parser.validate_structure()

    for reference in sorted(parser.references):
        verify_reference(root, html_file, reference)

    print("HTML asset reference validation passed.")

# VALIDATE JAVASCRIPT MODULE REFERENCES

def validate_javascript(root):
    reader = """
const fs = require("node:fs");
const vm = require("node:vm");
const code = fs.readFileSync(0, "utf8");
const mod = new vm.SourceTextModule(code);
console.log(JSON.stringify(mod.dependencySpecifiers));
"""

    for file in sorted(root.rglob("*.js")):
        if file == root / "sw.js":
            continue
        result = subprocess.run(
            ["node", "--experimental-vm-modules", "-e", reader],
            input=file.read_text(encoding="utf-8"),
            capture_output=True,
            text=True
        )

        if result.returncode:
            raise ValueError(
                f"Cannot parse {file}: {result.stderr}"
            )

        for ref in sorted(set(json.loads(result.stdout))):
            if not ref.startswith(("./", "../", "https://", "http://")):
                raise ValueError(
                    f"Unsupported import in {file}: {ref}"
                )

            verify_reference(root, file, ref)

    print("JavaScript module reference validation passed.")

# VALIDATE PWA MANIFEST REFERENCES

def validate_pwa_manifest(root):
    manifest_file = root / "manifest.webmanifest"

    if not manifest_file.is_file():
        raise FileNotFoundError(
            f"PWA manifest missing: {manifest_file}"
        )

    manifest = json.loads(
        manifest_file.read_text(encoding="utf-8")
    )

    if not isinstance(manifest, dict):
        raise ValueError("Invalid PWA manifest structure.")

    icons = manifest.get("icons")

    if not isinstance(icons, list) or not icons:
        raise ValueError("PWA manifest must contain icons.")

    for icon in icons:
        if not isinstance(icon, dict):
            raise ValueError("Invalid PWA icon entry.")

        reference = icon.get("src")

        if not isinstance(reference, str) or not reference.strip():
            raise ValueError("Invalid PWA icon source.")

        if normalize_reference(reference.strip()) is None:
            raise ValueError("PWA icons must be local assets.")

        verify_reference(root, manifest_file, reference.strip())

    print("PWA manifest reference validation passed.")

# CSS ASSET REFERENCE PATTERNS

CSS_REFERENCES = re.compile(
    r"""
    /\*.*?\*/
    | @import\s*(?P<quote>["'])(?P<sheet>.*?)(?P=quote)
    | \burl\(\s*(?:
        "(?P<double>[^"]*)"
        | '(?P<single>[^']*)'
        | (?P<plain>[^()'"\s]+)
    )\s*\)
    | "(?:\\.|[^"\\])*" | '(?:\\.|[^'\\])*'
    """,
    re.IGNORECASE | re.DOTALL | re.VERBOSE
)

# VALIDATE CSS REFERENCES

def validate_css(root):
    for file in sorted((root / "css").rglob("*.css")):
        content = file.read_text(encoding="utf-8")

        references = set()

        for match in CSS_REFERENCES.finditer(content):
            if match.lastgroup:
                references.add(match[match.lastgroup])

        for reference in sorted(references):
            verify_reference(root, file, reference)

    print("CSS asset reference validation passed.")

# VALIDATE SERVICE WORKER PRECACHE

def report_precache(passed, failed):
    message = f"Precache inventory — {passed} passed, {failed} failed"

    print(message, flush=True)

    summary = os.getenv("GITHUB_STEP_SUMMARY")

    if summary:
        with open(summary, "a", encoding="utf-8") as output:
            print(f"### {message}", file=output)


def validate_precache(root):
    worker = root / "sw.js"
    content = worker.read_text(encoding="utf-8")

    matches = re.findall(
        r"const FILES = (\[.*?\]);",
        content,
        re.DOTALL
    )

    if "MAPLE_PRECACHE_FILES" in content or len(matches) != 1:
        raise ValueError(
            "Invalid or unprocessed precache declaration."
        )

    files = json.loads(matches[0])

    if not isinstance(files, list):
        raise ValueError("Invalid precache inventory.")

    missing = {"./"} | {
        "./" + path.relative_to(root).as_posix()
        for path in root.rglob("*")
        if path.is_file() and path != worker
    }

    passed = 0
    errors = []

    for entry in files:
        if isinstance(entry, str) and entry in missing:
            missing.remove(entry)
            passed += 1
        else:
            errors.append(
                f"Invalid, duplicate or unexpected: {entry!r}"
            )

    errors.extend(
        f"Missing: {path}" for path in sorted(missing)
    )

    report_precache(passed, len(errors))

    if errors:
        raise ValueError("\n".join(errors))

    subprocess.run(
        ["node", "--check", str(worker)],
        check=True
    )

# COMMAND-LINE INTERFACE

def main():
    parser = argparse.ArgumentParser(
        description="Validate Maple application asset references."
    )

    parser.add_argument(
        "--root",
        type=Path,
        required=True,
        help="Prepared application directory."
    )

    args = parser.parse_args()

    if args.root.is_symlink() or not args.root.is_dir():
        parser.error("Invalid application directory.")

    root = args.root.resolve()

    validate_precache(root)
    validate_html(root)
    validate_javascript(root)
    validate_css(root)
    validate_pwa_manifest(root)

    print("All application asset reference checks passed.")

# SCRIPT ENTRY POINT

if __name__ == "__main__":
    main()
