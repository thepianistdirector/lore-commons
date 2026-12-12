# SPDX-License-Identifier: AGPL-3.0-only
"""Independent reader for pier-notebook/1. Only the Python standard library."""

import argparse
import hashlib
import json
import re
import sys
from datetime import datetime
from html import escape
from pathlib import Path

LIMIT = 4 * 1024 * 1024


def require(condition):
    if not condition:
        raise ValueError("invalid record")


def unsigned(raw):
    require(raw.isdigit())
    return int(raw)


def unique(pairs):
    result = dict(pairs)
    require(len(result) == len(pairs))
    return result


def digest(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"), allow_nan=False)


def units(text):
    return len(text.encode("utf-16-le")) // 2


def nonblank(text):
    # Match ECMAScript trim, including the UTF-8 BOM but excluding U+0085.
    return text.strip(
        "\t\n\v\f\r \u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005"
        "\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000\ufeff"
    )


def lines(text):
    return re.split(r"\r\n|\r|\n", text)


def passage(source, version, line):
    snapshots = source["versions"]
    require(type(version) is int and 0 <= version < len(snapshots))
    snapshot = snapshots[version]
    text = snapshot["text"]
    rows = lines(text)
    require(type(line) is int and 1 <= line <= len(rows))
    quote = rows[line - 1]
    require(nonblank(quote))
    # Split on the original byte stream, retaining the width of CRLF.
    ends = [0] + [m.end() for m in re.finditer(rb"\r\n|\r|\n", text.encode())]
    start = ends[line - 1]
    return {
        "source": source["id"],
        "digest": snapshot["digest"],
        "version": version,
        "line": line,
        "start": start,
        "end": start + len(quote.encode()),
        "quote": quote,
    }


def references(text):
    # A backslash quotes a literal numeric reference in Markdown.
    def link(match):
        if match[1]:
            return match[0][1:]
        if match[2] in ("1", "2"):
            return f'<a href="#source-{match[2]}">{match[0]}</a>'
        return match[0]

    return re.sub(r"(\\?)\[([0-9]+)\]", link, escape(text))


def inspect(source, number):
    require(list(source) == ["id", "name", "versions", "history"])
    require(type(source["id"]) is int and source["id"] == number)
    require(0 < units(source["name"]) <= 255)
    versions, history = source["versions"], source["history"]
    require(isinstance(versions, list) and 1 <= len(versions) <= 10)
    require(isinstance(history, list) and 1 <= len(history) <= 40)
    seen = set()
    for version in versions:
        require(list(version) == ["text", "digest"])
        text = version["text"]
        require(nonblank(text) and "\0" not in text and len(text.encode()) <= 32768)
        require(len(lines(text)) <= 1000 and digest(text) == version["digest"])
        require(version["digest"] not in seen)
        seen.add(version["digest"])

    anchor = None
    reviewed = 0
    for item in history:
        require(list(item) == ["action", "reviewed", "at", "anchor"])
        current = item["reviewed"]
        require(type(current) is int and reviewed <= current < len(versions))
        require(re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z", item["at"]))
        datetime.fromisoformat(item["at"][:-1])
        if anchor is None:
            require(item["action"] == "cite" and current == 0)
        else:
            require(item["action"] in ("keep", "move"))
        if item["action"] != "keep":
            anchor = passage(source, current, item["anchor"]["line"])
        # JSON distinguishes booleans from integers even when Python compares them equal.
        require(compact(anchor) == compact(item["anchor"]))
        reviewed = current

    latest = len(versions) - 1
    if anchor["version"] == latest:
        status = "Current"
    elif reviewed == latest and history[-1]["action"] == "keep":
        status = "Kept original"
    else:
        rows = lines(versions[-1]["text"])
        line = anchor["line"]
        unchanged = (
            line <= len(rows)
            and rows[line - 1] == anchor["quote"]
            and passage(source, latest, line)["start"] == anchor["start"]
        )
        status = "Version changed" if unchanged else "Broken in latest"
    return {"anchor": anchor, "status": status}


def verify(data):
    require(len(data) <= LIMIT)
    packet = json.loads(
        data.decode("utf-8"), object_pairs_hook=unique, parse_int=unsigned
    )
    require(set(packet) == {"sha256", "book"})
    book = packet["book"]
    require(digest(compact(book)) == packet["sha256"])
    require(set(book) == {"format", "note", "sources"})
    require(book["format"] in ("pier-notebook/1", "pier-exchange/1"))
    selection = book["format"] == "pier-exchange/1"
    if selection:
        # A reply binds to the exact selection the writer can reconstruct.
        require(list(book) == ["format", "note", "sources"])
    require((selection and book["note"] is None) or units(book["note"]) <= 8000)
    require(isinstance(book["sources"], list) and len(book["sources"]) == 2)
    checks = []
    for i, source in enumerate(book["sources"], 1):
        if selection and source.get("withheld") is True:
            require(list(source) == ["id", "withheld", "digest"])
            require(type(source["id"]) is int and source["id"] == i)
            require(re.fullmatch("[0-9a-f]{64}", source["digest"]))
            checks.append({"status": "Withheld", "digest": source["digest"]})
        else:
            checks.append(inspect(source, i))
    return book, {"sha256": packet["sha256"], "citations": checks}


def render(book, report, responses=()):
    """Render untrusted material as text, always using generated link IDs."""
    yield """<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'">
<title>Evidence notebook</title>
<style>body{max-width:46rem;margin:3rem auto;padding:0 1rem;color:#1a3041;background:#fffdf8;
font:1.15rem/1.6 Georgia,serif;overflow-wrap:anywhere}small,nav{font:1rem/1.6 system-ui}
article{white-space:pre-wrap}section{border-top:1px solid #aaa;margin-top:2rem}
mark{background:#ffe698}a{color:#135578}code{font-size:.9rem}</style>
<main id="note"><h1>Evidence notebook</h1>
<small>Only included passages were checked. Authorship and truth require separate review.</small>"""
    note = book["note"] if book["note"] is not None else "Note withheld"
    yield f"<article>{references(note)}</article>"
    yield '<nav><a href="#source-1">First account</a> · <a href="#source-2">Second account</a></nav>'
    if responses:
        yield "<h2>Independent responses</h2><small>Self-reported authors. Check each interpretation.</small>"
    for reply in responses:
        yield f"<h3>{escape(reply['by'])} · {escape(reply['position'])}</h3>"
        yield f'<article lang="{escape(reply["language"])}">{references(reply["text"])}</article>'
    for s, result in zip(book["sources"], report["citations"]):
        if result["status"] == "Withheld":
            yield f'<section id="source-{s["id"]}"><h2>Withheld · account {s["id"]}</h2>'
            yield f"<p>Only the pinned fingerprint was shared. Passage unverified.</p><code>{s['digest']}</code>"
            yield '<p><a href="#note">Back to note</a></p></section>'
            continue
        a = result["anchor"]
        yield f'<section id="source-{s["id"]}"><h2>{escape(s["name"])}</h2>'
        yield f"<p>{result['status']} · Edition {a['version'] + 1} · Line {a['line']}</p>"
        rows = lines(s["versions"][a["version"]]["text"])
        n = a["line"] - 1
        for i in range(max(0, n - 2), min(len(rows), n + 3)):
            row = escape(rows[i])
            if i == n:
                row = f"<mark>{row}</mark>"
            yield f"<article>{row}</article>"
        yield "<h3>Decision history</h3>"
        for event in s["history"]:
            ref = event["anchor"]
            yield (
                f"<p>{event['at']} · {event['action']} · reviewed v{event['reviewed'] + 1}"
                f" · cited v{ref['version'] + 1} · bytes [{ref['start']}, {ref['end']})"
                f"<br>{escape(ref['quote'])}</p>"
            )
        for i, version in enumerate(s["versions"], 1):
            yield (
                f"<details><summary>Edition {i}</summary><code>{version['digest']}</code>"
                f"<article>{escape(version['text'])}</article></details>"
            )
        yield '<a href="#note">Back to note</a></section>'
    yield f"<p>Notebook SHA-256<br><code>{report['sha256']}</code></p></main></html>"


def extract(directory, data, book, report):
    # Validate before creating anything. Never interpret source names as paths.
    files = {
        "archive.json": data,
        "reading.html": "\n".join(render(book, report)).encode(),
    }
    if book["note"] is not None:
        files["note.md"] = book["note"].encode()
    for s in book["sources"]:
        for edition, v in enumerate(s.get("versions", []), 1):
            files[f"source-{s['id']}-v{edition}.txt"] = v["text"].encode()
    directory.mkdir(mode=0o700)
    for name, content in files.items():
        with (directory / name).open("xb") as output:
            output.write(content)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", help="Notebook JSON or - for stdin")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument(
        "--extract", type=Path, help="Write editable copies to a new directory"
    )
    mode.add_argument(
        "--html", action="store_true", help="Emit a script-free reading copy"
    )
    args = parser.parse_args()
    try:
        if args.input == "-":
            data = sys.stdin.buffer.read(LIMIT + 1)
        else:
            with Path(args.input).open("rb") as stream:
                data = stream.read(LIMIT + 1)
        book, report = verify(data)
        if args.extract:
            extract(args.extract, data, book, report)
        output = "\n".join(render(book, report)) if args.html else compact(report)
        sys.stdout.buffer.write((output + "\n").encode())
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
            "Notebook refused. Check the format, checksum and recorded passages.",
            file=sys.stderr,
        )
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
