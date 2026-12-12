# SPDX-License-Identifier: AGPL-3.0-only
"""Exercise the local example on desktop and mobile widths."""

from playwright.sync_api import sync_playwright
from shutil import which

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
                    "buffer": "Å\r\nÄ\r\nÄ\r\n<img src=https://invalid>".encode(),
                }
            )
        hit("#load")
        loc("#files").wait_for(state="hidden")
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
        print(w, "OK", errors)
        page.close()
    b.close()
