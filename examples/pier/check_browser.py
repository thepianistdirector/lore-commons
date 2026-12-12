# SPDX-License-Identifier: AGPL-3.0-only
"""Exercise the local example on desktop and mobile widths."""

import json
import subprocess
import sys
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright

url = "http://127.0.0.1:4162/"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=which("chromium"))
    for w in [1280, 375]:
        page = b.new_page(viewport={"width": w, "height": 930})
        page.set_default_timeout(5000)
        errors = []
        page.on(
            "console", lambda m: errors.append(m.text) if m.type == "error" else None
        )
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on(
            "request",
            lambda r: errors.append(r.url) if not r.url.startswith(url) else None,
        )
        page.on("dialog", lambda dialog: dialog.accept())
        page.goto(url)
        loc = page.locator
        loc("#cards button:first-child").wait_for()

        def hit(q):
            loc(q).focus()
            page.keyboard.press("Enter")

        def check():
            assert page.evaluate(
                "document.documentElement.scrollWidth <= window.innerWidth"
            )
            assert not errors, errors

        check()
        hit("#share")
        assert loc("#download-selection").is_disabled()
        loc("#permission").check()
        loc("#include-first").check()
        assert not loc("#permission").is_checked()
        loc("#permission").check()
        with page.expect_download() as copy:
            hit("#download-selection")
        text = copy.value.path().read_text(encoding="utf8")
        assert "Visitor notice" in text and "Steward log" not in text
        assert "09:12" not in text and json.loads(text)["book"]["note"] is None
        original = loc("#note").input_value()
        with TemporaryDirectory() as tmp:
            comment = Path(tmp) / "reply.txt"
            comment.write_text(
                "The schedule [1] alone proves little. Check [2].", encoding="utf8"
            )
            cmd = [sys.executable, "-B", str(Path(__file__).with_name("dialogue.py"))]
            reply = Path(tmp) / "reply.json"
            reply.write_bytes(
                subprocess.check_output(
                    cmd
                    + [
                        "reply",
                        str(copy.value.path()),
                        str(comment),
                        "--by",
                        "Reader",
                        "--language",
                        "en",
                        "--position",
                        "dispute",
                    ]
                )
            )
            loc("#reply").set_input_files(reply)
            loc("#response").wait_for()
            assert "dispute" in loc("#response-by").text_content()
            assert "[2] withheld" in loc("#response-scope").inner_text()
            assert loc("#accept").is_hidden()
            hit("#exit-review")
            assert loc("#note").input_value() == original
            html = subprocess.check_output(
                cmd + ["read", str(copy.value.path()), str(reply)]
            )
            offline = b.new_page(java_script_enabled=False)
            offline.set_content(html.decode("utf8"))
            offline.locator('article a[href="#source-2"]').click()
            assert offline.url.endswith("#source-2")
            assert "Withheld" in offline.locator("#source-2").inner_text()
            assert "09:12" not in offline.content()
            offline.close()
        hit("#challenge")
        loc("#review[open]").wait_for()
        assert "09:12" in loc("#accounts").inner_text()
        hit("#bad")
        assert "opened at 09:00" in loc("#after").inner_text()
        hit("#reject")
        assert loc("#note").input_value() == original
        # Exercise both local suggestions with an unavailable browser model.
        page.evaluate("""Object.defineProperty(globalThis, "LanguageModel", {
            configurable:true, value:{availability:async()=>"downloadable"}
        })""")
        hit("#challenge")
        hit("#assist summary")
        hit("#generate")
        page.get_by_text("No usable local draft.", exact=False).wait_for()
        hit("#excerpt")
        assert "09:12" in loc("#after").inner_text()
        hit("#reject")
        assert loc("#note").input_value() == original
        page.evaluate("""Object.defineProperty(globalThis, "LanguageModel", {
          value:{availability:async()=>"available", create:async()=>({
            prompt:async()=>"Advertised [1], still locked [2].", destroy:()=>{}
          })}
        })""")
        hit("#challenge")
        hit("#assist summary")
        hit("#generate")
        page.get_by_text("On-device AI ·", exact=False).wait_for()
        assert "still locked [2]" in loc("#after").inner_text()
        hit("#reject")
        assert loc("#note").input_value() == original
        # Return a proposal as a disconnected client, then edit by hand.
        proposal = page.evaluate("""async () => (await Evidence.open(await Reader.pack(book)))
            .call('note.propose', {text:'The opening is disputed [1] [2].'})""")
        packet = {
            "name": "proposal.json",
            "mimeType": "application/json",
            "buffer": json.dumps(proposal).encode(),
        }
        # Falsy JSON is still a returned file, never a request to check the note.
        for value in (None, False, 0, ""):
            loc("#proposal").set_input_files({
                **packet, "buffer": json.dumps(value).encode()
            })
            loc("#message").filter(has_text="Invalid proposal.").wait_for()
            assert not loc("#review").is_visible()
            assert loc("#message").inner_text() == "Invalid proposal."
            assert loc("#note").input_value() == original
        loc("#note").fill("Manual note [1].")
        loc("#proposal").set_input_files(packet)
        page.get_by_text("This proposal is stale.", exact=False).wait_for()
        assert loc("#note").input_value() == "Manual note [1]."
        loc("#note").fill(original)
        loc("#proposal").set_input_files(packet)
        loc("#review[open]").wait_for()
        hit("#accept")
        loc("#review").wait_for(state="hidden")
        assert loc("#note").input_value() == proposal["text"]
        hit("#undo")
        assert loc("#note").input_value() == original
        loc("#proposal").set_input_files(packet)
        loc("#review[open]").wait_for()
        hit("#accept")
        loc("#review").wait_for(state="hidden")
        loc("#note").fill("Independent correction.")
        hit("#undo")
        assert loc("#note").input_value() == "Independent correction."
        assert loc("#message textarea").input_value() == original
        loc("#note").fill(original)
        loc("#query").fill("locked")
        loc("#query").press("Enter")
        hit("#results button:first-child")
        assert "09:12" in loc("#passage [aria-pressed=true]").inner_text()
        check()
        hit("#cards button:last-child")
        assert "locked at 09:12" in loc("#passage [aria-pressed=true]").inner_text()
        assert loc("#passage [aria-pressed=true]").evaluate(
            "e=>e===document.activeElement"
        )
        hit("#cards button:first-child")
        note = loc("#note").input_value()
        hit("#edit")
        loc("#draft").fill(loc("#draft").input_value().replace("09:00", "09:30"))
        hit("#save")
        loc("#alert p").wait_for()
        assert "Broken in latest" in loc("#cards").inner_text()
        assert "09:00" in loc("#compare").inner_text()
        assert "09:30" in loc("#compare").inner_text()
        loc("#query").fill("09:00")
        loc("#query").press("Enter")
        hit("#results button:first-child")
        assert "09:00" in loc("#passage [aria-pressed=true]").inner_text()
        hit("#edit")
        assert "Version 2 of 2" in loc("#version").text_content()
        assert "09:30" in loc("#draft").input_value()
        hit("#cancel")
        hit("#latest")
        assert "09:12" in loc("#cards").inner_text()
        assert loc("#note").input_value() == note
        check()
        hit("#cards button:first-child")
        assert "09:00" in loc("#passage [aria-pressed=true]").inner_text()
        hit("#latest")
        assert loc("#passage [aria-pressed=true]").count() == 0
        hit('#passage [data-line="7"]')
        hit("#cite")
        assert "09:30" in loc("#cards").inner_text()
        assert "09:00" in loc("#history").text_content()
        loc("#note").fill("The revised time is 09:30 [1]. Locked at 09:12 [2].")
        with page.expect_download() as dl:
            hit("#export")
        file = dl.value.path()
        content = file.read_text()
        page.reload()
        loc("#cards button:first-child").wait_for()
        loc("#packet").set_input_files(file)
        loc("#message").get_by_text("Notebook checked.", exact=False).wait_for()
        assert "09:30" in loc("#note").input_value()
        assert "09:00" in loc("#history").text_content()
        assert "09:12" in loc("#cards").inner_text()
        loc("#packet").set_input_files(
            {
                "name": "bad.json",
                "mimeType": "application/json",
                "buffer": content.replace("09:30", "11:00", 1).encode(),
            }
        )
        page.get_by_text("Notebook checksum failed.").wait_for()
        assert "09:30" in loc("#note").input_value()
        loc("#packet").set_input_files({
            "name": "bom.json", "mimeType": "application/json",
            "buffer": ("\ufeff" + content).encode()
        })
        page.get_by_text("Invalid notebook JSON.").wait_for()
        assert "09:30" in loc("#note").input_value()
        hit("#new")
        for id in ["first", "second"]:
            loc("#" + id).set_input_files(
                {
                    "name": id + ".txt",
                    "mimeType": "text/plain",
                    "buffer": "Å\r\nÄ\r\nÄ\r\nΟΣΑ\r\n<img src=https://invalid>".encode(),
                }
            )
        hit("#load")
        loc("#files").wait_for(state="hidden")
        loc("#query").fill("ΟΣ")
        loc("#query").press("Enter")
        hit("#results button:first-child")
        assert "ΟΣΑ" in loc("#passage [aria-pressed=true]").inner_text()
        hit('#passage [data-line="3"]')
        hit("#cite")
        assert "L3" in loc("#cards").inner_text()
        check()
        hit("#edit")
        loc("#draft").fill("First line only")
        hit("#save")
        hit("#keep")
        assert "Kept original" in loc("#cards").inner_text()
        check()
        # A shorter accepted draft can free space for another source edition.
        # Fill the notebook with escaped control characters, then use that space.
        page.evaluate(r"""async () => {
            const long = "x" + "\v".repeat(32000);
            const b = await Reader.create(["Notice", "Log"].map(name =>
              ({name, text:long, line:1})), "A".repeat(8000));
            for (let i=1; i<5; i++) for (const s of b.sources) {
              await Reader.revise(s, i+long);
              Reader.decide(s,1);
            }
            await Reader.revise(b.sources[0], "5"+long);
            const free = Reader.maxPacket - new Blob([await Reader.pack(b)]).size;
            await Reader.revise(b.sources[1], "z"+"\v".repeat(Math.floor((free-2000)/6)));
            start(b);
        }""")
        short = page.evaluate("""async () => (await Evidence.open(await Reader.pack(book)))
            .call('note.propose', {text:'Compare both [1] [2].'})""")
        loc("#proposal").set_input_files({
            **packet, "buffer": json.dumps(short).encode()
        })
        loc("#review[open]").wait_for()
        hit("#accept")
        loc("#review").wait_for(state="hidden")
        accepted = loc("#note").input_value()
        assert len(accepted) < 100
        hit("#edit")
        loc("#draft").fill("B" * 5000)
        hit("#save")
        loc("#revision").wait_for(state="hidden")
        assert page.evaluate("book.sources[0].versions.at(-1).text === 'B'.repeat(5000)")
        hit("#undo")
        earlier = loc("#message textarea")
        assert earlier.is_visible() and earlier.evaluate("e => e.readOnly")
        assert earlier.input_value() == "A" * 8000
        assert loc("#note").input_value() == accepted
        assert page.evaluate("""async () => {
            const saved = await Reader.unpack(await Reader.pack(book));
            return saved.note === book.note && saved.sources[0].versions.at(-1).text === "B".repeat(5000);
        }""")
        check()
        print(w, "OK", errors)
        page.close()
    b.close()
