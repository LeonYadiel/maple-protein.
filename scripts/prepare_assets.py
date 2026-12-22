import argparse
import json
import re
import shutil
from pathlib import Path


# APPLICATION ASSET CONFIGURATION

MANIFEST_PATH = "config/app-assets.json"
CORE_ASSETS = {
    "index.html",
    "sw.js",
    "manifest.webmanifest",
    "icon-192.png",
    "icon-512.png",
    "data/foods.json",
}

# LOAD ASSET MANIFEST

def load_manifest(source_root):
    manifest_path = source_root / MANIFEST_PATH

    if not verify_source_asset(source_root, MANIFEST_PATH):
        raise FileNotFoundError(
            f"Asset manifest not found: {manifest_path}"
        )

    with manifest_path.open("r", encoding="utf-8") as file:
        return json.load(file)

# VALIDATE ASSET MANIFEST

def validate_manifest(manifest):
    if not isinstance(manifest, dict):
        raise ValueError("Asset manifest must be a JSON object.")

    if set(manifest) != {"required", "optional"}:
        raise ValueError("Invalid asset manifest structure.")

    seen = set()

    for category in ("required", "optional"):
        files = manifest[category]

        if not isinstance(files, list):
            raise ValueError(f"{category} must be a list.")

        if category == "required" and not files:
            raise ValueError("Required asset list cannot be empty.")

        for file in files:
            if not isinstance(file, str) or not file.strip():
                raise ValueError(f"Invalid asset entry: {file}")

            validate_asset_path(file)
              
            if file in seen:
                raise ValueError(f"Duplicate asset: {file}")

            seen.add(file)

    missing = CORE_ASSETS.difference(manifest["required"])

    if missing:
        raise ValueError(
            f"Core assets must be required: {', '.join(sorted(missing))}"
        )

# VALIDATE ASSET PATHS

def validate_asset_path(file):
    if not re.fullmatch(r"[A-Za-z0-9_./-]+", file):
        raise ValueError(f"Invalid characters in asset path: {file}")

    parts = file.split("/")

    if any(part in ("", ".", "..") for part in parts):
        raise ValueError(f"Unsafe asset path: {file}")

    if any(part.startswith(".") for part in parts):
        raise ValueError(f"Hidden asset path rejected: {file}")

    allowed_directories = {
        "css": {".css"},
        "js": {".js"},
        "data": {".json"}
    }

    allowed_root_extensions = {
        ".html",
        ".js",
        ".png",
        ".webmanifest"
    }

    extension = Path(file).suffix.lower()

    if len(parts) == 1:
        if extension not in allowed_root_extensions:
            raise ValueError(f"Unauthorized root asset: {file}")

    else:
        directory = parts[0]

        if directory not in allowed_directories:
            raise ValueError(f"Unauthorized directory: {file}")

        if extension not in allowed_directories[directory]:
            raise ValueError(f"Unauthorized file type: {file}")


# VERIFY SOURCE ASSET

def verify_source_asset(source_root, file):
    path = source_root / file

    current = source_root

    for part in Path(file).parts:
        current = current / part

        if current.is_symlink():
            raise ValueError(
                f"Symbolic links are not permitted: {current}"
            )

    if not path.exists():
        return False

    if not path.is_file():
        raise ValueError(
            f"Asset is not a regular file: {file}"
        )

    return True


# GENERATE SERVICE WORKER PRECACHE INVENTORY

def generate_precache(destination, approved_files):
    worker = destination / "sw.js"
    content = worker.read_text(encoding="utf-8")
    marker = "const FILES = /* MAPLE_PRECACHE_FILES */ [];"

    if content.count(marker) != 1:
        raise ValueError(
            "Expected exactly one precache marker."
        )

    urls = ["./"] + [
        f"./{file}" for file in approved_files if file != "sw.js"
    ]

    replacement = f"const FILES = {json.dumps(urls, indent=2)};"

    worker.write_text(
        content.replace(marker, replacement),
        encoding="utf-8"
    )

    print(f"Precache entries: {len(urls)}")


# PREPARE APPLICATION ASSETS

def prepare_assets(source_root, destination):
    manifest = load_manifest(source_root)
    validate_manifest(manifest)

    approved_files = []

    for category in ("required", "optional"):
        for file in manifest[category]:

            if not verify_source_asset(source_root, file):
                if category == "required":
                    raise FileNotFoundError(
                        f"Required asset missing: {file}"
                    )

                print(f"Skipping optional asset: {file}")
                continue

            approved_files.append(file)

    destination.mkdir(parents=True, exist_ok=False)

    for file in approved_files:
        source = source_root / file
        target = destination / file

        target.parent.mkdir(parents=True, exist_ok=True)

        shutil.copy2(source, target)

        print(f"Prepared: {file}")

    generate_precache(destination, approved_files)

    print(f"Total assets prepared: {len(approved_files)}")


# COMMAND-LINE INTERFACE

def main():
    parser = argparse.ArgumentParser(
        description="Prepare Maple application assets."
    )

    parser.add_argument(
        "--source",
        type=Path,
        required=True,
        help="Application source directory."
    )

    parser.add_argument(
        "--destination",
        type=Path,
        required=True,
        help="Deployment output directory."
    )

    args = parser.parse_args()

    if args.source.is_symlink() or not args.source.is_dir():
        parser.error("Invalid source directory.")

    prepare_assets(args.source, args.destination)


# SCRIPT ENTRY POINT

if __name__ == "__main__":
    main()
