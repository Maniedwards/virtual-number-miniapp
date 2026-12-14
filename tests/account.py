import sys
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium')
    t = browser.new_page(viewport={'width':360,'height':820})
    urls = []
    t.on('request',lambda r: urls.append(r.url))
    t.goto('http://localhost:'+sys.argv[1]+'/account')
    expect(t.locator('.hero')).to_contain_text('۸۳٬۰۰۰ تومان',timeout=5000)
    assert t.inner_text('body').count('D-12') == 2
    assert t.inner_text('body').count('۱۷٬۰۰۰') == 2
    assert 'پایان دوره' in t.inner_text('body')
    t.click('button')
    expect(t.locator('html')).to_have_class('dark')
    assert not any('/sandbox/' in url for url in urls)
    t.route('**/fixture/account', lambda r:r.abort())
    t.reload()
    expect(t.locator('[role=alert]')).to_be_visible()
    assert not t.locator('.hero').count()
    print('account UI passed')
