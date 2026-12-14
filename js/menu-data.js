/*
 * MENÜ VERİSİ
 * -----------
 * Fiyat, ürün veya görsel değiştirmek için yalnızca bu dosyayı düzenlemeniz yeterli.
 *
 * Ürün alanları:
 *   name        : Ürün adı (zorunlu)
 *   price       : Fiyat, sayı olarak (zorunlu)
 *   note        : Adın yanında küçük not, örn. "5 Adet" (isteğe bağlı)
 *   image       : Fotoğraf yolu, örn. "img/adana-durum.jpg" (isteğe bağlı)
 *                 Fotoğrafı img/ klasörüne koyun. Dosya yoksa yerine emoji görünür.
 *   emoji       : Fotoğraf yokken gösterilecek simge (isteğe bağlı)
 *   contents    : İçerik listesi, tepsiler gibi ürünler için (isteğe bağlı)
 *   available   : false yazılırsa "Tükendi" olarak gösterilir (isteğe bağlı)
 *
 * Kategori alanı:
 *   highlight   : true ise kategori ilk sayfada vitrin olarak öne çıkarılır.
 */
window.MENU = {
  restaurant: {
    name: "Yıldız Lezzet Günleri",
    currency: "₺"
  },

  categories: [
    {
      id: "one-cikanlar",
      name: "Öne Çıkanlar",
      icon: "⭐",
      highlight: true,
      items: [
        { name: "Hamsi Tava", price: 300, emoji: "🐟", image: "img/hamsi-tava.jpg" },
        { name: "İstavrit", price: 200, emoji: "🐟", image: "img/istavrit.jpg" },
        { name: "Fred Chicken", note: "Orta Boy", price: 400, emoji: "🍗", image: "img/fred-chicken.jpg" },
        { name: "Fred Chicken", note: "Aile Boy", price: 750, emoji: "🍗", image: "img/fred-chicken-aile.jpg" }
      ]
    },
    {
      id: "corba",
      name: "Çorbalar",
      icon: "🍲",
      items: [
        { name: "Arabaşı Çorbası", price: 140, emoji: "🍲", image: "img/arabasi-corbasi.jpg" },
        { name: "Gerdan Çorbası", price: 140, emoji: "🍲", image: "img/gerdan-corbasi.jpg" }
      ]
    },
    {
      id: "izgara",
      name: "Izgara",
      icon: "🔥",
      items: [
        { name: "Adana Dürüm", price: 220, emoji: "🌯", image: "img/adana-durum.jpg" },
        { name: "Adana Porsiyon", price: 280, emoji: "🍢", image: "img/adana-porsiyon.jpg" },
        { name: "Kasap Köfte Dürüm", note: "5 Adet", price: 220, emoji: "🌯", image: "img/kofte-durum.jpg" },
        { name: "Kasap Köfte Porsiyon", note: "7 Adet", price: 300, emoji: "🧆", image: "img/kofte-porsiyon.jpg" },
        { name: "Kuzu Şiş Dürüm", price: 250, emoji: "🌯", image: "img/kuzu-sis-durum.jpg" },
        { name: "Kuzu Şiş Porsiyon", price: 300, emoji: "🍢", image: "img/kuzu-sis-porsiyon.jpg" },
        { name: "Tavuk Şiş Dürüm", price: 200, emoji: "🌯", image: "img/tavuk-sis-durum.jpg" },
        { name: "Tavuk Şiş Porsiyon", price: 250, emoji: "🍢", image: "img/tavuk-sis-porsiyon.jpg" },
        { name: "Kuzu Pirzola Porsiyon", note: "4 Adet", price: 400, emoji: "🍖", image: "img/kuzu-pirzola.jpg" },
        { name: "Tavuk Pirzola Porsiyon", note: "2 Adet", price: 300, emoji: "🍗", image: "img/tavuk-pirzola.jpg" },
        { name: "Tavuk Kanat", note: "7 Adet", price: 350, emoji: "🍗", image: "img/tavuk-kanat.jpg" }
      ]
    },
    {
      id: "doner",
      name: "Döner",
      icon: "🥙",
      items: [
        { name: "Et Döner Dürüm", price: 220, emoji: "🌯", image: "img/et-doner-durum.jpg" },
        { name: "Et Döner Porsiyon", price: 300, emoji: "🥙", image: "img/et-doner-porsiyon.jpg" },
        { name: "Tavuk Döner Dürüm", price: 150, emoji: "🌯", image: "img/tavuk-doner-durum.jpg" },
        { name: "Tavuk Döner Porsiyon", price: 220, emoji: "🥙", image: "img/tavuk-doner-porsiyon.jpg" },
        { name: "Et İskender", price: 350, emoji: "🍛", image: "img/et-iskender.jpg" },
        { name: "Tavuk İskender", price: 250, emoji: "🍛", image: "img/tavuk-iskender.jpg" }
      ]
    },
    {
      id: "tepsi",
      name: "Tepsiler",
      icon: "🍽️",
      items: [
        {
          name: "2 Kişilik Tepsi",
          price: 1300,
          emoji: "🍽️",
          image: "img/tepsi-2-kisilik.jpg",
          contents: [
            "Tavuk Döner (90 gr)", "Adana (1 Adet)", "Tavuk Şiş (1 Adet)",
            "Kuzu Şiş (1 Adet)", "Köfte (5 Adet)", "Et Döner (80 gr)", "Pilav (2 Adet)"
          ]
        },
        {
          name: "4 Kişilik Tepsi",
          price: 2500,
          emoji: "🍽️",
          image: "img/tepsi-4-kisilik.jpg",
          contents: [
            "Tavuk Döner (140 gr)", "Adana (2 Adet)", "Tavuk Şiş (2 Adet)",
            "Kuzu Şiş (2 Adet)", "Köfte (10 Adet)", "Et Döner (140 gr)", "Pilav (4 Adet)"
          ]
        }
      ]
    },
    {
      id: "tatli",
      name: "Tatlılar",
      icon: "🍰",
      items: [
        { name: "Baklava", price: 650, emoji: "🍯", image: "img/baklava.jpg" },
        { name: "Sarma", note: "kg", price: 400, emoji: "🫔", image: "img/sarma.jpg" },
        { name: "Çiğköfte", note: "kg", price: 400, emoji: "🥬", image: "img/cigkofte.jpg" },
        { name: "Saç Böreği", price: 80, emoji: "🥟", image: "img/sac-boregi.jpg" },
        { name: "Saç Böreği", note: "Kıymalı", price: 100, emoji: "🥟", image: "img/sac-boregi-kiymali.jpg" }
      ]
    },
    {
      id: "icecek",
      name: "İçecekler",
      icon: "🥤",
      items: [
        { name: "Su", note: "Bardak", price: 5, emoji: "💧", image: "img/su.jpg" },
        { name: "Ayran", price: 20, emoji: "🥛", image: "img/ayran.jpg" },
        { name: "Gazoz", price: 30, emoji: "🥤", image: "img/gazoz.jpg" }
      ]
    }
  ]
};
