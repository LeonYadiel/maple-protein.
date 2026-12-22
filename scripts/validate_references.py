import argparse
import json
import subprocess
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import re


# HTML ASSET REFERENCE PARSER

class AssetReferenceParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.references = set()

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)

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

    validate_html(root)
    validate_javascript(root)
    validate_css(root)
    validate_pwa_manifest(root)

    print("All application asset reference checks passed.")

# SCRIPT ENTRY POINT

if __name__ == "__main__":
    main()
