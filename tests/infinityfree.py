"""Browser smoke test for the production bundle at its deployment base."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

BASE = "/miniapp-v2/"
ENDPOINT = "https://midline.example/functions/v1/mdln-v2-read"
DIST = Path("dist").resolve()


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIST, **kwargs)

    def do_GET(self):
        path = urlsplit(self.path).path
        if not path.startswith(BASE):
            return self.send_error(404)
        relative = path[len(BASE):]
        if relative.rstrip("/") in {"", "store", "account", "wallet", "orders"}:
            relative = "index.html"
        self.path = "/" + relative
        super().do_GET()

    def log_message(self, *_):
        pass


with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    origin = f"http://127.0.0.1:{server.server_port}"
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page(viewport={"width": 360, "height": 800})
    page.route("https://telegram.org/js/telegram-web-app.js", lambda route: route.fulfill(
        content_type="application/javascript",
        body="window.Telegram={WebApp:{initData:'fixture',ready(){}}};",
    ))
    page.route("**/midline-config.json", lambda route: route.fulfill(json={"apiUrl": ENDPOINT}))
    sent = []

    def api(route):
        if route.request.method == "OPTIONS":
            return route.fulfill(status=204, headers={
                "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Headers": "content-type",
                "Access-Control-Allow-Methods": "POST, OPTIONS",
            })
        assert route.request.method == "POST"
        assert route.request.post_data_json == {"initData": "fixture"}
        sent.append(True)
        route.fulfill(headers={"Access-Control-Allow-Origin": origin}, json={
            "account": {"unit": "TOMAN", "displayName": "کاربر نمونه",
                        "wallet": {"balance": "83000", "transactions": [
                            {"reference": "W-123", "at": 1796000000000, "deltaToman": "-17000"}]},
                        "orders": [{"reference": "O-123", "at": 1796000000000, "title": "سفارش نمونه",
                                    "status": "ثبت شده", "amount": "17000"}], "subscriptions": []},
            "products": [{"id": "p1", "title": "محصول نمونه", "description": "شرح", "price": "25000"}],
        })
    page.route(ENDPOINT, api)
    for path, phrase in [("", "۸۳٬۰۰۰ تومان"), ("store", "۲۵٬۰۰۰ تومان"),
                         ("account", "کاربر نمونه"), ("wallet", "W-123"), ("orders", "O-123")]:
        result = page.goto(origin + BASE + path)
        assert result.status == 200
        expect(page.get_by_text(phrase, exact=path not in {"wallet", "orders"})).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.get_by_role("link", name="کیف پول").click()
    expect(page.get_by_text("۸۳٬۰۰۰ تومان")).to_be_visible()
    page.go_back()
    expect(page.get_by_text("O-123", exact=False)).to_be_visible()
    assert len(sent) == 5
    assert page.request.get(origin + BASE + "assets/missing.js").status == 404
    page.unroute(ENDPOINT, api)
    page.route(ENDPOINT, lambda route: route.fulfill(status=401, headers={"Access-Control-Allow-Origin": origin}))
    page.goto(origin + BASE + "account")
    expect(page.get_by_role("alert")).to_contain_text("نشست معتبر نیست")
    print("Production routes, assets, navigation, POST auth, toman and failure state passed")
