#!/usr/bin/env python3
"""Builds the «از نو» brand book (brand/book.html) and exports PNG logo files.
Run with the local server on 4200:  python3 -B chenar/brand/build_book.py"""
import math, subprocess, sys, tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
LOGO = HERE / "logo"
PNG = HERE / "png"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
FA = str.maketrans("0123456789.", "۰۱۲۳۴۵۶۷۸۹٫")
fa = lambda n: str(n).translate(FA)

INK, ACC, ACCD, ACC7, SOFT, TINT, PAPER, WHITE = "#14161A", "#4F46E5", "#4338CA", "#3730A3", "#C7D2FE", "#EBEDFF", "#F7F8FA", "#FFFFFF"


def mark(bowl=INK, dot=ACC, extra=""):
    return (f'<svg viewBox="0 0 48 48" {extra}><path d="M9 20v4a15 15 0 0 0 30 0v-4" fill="none" stroke="{bowl}" stroke-width="8" stroke-linecap="round"/>'
            f'<circle cx="24" cy="12" r="6.5" fill="{dot}"/></svg>')


def img(name, style=""):
    return f'<img src="logo/{name}.svg" alt="از نو" style="{style}">'


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def cmyk(h):
    r, g, b = (v / 255 for v in rgb(h))
    k = 1 - max(r, g, b)
    if k >= 1:
        return (0, 0, 0, 100)
    return tuple(round(x * 100) for x in ((1 - r - k) / (1 - k), (1 - g - k) / (1 - k), (1 - b - k) / (1 - k), k))


def lum(h):
    def c(v):
        v /= 255
        return v / 12.92 if v <= .03928 else ((v + .055) / 1.055) ** 2.4
    r, g, b = (c(v) for v in rgb(h))
    return .2126 * r + .7152 * g + .0722 * b


def ratio(a, b):
    x, y = sorted((lum(a), lum(b)), reverse=True)
    return (x + .05) / (y + .05)


pages = []


def page(kicker, title, body, cls="", lead=""):
    n = len(pages) + 1
    head = f'<header><span class="kick">{kicker}</span>' + (f"<h2>{title}</h2>" if title else "") + (f'<p class="lead">{lead}</p>' if lead else "") + "</header>" if kicker else ""
    pages.append(f'<section class="pg {cls}">{head}{body}<footer><span>از نو · کتابچه‌ی هویت</span><span>{fa(f"{n:02d}")}</span></footer></section>')


def rings(cx, cy, color, radii=(60, 120, 180, 240, 300), size=9):
    out = []
    for k, r in enumerate(radii):
        n = int(2 * math.pi * r / 42)
        for i in range(n):
            a = i / n * 2 * math.pi + k * .35
            out.append(f'<circle cx="{cx + r * math.cos(a):.1f}" cy="{cy + r * math.sin(a):.1f}" r="{size * (1 - k * .12):.1f}" fill="{color}" opacity="{1 - k * .15:.2f}"/>')
    return "".join(out)


def build():
    pages.clear()
    # 1 cover
    page("", "", f'''<div class="cover">{mark(SOFT, WHITE, 'class="cmark"')}<h1>از نو</h1><p>کتابچه‌ی هویت بصری و کلامی</p><p class="sm">شبکه‌ی مشارکت حرفه‌ای پیشکسوتان تهران · نسخه‌ی ۱ · آذر ۱۴۰۵</p></div>
<svg class="bg" viewBox="0 0 1600 1000">{rings(180, 860, "#6366F1")}</svg>''', "indigo")
    # 2 contents
    toc = ["داستان و جوهره‌ی برند", "نام، شعار و پیام‌ها", "نشانه و ساختار آن", "ترکیب‌های لوگو", "حریم و کمترین اندازه", "لوگو روی زمینه‌ها", "کاربردهای نادرست",
           "رنگ", "دسترس‌پذیری رنگ", "تایپوگرافی", "آیکن و رابط", "زبان تصویری", "لحن و نوشتار", "حرکت", "اوراق اداری", "محیط و شهر", "اقلام همراه", "دیجیتال و شبکه‌های اجتماعی", "فهرست فایل‌ها"]
    page("فهرست", "آنچه در این کتابچه است", '<ol class="toc">' + "".join(f"<li><b>{fa(i + 3).zfill(2) if False else fa(f'{i + 3:02d}')}</b>{t}</li>" for i, t in enumerate(toc)) + "</ol>")
    # 3 story
    page("داستان برند", "نقطه‌ی پایان نیست؛ نقطه‌ی «ن» است.", f'''<div class="two"><div class="prose">
<p>در ایران بازنشستگی زود می‌رسد: میانگین سن آن در صندوق کشوری ۵۲ سال است و دریافت مستمری به‌طور میانگین ۲۹ سال طول می‌کشد. سال‌ها تجربه هست، اما جایی برای به کار بردنش نیست.</p>
<p>«از نو» از همین فاصله می‌آید. بازنشستگی را پایان جمله نمی‌داند؛ همان نقطه را برمی‌دارد، روی کاسه‌ی «ن» می‌گذارد و فصل تازه‌ای شروع می‌کند.</p>
<table><tr><th>مأموریت</th><td>مشارکت حرفه‌ای پیشکسوتان تهران را آسان کنیم تا تجربه‌شان دوباره به کار بیاید.</td></tr>
<tr><th>چشم‌انداز</th><td>هیچ پیشکسوتی که می‌خواهد نقشی داشته باشد، بی‌نقش نماند.</td></tr>
<tr><th>وعده</th><td>همکاری کوتاه، نزدیک، امن و بر پایه‌ی تخصص خود شما.</td></tr></table></div>
<div class="values"><div><b>احترام</b>پیشکسوت صدا می‌زنیم، نه سالمند.</div><div><b>سادگی</b>هر صفحه یک کار، هر پیام یک گام.</div><div><b>نزدیکی</b>اول محله، بعد شهر.</div><div><b>اعتماد</b>سازمان تأییدشده، مکان عمومی، بدون پول در اپ.</div><div><b>سرزندگی</b>شاد و امروزی، نه ترحم‌آمیز.</div></div></div>''')
    # 4 name
    page("نام و پیام", "از نو", f'''<div class="two"><div class="prose"><p><b>نام.</b> دو واژه‌ی روزمره که امید دارد و وعده‌ی بزرگ نمی‌دهد. در متن روان همیشه داخل گیومه می‌آید: «از نو». املای لاتین: <bdi dir="ltr">Az No</bdi>.</p>
<p><b>شعار اصلی.</b></p><p class="big">فصل تازه، با تجربه‌ی شما.</p><p><b>معرف.</b> شبکه‌ی مشارکت حرفه‌ای پیشکسوتان تهران</p><p><b>جمله‌ی کمپین.</b></p><p class="big alt">بازنشسته شدید، کنار نرفتید.</p></div>
<table class="msg"><tr><th>مخاطب</th><th>پیام</th></tr><tr><td>پیشکسوت</td><td>تخصص‌تان هنوز به کار می‌آید؛ لازم نیست استخدام شوید.</td></tr><tr><td>خانواده</td><td>کنارشان باشید، بی‌آنکه اختیارشان را بگیرید.</td></tr><tr><td>سازمان محلی</td><td>تجربه‌ای که لازم دارید، چند کوچه آن‌طرف‌تر است.</td></tr><tr><td>شهر و صندوق‌ها</td><td>سال‌های بازنشستگی سرمایه‌اند، نه هزینه.</td></tr></table></div>''')
    # 5 mark construction
    grid = "".join(f'<line x1="{i}" y1="0" x2="{i}" y2="48" /><line x1="0" y1="{i}" x2="48" y2="{i}"/>' for i in range(0, 49, 4))
    page("نشانه", "یک کاسه، یک نقطه", f'''<div class="two"><svg class="construct" viewBox="-2 -2 52 52"><g stroke="#C5CAD3" stroke-width=".12">{grid}</g>
<path d="M9 20v4a15 15 0 0 0 30 0v-4" fill="none" stroke="{INK}" stroke-width="8" stroke-linecap="round" opacity=".92"/><circle cx="24" cy="12" r="6.5" fill="{ACC}"/>
<g fill="none" stroke="{ACC}" stroke-width=".22" stroke-dasharray=".8 .6"><circle cx="24" cy="24" r="15"/><circle cx="24" cy="24" r="19"/><circle cx="24" cy="24" r="11"/><circle cx="24" cy="12" r="6.5"/><line x1="24" y1="-1" x2="24" y2="49"/></g></svg>
<div class="prose"><p>نشانه حرف «ن» است: کاسه‌ی جوهری، تجربه‌ای که شکل گرفته؛ نقطه‌ی رنگی، شروع تازه‌ای که در آن می‌نشیند.</p>
<table><tr><th>شبکه</th><td>۴۸ × ۴۸ واحد</td></tr><tr><th>کاسه</th><td>شعاع ۱۵ از مرکز (۲۴، ۲۴)، ضخامت ۸، سرهای گرد</td></tr><tr><th>دیواره‌ها</th><td>از ارتفاع ۲۰ تا ۲۴</td></tr><tr><th>نقطه</th><td>دایره به شعاع ۶٫۵ در (۲۴، ۱۲)</td></tr></table>
<p>نقطه همیشه بالای کاسه و روی محور مرکزی می‌ماند. تنها در حرکت اجازه دارد از جایش جدا شود و باید برگردد.</p></div></div>''')
    # 6 lockups
    page("ترکیب‌های لوگو", "چهار ترکیب، یک خانواده", f'''<div class="grid4"><figure><div class="tile">{img("aznow-logo-horizontal", "width:62%")}</div><figcaption><b>افقی</b> · پیش‌فرض: سربرگ، وب، تابلو</figcaption></figure>
<figure><div class="tile">{img("aznow-logo-stacked", "height:78%")}</div><figcaption><b>عمودی</b> · قاب‌های مربع و بلند</figcaption></figure>
<figure><div class="tile">{img("aznow-logo-descriptor", "width:70%")}</div><figcaption><b>با معرف</b> · نخستین معرفی به مخاطب تازه</figcaption></figure>
<figure><div class="tile">{img("aznow-logo-tagline", "width:70%")}</div><figcaption><b>با شعار</b> · کمپین</figcaption></figure></div>''')
    # 7 clear space
    page("حریم و اندازه", "به لوگو جا بدهید", f'''<div class="two"><div class="clear"><div class="zone">{img("aznow-logo-horizontal", "width:100%")}</div>
<p class="t-cap">حریم از هر سو دست‌کم برابر قطر نقطه (D). هیچ متن، تصویر یا لبه‌ای وارد آن نمی‌شود.</p></div>
<div class="prose"><table><tr><th>کاربرد</th><th>کمترین اندازه</th></tr><tr><td>لوگوی افقی، چاپ</td><td>پهنای ۲۰ میلی‌متر</td></tr><tr><td>لوگوی افقی، صفحه‌نمایش</td><td>پهنای ۸۸ پیکسل</td></tr><tr><td>لوگو با معرف</td><td>پهنای ۴۰ میلی‌متر یا ۱۸۰ پیکسل</td></tr><tr><td>نشانه‌ی تنها</td><td>۶ میلی‌متر یا ۱۶ پیکسل</td></tr></table>
<div class="sizes">{"".join(f'<div>{mark(extra=f"width={s} height={s}")}<span>{fa(s)}</span></div>' for s in (96, 64, 48, 32, 24, 16))}</div></div></div>''')
    # 8 backgrounds
    def bg(fill, name, label):
        return f'<figure><div class="tile" style="background:{fill}">{img(name, "width:56%")}</div><figcaption>{label}</figcaption></figure>'
    page("زمینه‌ها", "رنگ لوگو از زمینه پیروی می‌کند", '<div class="grid3">' + bg(WHITE, "aznow-logo-horizontal", "سفید و روشن: رنگی") + bg(TINT, "aznow-logo-horizontal", "آبی کم‌رنگ: رنگی")
         + f'<figure><div class="tile" style="background:{ACCD}"><div class="rev">{mark(SOFT, WHITE)}</div></div><figcaption>بنفش‌آبی: کاسه روشن، نقطه سفید</figcaption></figure>'
         + f'<figure><div class="tile" style="background:{INK}"><div class="rev">{mark(WHITE, "#818CF8")}</div></div><figcaption>تیره: کاسه سفید، نقطه‌ی روشن</figcaption></figure>'
         + bg(WHITE, "aznow-logo-horizontal-ink", "چاپ تک‌رنگ: جوهری") + f'<figure><div class="tile" style="background:#6B7280"><div class="rev">{mark(WHITE, WHITE)}</div></div><figcaption>روی عکس: سفید، با زمینه‌ی تیره‌شده</figcaption></figure></div>')
    # 9 donts
    def dont(inner, label):
        return f'<figure><div class="tile no">{inner}</div><figcaption>{label}</figcaption></figure>'
    L = lambda st: img("aznow-logo-horizontal", "width:54%;" + st)
    page("کاربرد نادرست", "این کارها را نکنید", '<div class="grid3">'
         + dont(L("transform:scaleX(1.45)"), "کشیدن یا فشردن") + dont(L("transform:rotate(-14deg)"), "چرخاندن") + dont(L("filter:hue-rotate(140deg) saturate(2)"), "عوض کردن رنگ")
         + dont(f'<svg viewBox="0 0 48 48" class="m"><path d="M9 20v4a15 15 0 0 0 30 0v-4" fill="none" stroke="{INK}" stroke-width="8" stroke-linecap="round"/><circle cx="41" cy="9" r="6.5" fill="{ACC}"/></svg>', "جابه‌جا کردن نقطه")
         + dont(L("filter:drop-shadow(8px 10px 4px rgba(0,0,0,.45))"), "سایه و جلوه")
         + dont(f'<svg viewBox="0 0 48 48" class="m"><path d="M9 20v4a15 15 0 0 0 30 0v-4" fill="none" stroke="{INK}" stroke-width="2"/><circle cx="24" cy="12" r="6.5" fill="none" stroke="{ACC}" stroke-width="1.5"/></svg>', "خط دور به‌جای سطح") + "</div>")
    # 10 colour
    cols = [("بنفش‌آبی از نو", ACCD, "کنش اصلی و سطوح برند", 5), ("بنفش‌آبی روشن", ACC, "نقطه‌ی نشانه و تأکید", 2), ("جوهر", INK, "متن و کاسه", 3), ("کاغذ", PAPER, "زمینه", 6),
            ("مه", TINT, "انتخاب‌شده و کارت ویژه", 2), ("سبز داوطلبی", "#1F6B3A", "داوطلبانه و موفقیت", 1), ("کهربا", "#8A5300", "احتیاط", 1), ("قرمز", "#B42318", "خطا و انصراف", 1)]
    def sw(n, h, use, _):
        fg = WHITE if ratio(h, WHITE) > ratio(h, INK) else INK
        return f'<div class="sw" style="background:{h};color:{fg}"><b>{n}</b><span>{use}</span><code>{h}<br>RGB {" ".join(map(str, rgb(h)))}<br>CMYK {" ".join(map(str, cmyk(h)))}</code></div>'
    page("رنگ", "پالت", '<div class="swatches">' + "".join(sw(*c) for c in cols) + '</div><div class="prop">' + "".join(f'<i style="background:{h};flex:{w}"></i>' for _, h, _, w in cols) + '</div><p class="t-cap">نوار بالا سهم هر رنگ را در یک صفحه نشان می‌دهد. کاغذ و سفید غالب‌اند. مقادیر CMYK تبدیل محاسباتی‌اند و پیش از چاپ باید با نمونه‌ی چاپی تنظیم شوند.</p>')
    # 11 contrast
    pairs = [("متن اصلی", INK, PAPER), ("متن ثانویه", "#5A606C", PAPER), ("سفید روی کنش", WHITE, ACCD), ("لینک روی کاغذ", ACCD, PAPER), ("انتخاب‌شده", ACC7, TINT), ("برچسب داوطلبانه", "#1F6B3A", "#DCEFE2"), ("خطا روی سفید", "#B42318", WHITE), ("احتیاط", "#8A5300", "#FCEFD6")]
    page("دسترس‌پذیری", "هر متن دست‌کم ۴٫۵ به ۱", '<div class="grid4 pairs">' + "".join(f'<div class="pair" style="background:{b};color:{f}"><b>آ ۱۲۳</b><span>{n}</span><em>{fa(f"{ratio(f, b):.2f}")} : ۱</em></div>' for n, f, b in pairs) + '</div><p class="t-cap">رنگ هیچ‌وقت تنها نشانه نیست: کنار آن متن یا آیکن می‌آید. حالت «کنتراست بالا» در اپ همه‌ی مرزها و انتخاب‌ها را پررنگ‌تر می‌کند.</p>')
    # 12 type
    page("تایپوگرافی", "وزیرمتن", f'''<div class="two"><div><div class="spec" style="font-weight:900">آ ب پ ت ن و</div><div class="spec s2">۰۱۲۳۴۵۶۷۸۹</div><p class="t-cap">Vazirmatn · مجوز SIL OFL · وزن‌ها: ۴۰۰، ۵۰۰، ۷۰۰، ۹۰۰</p>
<div class="prose"><p>ارقام همیشه فارسی؛ فاصله‌ی حروف همیشه صفر؛ نیم‌فاصله در «می‌روم» و «خانه‌ها»؛ گیومه‌ی «» ؛ متن راست‌چین و هرگز تراز دوطرفه.</p></div></div>
<table class="scale"><tr><td style="font-size:53px;font-weight:900">۵۳</td><td>عدد شاخص</td></tr><tr><td style="font-size:38px;font-weight:900">فصل تازه</td><td>نمایشی · ۳۸</td></tr><tr><td style="font-size:30px;font-weight:900">صبح بخیر</td><td>تیتر · ۳۰</td></tr><tr><td style="font-size:25px;font-weight:900">فرصت‌ها</td><td>عنوان · ۲۵</td></tr><tr><td style="font-size:21px;font-weight:700">حلقه‌ی کتاب‌خوانی</td><td>عنوان کوچک · ۲۱</td></tr><tr><td style="font-size:17px">متن پایه برای خواندن راحت</td><td>متن · ۱۷</td></tr><tr><td style="font-size:15px;font-weight:500">توضیح و فراداده</td><td>زیرنویس · ۱۵</td></tr></table></div>''')
    # 13 icons + UI
    icons = [("sun", "امروز"), ("hand-heart", "فرصت‌ها"), ("users", "حلقه‌ها"), ("lightbulb", "ایده‌ها"), ("user-round", "من"), ("mic", "صدا"), ("circle-help", "کمک"), ("badge-check", "تأییدشده"), ("calendar-days", "برنامه"), ("messages-square", "مشاوره"), ("route", "راهبری"), ("presentation", "آموزش"), ("clipboard-check", "کارشناسی"), ("folder-kanban", "پروژه"), ("notebook-pen", "ثبت تجربه"), ("shield-check", "امنیت"), ("map-pin", "مکان")]
    page("آیکن و رابط", "ساده، با برچسب", f'''<div class="two"><div><div class="icons">{"".join(f'<div><i data-lucide="{i}"></i><span>{t}</span></div>' for i, t in icons)}</div><p class="t-cap">Lucide · مجوز ISC · خط ۲ پیکسل · هیچ آیکنی بدون برچسب فارسی نمی‌آید.</p></div>
<div class="uikit"><button class="b p">من هستم</button><button class="b s">ذخیره</button><div class="chips"><span class="on">با وقت من</span><span>در محدوده‌ی من</span></div><div class="card"><small>آموزش · پیشنهاد امروز</small><b>همراهی تحصیلی دانش‌آموزان</b><span>دبستان محله · ۱٫۲ کیلومتر</span></div><p class="t-cap">دکمه‌ی کپسولی ۴۸ تا ۵۲ · کارت با گردی ۲۰ · هر صفحه یک کنش اصلی</p></div></div>''')
    # 14 graphic language
    ladder = "".join(f'<rect x="{480 - i * 108}" y="{250 - (i + 1) * 44}" width="100" height="{(i + 1) * 44}" rx="14" fill="{c}"/><text x="{530 - i * 108}" y="278">{t}</text>' for i, (t, c) in enumerate((("پیوند", "#E4E7EC"), ("همیاری", SOFT), ("راهبری", "#818CF8"), ("پروژه", ACC), ("آفرینش", ACC7))))
    page("زبان تصویری", "نقطه، حلقه، نردبان", f'''<div class="grid3 graphic"><figure><svg viewBox="0 0 600 600" style="background:{ACCD}">{rings(300, 300, WHITE, (70, 140, 210, 280), 13)}</svg><figcaption><b>حلقه</b> · نقطه‌هایی که کنار هم محله می‌شوند</figcaption></figure>
<figure><svg viewBox="0 0 600 600" style="background:{TINT}"><path d="M110 270v50a190 190 0 0 0 380 0v-50" fill="none" stroke="{ACCD}" stroke-width="96" stroke-linecap="round"/><circle cx="300" cy="120" r="76" fill="{ACC}"/></svg><figcaption><b>برش بزرگ</b> · نشانه به‌عنوان سطح اصلی قاب</figcaption></figure>
<figure><svg viewBox="0 0 600 600" style="background:{WHITE}"><g transform="translate(0 150)" font-family="Vazirmatn" font-size="22" font-weight="700" text-anchor="middle" fill="{INK}">{ladder}</g></svg><figcaption><b>نردبان مشارکت حرفه‌ای</b> · از پیوند تا آفرینش</figcaption></figure></div>
<p class="t-cap"><b>عکاسی:</b> آدم واقعی در حال انجام کار (آموختن، کاشتن، تعمیر، خواندن)، نور روز، هم‌سطح چشم و با رضایت‌نامه. نه دست‌های چروکیده‌ی تنها، نه نگاه خیره به پنجره، نه عکس آرشیوی خارجی.</p>''')
    # 15 voice
    page("لحن", "مثل همکاری محترم حرف می‌زنیم", '''<p class="lead">روشن، گرم، کوتاه و محترمانه. دوم‌شخص جمع. بدون اصطلاح فنی و بدون دلسوزی.</p>
<table class="voice"><tr><th>نگوییم</th><th>بگوییم</th><th>چرا</th></tr><tr><td>سالمند عزیز</td><td>مهندس کاظمی</td><td>هویت حرفه‌ای می‌ماند</td></tr><tr><td>تنهایی‌تان را پر کنید</td><td>تجربه‌تان این هفته به کار می‌آید</td><td>توانایی، نه کمبود</td></tr><tr><td>خطا! عملیات ناموفق</td><td>انجام نشد. اینترنت را بررسی کنید و دوباره بزنید.</td><td>گام بعدی روشن است</td></tr><tr><td>ثبت درخواست مشارکت</td><td>من هستم</td><td>زبان خود آدم</td></tr><tr><td>از دست ندهید! فقط امروز</td><td>تا پنج‌شنبه فرصت دارید خبر دهید</td><td>بدون فشار</td></tr></table>''')
    # 16 motion
    steps = [("۱", "مکث", f'<circle cx="150" cy="150" r="30" fill="{INK}"/>'), ("۲", "جهش", f'<circle cx="150" cy="72" r="30" fill="{ACC}"/><path d="M150 200v-70" stroke="{ACC}" stroke-width="4" stroke-dasharray="3 12" stroke-linecap="round"/>'),
             ("۳", "کاسه رسم می‌شود", f'<g transform="translate(30 30) scale(5)"><path d="M9 20v4a15 15 0 0 0 30 0v-4" fill="none" stroke="{INK}" stroke-width="8" stroke-linecap="round" stroke-dasharray="36 100"/><circle cx="24" cy="8" r="6.5" fill="{ACC}"/></g>'),
             ("۴", "می‌نشیند", f'<g transform="translate(30 30) scale(5)"><path d="M9 20v4a15 15 0 0 0 30 0v-4" fill="none" stroke="{INK}" stroke-width="8" stroke-linecap="round"/><circle cx="24" cy="12" r="6.5" fill="{ACC}"/></g>')]
    page("حرکت", "نقطه راه می‌برد", '<div class="grid4">' + "".join(f'<figure><div class="tile"><svg viewBox="0 0 300 300" style="width:80%">{s}</svg></div><figcaption><b>{n}. {t}</b></figcaption></figure>' for n, t, s in steps) + '</div><table><tr><th>ریزحرکت</th><td>۱۲۰ تا ۲۰۰ میلی‌ثانیه</td><th>جابه‌جایی صفحه</th><td>۳۲۰ تا ۴۶۰ میلی‌ثانیه</td><th>منحنی</th><td><bdi dir="ltr">cubic-bezier(.2,0,0,1)</bdi></td></tr></table><p class="t-cap">با روشن بودن «کاهش حرکت» در دستگاه، همه‌ی حرکت‌ها خاموش می‌شوند.</p>')
    # 17 stationery
    page("اوراق اداری", "کارت، سربرگ، پاکت، کارت عضویت", f'''<div class="scene desk">
<div class="letter">{img("aznow-logo-descriptor", "width:56%")}<i style="width:40%;margin-top:34px"></i>{"".join(f'<i style="width:{w}%"></i>' for w in (92, 88, 95, 70, 0, 90, 84, 93, 40))}<footer>تهران · نشانی و شماره‌ی نمونه</footer></div>
<div class="bcard front">{mark(SOFT, WHITE)}<b>فصل تازه، با تجربه‌ی شما.</b></div>
<div class="bcard back">{img("aznow-logo-horizontal", "width:46%")}<b>پروین صالحی</b><span>هماهنگ‌کننده‌ی محله (نام نمونه)</span><span dir="ltr">۰۲۱ ۰۰۰۰ ۰۰۰۰</span></div>
<div class="envelope">{img("aznow-logo-horizontal", "width:34%")}<span>گیرنده:</span><i></i><i></i></div>
<div class="badge"><div class="hole"></div>{mark(WHITE, WHITE)}<b>خانم صالحی</b><span>آموزگار پیشکسوت</span><em>عضو «از نو» · منطقه‌ی ۸</em></div></div>''')
    # 18 environment
    page("محیط و شهر", "در محله دیده شویم", f'''<div class="env">
<figure><div class="billboard"><div><h3>بازنشسته شدید،<br>کنار نرفتید.</h3><p>فصل تازه، با تجربه‌ی شما.</p>{img("aznow-logo-horizontal-reversed", "width:180px")}</div><svg viewBox="0 0 400 400">{rings(200, 200, SOFT, (50, 100, 150, 200), 10)}</svg></div><figcaption>تابلوی شهری</figcaption></figure>
<figure><div class="shelter"><div class="glass"><div class="poster">{mark(INK, ACC)}<h3>۳۰ سال آموزگار بودید؟</h3><p>یک دانش‌آموز چند کوچه آن‌طرف‌تر منتظر است.</p><span>از نو</span></div></div></div><figcaption>پوستر ایستگاه</figcaption></figure>
<figure><div class="wall"><div class="plate">{mark(SOFT, WHITE)}<div><b>پایگاه «از نو»</b><span>سرای محله · شنبه تا چهارشنبه، ۹ تا ۱۳</span></div></div><div class="door"></div></div><figcaption>تابلوی سرای محله</figcaption></figure></div>''')
    # 19 merch
    page("اقلام همراه", "چیزهایی که با آدم می‌مانند", f'''<div class="merch">
<figure><svg viewBox="0 0 300 340"><path d="M95 110C95 20 205 20 205 110" fill="none" stroke="#B9AE97" stroke-width="12"/><rect x="45" y="100" width="210" height="225" rx="6" fill="#EDE6D6"/><g transform="translate(90 150) scale(2.5)"><path d="M9 20v4a15 15 0 0 0 30 0v-4" fill="none" stroke="{INK}" stroke-width="8" stroke-linecap="round"/><circle cx="24" cy="12" r="6.5" fill="{ACC}"/></g></svg><figcaption>کیف پارچه‌ای</figcaption></figure>
<figure><svg viewBox="0 0 300 340"><path d="M215 150c60 0 60 90 0 90" fill="none" stroke="{ACCD}" stroke-width="20"/><rect x="55" y="105" width="170" height="190" rx="18" fill="{ACCD}"/><g transform="translate(92 150) scale(2)"><path d="M9 20v4a15 15 0 0 0 30 0v-4" fill="none" stroke="{SOFT}" stroke-width="8" stroke-linecap="round"/><circle cx="24" cy="12" r="6.5" fill="#fff"/></g></svg><figcaption>لیوان چای</figcaption></figure>
<figure><svg viewBox="0 0 300 340"><rect x="60" y="45" width="190" height="260" rx="14" fill="{INK}"/><rect x="215" y="45" width="10" height="260" fill="{ACC}"/><circle cx="140" cy="135" r="24" fill="{ACC}"/><text x="140" y="250" text-anchor="middle" font-family="Vazirmatn" font-weight="700" font-size="20" fill="#fff">دفتر تجربه</text></svg><figcaption>دفترچه</figcaption></figure>
<figure><svg viewBox="0 0 300 340"><circle cx="150" cy="170" r="108" fill="{ACC}"/><circle cx="150" cy="170" r="96" fill="{PAPER}"/><text x="150" y="190" text-anchor="middle" font-family="Vazirmatn" font-weight="900" font-size="54" fill="{INK}">من هستم</text></svg><figcaption>سنجاق سینه</figcaption></figure>
<figure><svg viewBox="0 0 300 340"><path d="M95 55L30 100l30 55 32-18v165h116V137l32 18 30-55-65-45c-12 30-98 30-110 0z" fill="#fff" stroke="#D6D9E0" stroke-width="3"/><g transform="translate(126 130)"><path d="M9 20v4a15 15 0 0 0 30 0v-4" fill="none" stroke="{INK}" stroke-width="8" stroke-linecap="round"/><circle cx="24" cy="12" r="6.5" fill="{ACC}"/></g></svg><figcaption>تی‌شرت داوطلبان</figcaption></figure></div>''')
    # 20 digital
    page("دیجیتال", "آیکن، پست، استوری، پیامک", f'''<div class="digital">
<div class="col"><div class="appicon">{img("aznow-app-icon-rounded", "width:150px")}<span>آیکن اپ</span></div><div class="appicon">{img("aznow-app-icon-light", "width:150px;border-radius:36px;border:1px solid #E4E7EC")}<span>نسخه‌ی روشن</span></div></div>
<div class="post">{mark(SOFT, WHITE)}<h3>هر تجربه،<br>یک شروع تازه</h3><p>از نو</p></div>
<div class="story"><span>حلقه‌ی این هفته</span><h3>کتاب‌خوانی<br>سرای محله</h3><p>سه‌شنبه، ۵ عصر</p><button>من هستم</button></div>
<div class="col"><div class="sms"><b>پیامک یادآوری</b><p>خانم صالحی، فردا ساعت ۱۰ در دبستان منتظرتان هستند. اگر نمی‌توانید بیایید، عدد ۲ را بفرستید. «از نو»</p></div>
<div class="sign"><b>امضای ایمیل</b><div>{mark()}<span><strong>نام و نام خانوادگی</strong>هماهنگ‌کننده · «از نو»<br>فصل تازه، با تجربه‌ی شما.</span></div></div></div></div>''')
    # 21 files
    page("فایل‌ها", "کدام فایل برای کجا", '''<table><tr><th>پوشه یا فایل</th><th>محتوا</th><th>کاربرد</th></tr>
<tr><td><bdi dir="ltr">logo/*.svg</bdi></td><td>۱۶ فایل برداری، متن تبدیل‌شده به مسیر</td><td>چاپ، وب، برش</td></tr>
<tr><td><bdi dir="ltr">png/logo/</bdi></td><td>همان ترکیب‌ها با زمینه‌ی شفاف، پهنای ۲۰۰۰</td><td>اسناد و اسلاید</td></tr>
<tr><td><bdi dir="ltr">png/icon/</bdi></td><td>آیکن ۱۰۲۴، ۵۱۲، ۱۹۲، ۱۸۰ و ۳۲</td><td>فروشگاه اپ و وب</td></tr>
<tr><td><bdi dir="ltr">system/tokens.json</bdi></td><td>رنگ، تایپ، فاصله و گردی</td><td>توسعه و طراحی</td></tr>
<tr><td><bdi dir="ltr">aznow-brand-book.pdf</bdi></td><td>همین کتابچه</td><td>تحویل به همکاران</td></tr></table>
<p class="t-cap">همه‌ی نام‌ها، سازمان‌ها و شماره‌های داخل نمونه‌ها فرضی‌اند. ثبت نشان تجاری «از نو» هنوز بررسی نشده است.</p>''')
    # 22 back
    page("", "", f'<div class="cover">{mark(SOFT, WHITE, "class=cmark")}<h1 style="font-size:92px">بازنشسته شدید،<br>کنار نرفتید.</h1><p>از نو · فصل تازه، با تجربه‌ی شما.</p></div>', "ink")
    html = TEMPLATE.replace("<!--PAGES-->", "\n".join(pages))
    (HERE / "book.html").write_text(html, encoding="utf-8")
    print("book.html:", len(pages), "pages")


TEMPLATE = """<!DOCTYPE html>
<html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>از نو · کتابچه‌ی هویت</title>
<link rel="stylesheet" href="book.css">
<script src="../app/icons.js"></script></head><body>
<!--PAGES-->
<script>window.lucide && lucide.createIcons();</script>
</body></html>
"""


def shot(url, out, w, h):
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--default-background-color=00000000", f"--window-size={w},{h}",
                    "--virtual-time-budget=4000", f"--screenshot={out}", url], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def export_png():
    """Transparent PNG files for every logo, plus app icons at the usual sizes."""
    import re
    (PNG / "logo").mkdir(parents=True, exist_ok=True)
    (PNG / "icon").mkdir(parents=True, exist_ok=True)
    tmp = Path(tempfile.mkdtemp())

    def render(svg, out, w):
        x, y, vw, vh = (float(v) for v in re.search(r'viewBox="([^"]+)"', svg.read_text()).group(1).split())
        h = round(w * vh / vw)
        page_ = tmp / "p.html"
        page_.write_text(f'<body style="margin:0"><img src="{svg.as_uri()}" style="width:{w}px;height:{h}px;display:block">')
        # headless Chrome will not open windows narrower than 500px: render large, then scale down
        if w < 600:
            big = out.with_suffix(".big.png")
            render(svg, big, 1024)
            subprocess.run(["sips", "-z", str(round(w * vh / vw)), str(w), str(big), "--out", str(out)], check=True, stdout=subprocess.DEVNULL)
            big.unlink()
            return
        shot(page_.as_uri(), out, w, h)

    for svg in sorted(LOGO.glob("*.svg")):
        if "icon" not in svg.stem and svg.stem != "favicon":
            render(svg, PNG / "logo" / f"{svg.stem}.png", 2000 if "mark" not in svg.stem else 1024)
    for size in (1024, 512, 192, 180, 32):
        render(LOGO / "aznow-app-icon.svg", PNG / "icon" / f"aznow-icon-{size}.png", size)
    print("png:", len(list(PNG.rglob("*.png"))))


def pdf():
    out = HERE / "aznow-brand-book.pdf"
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--virtual-time-budget=15000", "--run-all-compositor-stages-before-draw",
                    f"--print-to-pdf={out}", "http://127.0.0.1:4200/brand/book.html"], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print("pdf:", out.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    build()
    if "--no-export" not in sys.argv:
        export_png()
        pdf()
