"""Exercise the Pages and standalone planning products without relying on external feeds."""
import os
import csv
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright

server = ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler)
Thread(target=server.serve_forever, daemon=True).start()
origin = f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROME_BIN') or None)
    for name in ['index','taf','mwp','marine','burn','exposure','lmef','verify','ER_Weather_Tools']:
        page = browser.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.route('**/*', lambda route: route.continue_() if route.request.url.startswith(origin) else route.abort())
        page.goto(f'{origin}/docs/{name}.html?demo=1', wait_until='domcontentloaded')
        app = page.frame_locator('iframe').first if name == 'ER_Weather_Tools' else page
        app.locator('.pagenav').first.wait_for()
        if name in ('index','ER_Weather_Tools'):
            app.locator('#sites button').first.wait_for()
            cell = app.locator('td.c[data-k="t"][data-i="0"]:not(.na)').first
            cell.dblclick()
            cell.locator('input').fill('88')
            cell.locator('input').press('Enter')
            app.locator('#publish').click()
            app.locator('#pubInit').fill('QA')
            for id in ('fmtX','fmtP','fmtH'):
                app.locator('#'+id).uncheck()
            app.locator('#fmtC').check()
            with page.expect_download() as dl:
                app.locator('#pubGo').click()
            assert dl.value.suggested_filename.endswith('.csv')
            with dl.value.path().open(encoding="utf-8-sig") as stream:
                rows = list(csv.DictReader(stream))
            assert len({r["site"] for r in rows}) == 5
            assert any(r["temp_f"] == "88" for r in rows)
            if name == 'ER_Weather_Tools':
                page.on("dialog", lambda d: d.accept())
                result = page.evaluate("""() => {
                  studioStorage.setItem("planfx:v1:edits",'{"old":true}');
                  const ws = {kind:'erwx-workspace',version:1,tools:['planning'],data:{'planfx:v1:edits':'{"new":true}'}};
                  applyWs(ws);
                  const imported = studioStorage.getItem("planfx:v1:edits");
                  ws.data['planfx:v1:edits'] = 'x'.repeat(12*1024*1024);
                  applyWs(ws);
                  return [imported,studioStorage.getItem("planfx:v1:edits")];
                }""")
                assert result == ['{"new":true}', '{"new":true}']
        assert not errors, (name, errors)
        print(name, 'passed', flush=True)
        page.close()
