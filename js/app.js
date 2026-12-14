(function () {
  "use strict";

  var MENU = window.MENU;
  var CUR = MENU.restaurant.currency || "₺";
  var screens = ["welcome", "home", "category"];
  var $ = function (id) { return document.getElementById(id); };
  var highlightCat = MENU.categories.filter(function (c) { return c.highlight; })[0];

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function fmt(p) {
    return Number(p).toLocaleString("tr-TR") + "<small>" + esc(CUR) + "</small>";
  }

  function norm(s) {
    return String(s).toLocaleLowerCase("tr-TR")
      .replace(/ı/g, "i").replace(/ş/g, "s").replace(/ğ/g, "g")
      .replace(/ü/g, "u").replace(/ö/g, "o").replace(/ç/g, "c");
  }

  function fullName(item) {
    return item.name + (item.note ? " (" + item.note + ")" : "");
  }

  /* Görsel: fotoğraf varsa fotoğraf, yüklenemezse emoji */
  function thumb(item, cat, cls) {
    var emoji = '<span class="thumb-emoji" aria-hidden="true">' + (item.emoji || cat.icon) + "</span>";
    var img = item.image
      ? '<img src="' + esc(item.image) + '" alt="' + esc(fullName(item)) + '" loading="lazy" ' +
        'onload="this.parentNode.classList.add(\'has-img\')" onerror="this.remove()">'
      : "";
    return '<div class="' + (cls || "thumb") + '">' + emoji + img + "</div>";
  }

  function itemHTML(item, cat, showCat) {
    var featured = item.contents && item.contents.length;
    var cls = "item" + (featured ? " featured" : "") + (item.available === false ? " soldout" : "") +
      (cat.highlight ? " star" : "");
    var note = item.note ? '<span class="note">' + esc(item.note) + "</span>" : "";
    var label = showCat ? '<p class="cat-label">' + cat.icon + " " + esc(cat.name) + "</p>" : "";
    var badge = cat.highlight ? '<span class="badge">⭐ Öne Çıkan</span>' : "";
    var contents = featured
      ? '<ul class="contents">' + item.contents.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>"
      : "";

    return '<article class="' + cls + '">' +
      thumb(item, cat) +
      '<div class="item-main">' + badge + "<h3>" + esc(item.name) + note + "</h3>" + label + "</div>" +
      '<div class="price">' + fmt(item.price) + "</div>" + contents + "</article>";
  }

  /* ---------- Öne Çıkanlar vitrini ---------- */
  function renderShowcase() {
    if (!highlightCat) return;
    var href = "#k/" + encodeURIComponent(highlightCat.id);
    var cards = highlightCat.items.map(function (it) {
      return '<a class="feat-card" href="' + href + '">' +
        thumb(it, highlightCat, "feat-img") +
        '<div class="feat-body">' +
        "<h3>" + esc(it.name) + "</h3>" +
        (it.note ? '<span class="feat-note">' + esc(it.note) + "</span>" : "") +
        '<span class="feat-price">' + fmt(it.price) + "</span>" +
        "</div></a>";
    }).join("");

    $("showcase").innerHTML =
      '<div class="showcase-head"><h2>' + highlightCat.icon + " " + esc(highlightCat.name) + "</h2>" +
      '<a href="' + href + '">Tümü →</a></div>' +
      '<div class="feat-strip">' + cards + "</div>";
    $("showcase").hidden = false;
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
          '<span class="emoji" aria-hidden="true">' + c.icon + "</span>" +
          '<span class="name">' + esc(c.name) + "</span>" +
          '<span class="count">' + esc(names) + "</span></a>";
      }
      return '<a class="cat-card" href="' + href + '">' +
        '<span class="emoji" aria-hidden="true">' + c.icon + "</span>" +
        '<span class="name">' + esc(c.name) + "</span>" +
        '<span class="count">' + c.items.length + " çeşit</span></a>";
    }).join("");
  }

  /* ---------- Arama ---------- */
  function renderSearch() {
    var q = norm($("search").value.trim());
    var grid = $("grid"), results = $("results");
    if (!q) { grid.hidden = false; results.hidden = true; return; }

    var html = [];
    MENU.categories.forEach(function (c) {
      c.items.forEach(function (it) {
        var hay = norm(it.name + " " + (it.note || "") + " " + (it.contents || []).join(" ") + " " + c.name);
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
        '<span aria-hidden="true">' + c.icon + "</span>" + esc(c.name) + "</a>";
    }).join("");

    $("catList").innerHTML =
      '<div class="section-head"><span aria-hidden="true">' + cat.icon + "</span>" + esc(cat.name) + "</div>" +
      cat.items.map(function (it) { return itemHTML(it, cat); }).join("");
    return true;
  }

  /* ---------- Fotoğraf büyütme ---------- */
  function openLightbox(img) {
    $("lbImg").src = img.src;
    $("lbImg").alt = img.alt;
    $("lbCaption").textContent = img.alt;
    $("lightbox").hidden = false;
  }
  function closeLightbox() { $("lightbox").hidden = true; $("lbImg").src = ""; }

  document.addEventListener("click", function (e) {
    var t = e.target.closest(".item .thumb.has-img");
    if (t) { openLightbox(t.querySelector("img")); return; }
    if (e.target.closest("#lightbox")) closeLightbox();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeLightbox(); });

  /* ---------- Yönlendirme ---------- */
  function show(name) {
    closeLightbox();
    screens.forEach(function (s) { $(s).hidden = s !== name; });
    window.scrollTo(0, 0);
  }

  function route() {
    var h = location.hash;
    if (h.indexOf("#k/") === 0) {
      if (renderCategory(decodeURIComponent(h.slice(3)))) {
        show("category");
        var chips = $("chips"), active = chips.querySelector(".active");
        if (active) chips.scrollLeft = active.offsetLeft - (chips.clientWidth - active.offsetWidth) / 2;
      }
    } else if (h === "#menu") {
      document.title = "Menü · " + MENU.restaurant.name;
      show("home");
    } else {
      document.title = MENU.restaurant.name + " · Menü";
      show("welcome");
    }
  }

  renderShowcase();
  renderGrid();
  $("search").addEventListener("input", renderSearch);
  window.addEventListener("hashchange", route);
  route();
})();
