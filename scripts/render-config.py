#!/usr/bin/env python3
"""Render the Synapse config template from infra/.env without committing secrets."""

from __future__ import annotations

import os
import re
import stat
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TEMPLATE = ROOT / "infra/synapse/homeserver.yaml.template"
OUTPUT = ROOT / "infra/synapse/homeserver.generated.yaml"
ENV_FILE = ROOT / "infra/.env"

REQUIRED = (
    "MATRIX_SERVER_NAME",
    "DOMAIN",
    "POSTGRES_PASSWORD",
    "REGISTRATION_SHARED_SECRET",
    "MACAROON_SECRET",
    "FORM_SECRET",
)


def read_env_file(path: Path) -> dict[str, str]:
    values: dict[str, str] = {}
    if not path.exists():
        return values
    for line in path.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        values[key.strip()] = value.strip()
    return values


def main() -> int:
    values = read_env_file(ENV_FILE)
    values.update(os.environ)
    missing = [key for key in REQUIRED if not values.get(key)]
    if missing:
        print(f"Missing required values: {', '.join(missing)}", file=sys.stderr)
        print(f"Copy infra/.env.example to {ENV_FILE} and fill it in.", file=sys.stderr)
        return 1

    rendered = TEMPLATE.read_text()
    for key, value in values.items():
        rendered = rendered.replace(f"${{{key}}}", value)

    unresolved = re.findall(r"\$\{[A-Z0-9_]+\}", rendered)
    if unresolved:
        print(f"Unresolved placeholders: {', '.join(sorted(set(unresolved)))}", file=sys.stderr)
        return 1

    OUTPUT.write_text(rendered)
    OUTPUT.chmod(stat.S_IRUSR | stat.S_IWUSR)
    print(f"Wrote {OUTPUT.relative_to(ROOT)} (mode 600)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
