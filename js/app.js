(function () {
  "use strict";

  var MENU = window.MENU;
  var CUR = MENU.restaurant.currency || "₺";
  var screens = ["welcome", "home", "category"];
  var $ = function (id) { return document.getElementById(id); };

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

  function itemHTML(item, catLabel) {
    var featured = item.contents && item.contents.length;
    var cls = "item" + (featured ? " featured" : "") + (item.available === false ? " soldout" : "");
    var note = item.note ? '<span class="note">' + esc(item.note) + "</span>" : "";
    var label = catLabel ? '<p class="cat-label">' + esc(catLabel) + "</p>" : "";
    var contents = featured
      ? '<ul class="contents">' + item.contents.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>"
      : "";

    if (featured) {
      return '<article class="' + cls + '">' +
        '<div class="item-main"><h3>' + esc(item.name) + note + "</h3>" + label + contents + "</div>" +
        '<div class="price">' + fmt(item.price) + "</div></article>";
    }
    return '<article class="' + cls + '">' +
      '<div class="item-main"><h3>' + esc(item.name) + note + "</h3>" + label + "</div>" +
      '<div class="price">' + fmt(item.price) + "</div></article>";
  }

  /* ---------- Kategori ızgarası ---------- */
  function renderGrid() {
    $("grid").innerHTML = MENU.categories.map(function (c) {
      return '<a class="cat-card" href="#k/' + encodeURIComponent(c.id) + '">' +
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
        if (hay.indexOf(q) !== -1) html.push(itemHTML(it, c.icon + " " + c.name));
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
      return '<a class="chip' + (c.id === id ? " active" : "") + '" href="#k/' + encodeURIComponent(c.id) + '">' +
        '<span aria-hidden="true">' + c.icon + "</span>" + esc(c.name) + "</a>";
    }).join("");

    $("catList").innerHTML =
      '<div class="section-head"><span aria-hidden="true">' + cat.icon + "</span>" + esc(cat.name) + "</div>" +
      cat.items.map(function (it) { return itemHTML(it); }).join("");

    return true;
  }

  /* ---------- Yönlendirme ---------- */
  function show(name) {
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

  renderGrid();
  $("search").addEventListener("input", renderSearch);
  window.addEventListener("hashchange", route);
  route();
})();
