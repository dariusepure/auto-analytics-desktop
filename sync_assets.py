import argparse
import filecmp
import os
import shutil
import stat
import subprocess
import sys

REPO_URL = "https://github.com/dariusepure/car-specs-dataset.git"
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
TEMP_REPO_DIR = os.path.join(BASE_DIR, ".tmp_car_dataset_repo")
ASSETS_DIR = os.path.join(BASE_DIR, "public", "cars")

ALLOWED_TOP_FOLDERS = ["data", "logos"]
ALLOWED_TOP_FILES = ["manifest.json", "index.json"]
LEGACY_FOLDERS = ["brands", "engines"]


def remove_readonly(func, path, exc_info):
    try:
        os.chmod(path, stat.S_IWRITE)
        func(path)
    except Exception:
        pass


def fetch_repo() -> None:
    if os.path.exists(TEMP_REPO_DIR):
        print(f"Fetching latest dataset changes from GitHub ({REPO_URL})...")
        try:
            subprocess.run(["git", "-C", TEMP_REPO_DIR, "pull", "--ff-only"], check=True)
        except Exception as e:
            print(f"Git pull failed ({e}). Re-cloning...")
            shutil.rmtree(TEMP_REPO_DIR, onerror=remove_readonly)
            subprocess.run(["git", "clone", "--depth", "1", REPO_URL, TEMP_REPO_DIR], check=True)
    else:
        print(f"Cloning dataset repository ({REPO_URL})...")
        subprocess.run(["git", "clone", "--depth", "1", REPO_URL, TEMP_REPO_DIR], check=True)


def sync_repo(dry_run: bool = False, keep_repo: bool = False) -> None:
    print("=" * 60)
    print("Auto Analytics Desktop - Dataset Sync Tool")
    if dry_run:
        print("Mode: DRY RUN (diff only, no files will be modified)")
    print("=" * 60)

    fetch_repo()

    if not dry_run and not os.path.exists(ASSETS_DIR):
        os.makedirs(ASSETS_DIR)

    added_count = 0
    updated_count = 0
    removed_count = 0
    unchanged_count = 0

    # 1. Remove known legacy folders in public/ (preserve public/logo.jpg and app assets)
    if os.path.exists(ASSETS_DIR):
        for folder in LEGACY_FOLDERS:
            legacy_path = os.path.join(ASSETS_DIR, folder)
            if os.path.isdir(legacy_path):
                print(f"  [-] {'Would remove' if dry_run else 'Removed'} legacy folder: {folder}")
                if not dry_run:
                    shutil.rmtree(legacy_path, onerror=remove_readonly)
                removed_count += 1

    # 2. Diff & sync allowed folders (data/, logos/)
    for folder in ALLOWED_TOP_FOLDERS:
        src_folder = os.path.join(TEMP_REPO_DIR, folder)
        dst_folder = os.path.join(ASSETS_DIR, folder)

        if not os.path.exists(src_folder):
            continue

        for root, dirs, files in os.walk(src_folder):
            rel_dir = os.path.relpath(root, src_folder)
            target_dir = dst_folder if rel_dir == "." else os.path.join(dst_folder, rel_dir)

            if not dry_run and not os.path.exists(target_dir):
                os.makedirs(target_dir)

            for filename in sorted(files):
                src_file = os.path.join(root, filename)
                dst_file = os.path.join(target_dir, filename)
                rel_display = os.path.relpath(dst_file, ASSETS_DIR)

                if not os.path.exists(dst_file):
                    if not dry_run:
                        shutil.copy2(src_file, dst_file)
                    print(f"  [+] {'Would add' if dry_run else 'Added'}:   {rel_display}")
                    added_count += 1
                elif not filecmp.cmp(src_file, dst_file, shallow=False):
                    if not dry_run:
                        shutil.copy2(src_file, dst_file)
                    print(f"  [*] {'Would update' if dry_run else 'Updated'}: {rel_display}")
                    updated_count += 1
                else:
                    unchanged_count += 1

            # Purge extra local items not present in repo
            if os.path.exists(target_dir):
                for local_item in sorted(os.listdir(target_dir)):
                    local_item_path = os.path.join(target_dir, local_item)
                    remote_item_path = os.path.join(root, local_item)
                    if not os.path.exists(remote_item_path):
                        rel_display = os.path.relpath(local_item_path, ASSETS_DIR)
                        if not dry_run:
                            if os.path.isdir(local_item_path):
                                shutil.rmtree(local_item_path, onerror=remove_readonly)
                            else:
                                os.remove(local_item_path)
                        print(f"  [-] {'Would remove' if dry_run else 'Removed'}: {rel_display}")
                        removed_count += 1

    # 3. Diff & sync top-level metadata files (manifest.json, index.json)
    for meta_file in ALLOWED_TOP_FILES:
        src_meta = os.path.join(TEMP_REPO_DIR, meta_file)
        dst_meta = os.path.join(ASSETS_DIR, meta_file)
        if not os.path.exists(src_meta):
            continue

        if not os.path.exists(dst_meta):
            if not dry_run:
                shutil.copy2(src_meta, dst_meta)
            print(f"  [+] {'Would add' if dry_run else 'Added'}:   {meta_file}")
            added_count += 1
        elif not filecmp.cmp(src_meta, dst_meta, shallow=False):
            if not dry_run:
                shutil.copy2(src_meta, dst_meta)
            print(f"  [*] {'Would update' if dry_run else 'Updated'}: {meta_file}")
            updated_count += 1
        else:
            unchanged_count += 1

    # 4. Cleanup temporary repo directory unless --keep-repo is passed
    if not keep_repo and os.path.exists(TEMP_REPO_DIR):
        try:
            shutil.rmtree(TEMP_REPO_DIR, onerror=remove_readonly)
            print("  [-] Cleaned temporary directory (.tmp_car_dataset_repo)")
        except Exception as e:
            print(f"  [!] Could not remove temporary directory: {e}")

    print("-" * 60)
    print(
        f"Sync Complete! Added: {added_count} | Updated: {updated_count} "
        f"| Removed: {removed_count} | Unchanged: {unchanged_count}"
    )
    print("=" * 60)


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Sync Auto Analytics Desktop assets with car-specs-dataset on GitHub."
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Show diff (added/updated/removed) without modifying public/.",
    )
    parser.add_argument(
        "--keep-repo",
        action="store_true",
        help="Keep .tmp_car_dataset_repo/ for faster future syncs.",
    )
    args = parser.parse_args()
    sync_repo(dry_run=args.dry_run, keep_repo=args.keep_repo)
    return 0


if __name__ == "__main__":
    sys.exit(main())
