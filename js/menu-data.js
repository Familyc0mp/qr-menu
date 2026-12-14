/*
 * MENÜ VERİSİ
 * -----------
 * Fiyat veya ürün değiştirmek için yalnızca bu dosyayı düzenlemeniz yeterli.
 *
 * Ürün alanları:
 *   name        : Ürün adı (zorunlu)
 *   price       : Fiyat, sayı olarak (zorunlu)
 *   note        : Adın yanında küçük not, örn. "5 Adet" (isteğe bağlı)
 *   contents    : İçerik listesi, tepsiler gibi ürünler için (isteğe bağlı)
 *   available   : false yazılırsa "Tükendi" olarak gösterilir (isteğe bağlı)
 */
window.MENU = {
  restaurant: {
    name: "Yıldız Lezzet Günleri",
    currency: "₺"
  },

  categories: [
    {
      id: "corba",
      name: "Çorbalar",
      icon: "🍲",
      items: [
        { name: "Arabaşı Çorbası", price: 140 },
        { name: "Gerdan Çorbası", price: 140 }
      ]
    },
    {
      id: "izgara",
      name: "Izgara",
      icon: "🔥",
      items: [
        { name: "Adana Dürüm", price: 220 },
        { name: "Adana Porsiyon", price: 280 },
        { name: "Kasap Köfte Dürüm", note: "5 Adet", price: 220 },
        { name: "Kasap Köfte Porsiyon", note: "7 Adet", price: 300 },
        { name: "Kuzu Şiş Dürüm", price: 250 },
        { name: "Kuzu Şiş Porsiyon", price: 300 },
        { name: "Tavuk Şiş Dürüm", price: 200 },
        { name: "Tavuk Şiş Porsiyon", price: 250 },
        { name: "Kuzu Pirzola Porsiyon", note: "4 Adet", price: 400 },
        { name: "Tavuk Pirzola Porsiyon", note: "2 Adet", price: 300 },
        { name: "Tavuk Kanat", note: "7 Adet", price: 350 }
      ]
    },
    {
      id: "doner",
      name: "Döner",
      icon: "🥙",
      items: [
        { name: "Et Döner Dürüm", price: 220 },
        { name: "Et Döner Porsiyon", price: 300 },
        { name: "Tavuk Döner Dürüm", price: 150 },
        { name: "Tavuk Döner Porsiyon", price: 220 },
        { name: "Et İskender", price: 350 },
        { name: "Tavuk İskender", price: 250 }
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
          contents: [
            "Tavuk Döner (90 gr)", "Adana (1 Adet)", "Tavuk Şiş (1 Adet)",
            "Kuzu Şiş (1 Adet)", "Köfte (5 Adet)", "Et Döner (80 gr)", "Pilav (2 Adet)"
          ]
        },
        {
          name: "4 Kişilik Tepsi",
          price: 2500,
          contents: [
            "Tavuk Döner (140 gr)", "Adana (2 Adet)", "Tavuk Şiş (2 Adet)",
            "Kuzu Şiş (2 Adet)", "Köfte (10 Adet)", "Et Döner (140 gr)", "Pilav (4 Adet)"
          ]
        }
      ]
    },
    {
      id: "one-cikanlar",
      name: "Öne Çıkanlar",
      icon: "⭐",
      items: [
        { name: "Hamsi Tava", price: 300 },
        { name: "İstavrit", price: 200 },
        { name: "Fred Chicken", note: "Orta Boy", price: 400 },
        { name: "Fred Chicken", note: "Aile Boy", price: 750 }
      ]
    },
    {
      id: "tatli",
      name: "Tatlılar",
      icon: "🍰",
      items: [
        { name: "Baklava", price: 650 },
        { name: "Sarma", note: "kg", price: 400 },
        { name: "Çiğköfte", note: "kg", price: 400 },
        { name: "Saç Böreği", price: 80 },
        { name: "Saç Böreği", note: "Kıymalı", price: 100 }
      ]
    },
    {
      id: "icecek",
      name: "İçecekler",
      icon: "🥤",
      items: [
        { name: "Su", note: "Bardak", price: 5 },
        { name: "Ayran", price: 20 },
        { name: "Gazoz", price: 30 }
      ]
    }
  ]
};
