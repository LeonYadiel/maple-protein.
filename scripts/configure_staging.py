import os
import re
from pathlib import Path

# Deployment configuration
version = os.environ["SOURCE_SHA"]

if not re.fullmatch(r"[0-9a-f]{40}", version):
    raise SystemExit("Invalid source commit SHA.")

html = Path("index.html")
worker = Path("sw.js")

# Configure staging storage isolation
content = html.read_text(encoding="utf-8")

if "mapleProteinV1" not in content:
    raise SystemExit("Production storage key not found.")

content = content.replace(
    "mapleProteinV1",
    "mapleProteinStagingV1"
)

html.write_text(content, encoding="utf-8")

# Configure staging cache isolation
content = worker.read_text(encoding="utf-8")

content, count = re.subn(
    r"const CACHE_PREFIX = '[^']+';",
    "const CACHE_PREFIX = 'staging-maple-protein-';",
    content
)

if count != 1:
    raise SystemExit("Cache prefix replacement failed.")

# Generate automatic cache version
content, count = re.subn(
    r"const CACHE = CACHE_PREFIX \+ '[^']+';",
    f"const CACHE = CACHE_PREFIX + '{version}';",
    content
)

if count != 1:
    raise SystemExit("Cache version replacement failed.")

worker.write_text(content, encoding="utf-8")

print("Staging configuration successful.")
print(f"Source commit: {version}")
