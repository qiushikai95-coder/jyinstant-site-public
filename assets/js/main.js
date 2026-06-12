/* Goloto Grains — shared behavior
   i18n: elements carry data-zh (and optional data-zh-placeholder); EN is the
   default DOM content. Toggle swaps text and persists in localStorage. */
(function () {
  "use strict";

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) document.documentElement.classList.add("reduced");

  /* ---------- mobile nav ---------- */
  var menuBtn = document.querySelector(".menu-btn");
  var navLinks = document.querySelector(".nav-links");
  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", function () {
      navLinks.classList.toggle("open");
    });
  }

  /* ---------- i18n ---------- */
  var LANG_KEY = "goloto-lang";

  function applyLang(lang) {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    document.querySelectorAll("[data-zh]").forEach(function (el) {
      if (!el.dataset.en) el.dataset.en = el.innerHTML;
      el.innerHTML = lang === "zh" ? el.dataset.zh : el.dataset.en;
    });
    document.querySelectorAll("[data-zh-placeholder]").forEach(function (el) {
      if (!el.dataset.enPlaceholder) el.dataset.enPlaceholder = el.placeholder;
      el.placeholder = lang === "zh" ? el.dataset.zhPlaceholder : el.dataset.enPlaceholder;
    });
    document.querySelectorAll(".lang-toggle span").forEach(function (s) {
      s.classList.toggle("on", s.dataset.lang === lang);
    });
    localStorage.setItem(LANG_KEY, lang);
  }

  document.querySelectorAll(".lang-toggle span").forEach(function (s) {
    s.addEventListener("click", function () { applyLang(s.dataset.lang); });
  });
  var saved = localStorage.getItem(LANG_KEY) || "en";
  if (saved !== "en") applyLang(saved);
  else document.querySelectorAll('.lang-toggle span[data-lang="en"]').forEach(function (s) { s.classList.add("on"); });

  /* ---------- product filter (products page) ---------- */
  var filterBar = document.querySelector(".filter-bar");
  if (filterBar) {
    filterBar.addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn) return;
      filterBar.querySelectorAll("button").forEach(function (b) { b.classList.remove("on"); });
      btn.classList.add("on");
      var cat = btn.dataset.cat;
      document.querySelectorAll(".product-card").forEach(function (card) {
        card.style.display = (cat === "all" || card.dataset.cat === cat) ? "" : "none";
      });
    });
  }

  /* ---------- inquiry form ---------- */
  document.querySelectorAll("form.inquiry").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      if (form.hasAttribute("data-netlify") && window.location.hostname === "localhost") {
        e.preventDefault();
        window.location.href = form.dataset.thanks || "thank-you.html";
        return;
      }
      if (form.action.indexOf("YOUR_FORM_ID") !== -1) {
        e.preventDefault();
        window.location.href = form.dataset.thanks || "thank-you.html";
      }
    });
  });

  function finishCounters() {
    document.querySelectorAll("[data-count]").forEach(function (el) {
      var suffix = el.dataset.suffix || "";
      var target = parseFloat(el.dataset.count);
      el.textContent = Number.isFinite(target) ? Math.round(target).toLocaleString("en-US") + suffix : el.textContent;
    });
  }

  /* ---------- GSAP scroll animations ---------- */
  if (reduced || typeof gsap === "undefined") {
    document.querySelectorAll("[data-reveal]").forEach(function (el) {
      el.style.opacity = 1; el.style.transform = "none";
    });
    finishCounters();
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  /* ---------- hero intro: headline line-mask reveal ---------- */
  function splitLines(h) {
    if (!h || h.querySelector(".hl-line")) return [];
    var parts = h.innerHTML.split(/<br\s*\/?>/i);
    h.innerHTML = parts.map(function (p) {
      return '<span class="hl-line"><span class="hl-inner">' + p + "</span></span>";
    }).join("");
    return h.querySelectorAll(".hl-inner");
  }
  var heroH1 = document.querySelector(".hero-cinema .h-hero") || document.querySelector(".page-hero h1");
  var lines = splitLines(heroH1);
  if (lines.length) {
    var intro = gsap.timeline();
    intro.from(lines, { yPercent: 112, duration: 0.9, ease: "power3.out", stagger: 0.12 });
    var heroBits = document.querySelectorAll(".hero-stage .eyebrow, .hero-stage .lead, .hero-actions, .page-hero .eyebrow, .page-hero .lead");
    if (heroBits.length) {
      intro.from(heroBits, { opacity: 0, y: 18, duration: 0.7, ease: "power2.out", stagger: 0.1 }, 0.25);
    }
    var heroBg = document.querySelector(".hero-bg img");
    if (heroBg) {
      intro.from(heroBg, { scale: 1.07, duration: 1.8, ease: "power2.out" }, 0);
    }
    var heroFoot = document.querySelector(".hero-foot");
    if (heroFoot) {
      intro.from(heroFoot, { opacity: 0, y: 14, duration: 0.7, ease: "power2.out" }, 0.55);
    }
  }

  /* ---------- statement: words surface as you scroll ---------- */
  var stmt = document.querySelector(".statement-text");
  if (stmt) {
    var words = [];
    (function wrapWords(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var s = document.createElement("span");
            s.className = "w";
            s.textContent = part;
            frag.appendChild(s);
            words.push(s);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1) {
          wrapWords(child);
        }
      });
    })(stmt);
    if (words.length) {
      gsap.fromTo(words, { opacity: 0.13 }, {
        opacity: 1, stagger: 0.05, ease: "none",
        scrollTrigger: { trigger: stmt, start: "top 80%", end: "center 42%", scrub: 0.4 }
      });
    }
  }

  // fade-up reveals, staggered per group
  var groups = {};
  document.querySelectorAll("[data-reveal]").forEach(function (el) {
    var g = el.dataset.reveal || "solo-" + Math.random();
    (groups[g] = groups[g] || []).push(el);
  });
  Object.keys(groups).forEach(function (g) {
    var els = groups[g];
    gsap.to(els, {
      opacity: 1, y: 0, duration: 0.8, ease: "power2.out", stagger: 0.12,
      scrollTrigger: { trigger: els[0], start: "top 86%" }
    });
  });

  // count-up numbers
  document.querySelectorAll("[data-count]").forEach(function (el) {
    var target = parseFloat(el.dataset.count);
    var suffix = el.dataset.suffix || "";
    var obj = { v: 0 };
    gsap.to(obj, {
      v: target, duration: 1.6, ease: "power1.out",
      scrollTrigger: { trigger: el, start: "top 88%" },
      onUpdate: function () {
        el.textContent = Math.round(obj.v).toLocaleString("en-US") + suffix;
      }
    });
  });

  // images settle from a slight zoom as they scroll in
  document.querySelectorAll(".gallery-grid figure img, .cat-card .thumb img").forEach(function (img) {
    gsap.from(img, {
      scale: 1.12, duration: 1.2, ease: "power2.out",
      scrollTrigger: { trigger: img, start: "top 88%" }
    });
  });

  // subtle hero parallax
  var heroPhoto = document.querySelector(".hero-bg img");
  if (heroPhoto) {
    gsap.to(heroPhoto, {
      yPercent: 8, ease: "none",
      scrollTrigger: { trigger: ".hero-cinema", start: "top top", end: "bottom top", scrub: true }
    });
  }
})();
