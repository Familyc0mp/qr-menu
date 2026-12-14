# Yıldız Lezzet Günleri · QR Menü

Mobil uyumlu, kategorilere ayrılmış dijital menü. Masaya konan QR kod bu sitenin adresine yönlendirilir.

**Canlı adres:** https://familyc0mp.github.io/qr-menu/

## Özellikler

- Hoş geldiniz ekranı → kategori kartları → kategori sayfası
- Kategoriler arasında hızlı geçiş (üstteki kaydırılabilir çipler)
- Tüm menüde arama (Türkçe karakter duyarsız: "cigkofte" → "Çiğköfte")
- Telefonun geri tuşu çalışır; her kategorinin kendi adresi var (örn. `#k/tatli`)
- Kurulum ya da derleme gerekmez: düz HTML, CSS ve JavaScript

## Menüyü güncelleme

Ürünler ve fiyatlar yalnızca [`js/menu-data.js`](js/menu-data.js) dosyasında bulunur.
Fiyatı değiştirip dosyayı kaydedin ve GitHub'a gönderin; site bir iki dakika içinde güncellenir.

```js
{ name: "Adana Dürüm", price: 220 }
{ name: "Kasap Köfte Dürüm", note: "5 Adet", price: 220 }
{ name: "Kuzu İncik", price: 560, available: false }   // "Tükendi" olarak görünür
```

## Yerelde çalıştırma

```bash
python -m http.server 5173
```

Ardından tarayıcıda http://localhost:5173 adresini açın.

## QR kod

Canlı adres için herhangi bir QR kod oluşturucuyla kod üretip masalara koyabilirsiniz.
Adres değişmediği sürece menüyü güncellemek için QR kodu yeniden basmanız gerekmez.

## Ürün fotoğrafları

Fotoğrafları `img/` klasörüne koymanız yeterli; hangi ürünün hangi dosya adını beklediği [`img/README.md`](img/README.md) dosyasında listelenir.
Fotoğrafı olmayan ürünlerde emoji görünür. Fotoğrafa dokunulduğunda büyütülerek açılır.

## Öne Çıkanlar

`js/menu-data.js` içinde `highlight: true` olan kategori, hoş geldiniz ekranında vitrin olarak ve kategori sayfasında en üstte vurgulu kart olarak gösterilir.
