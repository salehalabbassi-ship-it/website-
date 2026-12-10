/* ===== NEXA — interactions ===== */
(function () {
  "use strict";

  /* ---------- Bilingual (EN / AR) ---------- */
  var HTML = {
    heroTitle: {
      en: 'From concept to<br />construction, built right',
      ar: 'من الفكرة إلى التنفيذ،<br />نبنيها بإتقان'
    }
  };
  var TITLE = {
    en: "NEXA Engineering: architecture, engineering and interior design",
    ar: "نكسا للهندسة: عمارة وهندسة وتصميم داخلي"
  };
  var root = document.documentElement;
  var langToggle = document.getElementById("langToggle");
  var heroTitle = document.getElementById("heroTitle");

  function applyLang(lang) {
    var isAr = lang === "ar";
    root.lang = lang;
    root.dir = isAr ? "rtl" : "ltr";
    document.title = TITLE[lang];

    document.querySelectorAll("[data-en]").forEach(function (el) {
      var val = el.getAttribute("data-" + lang);
      if (val !== null) el.textContent = val;
    });
    document.querySelectorAll("[data-en-ph]").forEach(function (el) {
      var val = el.getAttribute("data-" + lang + "-ph");
      if (val !== null) el.setAttribute("placeholder", val);
    });
    document.querySelectorAll("[data-en-alt]").forEach(function (el) {
      var val = el.getAttribute("data-" + lang + "-alt");
      if (val !== null) el.setAttribute("alt", val);
    });
    if (heroTitle) heroTitle.innerHTML = HTML.heroTitle[lang];
    if (langToggle) {
      langToggle.textContent = isAr ? "English" : "العربية";
      langToggle.setAttribute("aria-label", isAr ? "Switch to English" : "التبديل إلى العربية");
    }
    paintFrameRead();
    try { localStorage.setItem("nexa-lang", lang); } catch (e) {}
  }

  var savedLang = "en";
  try { savedLang = localStorage.getItem("nexa-lang") || "en"; } catch (e) {}
  applyLang(savedLang === "ar" ? "ar" : "en");

  if (langToggle) {
    langToggle.addEventListener("click", function () {
      applyLang(root.lang === "ar" ? "en" : "ar");
    });
  }

  /* ---------- Header shadow on scroll ---------- */
  var header = document.getElementById("header");
  var onScroll = function () { header.classList.toggle("scrolled", window.scrollY > 20); };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- Mobile menu ---------- */
  var toggle = document.getElementById("menuToggle");
  var nav = document.getElementById("nav");
  var closeMenu = function () {
    nav.classList.remove("open");
    toggle.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
  };
  toggle.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    toggle.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
  });
  nav.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", closeMenu); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });

  /* ---------- Reveal on scroll ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("visible"); io.unobserve(entry.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("visible"); });
  }

  /* ---------- Animated stat counters ---------- */
  var counters = document.querySelectorAll(".stat-num[data-count]");
  var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var runCounter = function (el) {
    var target = parseInt(el.dataset.count, 10) || 0;
    var suffix = el.dataset.suffix || "";
    if (prefersReduced) { el.textContent = target + suffix; return; }
    var duration = 1400, start = performance.now();
    var tick = function (now) {
      var p = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if ("IntersectionObserver" in window && counters.length) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { runCounter(entry.target); co.unobserve(entry.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { co.observe(el); });
  } else {
    counters.forEach(runCounter);
  }

  /* ---------- Contact form ---------- */
  var form = document.getElementById("contactForm");
  var note = document.getElementById("formNote");
  var EMAIL = "Info@ex-nexa.com";
  // Google Apps Script web app — saves each message to the NEXA spreadsheet and emails a copy.
  var ENDPOINT = "https://script.google.com/macros/s/AKfycbyMNeRrx026cIjVHtBzjvfA8ZZGplCjr8h5LMysmXtD67j4oEM5pctA901NW8foB7cQEQ/exec";

  var MSG = {
    invalid: { en: "Please fill in the required fields correctly.", ar: "يرجى تعبئة الحقول المطلوبة بشكل صحيح." },
    sending: { en: "Sending…", ar: "جارٍ الإرسال…" },
    sent: { en: "Thanks{n}! Your message has been sent. We’ll be in touch soon.", ar: "شكراً{n}! تم إرسال رسالتك، وسنتواصل معك قريباً." },
    tap: { en: "Almost done: tap here to send your message to " + EMAIL, ar: "خطوة أخيرة: اضغط هنا لإرسال رسالتك إلى " + EMAIL },
    failed: { en: "Couldn’t send automatically. Tap here to email us instead", ar: "تعذّر الإرسال تلقائياً. اضغط هنا لمراسلتنا عبر البريد" }
  };
  var t = function (key) { return MSG[key][root.lang === "ar" ? "ar" : "en"]; };

  var buildMailto = function (d) {
    var subject = encodeURIComponent("New enquiry from the NEXA website");
    var body = encodeURIComponent(
      "Name: " + d.name + "\nEmail: " + d.email +
      "\nProject type: " + (d.type || "-") + "\n\nMessage:\n" + d.message
    );
    return "mailto:" + EMAIL + "?subject=" + subject + "&body=" + body;
  };

  var showMailto = function (label, d, kind) {
    note.className = "form-note " + (kind || "success");
    var a = document.createElement("a");
    a.href = buildMailto(d);
    a.textContent = label;
    note.textContent = "";
    note.appendChild(a);
  };

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      note.className = "form-note";
      note.textContent = "";

      var valid = true;
      form.querySelectorAll("[required]").forEach(function (input) {
        var field = input.closest(".field");
        var ok = input.checkValidity();
        if (field) field.classList.toggle("invalid", !ok);
        if (!ok) valid = false;
      });
      if (!valid) {
        note.className = "form-note error";
        note.textContent = t("invalid");
        return;
      }

      // Honeypot: silently ignore bots
      if (form.botcheck && form.botcheck.checked) return;

      var data = {
        name: form.name.value.trim(),
        email: form.email.value.trim(),
        type: form.type.value,
        message: form.message.value.trim()
      };
      var first = data.name.split(" ")[0];
      var nameSuffix = first ? ", " + first : "";
      var configured = ENDPOINT && ENDPOINT.indexOf("script.google.com") !== -1;

      if (!configured) {
        // No backend connected yet — offer one-tap email to the studio.
        showMailto(t("tap"), data, "success");
        return;
      }

      note.className = "form-note";
      note.textContent = t("sending");
      var body = new URLSearchParams({
        name: data.name, email: data.email, type: data.type, message: data.message
      });
      // Posts to the Google Apps Script, which appends a spreadsheet row and emails a copy.
      // no-cors: the submission reaches the script; we treat a completed request as sent.
      fetch(ENDPOINT, { method: "POST", mode: "no-cors", body: body })
        .then(function () {
          note.className = "form-note success";
          note.textContent = t("sent").replace("{n}", nameSuffix);
          form.reset();
        })
        .catch(function () { showMailto(t("failed"), data, "error"); });
    });

    form.querySelectorAll("input, textarea, select").forEach(function (input) {
      input.addEventListener("input", function () {
        var f = input.closest(".field");
        if (f) f.classList.remove("invalid");
      });
    });
  }

  /* ---------- Project gallery lightbox ---------- */
  var shots = Array.prototype.slice.call(document.querySelectorAll(".shot"));
  var lb = document.getElementById("lightbox");
  if (shots.length && lb) {
    var lbImg = document.getElementById("lbImg");
    var lbCap = document.getElementById("lbCap");
    var lbCount = document.getElementById("lbCount");
    var lbButtons = [document.getElementById("lbClose"), document.getElementById("lbPrev"), document.getElementById("lbNext")];
    var LB_LABEL = {
      en: ["Close", "Previous image", "Next image", "Project image viewer"],
      ar: ["إغلاق", "الصورة السابقة", "الصورة التالية", "عارض صور المشروع"]
    };
    var current = 0, opener = null;
    var pad = function (n) { return n < 10 ? "0" + n : String(n); };

    var show = function (i) {
      current = (i + shots.length) % shots.length;
      var shot = shots[current];
      var thumb = shot.querySelector("img");
      var cap = shot.querySelector(".shot-cap");
      lbImg.src = shot.getAttribute("data-full");
      lbImg.alt = thumb ? thumb.alt : "";
      lbCap.textContent = cap ? cap.textContent : "";
      lbCount.textContent = pad(current + 1) + " / " + pad(shots.length);
    };
    var openLb = function (i) {
      var labels = LB_LABEL[root.lang === "ar" ? "ar" : "en"];
      lbButtons.forEach(function (b, n) { b.setAttribute("aria-label", labels[n]); });
      lb.setAttribute("aria-label", labels[3]);
      opener = shots[i];
      show(i);
      lb.hidden = false;
      document.body.style.overflow = "hidden";
      lbButtons[0].focus();
    };
    var closeLb = function () {
      lb.hidden = true;
      lbImg.removeAttribute("src");
      document.body.style.overflow = "";
      if (opener) opener.focus();
    };

    shots.forEach(function (shot, i) { shot.addEventListener("click", function () { openLb(i); }); });
    lbButtons[0].addEventListener("click", closeLb);
    lbButtons[1].addEventListener("click", function () { show(current - 1); });
    lbButtons[2].addEventListener("click", function () { show(current + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) closeLb(); });
    document.addEventListener("keydown", function (e) {
      if (lb.hidden) return;
      var rtl = root.dir === "rtl";
      if (e.key === "Escape") closeLb();
      else if (e.key === "ArrowRight") show(current + (rtl ? -1 : 1));
      else if (e.key === "ArrowLeft") show(current + (rtl ? 1 : -1));
      else if (e.key === "Tab") {
        // Keep focus inside the viewer
        var idx = lbButtons.indexOf(document.activeElement);
        var next = e.shiftKey ? (idx <= 0 ? lbButtons.length - 1 : idx - 1) : (idx + 1) % lbButtons.length;
        e.preventDefault();
        lbButtons[next].focus();
      }
    });
  }

  /* ---------- The mark going up as a frame (hairline figure in About) ---------- */
  var FRAME_WORDS = {
    en: { rest: "Move up the frame to build it", scroll: "Builds as you scroll", plan: "Plan", frame: "Frame", tie: "Tie beam", cap: "Cap" },
    ar: { rest: "حرّك المؤشر صعوداً لبناء الهيكل", scroll: "يُبنى مع التمرير", plan: "المخطط", frame: "الهيكل", tie: "العارضة", cap: "التاج" }
  };
  var frameStage = document.getElementById("aframe");
  var frameRead = document.getElementById("aframeRead");
  var frameKey = "";
  var noHover = !!(window.matchMedia && window.matchMedia("(hover: none)").matches);

  /* The figure names its stage in one word; the page says it in the reader's language. */
  function paintFrameRead() {
    if (!frameRead || !frameKey) return;
    var words = FRAME_WORDS[root.lang === "ar" ? "ar" : "en"];
    frameRead.textContent = frameKey === "rest" ? (noHover ? words.scroll : words.rest) : (words[frameKey] || "");
  }

  /* Without a pointer to hover with, the page's own scroll walks the build: plan as the figure enters, cap as it nears the top. */
  function driveFrameByScroll() {
    var LOW = 255, HIGH = 80, seen = false, queued = false, held = false;
    var send = function (type, rect, y) {
      frameStage.dispatchEvent(new PointerEvent(type, {
        pointerType: "mouse", pointerId: 1, bubbles: true,
        clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height * (y / 320)
      }));
    };
    var step = function () {
      queued = false;
      var rect = frameStage.getBoundingClientRect(), vh = window.innerHeight;
      var t = (vh * 0.95 - rect.top) / (vh * 0.6);
      if (t >= 1 || !seen) { if (held) { held = false; send("pointerleave", rect, HIGH); } return; }
      held = true;
      send("pointermove", rect, LOW - Math.max(0, t) * (LOW - HIGH));
    };
    var queue = function () { if (!queued) { queued = true; window.requestAnimationFrame(step); } };
    new IntersectionObserver(function (entries) { seen = entries[0].isIntersecting; queue(); }).observe(frameStage);
    window.addEventListener("scroll", function () { if (seen || held) queue(); }, { passive: true });
  }

  /* The figure file calls this once it has loaded; until then the still mark stands in the stage. */
  window.hairline = function (figure) {
    var HL = window.HL;
    if (!frameStage || !HL || frameStage.hasAttribute("data-hairline")) return;
    HL.inject(document);
    frameStage.replaceChildren();
    frameStage.setAttribute("data-hairline", figure.name);
    var svg = HL.mk("svg", { viewBox: "0 0 400 320", "aria-hidden": "true" }, frameStage);
    var read = {
      get textContent() { return frameKey; },
      set textContent(value) { frameKey = value == null ? "rest" : String(value); paintFrameRead(); }
    };
    figure.mount({ stage: frameStage, svg: svg, read: read }, figure.range[1]);
    if (!frameKey) read.textContent = "rest";
    if (noHover && "IntersectionObserver" in window && !HL.reducedMotion()) driveFrameByScroll();
  };

  /* ---------- Footer year ---------- */
  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();
