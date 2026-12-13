from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium')
 t=b.new_page(reduced_motion='reduce')
 t.set_default_timeout(3500)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 def visit(path=''):
  t.goto('http://localhost:5173/'+path)
  t.wait_for_selector('header')
  t.evaluate('document.fonts.ready')
 def snap(name):
  t.wait_for_timeout(360)
  t.screenshot(path=str(Path('docs/screens')/(name+'.png')))
 def click(txt): t.get_by_text(txt,exact=True).first.click()
 def check():
  assert t.evaluate('document.documentElement.scrollWidth <= innerWidth'),(w,d,t.url)
  assert not errors,errors
 for w in [390,320,360,375,412,430,768,1024,1440]:
  t.set_viewport_size({'width':w,'height':960})
  for d in ['light','dark']:
   visit()
   if t.evaluate('document.documentElement.classList.contains("dark")')!=(d=='dark'): t.click('[aria-label="تغییر تم"]')
   t.wait_for_selector('html.dark' if d=='dark' else 'html:not(.dark)')
   assert t.evaluate('document.dir')=='rtl'
   check()
   if w==390:snap(d+'-home')
   click('فروشگاه')
   check()
   if w==390:snap(d+'-store')
   t.fill('input','آلمان')
   assert t.locator('.country').count()==6
   t.fill('input','xyz')
   assert t.locator('.country').count()==0
   click('کیف پول')
   check()
   if w==390 and d=='light':snap('wallet')
   click('حساب من')
   check()
   click('سفارش‌ها')
   check()
   visit('admin')
   check()
   if w==1440:snap(d+'-admin')
   click('مدیریت قیمت‌ها')
   check()
   if w==1440:snap(d+'-pricing')
  print(w,'passed',flush=True)
 t.set_viewport_size({'width':390,'height':900})
 visit()
 t.click('.country')
 click('تأیید خرید آزمایشی')
 t.wait_for_selector('[aria-label="جزئیات سفارش"]')
 snap('order')
 t.keyboard.press('Escape')
 t.reload()
 t.wait_for_selector('.hero')
 assert '۸۱٬۰۰۰' in t.inner_text('.hero')
 visit('admin')
 click('مدیریت قیمت‌ها')
 t.get_by_label('خرید دلار (USD)').fill('0.8')
 assert '۱۵۰٬۰۰۰' in t.inner_text('.hero')
 click('ذخیره')
 visit()
 assert '۱۵۰٬۰۰۰' in t.inner_text('.country')
 assert '۸۱٬۰۰۰' in t.inner_text('.hero')
 check()
