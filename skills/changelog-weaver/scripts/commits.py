#!/usr/bin/env python3
"""List the commits made since the last release tag, as JSON.

Only reads history: it runs `git describe`, `git log` and `git rev-parse`.

    python3 commits.py --repo . [--since v1.2.0]
"""
import argparse
import json
import re
import subprocess
import sys

TYPE = re.compile(r"^(?P<type>[a-z]+)(?:\((?P<scope>[^)]*)\))?(?P<bang>!)?:\s*(?P<text>.+)$", re.I)
VERSION = re.compile(r"^(?P<prefix>\D*)(\d+)\.(\d+)\.(\d+)$")
FIELD, RECORD = "\x1f", "\x1e"


def git(repo, *args):
    done = subprocess.run(["git", "-C", repo, *args], capture_output=True, text=True, encoding="utf-8", errors="replace")
    if done.returncode:
        raise RuntimeError(done.stderr.strip() or f"git {args[0]} failed")
    return done.stdout


def last_tag(repo):
    try:
        return git(repo, "describe", "--tags", "--abbrev=0").strip()
    except RuntimeError:
        return None


def read_commits(repo, since):
    spec = f"{since}..HEAD" if since else "HEAD"
    raw = git(repo, "log", "--no-merges", f"--format=%h{FIELD}%cs{FIELD}%s{FIELD}%b{RECORD}", spec)
    commits = []
    for record in raw.split(RECORD):
        if not record.strip():
            continue
        short, date, subject, body = record.strip("\n").split(FIELD)
        match = TYPE.match(subject)
        commits.append(
            {
                "hash": short,
                "date": date,
                "subject": subject,
                "body": body.strip(),
                "type": match["type"].lower() if match else None,
                "scope": match["scope"] if match else None,
                "breaking": bool(match and match["bang"]) or bool(re.search(r"^BREAKING[ -]CHANGE:", body, re.M)),
            }
        )
    return commits


def suggest(tag, commits):
    """Next version by semantic versioning, or None when the last tag isn't x.y.z."""
    match = VERSION.match(tag or "")
    if not match or not commits:
        return None, None
    prefix = match["prefix"]
    major, minor, patch = (int(match.group(i)) for i in (2, 3, 4))
    if any(c["breaking"] for c in commits):
        # Before 1.0.0 a breaking change raises the middle number.
        new = (major + 1, 0, 0) if major else (0, minor + 1, 0)
        why = "there is a breaking change"
    elif any(c["type"] in ("feat", "feature") for c in commits):
        new, why = (major, minor + 1, 0), "there is a new feature and nothing breaking"
    else:
        new, why = (major, minor, patch + 1), "no commit is marked as a feature or as breaking"
    return prefix + ".".join(map(str, new)), why


def main():
    parser = argparse.ArgumentParser(description="List the commits made since the last release tag.")
    parser.add_argument("--repo", default=".", help="path to the repository")
    parser.add_argument("--since", help="start from this tag or commit instead of the last tag")
    args = parser.parse_args()
    if args.since and args.since.startswith("-"):
        sys.exit("--since has to be a tag or a commit.")
    try:
        git(args.repo, "rev-parse", "--git-dir")
        since = args.since or last_tag(args.repo)
        commits = read_commits(args.repo, since)
    except (RuntimeError, FileNotFoundError) as error:
        sys.exit(f"Can't read the history: {error}")
    version, why = suggest(since, commits)
    json.dump(
        {"since": since, "suggested_version": version, "because": why, "count": len(commits), "commits": commits},
        sys.stdout,
        indent=2,
        ensure_ascii=False,
    )
    print()


if __name__ == "__main__":
    main()
