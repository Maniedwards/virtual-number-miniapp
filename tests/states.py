"""Check initial loading, stale offers and recovery with only browser fixtures."""
from playwright.sync_api import sync_playwright
with sync_playwright() as playwright:
    b=playwright.chromium.launch(executable_path="/usr/bin/chromium")
    for motion in ["reduce","no-preference"]:
        page=b.new_page(reduced_motion=motion)
        page.set_default_timeout(5000)
        def entry(route):
            assert page.locator(".loading").count()==1
            route.continue_()
        page.route("**/assets/index-*.js",entry)
        page.goto("http://localhost:3000/#tgWebAppData=sandbox")
        page.wait_for_selector(".country")
        page.click(".country")
        page.evaluate("""localStorage.setItem('mdln:stage:toman:pricing',JSON.stringify({rate:"0"}))""")
        page.click(".sheet .primary")
        page.get_by_text("قیمت یا زمان اعتبار تغییر کرد.",exact=False).or_(page.get_by_text("خطا در دریافت فهرست",exact=False)).first.wait_for()
        assert not page.evaluate("localStorage.getItem('mdln:stage:toman:orders')")
        page.reload()
        page.get_by_text("تلاش مجدد").wait_for()
        page.evaluate("localStorage.removeItem('mdln:stage:toman:pricing')")
        page.get_by_text("تلاش مجدد").click()
        page.wait_for_selector(".country")
        page.close()
        print("loading and recovery",motion)
