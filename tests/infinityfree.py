"""Browser smoke test for the production bundle at its deployment base."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from os import environ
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
    account_options = {"transactions": True, "orders": True}

    def api(route):
        if route.request.method == "OPTIONS":
            return route.fulfill(status=204, headers={
                "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Headers": "content-type",
                "Access-Control-Allow-Methods": "POST, OPTIONS",
            })
        assert route.request.method == "POST"
        assert route.request.post_data_json == {"initData": "fixture"}
        sent.append(True)
        payload = {
            "account": {"unit": "TOMAN", "displayName": "کاربر نمونه",
                        "wallet": {"balance": "83000", "transactions": [
                            {"reference": "W-123", "at": 1796000000000, "deltaToman": "-17000"}]},
                        "orders": [{"reference": "O-123", "at": 1796000000000, "title": "سفارش نمونه",
                                    "status": "ثبت شده", "amount": "17000"}], "subscriptions": []},
            "products": [
                {"id": f"p{i}", "title": f"محصول نمونه {i}", "description": "شرح محصول",
                 "price": "25000" if i == 1 else "60000"} for i in range(1, 5)
            ],
        }
        if not account_options["transactions"]:
            del payload["account"]["wallet"]["transactions"]
        if not account_options["orders"]:
            payload["account"]["orders"] = []
        route.fulfill(headers={"Access-Control-Allow-Origin": origin}, json=payload)
    page.route(ENDPOINT, api)
    for path, phrase in [("", "۸۳٬۰۰۰ تومان"), ("store", "۲۵٬۰۰۰ تومان"),
                         ("account", "کاربر نمونه"), ("wallet", "W-123"), ("orders", "O-123")]:
        result = page.goto(origin + BASE + path)
        assert result.status == 200
        expect(page.get_by_text(phrase, exact=path not in {"wallet", "orders"})).to_be_visible()
        assert page.reload().status == 200
        expect(page.get_by_text(phrase, exact=path not in {"wallet", "orders"})).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.get_by_role("link", name="کیف پول").click()
    expect(page.get_by_text("۸۳٬۰۰۰ تومان")).to_be_visible()
    page.go_back()
    expect(page.get_by_text("O-123", exact=False)).to_be_visible()
    assert len(sent) == 10
    page.get_by_role("link", name="خانه").click()
    for width, safe_area in [(320, 0), (360, 34), (430, 34)]:
        page.set_viewport_size({"width": width, "height": 520})
        page.evaluate("""inset => document.documentElement.style.setProperty(
            '--tg-safe-area-inset-bottom', inset + 'px')""", safe_area)
        page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
        card = page.locator(".product-card").last
        box = card.bounding_box()
        nav = page.get_by_role("navigation").bounding_box()
        assert box["y"] >= 0 and box["y"] + box["height"] <= nav["y"] - 16
        assert abs(520 - nav["y"] - nav["height"] - 12 - safe_area) < 1
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        expect(page.get_by_role("link", name="خانه")).to_have_attribute("aria-current", "page")
        expect(card.locator(".product-price")).to_have_css("font-size", "18px")
        buttons = page.get_by_role("navigation").get_by_role("link").all()
        sizes = [button.bounding_box() for button in buttons]
        assert len(sizes) == 5 and max(b["width"] for b in sizes) - min(b["width"] for b in sizes) < 1
        assert all(b["height"] == 56 for b in sizes)
    page.set_viewport_size({"width": 360, "height": 820})
    page.get_by_role("button", name="پنهان‌کردن موجودی").click()
    expect(page.get_by_text("۸۳٬۰۰۰ تومان")).to_have_count(0)
    page.get_by_role("button", name="نمایش موجودی").click()
    expect(page.get_by_text("۸۳٬۰۰۰ تومان")).to_be_visible()
    expect(page.get_by_role("button", name="افزایش موجودی")).to_be_disabled()
    page.get_by_role("button", name="مشاهده همه").click()
    page.get_by_role("button", name="واتساپ", exact=True).click()
    expect(page.get_by_role("button", name="واتساپ", exact=True)).to_have_attribute("aria-pressed", "true")
    assert page.locator(".number-row").count() == 6
    expect(page.locator(".number-row").first).to_contain_text("آلمان")
    page.get_by_role("combobox", name="مرتب‌سازی").select_option("high")
    expect(page.locator(".number-row").first).to_contain_text("کانادا")
    search = page.get_by_role("textbox", name="جستجوی کشور، کد یا سرویس")
    for term in ("+۴۹", "آلمان"):
        search.fill(term)
        assert page.locator(".number-row").count() == 6
        expect(page.locator(".number-row").first).to_contain_text("آلمان")
    search.fill("WhatsApp")
    assert page.locator(".number-row").count() == 6
    search.fill("ناموجود آزمایش")
    expect(page.get_by_text("کشوری مطابق فیلتر پیدا نشد.")).to_be_visible()
    search.fill("")
    favorite = page.get_by_role("button", name="علاقه‌مندی آلمان واتساپ", exact=True)
    favorite.click()
    expect(favorite).to_have_attribute("aria-pressed", "true")
    page.get_by_role("button", name="فقط علاقه‌مندی‌ها").click()
    expect(page.locator(".number-row")).to_have_count(1)
    page.get_by_role("button", name="تغییر تم").click()
    page.reload()
    expect(page.locator("html")).to_have_class("dark")
    page.get_by_role("button", name="فقط علاقه‌مندی‌ها").click()
    expect(favorite).to_have_attribute("aria-pressed", "true")
    page.locator(".number-row .number-country").click()
    expect(page.get_by_role("dialog")).to_contain_text("خرید و کسر موجودی غیرفعال است")
    page.keyboard.press("Escape")
    expect(page.get_by_role("dialog")).to_have_count(0)

    captures = environ.get("MDLN_TEST_SCREENSHOTS")
    if captures:
        screenshots = Path(captures)
        screenshots.mkdir(parents=True, exist_ok=True)
    for theme in ("dark", "light"):
        expect(page.locator("html")).to_have_class("dark" if theme == "dark" else "")
        for path, last in [("", ".product-card"), ("store", ".number-row, .product-card"),
                           ("wallet", "#wallet-transactions .row"), ("account", ".panel"),
                           ("orders", ".production-order")]:
            page.set_viewport_size({"width": 360, "height": 820})
            page.get_by_role("link", name=dict(zip(("", "store", "wallet", "account", "orders"),
                ("خانه", "فروشگاه", "کیف پول", "حساب من", "سفارش‌ها")))[path], exact=True).click()
            if captures:
                page.evaluate("document.fonts.ready")
                page.wait_for_timeout(340)
                page.screenshot(path=screenshots / f"{theme}-{path or 'home'}.png")
            page.set_viewport_size({"width": 320, "height": 520})
            page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
            entry = page.locator(last).last
            bottom = entry.bounding_box()
            bar = page.get_by_role("navigation").bounding_box()
            assert bottom["y"] >= 0 and bottom["y"] + bottom["height"] <= bar["y"] - 16
            assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
            if path == "orders":
                entry.click()
                expect(page.get_by_role("dialog")).to_contain_text("۱۷٬۰۰۰ تومان")
                if captures:
                    page.set_viewport_size({"width": 360, "height": 820})
                    page.screenshot(path=screenshots / f"{theme}-order-detail.png")
                page.get_by_role("button", name="بستن").click()
        if theme == "dark":
            page.get_by_role("button", name="تغییر تم").click()

    account_options.update(transactions=False, orders=False)
    page.goto(origin + BASE + "wallet")
    expect(page.get_by_text("تراکنش‌ها در دسترس نیستند.")).to_be_visible()
    page.get_by_role("link", name="سفارش‌ها").click()
    expect(page.get_by_text("سفارشی ثبت نشده است.")).to_be_visible()
    for icon in ("Telegram.svg", "Whatsapp.svg", "Gmail.svg", "Instagram.svg", "Openai.svg", "ring.webp"):
        assert page.request.get(origin + BASE + icon).status == 200
    assert page.request.get(origin + BASE + "assets/missing.js").status == 404
    page.unroute(ENDPOINT, api)
    page.route(ENDPOINT, lambda route: route.fulfill(status=401, headers={"Access-Control-Allow-Origin": origin}))
    page.goto(origin + BASE + "account")
    expect(page.get_by_role("alert")).to_contain_text("نشست معتبر نیست")
    expect(page.locator(".production-wallet, .production-order")).to_have_count(0)
    print("Production routes, assets, navigation, POST auth, toman and failure state passed")
