(function () {
  "use strict";

  var Q = window.QR, esc = Q.esc;
  var $ = function (id) { return document.getElementById(id); };
  var STORE = "qrmenu-admin";
  var DATA_PATH = "data/menu.json";

  var S = {
    data: null,       // üzerinde çalışılan menü
    saved: "",        // son yayınlanan hâli (karşılaştırma için)
    client: null,     // GitHub istemcisi
    local: false,     // yerel önizleme modu
    pending: {},      // yeni fotoğraflar: path -> { b64, url }
    removed: [],      // silinecek eski fotoğraflar
    tab: "edit",
    open: {},         // açık kalan bölümler
    stockQ: "",
    imgTarget: null
  };

  /* ---------- Yardımcılar ---------- */
  function cats() { return S.data.categories; }
  function cur() { return S.data.restaurant.currency || "₺"; }
  function uid() { return "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function slug(name) {
    var base = Q.norm(name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "kategori";
    var id = base, n = 2;
    while (cats().some(function (c) { return c.id === id; })) id = base + "-" + n++;
    return id;
  }

  function getPath(path) {
    return path.split(".").reduce(function (o, k) { return o == null ? o : o[k]; }, S.data);
  }
  function setPath(path, value) {
    var keys = path.split("."), o = S.data;
    for (var i = 0; i < keys.length - 1; i++) {
      if (o[keys[i]] == null) o[keys[i]] = {};
      o = o[keys[i]];
    }
    o[keys[keys.length - 1]] = value;
  }

  function parse(el) {
    var t = el.dataset.type;
    if (t === "bool") return el.checked;
    if (t === "number") return el.value === "" ? "" : Number(el.value);
    if (t === "lines") return el.value.split("\n").map(function (s) { return s.trim(); }).filter(Boolean);
    return el.value;
  }

  function isDirty() {
    return JSON.stringify(S.data) !== S.saved || Object.keys(S.pending).length > 0 || S.removed.length > 0;
  }

  function updateDirty() {
    var d = isDirty();
    $("dirtyPill").hidden = !d;
    $("dirtyPill").textContent = "Yayınlanmamış değişiklikler var";
    $("publishBtn").disabled = !d;
  }

  var toastTimer;
  function toast(msg, kind) {
    var t = $("toast");
    t.textContent = msg;
    t.className = "toast" + (kind ? " " + kind : "");
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, kind === "error" ? 7000 : 3500);
  }

  function priceText(n) { return Q.money(n) + " " + esc(cur()); }

  function imgSrc(path) {
    return S.pending[path] ? S.pending[path].url : path;
  }

  /* ---------- Form parçaları ---------- */
  function field(label, path, opts) {
    opts = opts || {};
    var v = getPath(path);
    v = v == null ? "" : v;
    var attrs = ' data-path="' + esc(path) + '"' + (opts.type ? ' data-type="' + opts.type + '"' : "") +
      (opts.ph ? ' placeholder="' + esc(opts.ph) + '"' : "");
    var input = opts.rows
      ? '<textarea rows="' + opts.rows + '"' + attrs + ">" + esc(opts.type === "lines" ? (v || []).join("\n") : v) + "</textarea>"
      : '<input' + attrs + ' value="' + esc(v) + '"' + (opts.type === "number" ? ' type="number" min="0" step="any" inputmode="decimal"' : "") + ">";
    return '<label class="field' + (opts.cls ? " " + opts.cls : "") + '"><span>' + esc(label) + "</span>" + input +
      (opts.hint ? '<small class="muted">' + esc(opts.hint) + "</small>" : "") + "</label>";
  }

  function isOpen(key, def) { return S.open[key] == null ? !!def : S.open[key]; }

  /* ---------- 1) DÜZENLEME ---------- */
  function renderEdit() {
    var html =
      '<div class="card"><h2>Karşılama Sayfası</h2><p class="muted">Menü açıldığında ilk görünen ekran.</p>' +
      '<div class="grid2">' +
      field("Üst yazı", "pages.welcome.eyebrow") +
      field("Düğme yazısı", "pages.welcome.button") +
      "</div>" +
      field("Başlık", "pages.welcome.title", { rows: 2, hint: "Alt satıra geçmek için Enter'a basın." }) +
      field("Açıklama", "pages.welcome.lead", { rows: 2 }) +
      "</div>" +

      '<div class="card"><h2>Menü Sayfası ve Genel</h2><div class="grid2">' +
      field("Restoran adı", "restaurant.name") +
      field("Para birimi", "restaurant.currency") +
      field("Menü sayfası başlığı", "pages.menu.title") +
      field("Arama kutusu ipucu", "pages.menu.searchPlaceholder") +
      field("Alt yazı", "pages.footer") +
      "</div></div>" +

      '<div class="card"><div class="card-head"><h2>Kategoriler ve Ürünler</h2>' +
      '<button class="btn sm" data-act="addCat">+ Kategori ekle</button></div>' +
      '<p class="muted">Bir kategoriye dokunarak açın. Sıralamayı ↑ ↓ ile değiştirebilirsiniz. Fiyatlar <b>Fiyat</b> sekmesinden düzenlenir.</p>' +
      cats().map(catEditor).join("") +
      "</div>";
    $("panel-edit").innerHTML = html;
  }

  function catEditor(c, ci) {
    var p = "categories." + ci;
    var key = "c:" + c.id;
    return '<details class="cat" data-key="' + esc(key) + '"' + (isOpen(key) ? " open" : "") + ">" +
      '<summary><span class="emo">' + esc(c.icon) + '</span><b class="s-name">' + esc(c.name) + "</b>" +
      '<span class="muted">' + c.items.length + " ürün</span></summary>" +
      '<div class="cat-body">' +
      '<div class="grid-name">' +
      field("Kategori adı", p + ".name", { cls: "grow" }) +
      field("Simge", p + ".icon", { cls: "emoji-field" }) +
      "</div>" +
      '<label class="check"><input type="checkbox" data-type="bool" data-path="' + p + '.highlight"' + (c.highlight ? " checked" : "") +
      "> Öne çıkan kategori <small class=\"muted\">(menüde en üstte vurgulu kart olarak görünür)</small></label>" +
      '<div class="btn-row">' +
      '<button class="btn ghost sm" data-act="catUp" data-c="' + ci + '"' + (ci === 0 ? " disabled" : "") + ">↑ Yukarı</button>" +
      '<button class="btn ghost sm" data-act="catDown" data-c="' + ci + '"' + (ci === cats().length - 1 ? " disabled" : "") + ">↓ Aşağı</button>" +
      '<button class="btn danger sm" data-act="catDel" data-c="' + ci + '">Kategoriyi sil</button>' +
      "</div>" +
      '<div class="items">' + c.items.map(function (it, ii) { return itemEditor(it, ci, ii); }).join("") + "</div>" +
      '<form class="add-item" data-c="' + ci + '">' +
      '<input name="name" placeholder="Yeni ürün adı" required>' +
      '<input name="price" type="number" min="0" step="any" inputmode="decimal" placeholder="Fiyat" required>' +
      '<button class="btn sm" type="submit">+ Ürün ekle</button>' +
      "</form>" +
      "</div></details>";
  }

  function itemEditor(it, ci, ii) {
    var p = "categories." + ci + ".items." + ii;
    var key = "i:" + it.id;
    var c = cats()[ci];
    var moveOpts = cats().map(function (cc, k) {
      return '<option value="' + k + '"' + (k === ci ? " selected" : "") + ">" + esc(cc.icon + " " + cc.name) + "</option>";
    }).join("");
    return '<details class="it" data-key="' + esc(key) + '"' + (isOpen(key) ? " open" : "") + ">" +
      "<summary>" +
      '<span class="emo">' + esc(it.emoji || c.icon) + "</span>" +
      '<span class="s-name">' + esc(it.name) + "</span>" +
      (it.note ? ' <small class="muted s-note">' + esc(it.note) + "</small>" : "") +
      (it.available === false ? ' <span class="tag red">Tükendi</span>' : "") +
      '<span class="s-price">' + priceText(Q.finalPrice(it)) + "</span>" +
      "</summary>" +
      '<div class="it-body">' +
      '<div class="grid3">' +
      field("Ürün adı", p + ".name") +
      field("Not", p + ".note", { ph: "örn. 5 Adet, kg" }) +
      field("Simge (emoji)", p + ".emoji", { ph: c.icon, cls: "emoji-field" }) +
      "</div>" +
      field("İçerik listesi", p + ".contents", { rows: 3, type: "lines", hint: "İsteğe bağlı. Tepsi gibi ürünler için her satıra bir içerik yazın." }) +
      '<div class="btn-row">' +
      '<button class="btn ghost sm" data-act="itUp" data-c="' + ci + '" data-i="' + ii + '"' + (ii === 0 ? " disabled" : "") + ">↑</button>" +
      '<button class="btn ghost sm" data-act="itDown" data-c="' + ci + '" data-i="' + ii + '"' + (ii === c.items.length - 1 ? " disabled" : "") + ">↓</button>" +
      '<label class="inline">Kategori: <select data-change="itMove" data-c="' + ci + '" data-i="' + ii + '">' + moveOpts + "</select></label>" +
      '<button class="btn danger sm" data-act="itDel" data-c="' + ci + '" data-i="' + ii + '">Ürünü sil</button>' +
      "</div></div></details>";
  }

  /* ---------- 2) RESİMLER ---------- */
  function renderImages() {
    var total = 0, withImg = 0;
    var groups = cats().map(function (c, ci) {
      var cards = c.items.map(function (it, ii) {
        total++;
        if (it.image) withImg++;
        var prev = it.image
          ? '<img src="' + esc(imgSrc(it.image)) + '" alt="" onerror="this.replaceWith(Object.assign(document.createElement(\'span\'),{className:\'emo big\',textContent:\'⏳\',title:\'Yayınlandıktan sonra görünecek\'}))">'
          : '<span class="emo big">' + esc(it.emoji || c.icon) + "</span>";
        return '<div class="img-card">' +
          '<div class="img-prev' + (it.image ? " has" : "") + '">' + prev +
          (S.pending[it.image] ? '<span class="tag new">Yeni</span>' : "") + "</div>" +
          '<div class="img-name">' + esc(it.name) + (it.note ? " <small class=\"muted\">" + esc(it.note) + "</small>" : "") + "</div>" +
          '<div class="btn-row tight">' +
          '<button class="btn sm" data-act="pickImg" data-c="' + ci + '" data-i="' + ii + '">' + (it.image ? "Değiştir" : "Fotoğraf seç") + "</button>" +
          (it.image ? '<button class="btn ghost sm" data-act="rmImg" data-c="' + ci + '" data-i="' + ii + '">Kaldır</button>' : "") +
          "</div></div>";
      }).join("");
      return '<h3 class="group-title">' + esc(c.icon + " " + c.name) + "</h3>" +
        (cards ? '<div class="img-grid">' + cards + "</div>" : '<p class="muted">Bu kategoride ürün yok.</p>');
    }).join("");

    $("panel-images").innerHTML =
      '<div class="card"><div class="card-head"><h2>Ürün Fotoğrafları</h2><span class="muted">' + withImg + " / " + total + " ürünün fotoğrafı var</span></div>" +
      '<p class="muted">Fotoğraflar otomatik olarak kare kırpılır ve 800×800 boyutuna küçültülür. Fotoğrafı olmayan ürünlerde emoji görünür.</p>' +
      groups + "</div>";
  }

  function processImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight, s = Math.min(w, h), size = Math.min(800, s);
        var cv = document.createElement("canvas");
        cv.width = cv.height = size;
        var ctx = cv.getContext("2d");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, (w - s) / 2, (h - s) / 2, s, s, 0, 0, size, size);
        URL.revokeObjectURL(url);
        resolve(cv.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("Bu dosya okunamadı. JPG ya da PNG bir fotoğraf seçin.")); };
      img.src = url;
    });
  }

  function dropImage(item) {
    var old = item.image;
    if (!old) return;
    if (S.pending[old]) delete S.pending[old];
    else if (S.removed.indexOf(old) === -1) S.removed.push(old);
    delete item.image;
  }

  function setImage(item, dataUrl) {
    dropImage(item);
    var path = "img/" + item.id + "-" + Date.now().toString(36) + ".jpg";
    S.pending[path] = { b64: dataUrl.split(",")[1], url: dataUrl };
    item.image = path;
  }

  /* ---------- 3) FİYAT ---------- */
  function resultHTML(it) {
    if (Q.hasDiscount(it)) {
      return '<s class="muted">' + priceText(it.price) + "</s> <b>" + priceText(Q.finalPrice(it)) + "</b>" +
        ' <span class="tag green">%' + Q.discountPercent(it) + "</span>";
    }
    return '<b>' + priceText(it.price || 0) + "</b>";
  }

  function renderPrices() {
    var catOpts = cats().map(function (c, ci) {
      return '<option value="' + ci + '">' + esc(c.icon + " " + c.name) + "</option>";
    }).join("");
    var discounted = 0;

    var groups = cats().map(function (c, ci) {
      var rows = c.items.map(function (it, ii) {
        if (Q.hasDiscount(it)) discounted++;
        var p = "categories." + ci + ".items." + ii;
        var d = it.discount || {};
        return '<div class="price-row" data-c="' + ci + '" data-i="' + ii + '">' +
          '<div class="pr-name">' + esc(it.name) + (it.note ? ' <small class="muted">' + esc(it.note) + "</small>" : "") + "</div>" +
          '<label class="pr-field"><span>Fiyat (' + esc(cur()) + ')</span><input type="number" min="0" step="any" inputmode="decimal" data-type="number" data-path="' + p + '.price" value="' + esc(it.price) + '"></label>' +
          '<label class="pr-field"><span>İndirim</span><select data-change="discType" data-c="' + ci + '" data-i="' + ii + '">' +
          '<option value="">Yok</option>' +
          '<option value="percent"' + (d.type === "percent" ? " selected" : "") + ">Yüzde (%)</option>" +
          '<option value="price"' + (d.type === "price" ? " selected" : "") + ">İndirimli fiyat</option>" +
          "</select></label>" +
          (d.type
            ? '<label class="pr-field"><span>' + (d.type === "percent" ? "Oran (%)" : "Yeni fiyat (" + esc(cur()) + ")") + '</span>' +
              '<input type="number" min="0" step="any" inputmode="decimal" data-type="number" data-path="' + p + '.discount.value" value="' + esc(d.value) + '"></label>'
            : '<span class="pr-field pr-empty"></span>') +
          '<div class="pr-result">' + resultHTML(it) + "</div>" +
          "</div>";
      }).join("");
      return '<h3 class="group-title">' + esc(c.icon + " " + c.name) + "</h3>" + (rows || '<p class="muted">Ürün yok.</p>');
    }).join("");

    $("panel-prices").innerHTML =
      '<div class="card"><h2>Toplu Fiyat Güncelleme</h2>' +
      '<p class="muted">Bir kategorideki ya da tüm menüdeki fiyatları yüzde olarak artırın veya azaltın. İndirimler korunur.</p>' +
      '<div class="bulk">' +
      '<label class="field"><span>Kategori</span><select id="bulkCat"><option value="">Tüm menü</option>' + catOpts + "</select></label>" +
      '<label class="field"><span>Oran (%)</span><input id="bulkPct" type="number" min="0" step="any" inputmode="decimal" placeholder="örn. 10"></label>' +
      '<label class="check"><input id="bulkRound" type="checkbox" checked> 5\'in katına yuvarla</label>' +
      '<div class="btn-row tight"><button class="btn sm" data-act="bulk" data-dir="1">Artır</button>' +
      '<button class="btn ghost sm" data-act="bulk" data-dir="-1">Azalt</button></div>' +
      "</div></div>" +

      '<div class="card"><div class="card-head"><h2>Fiyatlar ve İndirimler</h2>' +
      (discounted ? '<button class="btn ghost sm" data-act="clearDisc">Tüm indirimleri kaldır (' + discounted + ")</button>" : "") +
      "</div>" +
      '<p class="muted">İndirimli ürünlerde menüde eski fiyat üstü çizili, yeni fiyat ve indirim oranı gösterilir.</p>' +
      groups + "</div>";
  }

  /* ---------- 4) TÜKENME ---------- */
  function renderStock() {
    var out = 0;
    var groups = cats().map(function (c, ci) {
      var rows = c.items.map(function (it, ii) {
        var off = it.available === false;
        if (off) out++;
        var hay = Q.norm(it.name + " " + (it.note || "") + " " + c.name);
        return '<label class="stock-row' + (off ? " off" : "") + '" data-hay="' + esc(hay) + '">' +
          '<span class="emo">' + esc(it.emoji || c.icon) + "</span>" +
          '<span class="st-name">' + esc(it.name) + (it.note ? ' <small class="muted">' + esc(it.note) + "</small>" : "") + "</span>" +
          '<span class="st-state">' + (off ? "Tükendi" : "Satışta") + "</span>" +
          '<input type="checkbox" class="switch" data-change="stock" data-c="' + ci + '" data-i="' + ii + '"' + (off ? "" : " checked") +
          ' aria-label="' + esc(it.name) + ' satışta">' +
          "</label>";
      }).join("");
      return '<div class="stock-group"><h3 class="group-title">' + esc(c.icon + " " + c.name) + "</h3>" + rows + "</div>";
    }).join("");

    $("panel-stock").innerHTML =
      '<div class="card stock-head">' +
      '<div><h2>Tükenen Ürünler</h2><p class="muted">Anahtarı kapatılan ürün, menüde <b>Tükendi</b> damgasıyla gösterilir.</p></div>' +
      '<div class="stock-count"><b>' + out + "</b><span>ürün tükendi</span></div>" +
      "</div>" +
      '<div class="card">' +
      '<div class="stock-tools"><input id="stockSearch" type="search" placeholder="Ürün ara…" value="' + esc(S.stockQ) + '">' +
      (out ? '<button class="btn ghost sm" data-act="allOn">Tümünü satışa aç</button>' : "") + "</div>" +
      groups +
      '<p class="hint">Değişikliklerin müşterilere görünmesi için sağ üstteki <b>Yayınla</b> düğmesine basın.</p>' +
      "</div>";
    filterStock();
  }

  function filterStock() {
    var q = Q.norm(S.stockQ.trim());
    Array.prototype.forEach.call(document.querySelectorAll(".stock-row"), function (r) {
      r.hidden = q && r.dataset.hay.indexOf(q) === -1;
    });
    Array.prototype.forEach.call(document.querySelectorAll(".stock-group"), function (g) {
      g.hidden = !g.querySelector(".stock-row:not([hidden])");
    });
  }

  /* ---------- Görünüm ---------- */
  var renderers = { edit: renderEdit, images: renderImages, prices: renderPrices, stock: renderStock };

  function render() {
    Object.keys(renderers).forEach(function (t) { $("panel-" + t).hidden = t !== S.tab; });
    Array.prototype.forEach.call(document.querySelectorAll("#tabs button"), function (b) {
      b.classList.toggle("active", b.dataset.tab === S.tab);
    });
    renderers[S.tab]();
    updateDirty();
  }

  /* ---------- Eylemler ---------- */
  function itemAt(el) { return cats()[+el.dataset.c].items[+el.dataset.i]; }
  function swap(arr, a, b) { var t = arr[a]; arr[a] = arr[b]; arr[b] = t; }

  var actions = {
    addCat: function () {
      var name = prompt("Yeni kategori adı:");
      if (!name || !name.trim()) return;
      var c = { id: slug(name), name: name.trim(), icon: "🍴", items: [] };
      cats().push(c);
      S.open["c:" + c.id] = true;
      render();
    },
    catUp: function (el) { var i = +el.dataset.c; swap(cats(), i, i - 1); render(); },
    catDown: function (el) { var i = +el.dataset.c; swap(cats(), i, i + 1); render(); },
    catDel: function (el) {
      var c = cats()[+el.dataset.c];
      if (!confirm("\"" + c.name + "\" kategorisi ve içindeki " + c.items.length + " ürün silinsin mi?")) return;
      c.items.forEach(dropImage);
      cats().splice(+el.dataset.c, 1);
      render();
    },
    itUp: function (el) { var a = cats()[+el.dataset.c].items, i = +el.dataset.i; swap(a, i, i - 1); render(); },
    itDown: function (el) { var a = cats()[+el.dataset.c].items, i = +el.dataset.i; swap(a, i, i + 1); render(); },
    itDel: function (el) {
      var it = itemAt(el);
      if (!confirm("\"" + it.name + "\" silinsin mi?")) return;
      dropImage(it);
      cats()[+el.dataset.c].items.splice(+el.dataset.i, 1);
      render();
    },
    pickImg: function (el) {
      S.imgTarget = itemAt(el);
      $("fileInput").value = "";
      $("fileInput").click();
    },
    rmImg: function (el) { dropImage(itemAt(el)); render(); },
    bulk: function (el) {
      var pct = Number($("bulkPct").value);
      if (!(pct > 0)) { toast("Lütfen bir oran girin.", "error"); return; }
      var dir = +el.dataset.dir, ci = $("bulkCat").value, round = $("bulkRound").checked;
      var list = ci === "" ? cats() : [cats()[+ci]];
      var n = list.reduce(function (s, c) { return s + c.items.length; }, 0);
      var what = ci === "" ? "Tüm menüdeki" : "\"" + list[0].name + "\" kategorisindeki";
      if (!confirm(what + " " + n + " ürünün fiyatı %" + pct + " " + (dir > 0 ? "artırılsın" : "azaltılsın") + " mı?")) return;
      list.forEach(function (c) {
        c.items.forEach(function (it) {
          var v = (Number(it.price) || 0) * (1 + dir * pct / 100);
          it.price = round ? Math.max(0, Math.round(v / 5) * 5) : Math.max(0, Math.round(v * 100) / 100);
        });
      });
      render();
      toast(n + " ürünün fiyatı güncellendi. Kontrol edip Yayınla'ya basın.");
    },
    clearDisc: function () {
      if (!confirm("Tüm indirimler kaldırılsın mı?")) return;
      cats().forEach(function (c) { c.items.forEach(function (it) { delete it.discount; }); });
      render();
    },
    allOn: function () {
      cats().forEach(function (c) { c.items.forEach(function (it) { it.available = true; }); });
      render();
    }
  };

  var changes = {
    itMove: function (el) {
      var from = cats()[+el.dataset.c], to = cats()[+el.value];
      var it = from.items.splice(+el.dataset.i, 1)[0];
      to.items.push(it);
      S.open["c:" + to.id] = true;
      S.open["i:" + it.id] = true;
      render();
    },
    discType: function (el) {
      var it = itemAt(el);
      if (!el.value) delete it.discount;
      else it.discount = { type: el.value, value: it.discount && it.discount.type === el.value ? it.discount.value : "" };
      render();
      var row = document.querySelector('.price-row[data-c="' + el.dataset.c + '"][data-i="' + el.dataset.i + '"] input[data-path$=".discount.value"]');
      if (row) row.focus();
    },
    stock: function (el) {
      var it = itemAt(el);
      it.available = el.checked;
      var row = el.closest(".stock-row");
      row.classList.toggle("off", !el.checked);
      row.querySelector(".st-state").textContent = el.checked ? "Satışta" : "Tükendi";
      var out = 0;
      cats().forEach(function (c) { c.items.forEach(function (x) { if (x.available === false) out++; }); });
      document.querySelector(".stock-count b").textContent = out;
      updateDirty();
    }
  };

  /* Yazarken küçük alanları yerinde güncelle (odak kaybolmasın) */
  function liveUpdate(el) {
    var path = el.dataset.path;
    var det = el.closest("details");
    if (det && /\.name$/.test(path)) {
      var s = det.querySelector(":scope > summary .s-name");
      if (s) s.textContent = el.value;
    }
    var row = el.closest(".price-row");
    if (row) row.querySelector(".pr-result").innerHTML = resultHTML(itemAt(row));
  }

  document.addEventListener("input", function (e) {
    var el = e.target;
    if (el.id === "stockSearch") { S.stockQ = el.value; filterStock(); return; }
    if (!el.dataset.path || !S.data) return;
    if (el.dataset.type === "bool") return;
    setPath(el.dataset.path, parse(el));
    liveUpdate(el);
    updateDirty();
  });

  document.addEventListener("change", function (e) {
    var el = e.target;
    if (el.dataset.change && changes[el.dataset.change]) { changes[el.dataset.change](el); return; }
    if (el.dataset.path && el.dataset.type === "bool") { setPath(el.dataset.path, el.checked); updateDirty(); }
  });

  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-act]");
    if (el && actions[el.dataset.act]) { e.preventDefault(); actions[el.dataset.act](el); }
  });

  document.addEventListener("toggle", function (e) {
    if (e.target.dataset && e.target.dataset.key) S.open[e.target.dataset.key] = e.target.open;
  }, true);

  document.addEventListener("submit", function (e) {
    var f = e.target;
    if (!f.classList.contains("add-item")) return;
    e.preventDefault();
    var name = f.name.value.trim(), price = Number(f.price.value);
    if (!name) return;
    var c = cats()[+f.dataset.c];
    c.items.push({ id: uid(), name: name, price: price || 0, available: true });
    S.open["c:" + c.id] = true;
    render();
    toast("\"" + name + "\" eklendi.");
  });

  $("tabs").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-tab]");
    if (!b) return;
    S.tab = b.dataset.tab;
    render();
    window.scrollTo(0, 0);
  });

  $("fileInput").addEventListener("change", function () {
    var file = this.files && this.files[0], item = S.imgTarget;
    if (!file || !item) return;
    processImage(file).then(function (url) {
      setImage(item, url);
      render();
      toast("Fotoğraf eklendi. Yayınla'ya bastığınızda sitede görünecek.");
    }, function (err) { toast(err.message, "error"); });
  });

  /* ---------- Yayınlama ---------- */
  function cleanData() {
    cats().forEach(function (c) {
      if (!c.highlight) delete c.highlight;
      c.items.forEach(function (it) {
        if (!it.note) delete it.note;
        if (!it.emoji) delete it.emoji;
        if (!it.contents || !it.contents.length) delete it.contents;
        if (it.discount && !(Number(it.discount.value) > 0)) delete it.discount;
        if (it.price === "") it.price = 0;
        if (it.available !== false) it.available = true;
      });
    });
  }

  function validate() {
    for (var i = 0; i < cats().length; i++) {
      var c = cats()[i];
      if (!String(c.name || "").trim()) return "Adı boş bir kategori var.";
      for (var j = 0; j < c.items.length; j++) {
        var it = c.items[j];
        if (!String(it.name || "").trim()) return "\"" + c.name + "\" kategorisinde adı boş bir ürün var.";
        if (!(Number(it.price) >= 0)) return "\"" + it.name + "\" için geçerli bir fiyat girin.";
        if (it.discount && it.discount.type === "percent" && Number(it.discount.value) > 100) return "\"" + it.name + "\" için indirim oranı %100'ü geçemez.";
      }
    }
    return null;
  }

  function publish() {
    cleanData();
    var err = validate();
    if (err) { toast(err, "error"); return; }
    var json = JSON.stringify(S.data, null, 2) + "\n";

    if (S.local) {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
      a.download = "menu.json";
      a.click();
      toast("Yerel modda yayınlanmaz; menu.json dosyası indirildi.");
      return;
    }

    var btn = $("publishBtn");
    btn.disabled = true;
    btn.textContent = "Yayınlanıyor…";
    var files = [{ path: DATA_PATH, content: json, encoding: "utf-8" }];
    Object.keys(S.pending).forEach(function (p) { files.push({ path: p, content: S.pending[p].b64, encoding: "base64" }); });

    S.client.existing(S.removed.slice())
      .then(function (dels) { return S.client.commit("Menü güncellendi (yönetim paneli)", files, dels); })
      .then(function () {
        S.saved = JSON.stringify(S.data);
        S.pending = {};
        S.removed = [];
        toast("Yayınlandı! Değişiklikler yaklaşık 1 dakika içinde sitede görünecek.", "ok");
        render();
      })
      .catch(function (e) { toast("Yayınlanamadı: " + e.message, "error"); })
      .then(function () { btn.textContent = "Yayınla"; updateDirty(); });
  }

  $("publishBtn").addEventListener("click", publish);

  window.addEventListener("beforeunload", function (e) {
    if (S.data && isDirty()) { e.preventDefault(); e.returnValue = ""; }
  });

  /* ---------- Giriş ---------- */
  var KEY_PATH = "data/admin-key.json";   // şifreyle kilitlenmiş erişim anahtarı
  var ITER = 600000;
  var keyBlob = null;

  function start(data) {
    S.data = data;
    S.saved = JSON.stringify(data);
    $("login").hidden = true;
    $("app").hidden = false;
    $("modePill").hidden = !S.local;
    render();
  }

  function readCreds() {
    try { return JSON.parse(localStorage.getItem(STORE) || sessionStorage.getItem(STORE) || "null"); }
    catch (e) { return null; }
  }

  function saveCreds(creds, remember) {
    localStorage.removeItem(STORE);
    sessionStorage.removeItem(STORE);
    (remember ? localStorage : sessionStorage).setItem(STORE, JSON.stringify(creds));
  }

  /* --- Şifreleme (tarayıcının kendi WebCrypto'su: PBKDF2 + AES-GCM) --- */
  function b64(buf) {
    var s = "", a = new Uint8Array(buf);
    for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
    return btoa(s);
  }
  function unb64(str) {
    var bin = atob(str), a = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return a;
  }
  function deriveKey(pw, salt, iter) {
    return crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"])
      .then(function (k) {
        return crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt, iterations: iter, hash: "SHA-256" },
          k, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
      });
  }
  function encryptCreds(creds, pw) {
    var salt = crypto.getRandomValues(new Uint8Array(16));
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return deriveKey(pw, salt, ITER).then(function (key) {
      return crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, key, new TextEncoder().encode(JSON.stringify(creds)));
    }).then(function (ct) {
      return { v: 1, kdf: "PBKDF2-SHA256", iter: ITER, salt: b64(salt), iv: b64(iv), data: b64(ct) };
    });
  }
  function decryptCreds(blob, pw) {
    return deriveKey(pw, unb64(blob.salt), blob.iter).then(function (key) {
      return crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(blob.iv) }, key, unb64(blob.data));
    }).then(function (pt) {
      return JSON.parse(new TextDecoder().decode(pt));
    }, function () {
      throw new Error("Şifre yanlış.");
    });
  }

  /* --- Ekranlar --- */
  function showForm(id) {
    $("login").hidden = false;
    $("pwForm").hidden = id !== "pwForm";
    $("setupForm").hidden = id !== "setupForm";
    $("toPw").hidden = !keyBlob;
    var first = $(id).querySelector("input:not([type=checkbox])");
    if (first && !first.value) setTimeout(function () { first.focus(); }, 50);
  }

  function busy(form, on, text) {
    var b = form.querySelector("button[type=submit]");
    if (!b.dataset.label) b.dataset.label = b.textContent;
    b.disabled = on;
    b.textContent = on ? text : b.dataset.label;
  }

  function showError(form, msg) {
    var e = form.querySelector("[data-error]");
    e.textContent = msg || "";
    e.hidden = !msg;
  }

  /* Depoya bağlanıp menüyü yükler */
  function openWith(creds) {
    var client = new window.GH.Client(creds.owner, creds.repo, creds.token);
    return client.connect()
      .then(function () { return client.readText(DATA_PATH); })
      .then(function (text) {
        S.client = client;
        S.local = false;
        start(JSON.parse(text));
      });
  }

  $("pwForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var form = this, remember = $("pwRemember").checked;
    showError(form, "");
    busy(form, true, "Kontrol ediliyor…");
    decryptCreds(keyBlob, $("pwInput").value)
      .then(function (creds) {
        return openWith(creds).then(function () { saveCreds(creds, remember); });
      })
      .catch(function (err) {
        var msg = err.message;
        if (err.status === 401) msg = "GitHub erişim anahtarının süresi dolmuş ya da iptal edilmiş. \"Kurulumu yenile\" ile yeni bir anahtar girin.";
        showError(form, msg);
        $("pwInput").select();
      })
      .then(function () { busy(form, false); });
  });

  $("setupForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var form = this;
    var creds = { owner: $("stOwner").value.trim(), repo: $("stRepo").value.trim(), token: $("stToken").value.trim() };
    var pw = $("stPw").value;
    showError(form, "");
    if (pw.length < 10) { showError(form, "Şifre en az 10 karakter olmalı."); return; }
    if (pw !== $("stPw2").value) { showError(form, "Şifreler birbiriyle aynı değil."); return; }

    busy(form, true, "Kuruluyor…");
    var client = new window.GH.Client(creds.owner, creds.repo, creds.token);
    client.connect()
      .then(function () { return encryptCreds(creds, pw); })
      .then(function (blob) {
        keyBlob = blob;
        return client.commit("Yönetim paneli giriş anahtarı güncellendi",
          [{ path: KEY_PATH, content: JSON.stringify(blob, null, 2) + "\n", encoding: "utf-8" }], []);
      })
      .then(function () { return openWith(creds); })
      .then(function () {
        saveCreds(creds, false);
        form.reset();
        toast("Kurulum tamamlandı. Bundan sonra panele sadece şifrenizle girebilirsiniz.", "ok");
      })
      .catch(function (err) { showError(form, err.message); })
      .then(function () { busy(form, false); });
  });

  $("toSetup").addEventListener("click", function (e) { e.preventDefault(); showForm("setupForm"); });
  $("toPw").addEventListener("click", function () { showForm("pwForm"); });

  $("logoutBtn").addEventListener("click", function () {
    if (isDirty() && !confirm("Yayınlanmamış değişiklikler kaybolacak. Çıkılsın mı?")) return;
    localStorage.removeItem(STORE);
    sessionStorage.removeItem(STORE);
    S.data = null;
    location.reload();
  });

  /* Yerel önizleme: yalnızca bilgisayarda (localhost) */
  var isLocalHost = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  Array.prototype.forEach.call(document.querySelectorAll("[data-local]"), function (b) {
    b.hidden = !isLocalHost;
    b.addEventListener("click", function () {
      fetch(DATA_PATH + "?t=" + Date.now(), { cache: "no-store" })
        .then(function (r) { return r.json(); })
        .then(function (d) { S.local = true; start(d); });
    });
  });

  (function init() {
    /* Depo bilgisi: site *.github.io üzerindeyse adresten çıkar */
    if (/\.github\.io$/.test(location.hostname)) {
      $("stOwner").value = location.hostname.split(".")[0];
      $("stRepo").value = location.pathname.split("/")[1] || location.hostname;
    }

    var creds = readCreds();
    if (creds && creds.token) {
      $("login").hidden = true;
      openWith(creds).catch(function () {
        localStorage.removeItem(STORE);
        sessionStorage.removeItem(STORE);
        location.reload();
      });
      return;
    }

    $("login").hidden = true;
    fetch(KEY_PATH + "?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (blob) {
        keyBlob = blob && blob.data ? blob : null;
        showForm(keyBlob ? "pwForm" : "setupForm");
      });
  })();
})();
