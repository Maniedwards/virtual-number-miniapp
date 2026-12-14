"""Run against npm run staging, passing only the private file path."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import sys
from urllib.parse import urlsplit
origin='http://localhost:3000'
out=Path('docs/screens/phase9')
out.mkdir(exist_ok=True)
def run(browser,mode):
 context=browser.new_context(reduced_motion=mode,viewport={'width':390,'height':960})
 t=context.new_page()
 t.set_default_timeout(4800)
 errors=[]
 urls=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 context.on('request',lambda r:urls.append(r.url))
 t.add_init_script("""window.stats={cls:0};
 new PerformanceObserver(l=>stats.lcp=l.getEntries().at(-1).startTime).observe({type:'largest-contentful-paint',buffered:true})
 new PerformanceObserver(l=>l.getEntries().forEach(e=>{if(!e.hadRecentInput)stats.cls+=e.value})).observe({type:'layout-shift',buffered:true})
 """)
 def click(label):t.get_by_text(label,exact=True).first.click()
 def button(label):t.get_by_role('button',name=label,exact=True).first.click()
 def snap(name):
  if mode=='reduce':
   t.wait_for_timeout(330)
   t.screenshot(path=str(out/('regression-'+name+'.png')))
 def close():t.keyboard.press('Escape')
 def check():
  assert not errors,errors
  assert t.evaluate('document.documentElement.scrollWidth<=innerWidth && document.dir==="rtl"'),(w,mode,t.url)
 def home():
  t.goto(origin)
  t.wait_for_selector('.country')
  t.evaluate('document.fonts.ready')
 w=390
 home()
 t.wait_for_timeout(550)
 print(mode,t.evaluate('({...stats,resources:performance.getEntriesByType("resource").reduce((v,r)=>v+r.encodedBodySize,0),heap:performance.memory.usedJSHeapSize})'))
 assert not any('/assets/Admin-' in u for u in urls)
 assert t.evaluate('getComputedStyle(document.querySelector(".page")).animationName')==('none' if mode=='reduce' else 'arrive')
 t.evaluate('localStorage.setItem("orders","untouched")')
 for w in [390,320,360,375,412,430,768,1024,1440]:
  t.set_viewport_size({'width':w,'height':960})
  for theme in ['light','dark']:
   if t.evaluate('document.documentElement.classList.contains("dark")')!=(theme=='dark'):button('تغییر تم')
   check()
   if w==390:snap(theme+'-home')
   click('فروشگاه')
   check()
   if w==390:snap(theme+'-store')
   click('کیف پول')
   check()
   if w==390 and theme=='light':snap('wallet')
   click('حساب من')
   check()
   click('سفارش‌ها')
   check()
   click('خانه')
 print('customer widths passed')
 w=390
 t.set_viewport_size({'width':w,'height':920})
 t.evaluate('''()=>{window.deltas=[];let prev;function sample(t){if(prev)deltas.push(t-prev);prev=t;if(deltas.length<50)requestAnimationFrame(sample)}requestAnimationFrame(sample)}''')
 button('نمایش یا پنهان کردن')
 assert '••' in t.inner_text('.hero')
 button('نمایش یا پنهان کردن')
 click('افزایش موجودی')
 t.click('.sheet .primary')
 t.wait_for_selector('[aria-label="اعتبار آزمایشی اضافه شد"]')
 close()
 assert '۲۵۰٬۰۰۰' in t.inner_text('.hero')
 click('تراکنش‌ها')
 assert 'شارژ آزمایشی' in t.inner_text('main')
 t.fill('input[type=number]','200000')
 assert 'شارژ آزمایشی' not in t.inner_text('main')
 click('فروشگاه')
 for i in range(6):
  t.locator('.grid button').nth(i).click()
  assert t.locator('.country').count()==6
 for i in range(4):t.select_option('select',str(i))
 t.fill('input','آلمان')
 assert t.locator('.country').count()==6
 t.fill('input','xyz')
 assert t.locator('.country').count()==0
 t.locator('.grid button').first.click()
 t.select_option('select','1')
 button('علاقه‌مندی')
 button('فقط علاقه‌مندی‌ها')
 assert t.locator('.country').count()==1
 t.click('.country')
 click('تأیید خرید آزمایشی')
 t.wait_for_selector('[aria-label="جزئیات سفارش"]')
 snap('order')
 close()
 click('سفارش‌ها')
 for i in [1,2,3,4,0]:t.locator('.tabs button').nth(i).click()
 t.click('.row')
 t.click('.sheet > button')
 t.fill('[aria-label=پیام]','آزمون محلی')
 click('ثبت پیام')
 close()
 click('حساب من')
 for label in ['حریم خصوصی','شرایط استفاده','پرسش‌های متداول']:
  click(label);close()
 t.locator('.tabs button').first.click()
 click('علاقه‌مندی‌ها')
 assert t.locator('.country').count()==1
 home_balance=t.evaluate('JSON.parse(localStorage.getItem("mdln:stage:toman:orders"))[0].amount')
 assert t.evaluate('localStorage.orders')=='untouched'
 print('RAF samples,median,p95',t.evaluate('()=>{let a=deltas.sort((a,b)=>a-b);return [a.length,a[25],a[47]]}'))
 t.goto(origin+'/admin')
 assert t.locator('aside').count()==0
 t.fill('input',Path(sys.argv[1]).read_text())
 t.click('button')
 t.wait_for_selector('aside')
 for w in [1440,320,360,375,390,412,430,768,1024]:
  t.set_viewport_size({'width':w,'height':960})
  t.reload()
  t.wait_for_selector('aside')
  for theme in ['light','dark']:
   if t.evaluate('document.documentElement.classList.contains("dark")')!=(theme=='dark'):button('تغییر تم')
   button('داشبورد')
   check()
   if w==1440:snap(theme+'-admin')
   button('قیمت‌گذاری و سود')
   check()
   if w==1440:snap(theme+'-pricing')
 print('admin widths passed')
 button('منو');button('منو')
 for label in t.locator('aside [title]').evaluate_all('nodes=>nodes.map(n=>n.title)'):
  button(label)
  assert t.inner_text('header h1')==label
  check()
  if label=='پشتیبانی':assert 'آزمون محلی' in t.inner_text('.workspace')
 button('قیمت‌گذاری و سود')
 buy=t.get_by_label('خرید دلار (USD)')
 buy.fill('-5')
 assert t.locator('form .primary').is_disabled()
 buy.fill('0.8')
 assert '۱۵۰٬۰۰۰' in t.inner_text('.hero')
 click('ذخیره')
 t.locator('form select').nth(1).select_option('0')
 t.get_by_label('فروش ثابت (تومان)').fill('75000')
 assert 'زیر قیمت' in t.inner_text('.hero')
 click('ذخیره')
 click('حذف قانون')
 button('مدیریت نرخ ارز')
 rate=t.get_by_label('تومان به‌ازای هر دلار')
 rate.fill('0')
 click('ذخیره نرخ')
 assert 'خطا' in t.inner_text('output')
 rate.fill('160000')
 with t.expect_response('**/sandbox/config') as updated:
  click('ذخیره نرخ')
 assert updated.value.ok
 with t.expect_response("**/sandbox/config") as paused:
  click("توقف فوری فروش")
 assert paused.value.ok
 customer=context.new_page()
 customer.goto(origin)
 customer.wait_for_selector('.country')
 assert 'ناموجود' in customer.inner_text('.country')
 click('ادامه فروش')
 expect(customer.locator(".country").first).not_to_contain_text("ناموجود")
 assert '۱۶۰٬۰۰۰' in customer.inner_text('.country')
 button('اطلاعیه‌ها')
 t.locator('.workspace input').first.fill('اطلاعیه محلی')
 click('ذخیره')
 customer.get_by_text('اطلاعیه محلی').wait_for()
 assert customer.evaluate('JSON.parse(localStorage.getItem("mdln:stage:toman:orders"))[0].amount')==home_balance
 assert all(urlsplit(u).netloc=='localhost:3000' for u in urls),set(urls)
 assert not errors,errors
 print('passed',mode)
 context.close()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium')
 for mode in ['reduce','no-preference']:run(b,mode)
