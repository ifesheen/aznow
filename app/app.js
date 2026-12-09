/* Az No · prototype app engine (vanilla JS, hash router, no build step) */
(() => {
  "use strict";
  const D = window.CHENAR_DATA;
  const $app = document.getElementById("app");
  const KEY = "aznow.v1";

  /* ---------- helpers ---------- */
  const FA = "۰۱۲۳۴۵۶۷۸۹";
  const fa = (v) => String(v).replace(/\d/g, (d) => FA[d]);
  const toEn = (v) => String(v).replace(/[۰-۹]/g, (d) => FA.indexOf(d)).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const icon = (n, cls = "ic") => `<i data-lucide="${n}" class="${cls}" aria-hidden="true"></i>`;
  const day = (offset) => { const d = new Date(); d.setDate(d.getDate() + offset); return d; };
  const fmt = (d, o) => { try { return new Intl.DateTimeFormat("fa-IR-u-ca-persian", o).format(d); } catch (e) { return ""; } };
  const dateLabel = (offset) => offset === 0 ? "امروز" : offset === 1 ? "فردا" : fmt(day(offset), { weekday: "long", day: "numeric", month: "long" });
  const dayNum = (offset) => fmt(day(offset), { day: "numeric" });
  const dayName = (offset) => fmt(day(offset), { weekday: "short" });
  const byId = (list, id) => list.find((x) => x.id === id);

  /* ---------- identity ---------- */
  const BR = () => window.BRAND;
  const mark = (cls = "mark") => `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true">${BR().mark}</svg>`;

  /* ---------- state ---------- */
  const fresh = () => ({ user: null, draft: { title: "خانم", field: null, years: 20, goals: [], formats: [], role: "", abilities: "", slots: {}, range: "district", district: 8, name: "" },
    onboarded: false, commits: [], circles: [], ideasJoined: [], myIdeas: [], myCircles: [], skills: [],
    impact: { hours: 0, people: 0, thanks: 0 }, settings: { scale: "base", contrast: false, sms: true, read: false },
    companion: null, ui: { oppType: "all", mode: "all", near: false, time: false }, saved: [], done: [] });
  let S = fresh();
  try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(fresh(), JSON.parse(raw)); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const loadDemo = () => {
    const keep = S.settings; S = fresh(); S.settings = keep;
    S.user = JSON.parse(JSON.stringify(D.defaultUser)); S.onboarded = true;
    S.commits = ["o6"]; S.circles = ["c2", "c3"]; S.ideasJoined = ["i2"];
    S.impact = { hours: 12, people: 5, thanks: 3 }; S.guest = true;
    S.draft = { ...JSON.parse(JSON.stringify(D.defaultUser)), name: D.defaultUser.name };
    S.skills = [{ title: "آموزش خواندن و نوشتن فارسی", format: "حضوری در محله", text: "۲۹ سال معلم ادبیات بودم. با بچه‌هایی که از خواندن می‌ترسند صبورم و قصه را بهانه‌ی درس می‌کنم." }];
    save();
  };
  if (!S.onboarded && !/[?&]fresh/.test(location.search)) loadDemo(); // open straight into the app; own profile is optional

  // profiles saved before professional participation was added
  if (S.user && !S.user.formats) Object.assign(S.user, S.guest ? { formats: D.defaultUser.formats.slice(), role: D.defaultUser.role, abilities: D.defaultUser.abilities } : { formats: [], role: "", abilities: "" });
  S.draft.formats ||= [];
  S.ui.mode ||= "all";

  const applySettings = () => {
    const r = document.documentElement;
    r.dataset.scale = S.settings.scale === "base" ? "" : S.settings.scale;
    if (S.settings.contrast) r.dataset.contrast = "high"; else delete r.dataset.contrast;
  };
  applySettings();

  const U = () => S.user || { ...D.defaultUser, ...S.draft };
  const address = (u = U()) => {
    const parts = (u.name || "").trim().split(/\s+/);
    if (!u.name) return "دوست عزیز";
    if (u.title === "فقط نامم") return parts[0];
    return `${u.title} ${parts.length > 1 ? parts.slice(1).join(" ") : parts[0]}`;
  };
  const greet = () => { const h = new Date().getHours(); return h < 12 ? "صبح بخیر" : h < 17 ? "روز بخیر" : h < 21 ? "عصر بخیر" : "شب بخیر"; };
  const fieldOf = (id) => byId(D.fields, id) || D.fields[11];

  /* ---------- matching: experience, free time, travel range, format, goals ---------- */
  // opportunities with a fixed weekly slot get the date of its next occurrence
  D.opportunities.forEach((o) => {
    if (!o.slot) return;
    const js = (D.days.indexOf(o.slot.split("-")[0]) + 6) % 7;
    o.inDays = (js - new Date().getDay() + 7) % 7 || 7;
  });
  const atHome = (o) => o.distance === "تلفنی" || o.distance === "از خانه";
  const km = (o) => parseFloat(toEn(o.distance).replace("٫", "."));
  const hasTimes = (u) => Object.values(u.slots || {}).some(Boolean);
  const fitsTime = (o, u) => !hasTimes(u) || !!o.flex || !!u.slots[o.slot];
  const inRange = (o, u) => u.range === "city" || atHome(o) ||
    (u.range === "hood" ? o.district === u.district && km(o) <= 1.5 : u.range === "district" && o.district === u.district);
  const likes = (o, u) => ((u.goals || []).includes("paid") && o.type === "paid") || ((u.goals || []).includes("volunteer") && o.type !== "paid");
  const fitsFormat = (o, u) => (u.formats || []).includes(o.mode);
  const score = (o, u) => (o.field === u.field ? 8 : 0) + (fitsTime(o, u) ? 4 : 0) + (inRange(o, u) ? 2 : 0) + (fitsFormat(o, u) ? 2 : 0) + (likes(o, u) ? 1 : 0);
  const ranked = (u = U()) => [...D.opportunities].sort((x, y) => score(y, u) - score(x, u));
  const open = (o) => !S.commits.includes(o.id) && !S.done.includes(o.id);
  const why = (o, u) => {
    const f = o.field === u.field, t = hasTimes(u) && fitsTime(o, u);
    return f && t ? "جور با تجربه و وقت شما" : f ? `نزدیک به تجربه‌ی ${fieldOf(u.field).label}` : t ? "جور با وقت شما" : fitsFormat(o, u) ? "به شکلی که دوست دارید" : "برای آشنایی";
  };

  /* ---------- UI pieces ---------- */
  const helpBtn = `<button class="help-btn" data-act="help" aria-haspopup="dialog">${icon("circle-help")}کمک</button>`;
  // sub screens: back + help only (the page heading is the one title)
  const appbar = (_title, back = true) => `<header class="appbar">${back ? `<button class="back-btn" data-act="back">${icon("chevron-right")}بازگشت</button>` : ""}<span class="appbar-gap"></span>${helpBtn}</header>`;
  // the five sections share one sticky header, so help never scrolls away
  const topbar = (lead, extra = "") => `<header class="appbar topbar">${lead}<span class="appbar-gap"></span>${extra}${helpBtn}</header>`;
  const heading = (t) => `<h1 class="topbar-title" tabindex="-1">${t}</h1>`;
  const TABS = [["home", "sun", "امروز"], ["opps", "hand-heart", "فرصت‌ها"], ["circles", "users", "حلقه‌ها"], ["ideas", "lightbulb", "ایده‌ها"], ["me", "user-round", "من"]];
  const tabbar = (active) => `<nav class="tabbar" aria-label="منوی اصلی"><span class="side-brand" aria-hidden="true">${mark("brand-mark")}${BR().name}</span>${TABS.map(([r, ic, l]) => `<a class="tab" href="#/${r}" ${r === active ? 'aria-current="page"' : ""}>${icon(ic)}${l}${r === "opps" && newOpps() ? `<span class="dot-badge" aria-label="${fa(newOpps())} فرصت تازه">${fa(newOpps())}</span>` : ""}</a>`).join("")}</nav>`;
  const offlineAlert = `<div class="alert alert-danger offline" role="status">${icon("wifi-off")}<span><span class="alert-title">اینترنت قطع است</span>آخرین اطلاعات را می‌بینید. کارهایتان ذخیره می‌شود و بعد فرستاده می‌شود.</span></div>`;
  const newOpps = () => D.opportunities.filter((o) => open(o) && o.field === U().field).length;

  const typeTag = (t) => t === "paid" ? `<span class="tag tag-paid">${icon("wallet")}با حق‌الزحمه</span>`
    : t === "travel" ? `<span class="tag">${icon("bus")}هزینه‌ی رفت‌وآمد</span>`
    : `<span class="tag tag-volunteer">${icon("heart-handshake")}داوطلبانه</span>`;
  const modeTag = (o) => { const m = byId(D.formats, o.mode); return m ? `<span class="tag tag-mode">${icon(m.icon)}${m.label}</span>` : ""; };
  const formatNames = (u) => (u.formats || []).map((f) => byId(D.formats, f)?.label).filter(Boolean).join("، ");
  const formatChips = (list, act) => `<div class="chips" role="group" aria-label="قالب‌های همکاری">${D.formats.map((f) => `<button class="chip" role="checkbox" aria-checked="${list.includes(f.id)}" data-act="${act}" data-v="${f.id}">${icon(f.icon)}${f.label}</button>`).join("")}</div>`;
  const verified = `<span class="tag tag-verified">${icon("badge-check")}تأییدشده</span>`;
  const oppCard = (o, feature = false) => `
    <article class="card ${feature ? "card-feature" : ""} opp">
      ${feature ? `<span class="t-label t-accent">پیشنهاد امروز · ${esc(why(o, U()))}</span>` : ""}
      <div class="opp-top">${modeTag(o)}${typeTag(o.type)}<span class="tag tag-outline">${esc(o.commit)}</span></div>
      <h3 class="opp-title"><a href="#/opp/${o.id}" style="text-decoration:none">${esc(o.title)}</a></h3>
      <span class="opp-org">${esc(o.org)} · ${verified}</span>
      <div class="meta-row">
        <span class="meta">${icon("calendar")}${dateLabel(o.inDays)}</span>
        <span class="meta">${icon("clock")}${esc(o.time)}</span>
        <span class="meta">${icon(o.distance === "تلفنی" ? "phone" : o.distance === "از خانه" ? "house" : "map-pin")}${esc(o.distance)}</span>
        ${!feature && hasTimes(U()) && fitsTime(o, U()) ? `<span class="meta meta-fit">${icon("calendar-check")}با وقت شما جور است</span>` : ""}
      </div>
      ${S.done.includes(o.id) ? `<span class="tag tag-volunteer">${icon("check")}انجام دادید</span>` : S.commits.includes(o.id) ? `<div class="alert alert-success" style="padding:10px 14px">${icon("circle-check")}<span>در برنامه‌ی شماست</span></div>`
        : `<div class="cluster"><a class="btn ${feature ? "" : "btn-secondary"}" href="#/opp/${o.id}">${feature ? "ببینم و بگویم «من هستم»" : "جزئیات"}</a></div>`}
    </article>`;

  /* ---------- schedule model ---------- */
  const circleOffset = (c) => {
    if (/هر روز/.test(c.when)) return 0;
    const p = D.days.findIndex((d) => c.when.startsWith(d));
    if (p < 0) return 3;
    const js = (p + 6) % 7; return (js - new Date().getDay() + 7) % 7;
  };
  const allCircles = () => D.circles.concat(S.myCircles);
  const agenda = () => {
    const items = S.commits.map((id) => byId(D.opportunities, id)).filter(Boolean)
      .map((o) => ({ kind: "opp", id: o.id, title: o.title, off: o.inDays, time: o.time, place: o.place }))
      .concat(S.circles.map((id) => byId(allCircles(), id)).filter(Boolean)
        .map((c) => ({ kind: "circle", id: c.id, title: c.title, off: circleOffset(c), time: c.when.replace(/^[^\s]+\s/, ""), place: c.place })));
    return items.sort((a, b) => a.off - b.off);
  };
  const agendaRow = (a) => `<a class="row" href="#/${a.kind === "opp" ? "opp" : "circle"}/${a.id}">
      <span class="row-lead row-date">${a.off <= 1 ? `<small>${a.off ? "فردا" : "امروز"}</small>` : `<small>${dayName(a.off)}</small><b>${dayNum(a.off)}</b>`}</span>
      <span><span class="row-title">${esc(a.title)}</span><span class="row-sub">${esc(a.time)} · ${esc(a.place)}</span></span>${icon("chevron-left")}</a>`;

  /* ---------- views ---------- */
  const V = {};

  V.welcome = () => `
    <main class="welcome" id="main">
      <div class="welcome-hero">
        ${mark()}
        <h1 class="word" tabindex="-1">${BR().name}</h1>
        <p class="tagline">${BR().tag}</p>
        <p class="t-body-lg t-2">برای پیشکسوتان تهران: تجربه‌ی کاری‌تان را در مشاوره، راهبری، آموزش و پروژه‌های کوتاه به کار بگیرید، نزدیک خانه.</p>
      </div>
      <div class="stack">
        <div class="stack-2">
          <b>اندازه‌ی نوشته‌ها را انتخاب کنید</b>
          <div class="size-pick" role="group" aria-label="اندازه‌ی نوشته">
            ${[["base", "آ", "عادی", "26px"], ["lg", "آ", "بزرگ", "32px"], ["xl", "آ", "خیلی بزرگ", "38px"]].map(([k, g, l, s]) => `<button data-act="scale" data-v="${k}" aria-pressed="${S.settings.scale === k}"><b style="font-size:${s}">${g}</b><span>${l}</span></button>`).join("")}
          </div>
          <span class="t-caption">هر وقت خواستید، از «من › تنظیمات» عوضش کنید.</span>
        </div>
        <a class="btn btn-lg btn-block" href="#/login">شروع کنیم</a>
        <button class="btn btn-ghost" data-act="demo">نمونه را بدون ثبت‌نام ببینم</button>
      </div>
    </main>`;

  V.login = () => `${appbar("ورود")}
    <main class="screen no-tab" id="main">
      <div class="stack-3"><h1 class="ob-q" tabindex="-1">شماره‌ی همراه‌تان چیست؟</h1><p class="ob-hint">یک کد ۵ رقمی برایتان پیامک می‌کنیم. رمز عبور لازم نیست.</p></div>
      <div class="alert alert-warning">${icon("info")}<span><span class="alert-title">نمونه‌ی نمایشی</span>چیزی فرستاده نمی‌شود. شماره‌ی واقعی وارد نکنید؛ مثلاً ۰۹۱۲۰۰۰۰۰۰۰ بنویسید.</span></div>
      <form class="field" id="f-phone" novalidate>
        <label class="field-label" for="phone">شماره‌ی همراه</label>
        <input class="input input-ltr" id="phone" name="phone" type="tel" inputmode="numeric" autocomplete="off" placeholder="۰۹۱۲ ۰۰۰ ۰۰۰۰" value="${esc(fa(S.draft.phone || ""))}" aria-describedby="phone-err">
        <span id="phone-err" class="field-error" hidden>${icon("circle-alert")}<span>شماره باید ۱۱ رقم باشد و با ۰۹ شروع شود.</span></span>
      </form>
      <div class="alert alert-info">${icon("shield-check")}<span>شماره‌ی شما به هیچ سازمانی داده نمی‌شود. «${BR().name}» هیچ‌وقت کد را تلفنی از شما نمی‌پرسد.</span></div>
    </main>
    <div class="cta-bar"><button class="btn btn-lg btn-block" data-act="send-code">فرستادن کد</button></div>`;

  V.otp = () => `${appbar("کد تأیید")}
    <main class="screen no-tab" id="main">
      <div class="stack-3"><h1 class="ob-q" tabindex="-1">کد پیامک‌شده را وارد کنید</h1><p class="ob-hint">به شماره‌ی <span class="ltr">${esc(fa(S.draft.phone || ""))}</span> فرستادیم. اگر گوشی خودش کد را پیشنهاد داد، فقط تأیید کنید.</p></div>
      <div class="field"><label class="field-label" for="otp">کد ۵ رقمی</label>
        <input class="input input-ltr" id="otp" inputmode="numeric" autocomplete="off" maxlength="5" placeholder="- - - - -" style="font-size:var(--fs-600);font-weight:900;text-align:center;min-height:var(--control-lg);letter-spacing:.5em">
        <span class="field-hint">در این نمونه هر کد ۵ رقمی پذیرفته می‌شود.</span>
        <span id="otp-err" class="field-error" hidden>${icon("circle-alert")}<span>کد باید ۵ رقم باشد.</span></span></div>
      <div class="stack-2"><b>پیامک نرسید؟</b>
        <button class="btn btn-secondary btn-block" data-act="call-code">${icon("phone-call")}کد را با یک تماس تلفنی بشنوم</button>
        <button class="btn btn-ghost" data-act="back">شماره را اشتباه زدم</button></div>
    </main>
    <div class="cta-bar"><button class="btn btn-lg btn-block" data-act="verify">تأیید</button></div>`;

  const obFrame = (step, q, hint, body, next = "ادامه", act = "ob-next") => `${appbar(`گام ${fa(step)} از ۵`)}
    <main class="screen no-tab" id="main">
      <div class="stack-2"><span class="t-caption">گام ${fa(step)} از ۵</span><div class="steps" aria-hidden="true">${Array.from({ length: 5 }, (_, i) => `<i class="${i < step ? "on" : ""}"></i>`).join("")}</div></div>
      <div class="stack-3"><h1 class="ob-q" tabindex="-1">${q}</h1>${hint ? `<p class="ob-hint">${hint}</p>` : ""}</div>
      ${body}
    </main>
    <div class="cta-bar"><button class="btn btn-lg btn-block" data-act="${act}" data-step="${step}">${next}</button></div>`;

  V.obName = () => obFrame(1, "دوست دارید چطور صدایتان کنیم؟", "نام و عنوانی که در محیط کار با آن شناخته می‌شدید.", `
      <div class="field"><label class="field-label" for="nm">نام و نام خانوادگی</label><input class="input" id="nm" autocomplete="name" value="${esc(S.draft.name)}" placeholder="مثلاً پروین صالحی"></div>
      <div class="stack-2"><b>عنوان</b><div class="chips" role="radiogroup" aria-label="عنوان">${D.titles.map((t) => `<button class="chip" role="radio" aria-checked="${S.draft.title === t}" data-act="title" data-v="${t}">${t}</button>`).join("")}</div></div>
      <div class="preview-line" aria-live="polite" id="addr-prev">${S.draft.name ? `در «${BR().name}» شما را «${esc(address(S.draft))}» صدا می‌کنیم.` : "نامتان را بنویسید تا ببینید چطور صدایتان می‌کنیم."}</div>`);

  V.obField = () => obFrame(2, "سال‌ها در چه زمینه‌ای کار کردید؟", "یکی را انتخاب کنید. بعداً می‌توانید زمینه‌های دیگر را هم اضافه کنید.", `
      <div class="field-grid" role="radiogroup" aria-label="زمینه‌ی کاری">${D.fields.map((f) => `<button class="chip" role="radio" aria-checked="${S.draft.field === f.id}" data-act="field" data-v="${f.id}">${icon(f.icon)}${f.label}</button>`).join("")}</div>
      <div class="stack-2"><b id="yrs-l">چند سال سابقه دارید؟</b>
        <div class="stepper" role="group" aria-labelledby="yrs-l"><button data-act="yrs" data-d="1" aria-label="یک سال بیشتر">${icon("plus")}</button><output id="yrs" aria-live="polite">${fa(S.draft.years)} سال</output><button data-act="yrs" data-d="-1" aria-label="یک سال کمتر">${icon("minus")}</button></div></div>
      <span id="ob-err" class="field-error" hidden>${icon("circle-alert")}<span>لطفاً یک زمینه را انتخاب کنید.</span></span>`);

  V.obGoal = () => obFrame(3, `از «${BR().name}» چه می‌خواهید؟`, "هر چند تا که دوست دارید انتخاب کنید.", `
      <div class="stack-2" role="group" aria-label="هدف‌ها">${D.goals.map((g) => `<button class="choice" role="checkbox" aria-checked="${S.draft.goals.includes(g.id)}" data-act="goal" data-v="${g.id}"><span class="choice-mark">${S.draft.goals.includes(g.id) ? icon("check") : ""}</span><span><span class="choice-title">${g.title}</span><span class="choice-desc">${g.desc}</span></span>${icon(g.icon, "ic ic-lg")}</button>`).join("")}</div>
      <div class="stack-2"><b>تجربه‌تان را به چه شکلی در اختیار بگذارید؟</b><span class="t-caption">هر چند تا که می‌خواهید. بعداً هم می‌شود عوضش کرد.</span>${formatChips(S.draft.formats, "ob-format")}</div>
      <span id="ob-err" class="field-error" hidden>${icon("circle-alert")}<span>دست‌کم یکی را انتخاب کنید.</span></span>`);

  V.obTime = () => obFrame(4, "معمولاً کی وقت آزاد دارید؟", "تقریبی کافی است. فرصت‌هایی که با این زمان‌ها جور باشند بالاتر می‌آیند.", `
      <div class="avail" role="group" aria-label="زمان آزاد"><span></span><span class="head">صبح</span><span class="head">عصر</span>
        ${D.days.map((d) => `<span class="lbl">${d}</span>${["صبح", "عصر"].map((p) => `<button class="slot" data-act="slot" data-v="${d}-${p}" aria-pressed="${!!S.draft.slots[`${d}-${p}`]}" aria-label="${d} ${p}">${S.draft.slots[`${d}-${p}`] ? icon("check") : ""}</button>`).join("")}`).join("")}
      </div>
      <div class="stack-2"><b>تا کجا حاضرید بروید؟</b><div class="chips" role="radiogroup" aria-label="محدوده">${D.ranges.map((r) => `<button class="chip" role="radio" aria-checked="${S.draft.range === r.id}" data-act="range" data-v="${r.id}">${r.label}</button>`).join("")}</div></div>
      <div class="field"><label class="field-label" for="dist">منطقه‌ی شهرداری محل زندگی</label>
        <select class="select" id="dist">${Array.from({ length: 22 }, (_, i) => `<option value="${i + 1}" ${S.draft.district === i + 1 ? "selected" : ""}>منطقه‌ی ${fa(i + 1)}</option>`).join("")}</select></div>`, "ادامه");

  V.obDone = () => {
    const u = S.draft;
    return `${appbar("گام ۵ از ۵")}
    <main class="screen no-tab" id="main">
      <div class="stack-2"><span class="t-caption">گام ۵ از ۵</span><div class="steps" aria-hidden="true">${"<i class='on'></i>".repeat(5)}</div></div>
      <div class="done-hero"><div class="done-mark">${icon("check")}</div><h1 class="t-headline" tabindex="-1">${esc(address(u))}، خوش آمدید.</h1>
      <p class="t-body-lg t-2">پرونده‌ی شما آماده است. از همین امروز فرصت‌های نزدیک به تجربه‌تان را می‌بینید.</p></div>
      <div class="facts">
        <div class="fact">${icon(fieldOf(u.field).icon)}<span><b>تجربه</b>${esc(fieldOf(u.field).label)} · ${fa(u.years)} سال</span></div>
        <div class="fact">${icon("target")}<span><b>هدف</b>${u.goals.map((g) => byId(D.goals, g).title).join("، ") || "—"}</span></div>
        <div class="fact">${icon("route")}<span><b>قالب همکاری</b>${formatNames(u) || "همه‌ی قالب‌ها"}</span></div>
        <div class="fact">${icon("calendar-days")}<span><b>زمان آزاد</b>${Object.keys(u.slots).filter((k) => u.slots[k]).map((k) => k.replace("-", " ")).join("، ") || "هنوز تعیین نشده"}</span></div>
        <div class="fact">${icon("map-pin")}<span><b>محدوده</b>${byId(D.ranges, u.range).label} · منطقه‌ی ${fa(u.district)}</span></div>
      </div>
      <p class="t-caption">همه‌ی این‌ها از «من» قابل تغییر است.</p>
    </main>
    <div class="cta-bar"><button class="btn btn-lg btn-block" data-act="finish">برویم</button></div>`;
  };

  V.home = () => {
    const u = U();
    const feat = ranked(u).find(open);
    const ag = agenda().slice(0, 3);
    const note = D.thanks[0];
    return `
    ${topbar(`<span class="brand">${mark("brand-mark")}${BR().name}</span><span class="topbar-title wide-title" aria-hidden="true">امروز</span>`, `<a class="icon-btn" href="#/notifications" aria-label="اعلان‌ها">${icon("bell")}</a>`)}
    <main class="screen home" id="main">
      ${offlineAlert}
      ${S.guest ? `<div class="guest"><span class="t-caption">پرونده‌ی نمونه</span><button class="btn btn-ghost btn-sm" data-act="start-own">ساختن پرونده‌ی خودم</button></div>` : ""}
      <div class="today-head"><span class="date">${fmt(new Date(), { weekday: "long", day: "numeric", month: "long" })} ${fmt(new Date(), { year: "numeric" })}</span><h1 class="t-headline" tabindex="-1">${greet()}،<br>${esc(address(u))}</h1></div>
      ${feat ? oppCard(feat, true) : ""}
      <section class="stack-3" aria-labelledby="ag-h"><div class="sec"><h2 id="ag-h">برنامه‌ی پیش رو</h2><a href="#/schedule">همه</a></div>
        ${ag.length ? `<div class="list">${ag.map(agendaRow).join("")}</div>` : `<div class="empty">${icon("calendar-plus")}<b class="t-title-sm">هنوز برنامه‌ای ندارید</b><span class="t-2">یک فرصت کوتاه نزدیک خانه‌تان پیدا کنیم؟</span><a class="btn" href="#/opps">دیدن فرصت‌ها</a></div>`}
      </section>
      <section class="stack-3" aria-labelledby="im-h"><div class="sec"><h2 id="im-h">اثر شما تا امروز</h2><a href="#/thanks">نامه‌ها</a></div>
        <div class="stats"><div class="stat"><b>${fa(S.impact.hours)}</b><span>ساعت همراهی</span></div><div class="stat"><b>${fa(S.impact.people)}</b><span>نفر</span></div><div class="stat"><b>${fa(S.impact.thanks)}</b><span>نامه‌ی تشکر</span></div></div>
        ${S.impact.thanks ? `<div class="note-card"><span class="t-label t-accent">تازه‌ترین تشکر</span><blockquote>«${esc(note.text)}»</blockquote><span class="t-caption">${esc(note.from)}، ${esc(note.role)}</span></div>` : ""}
      </section>
      <section class="stack-3" aria-labelledby="qa-h"><div class="sec"><h2 id="qa-h">کارهای سریع</h2></div>
        <div class="tiles">
          <a class="tile tile-accent" href="#/offer">${icon("mic")}تجربه‌ام را بگویم</a>
          <a class="tile" href="#/opps">${icon("hand-heart")}فرصت‌های نزدیک</a>
          <a class="tile" href="#/circles">${icon("users")}حلقه‌های محله</a>
          <a class="tile" href="#/ideas">${icon("lightbulb")}ایده‌های محله</a>
        </div></section>
    </main>${tabbar("home")}`;
  };

  V.opps = () => {
    const u = U();
    let list = ranked(u).filter((o) => S.ui.oppType === "all" || o.type === S.ui.oppType || (S.ui.oppType === "volunteer" && o.type === "travel"));
    if (S.ui.mode !== "all") list = list.filter((o) => o.mode === S.ui.mode);
    if (S.ui.time) list = list.filter((o) => fitsTime(o, u));
    if (S.ui.near) list = list.filter((o) => inRange(o, u));
    const chip = (act, on, ic, label) => `<button class="chip" aria-pressed="${!!on}" data-act="${act}">${icon(on ? "check" : ic)}${label}</button>`;
    return `
    ${topbar(heading("فرصت‌ها"))}
    <main class="screen cards" id="main">
      <div class="segmented" role="tablist" aria-label="نوع فرصت">${[["all", "همه"], ["volunteer", "داوطلبانه"], ["paid", "با حق‌الزحمه"]].map(([k, l]) => `<button role="tab" aria-selected="${S.ui.oppType === k}" data-act="otype" data-v="${k}">${l}</button>`).join("")}</div>
      <select class="select" id="mode-filter" aria-label="قالب همکاری"><option value="all">همه‌ی قالب‌های همکاری</option>${D.formats.map((f) => `<option value="${f.id}" ${S.ui.mode === f.id ? "selected" : ""}>${f.label}: ${f.desc}</option>`).join("")}</select>
      <div class="chips">${chip("time", S.ui.time, "clock", "با وقت من")}${chip("near", S.ui.near, "map-pin", "در محدوده‌ی من")}${S.saved.length ? `<a class="chip" href="#/saved">${icon("bookmark")}ذخیره‌شده‌ها (${fa(S.saved.length)})</a>` : ""}</div>
      <p class="t-caption" aria-live="polite">${fa(list.length)} فرصت · به ترتیب تجربه، وقت و محدوده‌ی شما</p>
      ${list.length ? list.map((o) => oppCard(o)).join("") : `<div class="empty">${icon("search-x")}<b class="t-title-sm">فرصتی با این انتخاب نیست</b><button class="btn btn-secondary" data-act="clear-filter">نشان دادن همه</button></div>`}
    </main>${tabbar("opps")}`;
  };

  V.saved = () => {
    const list = S.saved.map((id) => byId(D.opportunities, id)).filter(Boolean);
    return `${appbar("ذخیره‌شده‌ها")}
    <main class="screen plain cards" id="main"><h1 class="t-title" tabindex="-1">ذخیره‌شده‌ها</h1>
      ${list.length ? list.map((o) => oppCard(o)).join("") : `<div class="empty">${icon("bookmark")}<b class="t-title-sm">چیزی ذخیره نکرده‌اید</b><span class="t-2">در صفحه‌ی هر فرصت، «ذخیره» را بزنید.</span><a class="btn" href="#/opps">دیدن فرصت‌ها</a></div>`}
    </main>`;
  };

  V.opp = (id) => {
    const o = byId(D.opportunities, id); if (!o) return V.notfound();
    const mine = S.commits.includes(o.id), finished = S.done.includes(o.id);
    return `${appbar("جزئیات فرصت")}
    <main class="screen no-tab" id="main">
      <div class="detail-hero"><div class="opp-top">${modeTag(o)}${typeTag(o.type)}<span class="tag tag-outline">${esc(o.commit)}</span></div>
        <h1 class="t-title" tabindex="-1">${esc(o.title)}</h1>
        <div class="org-line"><span class="avatar">${esc(o.org[0])}</span><span><b>${esc(o.org)}</b><span class="t-caption" style="display:block">${esc(o.orgType)} · ${verified}</span></span></div>
        <button class="btn btn-ghost" data-act="read" style="justify-self:start">${icon("volume-2")}این صفحه را برایم بخوان</button></div>
      ${mine ? `<div class="card stack-3"><b>این قرار در برنامه‌ی شماست</b>
        <button class="btn btn-secondary btn-block" data-act="call-host" data-id="${o.id}">${icon("phone")}تماس با هماهنگ‌کننده</button>
        <button class="btn btn-secondary btn-block" data-act="done-opp" data-id="${o.id}">${icon("check")}رفتم و انجام شد</button></div>` : ""}
      ${finished ? `<div class="alert alert-success">${icon("circle-check")}<span>این کار را انجام داده‌اید. ممنون.</span></div>` : ""}
      <p class="t-body-lg">${esc(o.about)}</p>
      <section class="stack-3"><div class="sec"><h2>چه کاری می‌کنید</h2></div><ul class="todo">${o.todo.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></section>
      <section class="stack-3"><div class="sec"><h2>کی و کجا</h2></div>
        <div class="facts">
          <div class="fact">${icon("calendar")}<span><b>تاریخ</b>${dateLabel(o.inDays)}</span></div>
          <div class="fact">${icon("clock")}<span><b>ساعت</b>${esc(o.time)}</span></div>
          <div class="fact">${icon("map-pin")}<span><b>محل</b>${esc(o.place)}${o.district ? ` · منطقه‌ی ${fa(o.district)}` : ""}</span></div>
          ${o.metro ? `<div class="fact">${icon("train-front")}<span><b>نزدیک‌ترین مترو</b>${esc(o.metro)}</span></div>` : ""}
          <div class="fact">${icon("user-round")}<span><b>هماهنگ‌کننده</b>${esc(o.contact)}</span></div>
          ${o.fee ? `<div class="fact">${icon("wallet")}<span><b>حق‌الزحمه</b>${esc(o.fee)}</span></div>` : ""}
        </div></section>
      ${o.type === "paid" ? `<div class="alert alert-warning">${icon("triangle-alert")}<span><span class="alert-title">پیش از پذیرش حق‌الزحمه</span>دریافت حق‌الزحمه‌ی منظم ممکن است بر مستمری برخی صندوق‌ها اثر بگذارد. <a href="#/safety">راهنمای کوتاه را بخوانید</a>.</span></div>` : ""}
      <div class="alert alert-info">${icon("shield-check")}<span><span class="alert-title">قرار امن</span>دیدار در مکان عمومی و آشناست. هیچ‌کس نباید از شما پول، رمز یا کد بخواهد. <a href="#/safety">بیشتر بدانید</a></span></div>
      <button class="btn btn-ghost" data-act="report" style="justify-self:start">${icon("flag")}گزارش یک مشکل</button>
    </main>
    <div class="cta-bar ${finished ? "" : "two"}">${finished ? `<a class="btn btn-lg btn-block" href="#/home">بازگشت به امروز</a>` : mine ? `<a class="btn btn-lg btn-strong" href="#/schedule">${icon("calendar-check")}برنامه‌ی من</a><button class="btn btn-lg btn-danger" data-act="cancel" data-id="${o.id}">نمی‌توانم بیایم</button>`
      : `<a class="btn btn-lg" href="#/opp/${o.id}/confirm">من هستم</a><button class="btn btn-lg btn-secondary bookmark" data-act="save" aria-pressed="${S.saved.includes(o.id)}">${icon("bookmark")}ذخیره</button>`}</div>`;
  };

  V.confirm = (id) => {
    const o = byId(D.opportunities, id); if (!o) return V.notfound();
    return `${appbar("مرور و تأیید")}
    <main class="screen no-tab" id="main">
      <h1 class="t-title" tabindex="-1">${esc(address())}، یک بار دیگر با هم مرور کنیم</h1>
      <div class="facts">
        <div class="fact">${icon("hand-heart")}<span><b>کار</b>${esc(o.title)}</span></div>
        <div class="fact">${icon("calendar")}<span><b>زمان</b>${dateLabel(o.inDays)} · ${esc(o.time)}</span></div>
        <div class="fact">${icon("map-pin")}<span><b>محل</b>${esc(o.place)}</span></div>
        <div class="fact">${icon("user-round")}<span><b>کسی که منتظر شماست</b>${esc(o.contact)}</span></div>
      </div>
      <button class="switch" role="switch" aria-checked="${S.settings.sms}" data-act="sms"><span><b>یادآوری پیامکی</b><span class="t-caption" style="display:block">یک روز و دو ساعت پیش از قرار</span></span><span class="switch-track"></span></button>
      <p class="t-2">اگر برنامه‌تان عوض شد، با یک لمس خبر دهید. هیچ اثر منفی ندارد.</p>
    </main>
    <div class="cta-bar"><button class="btn btn-lg btn-block" data-act="commit" data-id="${o.id}">بله، من هستم</button></div>`;
  };

  V.committed = (id) => {
    const o = byId(D.opportunities, id); if (!o) return V.notfound();
    return `${appbar("ثبت شد", false)}
    <main class="screen no-tab" id="main">
      <div class="done-hero"><div class="done-mark">${icon("check")}</div>
        <h1 class="t-headline" tabindex="-1">ممنون، ${esc(address())}.</h1>
        <p class="t-body-lg">به ${esc(o.org)} خبر دادیم که می‌آیید. ${esc(dateLabel(o.inDays))}، ${esc(o.time)}.</p></div>
      <div class="alert alert-success">${icon("calendar-check")}<span><span class="alert-title">به برنامه‌ی شما اضافه شد</span>${S.settings.sms ? "یک روز و دو ساعت قبل پیامک یادآوری می‌فرستیم." : "یادآوری پیامکی خاموش است."}</span></div>
      ${S.companion?.seeSchedule ? `<p class="t-2">${esc(S.companion.name)} هم این قرار را در برنامه‌ی شما می‌بیند.</p>` : ""}
      <button class="btn btn-secondary btn-block" data-act="call-host" data-id="${o.id}">${icon("phone")}تماس با هماهنگ‌کننده</button>
      <button class="btn btn-secondary btn-block" data-act="share">${icon("send")}خبر دادن به خانواده</button>
    </main>
    <div class="cta-bar"><a class="btn btn-lg btn-block" href="#/home">بازگشت به امروز</a></div>`;
  };

  V.circles = () => {
    const mine = allCircles().filter((c) => S.circles.includes(c.id));
    const others = allCircles().filter((c) => !S.circles.includes(c.id));
    const row = (c) => `<a class="row" href="#/circle/${c.id}"><span class="row-lead">${icon(c.icon)}</span><span><span class="row-title">${esc(c.title)}</span><span class="row-sub">${esc(c.when)} · ${fa(c.members)} عضو</span></span>${icon("chevron-left")}</a>`;
    return `
    ${topbar(heading("حلقه‌ها"))}
    <main class="screen pair" id="main">
      <p class="t-2">گروه‌های کوچک محله که منظم دور هم جمع می‌شوند. هر کس می‌تواند حلقه بسازد.</p>
      <section class="stack-3"><div class="sec"><h2>حلقه‌های من</h2></div>${mine.length ? `<div class="list">${mine.map(row).join("")}</div>` : `<p class="t-2">هنوز عضو حلقه‌ای نیستید.</p>`}</section>
      <section class="stack-3"><div class="sec"><h2>در نزدیکی شما</h2></div><div class="list">${others.map(row).join("")}</div></section>
      <a class="btn btn-secondary btn-block" href="#/circle-new">${icon("plus")}ساختن یک حلقه‌ی تازه</a>
    </main>${tabbar("circles")}`;
  };

  V.circle = (id) => {
    const c = byId(allCircles(), id); if (!c) return V.notfound();
    const inC = S.circles.includes(c.id), off = circleOffset(c);
    return `${appbar("حلقه")}
    <main class="screen no-tab" id="main">
      <div class="stack-3"><span class="row-lead" style="width:64px;height:64px">${icon(c.icon, "ic ic-lg")}</span><h1 class="t-title" tabindex="-1">${esc(c.title)}</h1><p class="t-body-lg">${esc(c.about)}</p></div>
      <div class="card next-meet"><div class="cal-chip"><small>${dayName(off)}</small><b>${dayNum(off)}</b></div><div><span class="t-label t-accent">دیدار بعدی</span><b class="t-title-sm" style="display:block">${esc(dateLabel(off))}</b><span class="t-2">${esc(c.when)} · ${esc(c.place)}</span></div></div>
      <div class="facts"><div class="fact">${icon("user-round")}<span><b>میزبان</b>${esc(c.host)}</span></div><div class="fact">${icon("users")}<span><b>اعضا</b>${fa(c.members + (inC ? 1 : 0))} نفر</span></div></div>
      <div class="avatars" aria-hidden="true"><span class="avatar">م</span><span class="avatar">ف</span><span class="avatar">ر</span><span class="avatar">ج</span><span class="avatar">+${fa(c.members - 4)}</span></div>
    </main>
    <div class="cta-bar">${inC ? `<button class="btn btn-lg btn-secondary btn-block" data-act="leave" data-id="${c.id}">${icon("check")}عضو هستید · خروج از حلقه</button>` : `<button class="btn btn-lg btn-block" data-act="join" data-id="${c.id}">عضو می‌شوم</button>`}</div>`;
  };

  V.circleNew = () => `${appbar("حلقه‌ی تازه")}
    <main class="screen no-tab" id="main">
      <h1 class="t-title" tabindex="-1">حلقه‌ای که دوست دارید راه بیندازید</h1>
      <div class="field"><label class="field-label" for="cn">نام حلقه</label><input class="input" id="cn" placeholder="مثلاً خوشنویسی عصرهای پنج‌شنبه"></div>
      <div class="field"><label class="field-label" for="cw">چه روزی و ساعتی؟</label><input class="input" id="cw" placeholder="مثلاً پنج‌شنبه‌ها ۵ عصر"></div>
      <div class="field"><label class="field-label" for="cp">کجا؟</label><input class="input" id="cp" placeholder="سرای محله یا پارک نزدیک"></div>
      <span id="cn-err" class="field-error" hidden>${icon("circle-alert")}<span>نام و زمان حلقه را بنویسید.</span></span>
      <div class="alert alert-info">${icon("info")}<span>هماهنگ‌کننده‌ی محله برای هماهنگی مکان با شما تماس می‌گیرد.</span></div>
    </main>
    <div class="cta-bar"><button class="btn btn-lg btn-block" data-act="make-circle">ساختن حلقه</button></div>`;

  const allIdeas = () => S.myIdeas.concat(D.ideas);
  const ideaCard = (i) => { const have = i.have + (S.ideasJoined.includes(i.id) ? 1 : 0); const pct = Math.min(100, Math.round((have / i.need) * 100));
    return `<article class="card stack-3"><h3 class="t-title-sm"><a href="#/idea/${i.id}" style="text-decoration:none">${esc(i.title)}</a></h3><span class="t-caption">پیشنهاد ${esc(i.by)} · منطقه‌ی ${fa(i.district)}</span>
      <p>${esc(i.problem)}</p>
      <div class="idea-progress"><div class="split"><b>${fa(have)} از ${fa(i.need)} نفر</b><span class="t-caption">${have >= i.need ? "آماده‌ی شروع" : `${fa(i.need - have)} نفر دیگر لازم است`}</span></div><div class="progress-bar" role="progressbar" aria-valuenow="${have}" aria-valuemin="0" aria-valuemax="${i.need}" aria-label="پیشرفت گروه"><i style="width:${pct}%"></i></div></div>
      ${S.ideasJoined.includes(i.id) ? `<span class="tag tag-volunteer">${icon("check")}شما هم هستید</span>` : `<a class="btn btn-secondary" href="#/idea/${i.id}">ببینم</a>`}</article>`; };

  V.ideas = () => `
    ${topbar(heading("ایده‌ها"))}
    <main class="screen cards" id="main">
      <p class="t-2">پیشکسوتان مشکلی را در محله می‌بینند، راهی پیشنهاد می‌کنند و دیگران می‌گویند «من هم هستم». وقتی تعداد کافی شد، هماهنگ‌کننده‌ی محله کمک می‌کند ایده اجرا شود.</p>
      <a class="btn btn-block" href="#/idea-new">${icon("lightbulb")}ایده‌ام را بگویم</a>
      ${allIdeas().map(ideaCard).join("")}
    </main>${tabbar("ideas")}`;

  V.idea = (id) => {
    const i = byId(allIdeas(), id); if (!i) return V.notfound();
    const joined = S.ideasJoined.includes(i.id);
    return `${appbar("ایده")}
    <main class="screen no-tab" id="main">
      <div class="stack-3"><span class="t-label t-accent">ایده‌ی محله · منطقه‌ی ${fa(i.district)}</span><h1 class="t-title" tabindex="-1">${esc(i.title)}</h1><span class="t-caption">پیشنهاد ${esc(i.by)}</span></div>
      <section class="stack-2"><div class="sec"><h2>مسئله</h2></div><p class="t-body-lg">${esc(i.problem)}</p></section>
      <section class="stack-2"><div class="sec"><h2>پیشنهاد</h2></div><p class="t-body-lg">${esc(i.plan)}</p></section>
      <section class="stack-3"><div class="sec"><h2>چه کسانی لازم است</h2></div><div class="need-list">${i.needs.map((n) => `<span class="tag tag-outline">${esc(n)}</span>`).join("")}</div></section>
      ${ideaCard(i).replace(/<h3[\s\S]*?<\/p>/, "")}
    </main>
    <div class="cta-bar">${joined ? `<button class="btn btn-lg btn-secondary btn-block" data-act="unjoin-idea" data-id="${i.id}">${icon("check")}شما هم هستید · انصراف</button>` : `<button class="btn btn-lg btn-block" data-act="join-idea" data-id="${i.id}">من هم هستم</button>`}</div>`;
  };

  V.ideaNew = () => `${appbar("ایده‌ی تازه")}
    <main class="screen no-tab" id="main">
      <h1 class="t-title" tabindex="-1">چه چیزی در محله‌تان می‌تواند بهتر شود؟</h1>
      <div class="field"><label class="field-label" for="it">نام کوتاه ایده</label><input class="input" id="it" placeholder="مثلاً کلاس شنای پیشکسوتان"></div>
      <div class="field"><label class="field-label" for="ip">مسئله چیست؟</label><textarea class="textarea" id="ip" placeholder="چه دیده‌اید؟ چه کسانی درگیرند؟"></textarea></div>
      <div class="field"><label class="field-label" for="iq">پیشنهادتان چیست؟</label><textarea class="textarea" id="iq" placeholder="ساده بنویسید. لازم نیست کامل باشد."></textarea></div>
      <div class="field"><label class="field-label" for="in">چند نفر لازم است؟</label><input class="input" id="in" inputmode="numeric" value="۶"></div>
      <span id="in-err" class="field-error" hidden>${icon("circle-alert")}<span>نام ایده و مسئله را بنویسید.</span></span>
    </main>
    <div class="cta-bar"><button class="btn btn-lg btn-block" data-act="make-idea">فرستادن ایده</button></div>`;

  V.me = () => {
    const u = U(), f = fieldOf(u.field);
    return `
    ${topbar(heading("من"))}
    <main class="screen pair me" id="main">
      <div class="profile-head"><span class="avatar avatar-lg avatar-brand">${esc((u.name || "؟").trim()[0])}</span><div><h2 class="t-title">${esc(address(u))}</h2><span class="t-2">${esc(f.label)} · ${fa(u.years)} سال تجربه · منطقه‌ی&nbsp;${fa(u.district)}</span></div></div>
      <div class="stats"><div class="stat"><b>${fa(S.impact.hours)}</b><span>ساعت</span></div><div class="stat"><b>${fa(S.impact.people)}</b><span>نفر</span></div><div class="stat"><b>${fa(S.impact.thanks)}</b><span>تشکر</span></div></div>
      <section class="stack-3"><div class="sec"><h2>شناسنامه‌ی حرفه‌ای</h2><a href="#/profession">ویرایش</a></div>
        <div class="card pro-card">
          <b class="t-title-sm">${esc(u.role || f.label)}</b>
          <span class="t-2">${esc(f.label)} · ${fa(u.years)} سال سابقه</span>
          ${u.abilities ? `<div class="chips">${u.abilities.split(/[،,]/).map((x) => x.trim()).filter(Boolean).map((x) => `<span class="tag tag-outline">${esc(x)}</span>`).join("")}</div>` : `<span class="t-caption">هنوز مهارتی ننوشته‌اید.</span>`}
          <span class="t-caption">آماده برای: ${formatNames(u) || "هنوز انتخاب نشده"}</span>
        </div></section>
      <section class="stack-3"><div class="sec"><h2>کارت‌های توانمندی</h2><a href="#/offer">افزودن</a></div>
        ${S.skills.length ? S.skills.map((k) => `<div class="skill-card"><span class="t-caption">${esc(k.format)}</span><b class="t-title-sm">${esc(k.title)}</b><p style="font-size:var(--fs-100);line-height:1.8">${esc(k.text)}</p></div>`).join("")
          : `<div class="empty">${icon("mic")}<b class="t-title-sm">هنوز کارتی نساخته‌اید</b><span class="t-2">با صدا بگویید چه کاری خوب بلدید.</span><a class="btn" href="#/offer">ساختن کارت</a></div>`}</section>
      <div class="list">
        <a class="row" href="#/schedule"><span class="row-lead">${icon("calendar-days")}</span><span><span class="row-title">برنامه‌ی من</span><span class="row-sub">${fa(agenda().length)} قرار پیش رو</span></span>${icon("chevron-left")}</a>
        <a class="row" href="#/saved"><span class="row-lead">${icon("bookmark")}</span><span><span class="row-title">ذخیره‌شده‌ها</span><span class="row-sub">${fa(S.saved.length)} فرصت</span></span>${icon("chevron-left")}</a>
        <a class="row" href="#/thanks"><span class="row-lead">${icon("mail-open")}</span><span><span class="row-title">نامه‌های تشکر</span><span class="row-sub">${fa(S.impact.thanks)} نامه</span></span>${icon("chevron-left")}</a>
        <a class="row" href="#/companion"><span class="row-lead">${icon("shield-check")}</span><span><span class="row-title">همراه مورد اعتماد</span><span class="row-sub">${S.companion ? esc(S.companion.name) : "هنوز تعیین نشده"}</span></span>${icon("chevron-left")}</a>
        <a class="row" href="#/settings"><span class="row-lead">${icon("settings")}</span><span><span class="row-title">تنظیمات</span><span class="row-sub">اندازه‌ی نوشته، کنتراست، یادآوری</span></span>${icon("chevron-left")}</a>
        <a class="row" href="#/safety"><span class="row-lead">${icon("life-buoy")}</span><span><span class="row-title">راهنمای قرار امن و حق‌الزحمه</span><span class="row-sub">پیش از هر دیدار</span></span>${icon("chevron-left")}</a>
      </div>
    </main>${tabbar("me")}`;
  };

  V.profession = () => { const u = U(); return `${appbar("شناسنامه‌ی حرفه‌ای")}
    <main class="screen no-tab" id="main">
      <div class="stack-3"><h1 class="t-title" tabindex="-1">شناسنامه‌ی حرفه‌ای</h1><p class="t-2">سازمان‌ها پیش از دعوت از شما همین را می‌بینند. شماره‌ی تلفن در آن نیست.</p></div>
      <div class="field"><label class="field-label" for="pr-role">آخرین سمت یا کاری که با آن شناخته می‌شدید</label><input class="input" id="pr-role" value="${esc(u.role || "")}" placeholder="مثلاً سرپرست کارگاه برق"></div>
      <div class="field"><label class="field-label" for="pr-field">زمینه‌ی کاری</label><select class="select" id="pr-field">${D.fields.map((x) => `<option value="${x.id}" ${u.field === x.id ? "selected" : ""}>${x.label}</option>`).join("")}</select></div>
      <div class="field"><label class="field-label" for="pr-years">سال‌های سابقه</label><select class="select" id="pr-years">${Array.from({ length: 60 }, (_, i) => `<option value="${i + 1}" ${u.years === i + 1 ? "selected" : ""}>${fa(i + 1)} سال</option>`).join("")}</select></div>
      <div class="field"><label class="field-label" for="pr-ab">چه کارهایی را خوب بلدید؟</label><input class="input" id="pr-ab" value="${esc(u.abilities || "")}" placeholder="با ویرگول جدا کنید"></div>
      <div class="stack-2"><b>قالب‌های همکاری</b>${formatChips(u.formats || [], "pr-format")}</div>
    </main>
    <div class="cta-bar"><button class="btn btn-lg btn-block" data-act="save-pro">ذخیره‌ی شناسنامه</button></div>`; };

  V.offer = () => `${appbar("تجربه‌ام را بگویم")}
    <main class="screen no-tab" id="main">
      <div class="stack-3"><h1 class="t-title" tabindex="-1">چه کاری را خوب بلدید که دیگران به آن نیاز دارند؟</h1><p class="t-2">دکمه را بزنید و آرام بگویید. لازم نیست تایپ کنید. بعد از گفتن، متن را می‌بینید و می‌توانید درستش کنید.</p></div>
      <div class="rec"><button class="rec-btn" id="rec" data-act="rec" aria-label="شروع ضبط">${icon("mic")}</button><div class="wave" id="wave" hidden aria-hidden="true">${[30, 70, 100, 60, 85, 40, 75].map((h, k) => `<i style="height:${h}%;animation-delay:${k / 10}s"></i>`).join("")}</div><b id="rec-st" aria-live="polite">برای شروع، دکمه را بزنید</b><span class="t-caption">مثال: «سی سال حسابدار بودم و می‌توانم دفتر حساب کسب‌وکارهای کوچک را راه بیندازم.»</span></div>
      <div class="field"><label class="field-label" for="sk-title">عنوان کوتاه</label><input class="input" id="sk-title" placeholder="مثلاً راه‌اندازی دفتر حساب"></div>
      <div class="field"><label class="field-label" for="sk-text">توضیح</label><textarea class="textarea" id="sk-text" placeholder="یا همین‌جا بنویسید"></textarea></div>
      <div class="stack-2"><b>چطور ترجیح می‌دهید؟</b><div class="chips" role="radiogroup" aria-label="شیوه">${["حضوری در محله", "تلفنی", "از خانه"].map((x, k) => `<button class="chip" role="radio" aria-checked="${k === 0}" data-act="fmt" data-v="${x}">${x}</button>`).join("")}</div></div>
      <span id="sk-err" class="field-error" hidden>${icon("circle-alert")}<span>عنوان و توضیح را بگویید یا بنویسید.</span></span>
    </main>
    <div class="cta-bar"><button class="btn btn-lg btn-block" data-act="make-skill">ساختن کارت توانمندی</button></div>`;

  V.schedule = () => {
    const ag = agenda();
    const shown = selDay === null ? ag : ag.filter((x) => x.off === selDay);
    return `${appbar("برنامه‌ی من")}
    <main class="screen no-tab" id="main">
      <h1 class="t-title" tabindex="-1">برنامه‌ی من</h1>
      <div class="days" role="group" aria-label="هفت روز پیش رو">${Array.from({ length: 7 }, (_, k) => `<button class="day ${ag.some((x) => x.off === k) ? "has" : ""}" data-act="day" data-v="${k}" aria-pressed="${selDay === k}" aria-label="${dateLabel(k)}${ag.some((x) => x.off === k) ? "، قرار دارید" : ""}"><small aria-hidden="true">${fmt(day(k), { weekday: "narrow" })}</small><b aria-hidden="true">${dayNum(k)}</b></button>`).join("")}</div>
      <p class="t-caption" aria-live="polite">${selDay === null ? "همه‌ی هفته · برای دیدن یک روز، آن را لمس کنید" : `${dateLabel(selDay)} · لمس دوباره، همه‌ی هفته`}</p>
      ${shown.length ? `<div class="list">${shown.map(agendaRow).join("")}</div>` : `<div class="empty">${icon("calendar-plus")}<b class="t-title-sm">${selDay === null ? "برنامه‌ای ندارید" : "در این روز قراری ندارید"}</b><a class="btn btn-secondary" href="#/opps">دیدن فرصت‌ها</a></div>`}
      ${S.companion?.seeSchedule ? `<p class="t-caption">${esc(S.companion.name)} هم این برنامه را می‌بیند.</p>` : ""}
    </main>
    <div class="cta-bar"><a class="btn btn-lg btn-secondary btn-block" href="#/opps">${icon("plus")}افزودن فرصت</a></div>`;
  };

  V.thanks = () => `${appbar("نامه‌های تشکر")}
    <main class="screen plain" id="main"><h1 class="t-title" tabindex="-1">کسانی که از شما ممنون‌اند</h1>
      ${S.impact.thanks ? D.thanks.slice(0, S.impact.thanks).map((t) => `<div class="note-card"><blockquote>«${esc(t.text)}»</blockquote><span class="t-caption">${esc(t.from)}، ${esc(t.role)} · ${dateLabel(-t.daysAgo)}</span></div>`).join("")
        : `<div class="empty">${icon("mail")}<b class="t-title-sm">هنوز نامه‌ای نرسیده</b><span class="t-2">پس از نخستین مشارکت، نامه‌ها اینجا می‌آیند.</span></div>`}</main>`;

  V.notifications = () => {
    const ag = agenda()[0];
    return `${appbar("اعلان‌ها")}
    <main class="screen plain" id="main"><h1 class="t-title" tabindex="-1">اعلان‌ها</h1><div class="list">
      ${ag ? `<a class="row" href="#/${ag.kind === "opp" ? "opp" : "circle"}/${ag.id}"><span class="row-lead">${icon("alarm-clock")}</span><span><span class="row-title">یادآوری: ${esc(ag.title)}</span><span class="row-sub">${esc(dateLabel(ag.off))} · ${esc(ag.time)}</span></span></a>` : ""}
      <a class="row" href="#/thanks"><span class="row-lead">${icon("mail-open")}</span><span><span class="row-title">نامه‌ی تشکر تازه</span><span class="row-sub">${esc(D.thanks[0].from)}</span></span></a>
      <a class="row" href="#/opps"><span class="row-lead">${icon("sparkles")}</span><span><span class="row-title">${fa(newOpps())} فرصت تازه در زمینه‌ی ${esc(fieldOf(U().field).label)}</span><span class="row-sub">نزدیک به تجربه‌ی شما</span></span></a>
    </div></main>`;
  };

  V.settings = () => `${appbar("تنظیمات")}
    <main class="screen plain" id="main"><h1 class="t-title" tabindex="-1">تنظیمات</h1>
      <section class="stack-3"><b>اندازه‌ی نوشته</b><div class="segmented" role="tablist" aria-label="اندازه‌ی نوشته">${[["base", "عادی"], ["lg", "بزرگ"], ["xl", "خیلی بزرگ"]].map(([k, l]) => `<button role="tab" aria-selected="${S.settings.scale === k}" data-act="scale" data-v="${k}">${l}</button>`).join("")}</div></section>
      <div class="list" style="padding-inline:var(--sp-5)">
        <button class="switch" role="switch" aria-checked="${S.settings.contrast}" data-act="contrast"><span><b>کنتراست بالا</b><span class="t-caption" style="display:block">سیاه و سفید خالص، مرزهای پررنگ‌تر</span></span><span class="switch-track"></span></button>
        <hr class="hr"><button class="switch" role="switch" aria-checked="${S.settings.sms}" data-act="sms"><span><b>یادآوری پیامکی</b><span class="t-caption" style="display:block">برای کسانی که اعلان اپ را نمی‌بینند</span></span><span class="switch-track"></span></button>
        <hr class="hr"><button class="switch" role="switch" aria-checked="${S.settings.read}" data-act="readpref"><span><b>دکمه‌ی «برایم بخوان» در همه‌ی صفحه‌ها</b></span><span class="switch-track"></span></button>
      </div>
      <div class="list"><a class="row" href="#/companion"><span class="row-lead">${icon("shield-check")}</span><span><span class="row-title">همراه مورد اعتماد</span><span class="row-sub">${S.companion ? esc(S.companion.name) : "تعیین نشده"}</span></span>${icon("chevron-left")}</a>
        <a class="row" href="#/safety"><span class="row-lead">${icon("lock")}</span><span><span class="row-title">حریم خصوصی</span><span class="row-sub">شماره‌ی شما به هیچ سازمانی داده نمی‌شود</span></span>${icon("chevron-left")}</a></div>
      <button class="btn btn-danger btn-block" data-act="reset">خروج و پاک کردن اطلاعات این گوشی</button>
      <p class="demo-note">نسخه‌ی نمونه · پروژه‌ی پایان‌نامه</p>
    </main>`;

  V.companion = () => `${appbar("همراه مورد اعتماد")}
    <main class="screen no-tab" id="main">
      <div class="stack-3"><h1 class="t-title" tabindex="-1">کسی که در صورت نیاز کمکتان کند</h1><p class="t-2">فرزند، همسر یا دوستی که به او اعتماد دارید. او فقط چیزهایی را می‌بیند که شما اجازه بدهید و هر وقت بخواهید، دسترسی‌اش را برمی‌دارید.</p></div>
      <div class="alert alert-warning">${icon("info")}<span><span class="alert-title">نمونه‌ی نمایشی</span>چیزی فرستاده نمی‌شود. شماره‌ی واقعی وارد نکنید؛ مثلاً ۰۹۱۲۰۰۰۰۰۰۰ بنویسید.</span></div>
      <div class="field"><label class="field-label" for="cmp-n">نام</label><input class="input" id="cmp-n" value="${esc(S.companion?.name || "")}" placeholder="مثلاً مینا (دخترم)"></div>
      <div class="field"><label class="field-label" for="cmp-p">شماره‌ی همراه</label><input class="input input-ltr" id="cmp-p" type="tel" inputmode="numeric" value="${esc(fa(S.companion?.phone || ""))}" placeholder="۰۹۱۲ ۰۰۰ ۰۰۰۰"></div>
      <div class="list" style="padding-inline:var(--sp-5)">
        <button class="switch" role="switch" aria-checked="${S.companion?.seeSchedule ?? true}" data-act="cmp-s"><span><b>برنامه‌ی قرارهایم را ببیند</b></span><span class="switch-track"></span></button><hr class="hr">
        <button class="switch" role="switch" aria-checked="${S.companion?.help ?? true}" data-act="cmp-h"><span><b>وقتی «کمک» را زدم، به او پیام برود</b></span><span class="switch-track"></span></button>
      </div>
      <span id="cmp-err" class="field-error" hidden>${icon("circle-alert")}<span>نام و شماره‌ی ۱۱ رقمی را بنویسید.</span></span>
    </main>
    <div class="cta-bar"><button class="btn btn-lg btn-block" data-act="save-companion">ذخیره</button></div>`;

  V.safety = () => `${appbar("راهنما")}
    <main class="screen plain" id="main"><h1 class="t-title" tabindex="-1">قرار امن و حق‌الزحمه</h1>
      <section class="stack-3"><div class="sec"><h2>پیش از هر دیدار</h2></div><ul class="todo">
        <li>همه‌ی سازمان‌های «${BR().name}» پیش از انتشار فرصت، توسط هماهنگ‌کننده‌ی محله بررسی و «تأییدشده» می‌شوند.</li>
        <li>دیدارها در سرای محله، مدرسه، کتابخانه یا مکان عمومی است؛ نه در خانه‌ی کسی.</li>
        <li>هیچ‌کس حق ندارد از شما پول، رمز کارت، کد پیامکی یا مدارک شخصی بخواهد.</li>
        <li>اگر چیزی درست به نظر نرسید، دکمه‌ی «گزارش یک مشکل» را بزنید یا با پشتیبان تماس بگیرید.</li></ul></section>
      <section class="stack-3"><div class="sec"><h2>درباره‌ی حق‌الزحمه</h2></div>
        <p>«${BR().name}» هیچ پولی را جابه‌جا نمی‌کند و از حق‌الزحمه‌ی شما سهمی برنمی‌دارد؛ پرداخت مستقیم میان شما و سازمان است. همکاری‌ها ساعتی و پروژه‌ای‌اند و رابطه‌ی استخدامی ایجاد نمی‌کنند.</p>
        <div class="alert alert-warning">${icon("triangle-alert")}<span>قوانین صندوق‌ها درباره‌ی کار پس از بازنشستگی متفاوت است. اگر بیمه‌ی تازه برایتان رد شود، ممکن است مستمری اثر ببیند. پیش از کار منظم با حق‌الزحمه، با صندوق خود یا پشتیبان «از نو» مشورت کنید.</span></div></section>
      <button class="btn btn-block" data-act="help">${icon("phone")}پرسیدن از پشتیبان</button>
    </main>`;

  V.notfound = () => `${appbar("پیدا نشد")}<main class="screen plain" id="main"><div class="empty">${icon("map")}<h1 class="t-title-sm" tabindex="-1">این صفحه پیدا نشد</h1><a class="btn" href="#/home">بازگشت به امروز</a></div></main>`;

  /* ---------- router ---------- */
  const routes = [
    [/^$/, () => (S.onboarded ? (location.replace("#/home"), "") : V.welcome())],
    [/^welcome$/, () => (S.onboarded && !S.guest ? (location.replace("#/home"), "") : V.welcome())],
    [/^saved$/, V.saved],
    [/^login$/, V.login], [/^otp$/, V.otp], [/^ob\/name$/, V.obName], [/^ob\/field$/, V.obField], [/^ob\/goal$/, V.obGoal], [/^ob\/time$/, V.obTime], [/^ob\/done$/, V.obDone],
    [/^home$/, V.home], [/^opps$/, V.opps], [/^opp\/(\w+)$/, V.opp], [/^opp\/(\w+)\/confirm$/, V.confirm], [/^opp\/(\w+)\/done$/, V.committed],
    [/^circles$/, V.circles], [/^circle\/([\w-]+)$/, V.circle], [/^circle-new$/, V.circleNew],
    [/^ideas$/, V.ideas], [/^idea\/([\w-]+)$/, V.idea], [/^idea-new$/, V.ideaNew],
    [/^me$/, V.me], [/^offer$/, V.offer], [/^profession$/, V.profession], [/^schedule$/, V.schedule], [/^thanks$/, V.thanks], [/^notifications$/, V.notifications],
    [/^settings$/, V.settings], [/^companion$/, V.companion], [/^safety$/, V.safety],
  ];
  const guarded = /^(home|saved|opps|opp|circles|circle|ideas|idea|me|offer|profession|schedule|thanks|notifications|settings|companion)/;
  let lastPath = null, selDay = null;
  function render() {
    const path = location.hash.replace(/^#\/?/, "");
    if (!S.onboarded && guarded.test(path)) { location.replace("#/welcome"); return; }
    let html = null;
    for (const [re, fn] of routes) { const m = path.match(re); if (m) { html = fn(m[1]); break; } }
    if (html === "") return;
    const same = path === lastPath;
    if (!same) { selDay = null; closeOverlay(); }
    const had = same && $app.contains(document.activeElement) ? document.activeElement : null;
    const again = had && (had.id ? `#${had.id}` : had.dataset.act ? `[data-act="${had.dataset.act}"]${had.dataset.v !== undefined ? `[data-v="${had.dataset.v}"]` : ""}` : null);
    $app.innerHTML = `<div class="shell">${html ?? V.notfound()}</div>`;
    // wide screens keep the side menu on inner pages too
    if (S.onboarded && !/^($|welcome|login|otp|ob\/)/.test(path) && !$app.querySelector(".tabbar")) {
      const sec = /^(opp|saved)/.test(path) ? "opps" : /^circle/.test(path) ? "circles" : /^idea/.test(path) ? "ideas" : /^(notifications|schedule)/.test(path) ? "home" : "me";
      $app.firstElementChild.insertAdjacentHTML("beforeend", tabbar(sec).replace('class="tabbar"', 'class="tabbar wide-only"'));
    }
    const main = $app.querySelector("main");
    if (S.settings.read && main && !main.querySelector('[data-act="read"]')) main.insertAdjacentHTML("afterbegin", `<button class="btn btn-ghost btn-sm read-btn" data-act="read">${icon("volume-2")}این صفحه را برایم بخوان</button>`);
    try { window.lucide && lucide.createIcons(); } catch (e) {}
    if (path !== lastPath) { window.scrollTo(0, 0); const h = $app.querySelector("h1"); h && h.focus({ preventScroll: true }); const tt = h ? h.innerText.replace(/\s+/g, " ").trim() : BR().name; document.title = tt === BR().name ? tt : `${tt} · ${BR().name}`; }
    window.Motion?.enter($app, path, path !== lastPath);
    if (again) $app.querySelector(again)?.focus({ preventScroll: true });
    lastPath = path;
  }
  // number each history entry so "back" never leaves the app
  let depth = 0;
  if (history.state?.n === undefined) history.replaceState({ n: 0 }, ""); else depth = history.state.n;
  window.addEventListener("hashchange", () => {
    if (history.state?.n === undefined) history.replaceState({ n: ++depth }, ""); else depth = history.state.n;
    render();
  });
  const go = (p) => { location.hash = "#/" + p; };

  /* ---------- toast / help / dialog ---------- */
  let toastT;
  function toast(msg, undo) {
    document.querySelector(".toast")?.remove();
    const t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status");
    t.innerHTML = `${icon("circle-check")}<span>${esc(msg)}</span>${undo ? `<button class="btn btn-ghost">بازگرداندن</button>` : ""}`;
    document.body.appendChild(t); try { lucide.createIcons(); } catch (e) {}
    if (undo) t.querySelector("button").onclick = () => { undo(); t.remove(); };
    clearTimeout(toastT); toastT = setTimeout(() => t.remove(), 6000);
  }
  function overlay(inner, cls = "sheet", label = "کمک") {
    closeOverlay();
    const prev = document.activeElement;
    const w = document.createElement("div"); w.id = "ovl";
    w.innerHTML = `<div class="scrim" data-act="close"></div><div class="${cls}" role="dialog" aria-modal="true" aria-label="${label}" tabindex="-1">${cls === "sheet" ? '<div class="sheet-grip"></div>' : ""}${inner}</div>`;
    w._prev = prev; document.body.appendChild(w); $app.inert = true; try { lucide.createIcons(); } catch (e) {}
    w.querySelector('[role="dialog"]').focus();
  }
  function closeOverlay() { const w = document.getElementById("ovl"); if (w) { const p = w._prev; w.id = ""; w.classList.add("closing"); $app.inert = false; setTimeout(() => w.remove(), 220); p && p.focus && p.focus(); } }
  function openHelp() {
    overlay(`<div class="stack"><h2 class="t-title">چطور کمکتان کنیم؟</h2>
      <button class="btn btn-lg btn-block" data-act="demo-call">${icon("phone")}تماس با پشتیبان</button>
      <span class="t-caption" style="text-align:center">شماره‌ی نمونه: <span class="ltr">۰۲۱ ۰۰۰۰ ۰۰۰۰</span> · در نسخه‌ی واقعی هر روز ۸ تا ۲۰</span>
      <button class="btn btn-secondary btn-block" data-act="read">${icon("volume-2")}این صفحه را برایم بخوان</button>
      <button class="btn btn-secondary btn-block" data-act="msg-companion">${icon("send")}پیام به همراهم${S.companion ? ` (${esc(S.companion.name)})` : ""}</button>
      <button class="btn btn-ghost" data-act="close">بستن</button></div>`);
  }
  function speak() {
    const main = document.getElementById("main"); const txt = main ? main.innerText : "";
    if (!("speechSynthesis" in window)) return toast("خواندن صوتی روی این دستگاه در دسترس نیست");
    const v = speechSynthesis.getVoices().find((x) => /^fa/i.test(x.lang));
    if (!v) return toast("صدای فارسی روی این دستگاه نصب نیست؛ از پشتیبان کمک بگیرید");
    const u = new SpeechSynthesisUtterance(txt); u.voice = v; u.lang = v.lang; u.rate = .9; speechSynthesis.cancel(); speechSynthesis.speak(u);
  }

  /* ---------- actions ---------- */
  let recTimer = null, recSec = 0, fmtChoice = "حضوری در محله";
  const showErr = (id, show) => { const e = document.getElementById(id); if (e) e.hidden = !show; };
  const actions = {
    back: () => (history.state?.n > 0 ? history.back() : go("home")),
    help: openHelp, close: closeOverlay, read: () => { closeOverlay(); speak(); },
    "msg-companion": () => { closeOverlay(); if (!S.companion) return go("companion");
      toast(S.companion.help === false ? "پیام به همراه خاموش است. از «همراه مورد اعتماد» روشنش کنید" : `نمونه‌ی نمایشی: در نسخه‌ی واقعی پیام کمک برای ${S.companion.name} می‌رود`); },
    "call-host": (el) => { const o = byId(D.opportunities, el.dataset.id); toast(`نمونه‌ی نمایشی: در نسخه‌ی واقعی با ${o.contact} تماس می‌گیرید`); },
    "done-opp": (el) => {
      const o = byId(D.opportunities, el.dataset.id), before = { ...S.impact };
      S.commits = S.commits.filter((x) => x !== o.id); S.done.push(o.id); S.impact.hours += o.hours; S.impact.people += 1; save(); render();
      toast(`${fa(o.hours)} ساعت به اثر شما اضافه شد`, () => { S.done = S.done.filter((x) => x !== o.id); S.commits.push(o.id); S.impact = before; save(); render(); });
    },
    day: (el) => { const k = Number(el.dataset.v); selDay = selDay === k ? null : k; render(); },
    "demo-call": () => toast("این نمونه‌ی نمایشی است و تماسی برقرار نمی‌شود"),
    demo: () => { loadDemo(); go("home"); },
    scale: (el) => { S.settings.scale = el.dataset.v; save(); applySettings(); render(); },
    contrast: (el) => { S.settings.contrast = !S.settings.contrast; save(); applySettings(); el.setAttribute("aria-checked", String(S.settings.contrast)); },
    sms: (el) => { S.settings.sms = !S.settings.sms; save(); el.setAttribute("aria-checked", String(S.settings.sms)); },
    readpref: (el) => { S.settings.read = !S.settings.read; save(); el.setAttribute("aria-checked", String(S.settings.read)); },
    "send-code": () => {
      const v = toEn(document.getElementById("phone").value).replace(/\D/g, "");
      const ok = /^09\d{9}$/.test(v); showErr("phone-err", !ok);
      const inp = document.getElementById("phone"); inp.setAttribute("aria-invalid", String(!ok)); inp.closest(".field").classList.toggle("is-error", !ok);
      if (!ok) return inp.focus();
      S.draft.phone = v; save(); go("otp");
    },
    "call-code": () => toast("نمونه‌ی نمایشی: در نسخه‌ی واقعی یک تماس خودکار کد را می‌خواند"),
    verify: () => { const v = toEn(document.getElementById("otp").value).replace(/\D/g, ""); const ok = v.length === 5; showErr("otp-err", !ok); if (ok) go("ob/name"); else document.getElementById("otp").focus(); },
    title: (el) => { S.draft.title = el.dataset.v; save(); render(); },
    field: (el) => { S.draft.field = el.dataset.v; save(); render(); },
    yrs: (el) => { S.draft.years = Math.max(1, Math.min(60, S.draft.years + Number(el.dataset.d))); save(); document.getElementById("yrs").textContent = fa(S.draft.years) + " سال"; },
    goal: (el) => { const g = el.dataset.v, a = S.draft.goals; S.draft.goals = a.includes(g) ? a.filter((x) => x !== g) : a.concat(g); save(); render(); },
    "ob-format": (el) => { const f = el.dataset.v, a = S.draft.formats; S.draft.formats = a.includes(f) ? a.filter((x) => x !== f) : a.concat(f); save(); el.setAttribute("aria-checked", String(!a.includes(f))); },
    "pr-format": (el) => { el.setAttribute("aria-checked", String(el.getAttribute("aria-checked") !== "true")); },
    "save-pro": () => { Object.assign(S.user, { role: document.getElementById("pr-role").value.trim(), abilities: document.getElementById("pr-ab").value.trim(), field: document.getElementById("pr-field").value, years: Number(document.getElementById("pr-years").value),
      formats: [...document.querySelectorAll('[data-act="pr-format"][aria-checked="true"]')].map((c) => c.dataset.v) }); save(); go("me"); toast("شناسنامه ذخیره شد. پیشنهادها با آن هماهنگ می‌شوند"); },
    slot: (el) => { const k = el.dataset.v; S.draft.slots[k] = !S.draft.slots[k]; save(); el.setAttribute("aria-pressed", String(!!S.draft.slots[k])); el.innerHTML = S.draft.slots[k] ? icon("check") : ""; try { lucide.createIcons(); } catch (e) {} },
    range: (el) => { S.draft.range = el.dataset.v; save(); render(); },
    "ob-next": (el) => {
      const s = Number(el.dataset.step);
      if (s === 1) { const n = document.getElementById("nm").value.trim(); if (!n) { document.getElementById("nm").focus(); document.getElementById("nm").closest(".field").classList.add("is-error"); return; } S.draft.name = n; save(); go("ob/field"); }
      if (s === 2) { if (!S.draft.field) return showErr("ob-err", true); go("ob/goal"); }
      if (s === 3) { if (!S.draft.goals.length) return showErr("ob-err", true); go("ob/time"); }
      if (s === 4) { S.draft.district = Number(document.getElementById("dist").value); save(); go("ob/done"); }
    },
    finish: () => { S.user = { ...S.draft }; S.onboarded = true; if (S.guest) { S.guest = false; S.commits = []; S.circles = []; S.ideasJoined = []; S.skills = []; S.saved = []; S.done = []; S.companion = null; S.impact = { hours: 0, people: 0, thanks: 0 }; } save(); go("home"); },
    "start-own": () => { S.draft = fresh().draft; save(); go("welcome"); },
    otype: (el) => { S.ui.oppType = el.dataset.v; save(); render(); },
    near: () => { S.ui.near = !S.ui.near; save(); render(); },
    time: () => { S.ui.time = !S.ui.time; save(); render(); },
    "clear-filter": () => { S.ui = { oppType: "all", mode: "all", near: false, time: false }; save(); render(); },
    save: (el) => { const id = location.hash.split("/")[2]; const on = !S.saved.includes(id); S.saved = on ? S.saved.concat(id) : S.saved.filter((x) => x !== id); save(); el.setAttribute("aria-pressed", String(on)); window.Motion?.pop(el); toast(on ? "برای بعد ذخیره شد" : "از ذخیره‌ها برداشته شد"); },
    report: () => toast("نمونه‌ی نمایشی: در نسخه‌ی واقعی گزارش به هماهنگ‌کننده‌ی محله می‌رسد"),
    commit: (el) => { const id = el.dataset.id; if (el.classList.contains("is-loading")) return; el.classList.add("is-loading"); el.setAttribute("aria-busy", "true");
      setTimeout(() => { if (!S.commits.includes(id)) S.commits.push(id); save(); try { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(12); } catch (e) {} go(`opp/${id}/done`); }, window.Motion?.reduce() ? 0 : 650); },
    cancel: (el) => {
      const id = el.dataset.id;
      overlay(`<h2 class="t-title-sm">مطمئن هستید که نمی‌توانید بیایید؟</h2><p>به سازمان خبر می‌دهیم. این کار هیچ اثر منفی روی پرونده‌ی شما ندارد.</p>
        <button class="btn btn-danger btn-block" data-act="cancel-yes" data-id="${id}">بله، نمی‌توانم بیایم</button><button class="btn btn-secondary btn-block" data-act="close">نه، می‌آیم</button>`, "dialog", "تأیید انصراف");
    },
    "cancel-yes": (el) => { const id = el.dataset.id; S.commits = S.commits.filter((x) => x !== id); save(); closeOverlay(); render(); toast("به سازمان خبر دادیم. ممنون که اطلاع دادید", () => { S.commits.push(id); save(); render(); }); },
    share: async () => { const o = byId(D.opportunities, location.hash.split("/")[2]); const text = `من در «${BR().name}» ثبت‌نام کردم: ${o?.title || ""}، ${o ? dateLabel(o.inDays) : ""}.`;
      try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { return; } toast("متن پیام آماده شد؛ در پیام‌رسان بفرستید"); },
    join: (el) => { S.circles.push(el.dataset.id); save(); render(); toast("عضو حلقه شدید. دیدار بعدی در برنامه‌ی شماست"); },
    leave: (el) => { const id = el.dataset.id; S.circles = S.circles.filter((x) => x !== id); save(); render(); toast("از حلقه خارج شدید", () => { S.circles.push(id); save(); render(); }); },
    "make-circle": () => { const n = document.getElementById("cn").value.trim(), w = document.getElementById("cw").value.trim(), p = document.getElementById("cp").value.trim();
      if (!n || !w) return showErr("cn-err", true);
      const id = "m" + Date.now(); S.myCircles.push({ id, title: n, when: w, place: p || "به‌زودی", members: 1, district: U().district, icon: "users", about: "حلقه‌ای که شما راه انداختید.", host: address() }); S.circles.push(id); save(); go(`circle/${id}`); toast("حلقه ساخته شد. هماهنگ‌کننده‌ی محله تماس می‌گیرد"); },
    "join-idea": (el) => { S.ideasJoined.push(el.dataset.id); save(); render(); toast("شما هم هستید. وقتی گروه کامل شد خبرتان می‌کنیم"); },
    "unjoin-idea": (el) => { S.ideasJoined = S.ideasJoined.filter((x) => x !== el.dataset.id); save(); render(); },
    "make-idea": () => { const t = document.getElementById("it").value.trim(), p = document.getElementById("ip").value.trim(), q = document.getElementById("iq").value.trim(); const n = Number(toEn(document.getElementById("in").value)) || 6;
      if (!t || !p) return showErr("in-err", true);
      const id = "u" + Date.now(); S.myIdeas.unshift({ id, title: t, by: U().name, have: 0, need: n, district: U().district, problem: p, plan: q || "هنوز در حال شکل گرفتن است.", needs: ["داوطلب"] }); S.ideasJoined.push(id); save(); go(`idea/${id}`); toast("ایده‌تان منتشر شد"); },
    rec: () => {
      const b = document.getElementById("rec"), st = document.getElementById("rec-st"), w = document.getElementById("wave");
      if (!recTimer) { recSec = 0; b.classList.add("is-rec"); b.setAttribute("aria-label", "پایان ضبط"); b.innerHTML = icon("square"); w.hidden = false; try { lucide.createIcons(); } catch (e) {}
        st.textContent = "در حال گوش دادن… ۰:۰۰"; recTimer = setInterval(() => { recSec++; st.textContent = `در حال گوش دادن… ۰:${fa(String(recSec).padStart(2, "0"))}`; }, 1000); }
      else { clearInterval(recTimer); recTimer = null; b.classList.remove("is-rec"); b.setAttribute("aria-label", "ضبط دوباره"); b.innerHTML = icon("mic"); w.hidden = true; try { lucide.createIcons(); } catch (e) {}
        st.textContent = "گفته‌ی شما به متن تبدیل شد؛ اگر لازم است درستش کنید";
        const f = fieldOf(U().field);
        document.getElementById("sk-title").value ||= `همراهی در ${f.label}`;
        document.getElementById("sk-text").value ||= `${fa(U().years)} سال در ${f.label} کار کرده‌ام. می‌توانم به جوان‌ها و کسب‌وکارهای کوچک محله کمک کنم که اشتباه‌های رایج را تکرار نکنند.`; }
    },
    fmt: (el) => { fmtChoice = el.dataset.v; el.parentElement.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-checked", String(c === el))); },
    "make-skill": () => { const t = document.getElementById("sk-title").value.trim(), x = document.getElementById("sk-text").value.trim(); if (!t || !x) return showErr("sk-err", true);
      S.skills.unshift({ title: t, format: fmtChoice, text: x }); save(); go("me"); toast("کارت توانمندی ساخته شد. فرصت‌های مرتبط را برایتان می‌فرستیم"); },
    "cmp-s": (el) => { el.setAttribute("aria-checked", String(el.getAttribute("aria-checked") !== "true")); },
    "cmp-h": (el) => { el.setAttribute("aria-checked", String(el.getAttribute("aria-checked") !== "true")); },
    "save-companion": () => { const n = document.getElementById("cmp-n").value.trim(), p = toEn(document.getElementById("cmp-p").value).replace(/\D/g, "");
      if (!n || !/^09\d{9}$/.test(p)) return showErr("cmp-err", true);
      S.companion = { name: n, phone: p, seeSchedule: document.querySelector('[data-act="cmp-s"]').getAttribute("aria-checked") === "true", help: document.querySelector('[data-act="cmp-h"]').getAttribute("aria-checked") === "true" }; save(); go("me"); toast(`${n} همراه مورد اعتماد شماست`); },
    reset: () => overlay(`<h2 class="t-title-sm">همه‌ی اطلاعات این گوشی پاک شود؟</h2><p>پرونده، برنامه و تنظیمات از این گوشی حذف می‌شود.</p><button class="btn btn-danger btn-block" data-act="reset-yes">بله، پاک شود</button><button class="btn btn-secondary btn-block" data-act="close">نه</button>`, "dialog", "تأیید پاک کردن"),
    "reset-yes": () => { try { localStorage.removeItem(KEY); } catch (e) {} S = fresh(); applySettings(); closeOverlay(); go("welcome"); },
  };
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]"); if (!el) return;
    const fn = actions[el.dataset.act]; if (!fn) return;
    e.preventDefault(); const { act, v } = el.dataset; fn(el);
    if (v !== undefined) window.Motion?.pop(document.querySelector(`[data-act="${act}"][data-v="${v}"]`));
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeOverlay(); });
  document.addEventListener("input", (e) => {
    if (e.target.id === "nm") { S.draft.name = e.target.value; const p = document.getElementById("addr-prev"); if (p) p.textContent = e.target.value.trim() ? `در «${BR().name}» شما را «${address(S.draft)}» صدا می‌کنیم.` : "نامتان را بنویسید تا ببینید چطور صدایتان می‌کنیم."; e.target.closest(".field").classList.remove("is-error"); }
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "mode-filter") { S.ui.mode = e.target.value; save(); render(); document.getElementById("mode-filter")?.focus(); }
  });
  document.addEventListener("submit", (e) => { e.preventDefault(); actions["send-code"](); });
  const net = () => document.body.classList.toggle("is-offline", !navigator.onLine);
  window.addEventListener("online", net); window.addEventListener("offline", net); net();

  // when shown inside the interactive mockup: obey the guide and report the current screen
  if (window.parent !== window) {
    const report = () => window.parent.postMessage({ aznow: "route", hash: location.hash.replace(/^#\/?/, "") || "home" }, "*");
    window.addEventListener("hashchange", report);
    window.addEventListener("message", (e) => {
      const m = e.data;
      if (e.source !== window.parent || !m || m.aznow !== "demo") return;
      const el = m.sel && document.querySelector(m.sel);
      if (m.do === "go") { closeOverlay(); if (location.hash === "#/" + m.hash) render(); else go(m.hash); }
      if (m.do === "reset") { loadDemo(); render(); }
      if (m.do === "settings") { Object.assign(S.settings, m.settings); save(); applySettings(); render(); }
      if (m.do === "spot") { document.querySelectorAll(".demo-spot").forEach((x) => x.classList.remove("demo-spot")); if (el) { el.classList.add("demo-spot"); el.scrollIntoView({ block: "center", behavior: "smooth" }); } }
      if (m.do === "click" && el) el.click();
      if (m.do === "value" && el) { el.value = m.value; el.dispatchEvent(new Event("change", { bubbles: true })); }
    });
    setTimeout(report, 0);
  }

  render();
  if (/[?&]sheet=help/.test(location.search)) setTimeout(openHelp, 60);
})();
