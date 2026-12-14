/* Menü sitesi ve yönetim paneli için ortak yardımcılar */
window.QR = (function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function norm(s) {
    return String(s || "").toLocaleLowerCase("tr-TR")
      .replace(/ı/g, "i").replace(/ş/g, "s").replace(/ğ/g, "g")
      .replace(/ü/g, "u").replace(/ö/g, "o").replace(/ç/g, "c");
  }

  function money(n) {
    return Number(n).toLocaleString("tr-TR", { maximumFractionDigits: 2 });
  }

  /* İndirim: { type: "percent", value: 20 } ya da { type: "price", value: 240 } */
  function finalPrice(item) {
    var p = Number(item.price) || 0, d = item.discount;
    if (!d || !(Number(d.value) > 0)) return p;
    if (d.type === "percent") {
      var v = Math.min(Number(d.value), 100);
      return Math.round(p * (100 - v) / 100);
    }
    if (d.type === "price") return Math.min(Number(d.value), p);
    return p;
  }

  function hasDiscount(item) {
    return finalPrice(item) < (Number(item.price) || 0);
  }

  function discountPercent(item) {
    var p = Number(item.price) || 0;
    return p ? Math.round((p - finalPrice(item)) * 100 / p) : 0;
  }

  /* "Yıldız\nLezzet" -> güvenli HTML, satır sonları <br> */
  function multiline(s) {
    return esc(s).replace(/\n/g, "<br>");
  }

  return {
    esc: esc, norm: norm, money: money, multiline: multiline,
    finalPrice: finalPrice, hasDiscount: hasDiscount, discountPercent: discountPercent
  };
})();
