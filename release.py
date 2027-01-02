#!/usr/bin/env python3
import argparse
import json
import os
import re
import subprocess
import sys


LABELS = {
    "prerelease": "Pre-release",
    "release": "Release",
}

PACKAGE_JSON_PATH = "package.json"
CARGO_TOML_PATH = os.path.join("src-tauri", "Cargo.toml")


def write_github_output(values: dict[str, str]) -> None:
    output_path = os.environ.get("GITHUB_OUTPUT")
    if not output_path:
        return
    with open(output_path, "a", encoding="utf-8") as f:
        for key, value in values.items():
            f.write(f"{key}={value}\n")


def bump(
    bump_type: str = "patch",
    target: str | None = None,
    dry_run: bool = False,
    no_commit: bool = False,
    no_push: bool = False,
) -> None:
    if not os.path.exists(PACKAGE_JSON_PATH):
        sys.exit(f"Error: File {PACKAGE_JSON_PATH} not found.")
    if not os.path.exists(CARGO_TOML_PATH):
        sys.exit(f"Error: File {CARGO_TOML_PATH} not found.")

    with open(PACKAGE_JSON_PATH, "r", encoding="utf-8") as f:
        pkg_text = f.read()
        pkg_data = json.loads(pkg_text)

    old_ver = str(pkg_data.get("version", "")).strip()
    m_ver = re.fullmatch(r"([0-9]+)\.([0-9]+)\.([0-9]+)", old_ver)
    if not m_ver:
        sys.exit(f"Error: Invalid version '{old_ver}' in {PACKAGE_JSON_PATH}")

    major, minor, patch = map(int, m_ver.groups())
    if bump_type == "major":
        major += 1
        minor = 0
        patch = 0
    elif bump_type == "minor":
        minor += 1
        patch = 0
    else:
        patch += 1

    new_ver = f"{major}.{minor}.{patch}"
    label = LABELS.get(target or "", "Release")
    commit_msg = f"{label}: v{old_ver} -> v{new_ver}"

    with open(CARGO_TOML_PATH, "r", encoding="utf-8") as f:
        cargo_text = f.read()

    m_cargo = re.search(r'(?m)^version\s*=\s*"[^"]+"', cargo_text)
    if not m_cargo:
        sys.exit(f"Error: Could not find package version in {CARGO_TOML_PATH}")

    print(f"Bump ({bump_type}): v{old_ver} -> v{new_ver}")
    print(f"Files: {PACKAGE_JSON_PATH}, {CARGO_TOML_PATH}")
    print(f"Commit message: {commit_msg}")

    if dry_run:
        print("DRY RUN: No files were modified and no git commit/push was created.")
        return

    updated_pkg = re.sub(
        r'("version"\s*:\s*")[^"]+(")',
        rf"\g<1>{new_ver}\g<2>",
        pkg_text,
        count=1,
    )
    updated_cargo = re.sub(
        r'(?m)^(version\s*=\s*")[^"]+(")',
        rf"\g<1>{new_ver}\g<2>",
        cargo_text,
        count=1,
    )

    with open(PACKAGE_JSON_PATH, "w", encoding="utf-8") as f:
        f.write(updated_pkg)
    with open(CARGO_TOML_PATH, "w", encoding="utf-8") as f:
        f.write(updated_cargo)

    write_github_output(
        {
            "old_version": old_ver,
            "new_version": new_ver,
            "version_name": new_ver,
            "commit_msg": commit_msg,
        }
    )

    if no_commit:
        print("Updated package.json and src-tauri/Cargo.toml (commit/push skipped due to --no-commit).")
        return

    try:
        subprocess.run(["git", "add", PACKAGE_JSON_PATH, CARGO_TOML_PATH], check=True)
        subprocess.run(["git", "commit", "-m", commit_msg], check=True)
        print("Git commit created successfully!")
        if no_push:
            print("Push skipped due to --no-push. Run 'git push' when ready.")
        else:
            subprocess.run(["git", "push"], check=True)
            print("Git push completed successfully!")
    except Exception as e:
        print(f"Note: Files updated, but Git command failed ({e})")


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Bump Auto Analytics Desktop version in package.json and src-tauri/Cargo.toml"
    )
    parser.add_argument(
        "bump_type",
        nargs="?",
        default="patch",
        choices=["patch", "minor", "major"],
        help="Version part to bump",
    )
    parser.add_argument(
        "target",
        nargs="?",
        default=None,
        choices=["prerelease", "release"],
        help="Optional release target label (prerelease triggers develop build artifact)",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Preview version bump without modifying files",
    )
    parser.add_argument(
        "--no-commit",
        action="store_true",
        help="Update version files without creating a git commit",
    )
    parser.add_argument(
        "--no-push",
        action="store_true",
        help="Create the git commit without pushing",
    )
    args = parser.parse_args()
    bump(
        bump_type=args.bump_type,
        target=args.target,
        dry_run=args.dry_run,
        no_commit=args.no_commit,
        no_push=args.no_push,
    )


if __name__ == "__main__":
    main()
