[فاز ۹ · گزارش فارسی](docs/phase9.md) · [پیش‌نمایش](docs/deployment.md) · [تصاویر](docs/screens/phase9/) · [سازگاری با MidLine](docs/midline-compatibility.md)

[پیش‌نمایش محافظت‌شده فاز ۸ و گزارش آزمون‌ها](docs/phase8.md) · `npm run staging`

# virtual-number-miniapp
My bot programing for virtual number shoping

## MDLN · نسخه توسعه

با Node 24 و npm در ریشه مخزن اجرا کنید.

```sh
npm ci
npm run dev
```

مسیر خانه `/` و پنل توسعه `/admin` است. ماشین‌حساب قبلی در `/pricing.html` حفظ شده است. سرور توسعه را فقط روی دستگاه خود اجرا کنید. داده‌ها در همان مرورگر ذخیره می‌شوند. برای دیدن تغییرات پنل در برگه دیگر، صفحه را بازخوانی کنید.

```sh
npm run lint
npm test
npm run test:db
npm run build
# With Vite running, Python Playwright and /usr/bin/chromium
python3 tests/browser.py
```

[گزارش و تصاویر](docs/progress.md) · [معماری](docs/architecture.md) · [قیمت](docs/pricing-engine.md) · [انتشار](docs/deployment.md)
