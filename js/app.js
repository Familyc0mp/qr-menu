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
  function paneHTML(cat, cls) {
    if (!cat) return '<div class="pane empty-pane ' + cls + '" aria-hidden="true"></div>';
    return '<div class="pane ' + cls + '"' + (cls !== "current" ? ' aria-hidden="true"' : "") + '><div class="pane-inner">' +
      '<div class="section-head"><span aria-hidden="true">' + esc(cat.icon) + "</span>" + esc(cat.name) + "</div>" +
      '<div class="list">' +
      (cat.items.length ? cat.items.map(function (it) { return itemHTML(it, cat); }).join("")
                        : '<p class="empty">Bu kategoride henüz ürün yok.</p>') +
      '</div><p class="sign small" data-footer>' + esc((MENU.pages && MENU.pages.footer) || "Afiyet olsun") + "</p></div></div>";
  }

  function renderCategory(id) {
    var cat = MENU.categories.filter(function (c) { return c.id === id; })[0];
    if (!cat) { location.replace("#menu"); return false; }

    $("shellTitle").textContent = MENU.restaurant.name;
    document.title = cat.name + " · " + MENU.restaurant.name;

    $("chips").innerHTML = MENU.categories.map(function (c) {
      return '<a class="chip' + (c.id === id ? " active" : "") + (c.highlight ? " chip-hl" : "") +
        '" href="#k/' + encodeURIComponent(c.id) + '">' +
        '<span aria-hidden="true">' + esc(c.icon) + "</span>" + esc(c.name) + "</a>";
    }).join("");

    var idx = MENU.categories.indexOf(cat), n = MENU.categories.length;
    $("pager").innerHTML =
      '<button class="pager-arrow" type="button" data-swipe="-1" aria-label="Önceki kategori"' + (idx === 0 ? " disabled" : "") + ">‹</button>" +
      '<span class="pbar" role="img" aria-label="' + (idx + 1) + " / " + n + '">' +
      MENU.categories.map(function (c, i) { return '<i class="' + (i === idx ? "on" : "") + '"></i>'; }).join("") +
      "</span>" +
      '<button class="pager-arrow" type="button" data-swipe="1" aria-label="Sonraki kategori"' + (idx === n - 1 ? " disabled" : "") + ">›</button>";

    /* Önceki | şimdiki | sonraki kategori yan yana: parmak sürüklerken komşu görünür */
    $("catList").innerHTML = '<div class="track" id="track">' +
      paneHTML(MENU.categories[idx - 1], "side prev") + paneHTML(cat, "current") + paneHTML(MENU.categories[idx + 1], "side next") +
      "</div>";
    resetTrack();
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
        $("swipeHint").hidden = MENU.categories.length < 2 || localStorage.getItem(HINT_KEY) === "1";
        centerChips(false);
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
  var busy = false;
  var reduceMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function currentIndex() {
    var id = decodeURIComponent(location.hash.slice(3));
    for (var i = 0; i < MENU.categories.length; i++) if (MENU.categories[i].id === id) return i;
    return -1;
  }

  function step() { return $("viewport").clientWidth; }

  /* ---------- Üstteki kategori çubuğu: etkin kategori hep ortada ---------- */
  var chipUser = false, chipTimer = null;

  function chipLeft(i) {
    var bar = $("chips"), c = bar.children[i];
    return c ? c.offsetLeft + c.offsetWidth / 2 - bar.clientWidth / 2 : bar.scrollLeft;
  }
  function centerChips(smooth) {
    var i = currentIndex();
    if (i < 0) return;
    var bar = $("chips");
    if (smooth && bar.scrollTo) bar.scrollTo({ left: chipLeft(i), behavior: "smooth" });
    else bar.scrollLeft = chipLeft(i);
  }
  /* Sayfa sürüklenirken çubuk da aynı oranda kayar */
  function syncChips(offset) {
    var i = currentIndex(), p = -offset / step(), j = i + (p > 0 ? 1 : -1);
    if (i < 0 || !p || j < 0 || j >= MENU.categories.length) return;
    var a = chipLeft(i), b = chipLeft(j);
    $("chips").scrollLeft = a + (b - a) * Math.min(Math.abs(p), 1);
  }
  function stopChipTimer() { chipUser = false; clearTimeout(chipTimer); }

  (function () {
    var bar = $("chips");
    var mark = function () { chipUser = true; clearTimeout(chipTimer); };
    bar.addEventListener("touchstart", mark, { passive: true });
    bar.addEventListener("pointerdown", mark);
    bar.addEventListener("wheel", mark, { passive: true });
    /* Kullanıcı çubuğu elle kaydırdıysa: 5 sn bekle, sonra bulunduğu kategoriye yumuşakça dön */
    bar.addEventListener("scroll", function () {
      if (!chipUser) return;
      clearTimeout(chipTimer);
      chipTimer = setTimeout(function () { chipUser = false; centerChips(true); }, 5000);
    }, { passive: true });
  })();

  /* offset: 0 = şimdiki kategori ortada; + sağa (önceki görünür), - sola (sonraki görünür) */
  function moveTrack(offset, ms) {
    var t = $("track");
    if (!t) return;
    t.style.transition = ms ? "transform " + ms + "ms cubic-bezier(.2,.7,.3,1)" : "none";
    t.style.transform = offset ? "translate3d(" + offset + "px,0,0)" : "";
  }
  function resetTrack() { busy = false; moveTrack(0, 0); }

  /* dir: 1 = sonraki kategori, -1 = önceki; ms: kalan yolun animasyon süresi */
  function goCategory(dir, ms) {
    var i = currentIndex() + dir;
    if (!MENU || busy || i < 0 || i >= MENU.categories.length) return false;
    localStorage.setItem(HINT_KEY, "1");
    busy = true;
    var target = "#k/" + encodeURIComponent(MENU.categories[i].id);
    var done = function () { location.replace(target); };
    if (reduceMotion) { done(); return true; }
    moveTrack(-dir * step(), ms || 280);
    var bar = $("chips");
    if (bar.scrollTo) bar.scrollTo({ left: chipLeft(i), behavior: "smooth" });
    var t = $("track"), fired = false;
    var finish = function () { if (fired) return; fired = true; t.removeEventListener("transitionend", finish); done(); };
    t.addEventListener("transitionend", finish);
    setTimeout(finish, (ms || 280) + 80);   // transitionend gelmezse yedek
    return true;
  }

  (function () {
    var area = $("viewport");
    var sx = 0, sy = 0, dx = 0, axis = null, active = false, lastX = 0, lastT = 0, vx = 0;

    area.addEventListener("touchstart", function (e) {
      active = false;
      if (!MENU || busy || e.touches.length !== 1) return;
      var t = e.touches[0];
      sx = lastX = t.clientX; sy = t.clientY; lastT = Date.now(); dx = 0; vx = 0; axis = null; active = true;
    }, { passive: true });

    area.addEventListener("touchmove", function (e) {
      if (!active) return;
      var t = e.touches[0], ddx = t.clientX - sx, ddy = t.clientY - sy;
      if (axis === null && (Math.abs(ddx) > 8 || Math.abs(ddy) > 8)) {
        axis = Math.abs(ddx) > Math.abs(ddy) ? "x" : "y";
      }
      if (axis !== "x") return;
      if (e.cancelable) e.preventDefault();      // yatay harekette sayfa dikey kaymasın
      stopChipTimer();
      var now = Date.now();
      if (now > lastT) vx = 0.8 * ((t.clientX - lastX) / (now - lastT)) + 0.2 * vx;
      lastX = t.clientX; lastT = now;
      dx = ddx;
      var i = currentIndex(), atEdge = (dx > 0 && i <= 0) || (dx < 0 && i >= MENU.categories.length - 1);
      moveTrack(atEdge ? dx * 0.3 : dx, 0);       // parmağı birebir takip eder; uçlarda esner
      if (!atEdge) syncChips(dx);
    }, { passive: false });

    function end() {
      if (!active) return;
      active = false;
      if (axis !== "x") return;
      var w = step();
      var dir = dx < 0 ? 1 : -1;
      var flick = Math.abs(vx) > 0.35 && (vx < 0) === (dx < 0);   // hızlı fiske
      if ((flick || Math.abs(dx) > w * 0.35)) {
        var remaining = Math.max(w - Math.abs(dx), 0);
        var ms = Math.max(140, Math.min(320, flick ? remaining / Math.abs(vx) : remaining * 0.9));
        if (goCategory(dir, ms)) return;
      }
      moveTrack(0, 260);                          // yeterince kaydırılmadı: geri yerine otur
      centerChips(true);
    }
    area.addEventListener("touchend", end);
    area.addEventListener("touchcancel", end);
    window.addEventListener("resize", function () { if (!busy) { moveTrack(0, 0); centerChips(false); } });
  })();

  $("pager").addEventListener("click", function (e) {
    var b = e.target.closest("[data-swipe]");
    if (b && !b.disabled) goCategory(+b.dataset.swipe);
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
