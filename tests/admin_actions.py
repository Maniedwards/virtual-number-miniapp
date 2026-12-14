"""Local preview UI exercise. The sole argument is the private code file path."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys

with sync_playwright() as playwright:
    b = playwright.chromium.launch(executable_path="/usr/bin/chromium")
    for motion in ["reduce", "no-preference"]:
        page = b.new_page(reduced_motion=motion)
        page.set_default_timeout(6000)
        page.goto("http://localhost:3000/admin")
        page.fill("input", Path(sys.argv[1]).read_text())
        page.click("button")
        def press(text):
            page.get_by_role("button",name=text,exact=True).first.click()
        press("مدیریت محصولات")
        press("بعدی")
        press("قبلی")
        page.locator(".workspace input").first.fill("آلمان")
        assert page.locator("tbody tr").count()==6
        page.locator("tbody tr").first.locator("input").first.check()
        page.on("dialog",lambda d:d.accept("30") if d.type=="prompt" else d.accept())
        page.get_by_text("سود گروهی",exact=False).first.click()
        assert "ویرایش گروهی" in page.inner_text("output")
        page.locator("tbody tr").first.locator("input").last.uncheck()
        press("ویرایش")
        assert page.get_by_label("درصد سود").input_value()=="30"
        for k in [2,3,4,5]:
            page.locator("form select").nth(1).select_option(str(k))
            page.get_by_label("درصد سود").fill("27")
            press("ذخیره")
            assert "ذخیره شد" in page.inner_text("output")
        press("گزارش‌ها")
        with page.expect_download() as download:
            page.click("a[download]")
        assert download.value.path().read_text().startswith("id,product,amount_toman")
        press("تنظیمات")
        press("تنظیم نرخ و فروش")
        assert page.inner_text("header h1")=="مدیریت نرخ ارز"
        print("admin actions",motion)
        page.close()
