import os
import re
from pathlib import Path

# DEPLOYMENT CONFIGURATION

version = os.environ["SOURCE_SHA"]

if not re.fullmatch(r"[0-9a-f]{40}", version):
    raise SystemExit("Invalid source commit SHA.")

worker = Path("sw.js")


# STORAGE ISOLATION

production_key = "mapleProteinV1"
staging_key = "mapleProteinStagingV1"

application_files = [Path("index.html")]

js_directory = Path("js")

if js_directory.is_dir():
    application_files.extend(
        sorted(js_directory.rglob("*.js"))
    )

replacement_count = 0

for path in application_files:
    content = path.read_text(encoding="utf-8")

    count = content.count(production_key)

    if count:
        content = content.replace(
            production_key,
            staging_key
        )

        path.write_text(content, encoding="utf-8")

        replacement_count += count

        print(f"Configured staging storage: {path}")

if replacement_count == 0:
    raise SystemExit("Production storage key not found.")


# VERIFY STORAGE ISOLATION

for path in application_files:
    content = path.read_text(encoding="utf-8")

    if production_key in content:
        raise SystemExit(
            f"Production storage key detected: {path}"
        )

print(f"Storage references replaced: {replacement_count}")


# CACHE ISOLATION

content = worker.read_text(encoding="utf-8")

content, count = re.subn(
    r"const CACHE_PREFIX = '[^']+';",
    "const CACHE_PREFIX = 'staging-maple-protein-';",
    content
)

if count != 1:
    raise SystemExit("Cache prefix replacement failed.")


# AUTOMATIC CACHE VERSION

content, count = re.subn(
    r"const CACHE = CACHE_PREFIX \+ '[^']+';",
    f"const CACHE = CACHE_PREFIX + '{version}';",
    content
)

if count != 1:
    raise SystemExit("Cache version replacement failed.")

worker.write_text(content, encoding="utf-8")


# DEPLOYMENT SUMMARY

print("Staging configuration successful.")
print(f"Source commit: {version}")
