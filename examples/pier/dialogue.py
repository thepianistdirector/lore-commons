# SPDX-License-Identifier: AGPL-3.0-only
"""Keep independent responses beside one checked reading copy."""

import argparse
import json
import re
import sys
from pathlib import Path

from archive import (
    LIMIT,
    compact,
    digest,
    nonblank,
    render,
    require,
    unique,
    units,
    verify,
)

POSITIONS = ("dispute", "question", "support", "translation")


def read(path, limit):
    with Path(path).open("rb") as stream:
        data = stream.read(limit + 1)
    require(len(data) <= limit)
    return data


def checked(packet, base, included):
    require(set(packet) == {"reply", "sha256"})
    reply = packet["reply"]
    require(digest(compact(reply)) == packet["sha256"])
    require(
        set(reply)
        == {"format", "base", "included", "by", "language", "position", "text"}
    )
    require(reply["format"] == "pier-reply/1" and reply["base"] == base)
    require(compact(reply["included"]) == compact(included))
    require(reply["position"] in POSITIONS)
    require(re.fullmatch("[a-z]{2,3}", reply["language"]))
    for key, limit in (("by", 80), ("text", 8000)):
        value = reply[key]
        require(nonblank(value) and "\0" not in value and units(value) <= limit)
    return reply


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    respond = sub.add_parser("reply")
    respond.add_argument("selection")
    respond.add_argument("text", help="UTF-8 response file")
    respond.add_argument("--by", required=True, help="Public label, unverified")
    respond.add_argument(
        "--language", required=True, help="Two or three lowercase letters"
    )
    respond.add_argument("--position", choices=POSITIONS, required=True)
    show = sub.add_parser("read")
    show.add_argument("selection")
    show.add_argument("responses", nargs="+")
    args = parser.parse_args()
    try:
        book, report = verify(read(args.selection, LIMIT))
        require(book["format"] == "pier-exchange/1")
        base = report["sha256"]
        included = {
            "first": "versions" in book["sources"][0],
            "second": "versions" in book["sources"][1],
            "note": book["note"] is not None,
        }
        if args.command == "reply":
            reply = {
                "format": "pier-reply/1",
                "base": base,
                "included": included,
                "by": args.by,
                "language": args.language,
                "position": args.position,
                "text": read(args.text, 32768).decode("utf-8"),
            }
            packet = {"reply": reply, "sha256": digest(compact(reply))}
            checked(packet, base, included)
            output = compact(packet)
        else:
            require(len(args.responses) <= 20)
            responses = []
            seen = set()
            for path in args.responses:
                packet = json.loads(
                    read(path, 65536).decode("utf-8"), object_pairs_hook=unique
                )
                responses.append(checked(packet, base, included))
                # Verify the wire checksum first. Field order cannot create a new voice.
                identity = json.dumps(responses[-1], sort_keys=True)
                require(identity not in seen)
                seen.add(identity)
            output = "\n".join(render(book, report, responses))
        sys.stdout.buffer.write((output + "\n").encode())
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
        print("Response refused. Check the selection and each reply.", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
