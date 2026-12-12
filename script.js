(function () {
  var root = document.documentElement;
  root.classList.add("js");
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ---------- Reveal on scroll ---------- */
  var io = ("IntersectionObserver" in window && !reduce)
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
        });
      }, { threshold: .15 })
    : null;
  function reveal(node, i) {
    node.classList.add("reveal");
    node.style.transitionDelay = (i * 90) + "ms";
    if (io) io.observe(node); else node.classList.add("in");
  }

  /* ---------- Theme toggle (Light / Dark) ---------- */
  var nav = document.querySelector(".bar nav");
  if (nav) {
    var tbtn = el("button", "theme-toggle", "Light / Dark");
    tbtn.type = "button";
    tbtn.setAttribute("aria-label", "Switch between light and dark theme");
    try { var saved = localStorage.getItem("theme"); if (saved) root.dataset.theme = saved; } catch (e) {}
    tbtn.addEventListener("click", function () {
      var dark = root.dataset.theme
        ? root.dataset.theme === "dark"
        : matchMedia("(prefers-color-scheme: dark)").matches;
      root.dataset.theme = dark ? "light" : "dark";
      try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
      if (window.sceneRecolor) window.sceneRecolor();
    });
    nav.appendChild(tbtn);
    if (root.dataset.theme && window.sceneRecolor) window.sceneRecolor();
  }

  /* ---------- Render content from data/portfolio.json ---------- */
  var data = null;

  function renderBadge(profile) {
    var b = document.getElementById("badge");
    if (!b || !profile || !profile.badge) return;
    b.textContent = "";
    b.appendChild(el("span", "dot"));
    b.appendChild(el("span", null, profile.badge));
  }

  function renderProjects(list) {
    var ol = document.getElementById("projects");
    if (!ol) return;
    ol.textContent = "";
    var count = 0;
    (list || []).forEach(function (p, i) {
      var li = el("li", "project");
      if (p.placeholder) {
        li.classList.add("placeholder");
        var cta = el("a", "cta"); cta.href = "#contact";
        cta.appendChild(el("h3", null, "Your project could be next"));
        cta.appendChild(el("span", "arrow", "→"));
        li.appendChild(cta);
      } else {
        count++;
        var card = el(p.link ? "a" : "div", "card");
        if (p.link) { card.href = p.link; card.target = "_blank"; card.rel = "noopener"; }
        var frame = el("div", "frame");
        if (p.image) {
          var img = el("img");
          img.src = p.image; img.loading = "lazy";
          img.alt = (p.title || "Project") + (p.type ? " — " + p.type : "");
          frame.appendChild(img);
        }
        var ov = el("div", "ov");
        ov.appendChild(el("div", "ov-title", p.title || ""));
        ov.appendChild(el("div", "ov-meta", [p.type, p.year].filter(Boolean).join(" · ")));
        if (p.link) ov.appendChild(el("span", "ov-arrow", "↗"));
        frame.appendChild(ov);
        var cap = el("div", "cap");
        cap.appendChild(el("span", "num", String(count).padStart(2, "0")));
        var main = el("div", "main");
        main.appendChild(el("h3", null, p.title || ""));
        main.appendChild(el("p", "tag", [p.type, p.year].filter(Boolean).join(" · ")));
        cap.appendChild(main);
        cap.appendChild(el("p", "desc", p.description || ""));
        if (p.link) cap.appendChild(el("span", "arrow", "↗"));
        card.appendChild(frame); card.appendChild(cap);
        li.appendChild(card);
      }
      ol.appendChild(li);
      reveal(li, i % 4);
    });
    setupParallax();
  }

  /* subtle parallax on project images */
  function setupParallax() {
    if (reduce) return;
    var frames = Array.prototype.slice.call(document.querySelectorAll(".project .frame"));
    if (!frames.length) return;
    var ticking = false;
    function update() {
      ticking = false;
      var vh = innerHeight;
      frames.forEach(function (f) {
        var r = f.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        var t = (r.top + r.height / 2 - vh / 2) / vh;   // -0.5 .. 0.5
        var img = f.firstChild;
        if (img) img.style.setProperty("--py", (t * -r.height * .08).toFixed(1) + "px");
      });
    }
    addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    addEventListener("resize", update);
    update();
  }

  function renderWhy(list) {
    var box = document.getElementById("why-list");
    if (!box) return;
    box.textContent = "";
    (list || []).forEach(function (w, i) {
      var d = el("div", "why-item");
      d.appendChild(el("span", "n", String(i + 1).padStart(2, "0")));
      d.appendChild(el("h3", null, w.title || ""));
      d.appendChild(el("p", null, w.text || ""));
      box.appendChild(d);
      reveal(d, i);
    });
  }

  fetch("data/portfolio.json")
    .then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    })
    .then(function (j) {
      data = j;
      renderBadge(j.profile);
      renderProjects(j.projects);
      renderWhy(j.why);
    })
    .catch(function () {
      var ol = document.getElementById("projects");
      if (ol) ol.appendChild(el("li", null, "Could not load data/portfolio.json. Open the site through a server (e.g. VS Code Live Server)."));
    });

  /* ---------- Contact form (opens the visitor's mail app) ---------- */
  var form = document.getElementById("contact-form");
  if (form) {
    var note = el("p", "note");
    note.setAttribute("role", "status");
    form.insertAdjacentElement("afterend", note);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var visitor = document.getElementById("email").value.trim();
      var to = data && data.profile && data.profile.email;
      if (!to) { note.textContent = "Contact email is not set yet (profile.email in portfolio.json)."; return; }
      var subject = encodeURIComponent("Project inquiry");
      var body = encodeURIComponent("Hi, I’d like to talk about a project.\n\nReply to: " + visitor);
      window.location.href = "mailto:" + to + "?subject=" + subject + "&body=" + body;
      note.textContent = "Opening your email app…";
    });
  }
})();