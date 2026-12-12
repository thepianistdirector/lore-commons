# SPDX-License-Identifier: AGPL-3.0-only
"""Issue or trace a passage correction without applying it to another notebook."""

import argparse
import json
import re
import sys
from pathlib import Path

from archive import LIMIT, compact, digest, require, unique, unsigned, verify


def read(path, limit=LIMIT):
    with Path(path).open("rb") as handle:
        data = handle.read(limit + 1)
    require(len(data) <= limit)
    return data


def pin(anchor):
    return {key: anchor[key] for key in ("digest", "start", "end")}


def issue(before, after, number):
    require(number in (1, 2))
    previous, current = [
        verify(data)[0]["sources"][number - 1] for data in (before, after)
    ]
    require(previous["name"] == current["name"])
    for key in ("versions", "history"):
        require(current[key][: len(previous[key])] == previous[key])
    old = pin(previous["history"][-1]["anchor"])
    event = current["history"][-1]
    new = pin(event["anchor"])
    require(old != new and event["action"] == "move")
    require(event["reviewed"] == len(current["versions"]) - 1)
    change = {"format": "pier-correction/1", "old": old, "new": new}
    return {"change": change, "sha256": digest(compact(change))}


def parse(data):
    packet = json.loads(data.decode("utf-8"), object_pairs_hook=unique, parse_int=unsigned)
    require(set(packet) == {"change", "sha256"})
    change = packet["change"]
    require(digest(compact(change)) == packet["sha256"])
    require(set(change) == {"format", "old", "new"})
    require(change["format"] == "pier-correction/1" and change["old"] != change["new"])
    for point in (change["old"], change["new"]):
        require(set(point) == {"digest", "start", "end"})
        require(re.fullmatch("[0-9a-f]{64}", point["digest"]))
        require(type(point["start"]) is int and type(point["end"]) is int)
        require(0 <= point["start"] < point["end"] <= 32768)
    return change


def compare(change, result):
    old, new = change["old"], change["new"]
    if result["status"] == "Withheld":
        if result["digest"] in (old["digest"], new["digest"]):
            return "withheld match"
        return "unrelated"
    cited = pin(result["anchor"])
    if cited == old:
        return "review"
    if cited == new:
        return "replacement cited"
    if cited["digest"] in (old["digest"], new["digest"]):
        return "same edition"
    return "unrelated"


def trace(change, data):
    report = verify(data)[1]
    return {"citations": [compare(change, result) for result in report["citations"]]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    make = commands.add_parser("issue")
    make.add_argument("before")
    make.add_argument("after")
    make.add_argument("--source", type=int, choices=[1, 2], required=True)
    check = commands.add_parser("trace")
    check.add_argument("notice")
    check.add_argument("copies", nargs="+")
    args = parser.parse_args()
    try:
        if args.command == "issue":
            result = issue(read(args.before), read(args.after), args.source)
        else:
            change = parse(read(args.notice, 4096))
            result = [trace(change, read(path)) for path in args.copies]
        print(compact(result))
        return 0
    except (
        ValueError,
        TypeError,
        KeyError,
        AttributeError,
        OSError,
        RecursionError,
        OverflowError,
    ):
        print(
            "Correction refused. Check the notice, archives and decision history.",
            file=sys.stderr,
        )
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
