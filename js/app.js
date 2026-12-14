(function () {
  "use strict";

  var Q = window.QR, esc = Q.esc;
  var MENU = null;
  var screens = ["welcome", "home", "category"];
  var $ = function (id) { return document.getElementById(id); };

  function cur() { return (MENU && MENU.restaurant.currency) || "₺"; }
  function fmt(p) { return Q.money(p) + "<small>" + esc(cur()) + "</small>"; }

  /* Görsel: fotoğraf varsa fotoğraf, yüklenemezse emoji */
  function thumb(item, cat) {
    var emoji = '<span class="thumb-emoji" aria-hidden="true">' + esc(item.emoji || cat.icon) + "</span>";
    var img = item.image
      ? '<img src="' + esc(item.image) + '" alt="' + esc(item.name + (item.note ? " (" + item.note + ")" : "")) +
        '" loading="lazy" onload="this.parentNode.classList.add(\'has-img\')" onerror="this.remove()">'
      : "";
    var stamp = item.available === false ? '<span class="stamp">Tükendi</span>' : "";
    return '<div class="thumb">' + emoji + img + stamp + "</div>";
  }

  function priceHTML(item) {
    if (Q.hasDiscount(item)) {
      return '<div class="price discounted">' +
        '<span class="disc-badge">%' + Q.discountPercent(item) + " İndirim</span>" +
        "<s>" + fmt(item.price) + "</s>" +
        "<b>" + fmt(Q.finalPrice(item)) + "</b></div>";
    }
    return '<div class="price">' + fmt(item.price) + "</div>";
  }

  function itemHTML(item, cat, showCat) {
    var contents = item.contents && item.contents.length;
    var soldout = item.available === false;
    var cls = "item" + (contents ? " featured" : "") + (soldout ? " soldout" : "") + (cat.highlight ? " star" : "");
    var note = item.note ? '<span class="note">' + esc(item.note) + "</span>" : "";
    var label = showCat ? '<p class="cat-label">' + esc(cat.icon) + " " + esc(cat.name) + "</p>" : "";
    var badge = cat.highlight ? '<span class="badge">⭐ Öne Çıkan</span>' : "";
    var soldBadge = soldout ? '<span class="soldout-tag">Tükendi</span>' : "";
    var list = contents
      ? '<ul class="contents">' + item.contents.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>"
      : "";

    return '<article class="' + cls + '">' +
      thumb(item, cat) +
      '<div class="item-main">' + badge + soldBadge + "<h3>" + esc(item.name) + note + "</h3>" + label + "</div>" +
      priceHTML(item) + list + "</article>";
  }

  /* ---------- Sayfa metinleri ---------- */
  function renderTexts() {
    var p = MENU.pages || {}, w = p.welcome || {}, m = p.menu || {};
    if (w.eyebrow != null) $("wEyebrow").textContent = w.eyebrow;
    if (w.title != null) $("wTitle").innerHTML = Q.multiline(w.title);
    if (w.lead != null) $("wLead").innerHTML = Q.multiline(w.lead);
    if (w.button != null) $("wButton").textContent = w.button;
    if (m.title != null) $("menuTitle").textContent = m.title;
    if (m.searchPlaceholder != null) $("search").placeholder = m.searchPlaceholder;
    if (p.footer != null) {
      Array.prototype.forEach.call(document.querySelectorAll("[data-footer]"), function (el) {
        el.textContent = p.footer;
      });
    }
  }

  /* ---------- Kategori ızgarası ---------- */
  function renderGrid() {
    $("grid").innerHTML = MENU.categories.map(function (c) {
      var href = "#k/" + encodeURIComponent(c.id);
      if (c.highlight) {
        var names = c.items.map(function (i) { return i.name; })
          .filter(function (n, i, a) { return a.indexOf(n) === i; }).join(" · ");
        return '<a class="cat-card hl" href="' + href + '">' +
          '<span class="hl-tag">Şefin Önerisi</span>' +
          '<span class="emoji" aria-hidden="true">' + esc(c.icon) + "</span>" +
          '<span class="name">' + esc(c.name) + "</span>" +
          '<span class="count">' + esc(names) + "</span></a>";
      }
      return '<a class="cat-card" href="' + href + '">' +
        '<span class="emoji" aria-hidden="true">' + esc(c.icon) + "</span>" +
        '<span class="name">' + esc(c.name) + "</span>" +
        '<span class="count">' + c.items.length + " çeşit</span></a>";
    }).join("");
  }

  /* ---------- Arama ---------- */
  function renderSearch() {
    if (!MENU) return;
    var q = Q.norm($("search").value.trim());
    var grid = $("grid"), results = $("results");
    if (!q) { grid.hidden = false; results.hidden = true; return; }

    var html = [];
    MENU.categories.forEach(function (c) {
      c.items.forEach(function (it) {
        var hay = Q.norm(it.name + " " + (it.note || "") + " " + (it.contents || []).join(" ") + " " + c.name);
        if (hay.indexOf(q) !== -1) html.push(itemHTML(it, c, true));
      });
    });
    results.innerHTML = html.length ? html.join("") : '<p class="empty">Aradığınız ürün bulunamadı.</p>';
    grid.hidden = true;
    results.hidden = false;
  }

  /* ---------- Kategori detayı ---------- */
  function renderCategory(id) {
    var cat = MENU.categories.filter(function (c) { return c.id === id; })[0];
    if (!cat) { location.replace("#menu"); return false; }

    $("catTitle").textContent = cat.name;
    document.title = cat.name + " · " + MENU.restaurant.name;

    $("chips").innerHTML = MENU.categories.map(function (c) {
      return '<a class="chip' + (c.id === id ? " active" : "") + (c.highlight ? " chip-hl" : "") +
        '" href="#k/' + encodeURIComponent(c.id) + '">' +
        '<span aria-hidden="true">' + esc(c.icon) + "</span>" + esc(c.name) + "</a>";
    }).join("");

    var idx = MENU.categories.indexOf(cat), prev = MENU.categories[idx - 1], next = MENU.categories[idx + 1];
    var link = function (c, cls, label) {
      return c ? '<a class="pager-link ' + cls + '" href="#k/' + encodeURIComponent(c.id) + '" data-swipe="' + (cls === "prev" ? -1 : 1) + '">' +
        '<small>' + label + "</small><span>" + esc(c.icon) + " " + esc(c.name) + "</span></a>" : '<span class="pager-link"></span>';
    };
    $("pager").innerHTML =
      link(prev, "prev", "‹ Önceki") +
      '<span class="dots" aria-hidden="true">' + MENU.categories.map(function (c, i) {
        return '<i class="' + (i === idx ? "on" : "") + '"></i>';
      }).join("") + "</span>" +
      link(next, "next", "Sonraki ›");

    $("catList").innerHTML =
      '<div class="section-head"><span aria-hidden="true">' + esc(cat.icon) + "</span>" + esc(cat.name) + "</div>" +
      (cat.items.length ? cat.items.map(function (it) { return itemHTML(it, cat); }).join("")
                        : '<p class="empty">Bu kategoride henüz ürün yok.</p>');
    return true;
  }

  /* ---------- Fotoğraf büyütme ---------- */
  function openLightbox(img) {
    $("lbImg").src = img.src;
    $("lbImg").alt = img.alt;
    $("lbCaption").textContent = img.alt;
    $("lightbox").hidden = false;
  }
  function closeLightbox() { $("lightbox").hidden = true; $("lbImg").removeAttribute("src"); }

  document.addEventListener("click", function (e) {
    var t = e.target.closest(".item .thumb.has-img");
    if (t) { openLightbox(t.querySelector("img")); return; }
    if (e.target.closest("#lightbox")) closeLightbox();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeLightbox(); });

  /* ---------- Yönlendirme ---------- */
  function show(name, keepScroll) {
    closeLightbox();
    screens.forEach(function (s) { $(s).hidden = s !== name; });
    if (!keepScroll) window.scrollTo(0, 0);
  }

  function route(keepScroll) {
    var h = location.hash;
    var name = MENU ? MENU.restaurant.name : document.title;
    if (h.indexOf("#k/") === 0) {
      if (!MENU) { show("home", keepScroll); return; }
      if (renderCategory(decodeURIComponent(h.slice(3)))) {
        show("category", keepScroll);
        if (pendingSwipe) { slideIn(pendingSwipe); pendingSwipe = 0; }
        $("swipeHint").hidden = MENU.categories.length < 2 || localStorage.getItem(HINT_KEY) === "1";
        var chips = $("chips"), active = chips.querySelector(".active");
        if (active) chips.scrollLeft = active.offsetLeft - (chips.clientWidth - active.offsetWidth) / 2;
      }
    } else if (h === "#menu") {
      document.title = "Menü · " + name;
      show("home", keepScroll);
    } else {
      document.title = name;
      show("welcome", keepScroll);
    }
  }

  /* ---------- Parmakla kaydırarak kategori değiştirme ---------- */
  var HINT_KEY = "qrmenu-swipe-hint";
  var pendingSwipe = 0;                 // -1: önceki, 1: sonraki
  var pane = $("catList");
  var reduceMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function currentIndex() {
    var id = decodeURIComponent(location.hash.slice(3));
    for (var i = 0; i < MENU.categories.length; i++) if (MENU.categories[i].id === id) return i;
    return -1;
  }

  function setPane(x, opacity, animate) {
    pane.style.transition = animate ? "transform .22s ease-out, opacity .22s ease-out" : "none";
    pane.style.transform = x ? "translateX(" + x + ")" : "";
    pane.style.opacity = opacity == null ? "" : opacity;
  }

  /* Yeni kategori içeriği, kaydırma yönünün tersinden kayarak gelir */
  function slideIn(dir) {
    if (reduceMotion) return;
    setPane((dir > 0 ? 40 : -40) + "%", 0, false);
    void pane.offsetWidth;
    setPane("", "", true);
  }

  /* dir: 1 = sonraki kategori, -1 = önceki */
  function goCategory(dir) {
    var i = currentIndex() + dir;
    if (!MENU || i < 0 || i >= MENU.categories.length) return false;
    localStorage.setItem(HINT_KEY, "1");
    var target = "#k/" + encodeURIComponent(MENU.categories[i].id);
    var change = function () { pendingSwipe = dir; location.replace(target); };
    if (reduceMotion) { change(); return true; }
    setPane((dir > 0 ? -40 : 40) + "%", 0, true);
    setTimeout(change, 160);
    return true;
  }

  (function () {
    var area = $("category");
    var sx = 0, sy = 0, st = 0, dx = 0, axis = null, active = false;

    area.addEventListener("touchstart", function (e) {
      active = false;
      if (!MENU || e.touches.length !== 1 || e.target.closest(".chips, .topbar")) return;
      var t = e.touches[0];
      sx = t.clientX; sy = t.clientY; st = Date.now(); dx = 0; axis = null; active = true;
    }, { passive: true });

    area.addEventListener("touchmove", function (e) {
      if (!active) return;
      var t = e.touches[0], ddx = t.clientX - sx, ddy = t.clientY - sy;
      if (axis === null && (Math.abs(ddx) > 10 || Math.abs(ddy) > 10)) {
        axis = Math.abs(ddx) > Math.abs(ddy) * 1.2 ? "x" : "y";
      }
      if (axis !== "x") return;
      if (e.cancelable) e.preventDefault();      // yatay harekette sayfa kaymasın
      dx = ddx;
      var i = currentIndex(), atEdge = (dx > 0 && i <= 0) || (dx < 0 && i >= MENU.categories.length - 1);
      var shift = atEdge ? dx * 0.25 : dx;       // ilk/son kategoride esneyip geri döner
      setPane(shift + "px", 1 - Math.min(Math.abs(shift) / 700, 0.35), false);
    }, { passive: false });

    function end() {
      if (!active) return;
      active = false;
      if (axis !== "x") return;
      var fast = Math.abs(dx) > 40 && Date.now() - st < 300;
      var far = Math.abs(dx) > Math.min(window.innerWidth * 0.25, 120);
      if ((fast || far) && goCategory(dx < 0 ? 1 : -1)) return;
      setPane("", "", true);
    }
    area.addEventListener("touchend", end);
    area.addEventListener("touchcancel", end);
  })();

  /* Alttaki Önceki/Sonraki bağlantıları da aynı animasyonla geçsin */
  $("pager").addEventListener("click", function (e) {
    var a = e.target.closest("[data-swipe]");
    if (!a) return;
    e.preventDefault();
    goCategory(+a.dataset.swipe);
  });

  /* ---------- Veri yükleme ---------- */
  function load(isRefresh) {
    return fetch("data/menu.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        MENU = data;
        renderTexts();
        renderGrid();
        renderSearch();
        route(isRefresh);
      })
      .catch(function () {
        if (!isRefresh) $("grid").innerHTML = '<p class="empty">Menü yüklenemedi. Lütfen sayfayı yenileyin.</p>';
      });
  }

  $("search").addEventListener("input", renderSearch);
  window.addEventListener("hashchange", function () { route(false); });
  /* Sayfaya geri dönüldüğünde güncel menüyü (fiyat, tükendi) yeniden çek */
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible" && MENU) load(true);
  });
  route(false);
  load(false);
})();
