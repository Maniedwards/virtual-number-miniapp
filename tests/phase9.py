"""Run python3 tests/phase9.py /path/to/private-code while npm run staging is active."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright, expect
base = "http://localhost:3000"
screens=Path("docs/screens/phase9")
screens.mkdir(exist_ok=True)
def run(browser,theme):
    ctx=browser.new_context(viewport={"width":390,"height":930},reduced_motion="no-preference")
    errors=[]
    def page():
        t=ctx.new_page()
        t.set_default_timeout(6000)
        t.on("pageerror",lambda e: errors.append(str(e)))
        return t
    def press(t,label):
        t.get_by_role("button",name=label,exact=True).first.click()
    def shot(t,name):
        t.wait_for_timeout(360)
        assert t.evaluate('document.documentElement.scrollWidth<=innerWidth'),name
        assert not errors,errors
        t.screenshot(path=str(screens/(theme+'-'+name+'.png')))
    def close():
        customer.keyboard.press('Escape')
    customer=page()
    customer.goto(base)
    customer.wait_for_selector(".tile")
    if theme=="dark":press(customer,"تغییر تم")
    customer.reload()
    customer.wait_for_selector(".tile")
    assert customer.evaluate("document.documentElement.classList.contains('dark')")==(theme=="dark")
    shot(customer,"home")
    for w in [320,360,375,390,412,430,768,1024,1440]:
        customer.set_viewport_size({"width":w,"height":940})
        customer.locator('.quick button').nth(1).click()
        customer.locator('.country').first.click()
        customer.wait_for_selector(".sheet [aria-pressed]")
        assert customer.evaluate('document.documentElement.scrollWidth<=innerWidth && document.querySelector(".sheet").scrollWidth<=document.querySelector(".sheet").clientWidth+1'),w
        close()
        press(customer,"خانه")
    customer.set_viewport_size({"width":390,"height":920})
    customer.locator(".quick button").nth(1).click()
    shot(customer,"store")
    press(customer,"خانه")
    press(customer,"افزایش موجودی")
    customer.click(".sheet .primary")
    customer.wait_for_selector('[aria-label="اعتبار آزمایشی اضافه شد"]')
    close()
    customer.locator(".tile").first.click()
    customer.locator(".sheet [aria-pressed]").last.click()
    assert "۹۰ روز" in customer.inner_text(".sheet .active")
    customer.locator(".sheet [aria-pressed]").first.click()
    shot(customer,"product")
    customer.click(".sheet .primary")
    customer.fill(".sheet input","invalid")
    assert not customer.locator(".sheet .primary").count()
    customer.fill(".sheet input","mdln10")
    assert "۲٬۰۲۵٬۰۰۰" in customer.inner_text(".sheet")
    shot(customer,"checkout")
    customer.click(".sheet .primary")
    customer.wait_for_selector('[aria-label="جزئیات سفارش"]')
    close()
    assert '۴۷۵٬۰۰۰' in customer.inner_text('.hero')
    press(customer,"اشتراک‌های من")
    customer.select_option(".sheet select","30")
    shot(customer,"subscriptions")
    press(customer,"تمدید")
    assert "موجودی کافی نیست" in customer.inner_text(".sheet")
    close()
    press(customer,"همکاری در فروش")
    customer.wait_for_selector(".sheet strong")
    shot(customer,"partners")
    close()
    press(customer,"پشتیبانی")
    customer.get_by_label("موضوع",exact=True).fill("زمان تحویل")
    customer.get_by_label("پیام",exact=True).fill("وضعیت اشتراک من چیست؟")
    shot(customer,"support")
    press(customer,"ثبت پیام")
    customer.get_by_text("همه تیکت‌ها").wait_for()
    admin=page()
    admin.set_viewport_size({"width":1280,"height":930})
    admin.goto(base+"/admin")
    admin.fill("input",Path(sys.argv[1]).read_text())
    admin.click("button")
    press(admin,"پشتیبانی")
    admin.locator('.workspace button.row').first.click()
    admin.get_by_label("پاسخ",exact=True).fill("اشتراک نمونه ثبت شد.")
    press(admin,"ارسال پاسخ")
    admin.get_by_label("یادداشت داخلی").fill("پیگیری داخلی")
    press(admin,"ثبت یادداشت")
    admin.get_by_text("یادداشت ذخیره شد").wait_for()
    shot(admin,"inbox")
    expect(customer.locator(".sheet")).to_contain_text("اشتراک نمونه ثبت شد.")
    assert "پیگیری داخلی" not in customer.inner_text(".sheet")
    shot(customer,"thread")
    press(customer,"بستن تیکت")
    press(customer,"بازگشایی")
    close()
    press(customer,"اعلان‌ها")
    press(customer,"خواندن همه")
    shot(customer,"notifications")
    close()
    for label,name in [("اشتراک‌ها","admin-subscriptions"),("همکاری در فروش","admin-partners"),("موجودی محصولات","inventory"),("تخفیف‌ها","discounts"),("دسته‌بندی‌ها","categories")]:
        press(admin,label)
        shot(admin,name)
    admin.get_by_label("نام دسته").fill("آموزش")
    with admin.expect_response("**/sandbox/config") as response:
        press(admin,"افزودن دسته")
    assert response.value.ok
    press(admin,"مدیریت محصولات")
    press(admin,"محصول جدید")
    admin.get_by_label("عنوان محصول").fill("آموزش طراحی")
    admin.get_by_label("توضیحات",exact=True).fill("دوره نمونه طراحی")
    admin.get_by_label("دسته محصول").select_option(label="آموزش")
    admin.get_by_label("فعال در فروشگاه").check()
    admin.get_by_label("ظرفیت کل").fill("6")
    press(admin,"افزودن طرح")
    admin.get_by_label("نام طرح").last.fill("تکمیلی")
    admin.get_by_label("روز (صفر برای دائمی)").last.fill("60")
    admin.locator(".workspace form").last.scroll_into_view_if_needed()
    shot(admin,"editor")
    with admin.expect_response("**/sandbox/config") as response:
        press(admin,"ذخیره محصول")
    assert response.value.ok
    press(customer,"فروشگاه")
    press(customer,"آموزش")
    customer.get_by_text("آموزش طراحی",exact=False).first.click()
    expect(customer.locator(".sheet [aria-pressed]")).to_have_count(2)
    close()
    press(admin,"تخفیف‌ها")
    admin.get_by_label("کد",exact=True).fill("SAVE")
    admin.get_by_label("مقدار",exact=True).fill("15")
    with admin.expect_response("**/sandbox/config") as r:
        press(admin,"ذخیره کد")
    assert r.value.ok
    press(admin,"قیمت‌گذاری و سود")
    admin.locator('form select').nth(1).select_option(label="دسته‌بندی")
    shot(admin,"category-price")
    for width in [320,375,430,768,1024]:
        admin.set_viewport_size({"width":width,"height":960})
        admin.reload()
        for label in ["اشتراک‌ها","موجودی محصولات","تخفیف‌ها","دسته‌بندی‌ها","همکاری در فروش","مدیریت محصولات","پشتیبانی"]:
            press(admin,label)
            assert admin.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,label)
    assert not errors,errors
    print("PASS",theme)
    ctx.close()

with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/chromium")
    for theme in ['light','dark']:
        run(b,theme)
    for failure in ["network","storage"]:
        page=b.new_page()
        if failure=="network":
            page.route("**/sandbox/state",lambda r:r.abort())
        else:
            page.add_init_script("Storage.prototype.getItem=()=>{throw new Error('unavailable')}")
        page.goto(base)
        page.get_by_text("تلاش مجدد").wait_for(timeout=6000)
        print('PASS',failure)
