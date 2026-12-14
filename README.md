# Yıldız Lezzet Günleri · QR Menü

Mobil uyumlu, kategorilere ayrılmış dijital menü. Masaya konan QR kod bu sitenin adresine yönlendirilir.

**Canlı adres:** https://familyc0mp.github.io/qr-menu/

## Özellikler

- Hoş geldiniz ekranı → kategori kartları → kategori sayfası
- Kategoriler arasında hızlı geçiş (üstteki kaydırılabilir çipler)
- Tüm menüde arama (Türkçe karakter duyarsız: "cigkofte" → "Çiğköfte")
- Telefonun geri tuşu çalışır; her kategorinin kendi adresi var (örn. `#k/tatli`)
- Kurulum ya da derleme gerekmez: düz HTML, CSS ve JavaScript

## Yönetim paneli

Menüyü yönetmek için **https://familyc0mp.github.io/qr-menu/admin.html** adresini açın.

| Sekme | Ne yapılır |
|---|---|
| ✏️ Düzenleme | Karşılama sayfası ve menü sayfası metinleri; kategori ve ürün ekleme, silme, sıralama |
| 🖼️ Resimler | Ürün fotoğrafı yükleme, değiştirme, kaldırma (otomatik kare kırpılır, 800×800) |
| 🏷️ Fiyat | Fiyat düzenleme, yüzde ya da sabit fiyatla indirim, toplu zam/indirim |
| 🚫 Tükenme | Tükenen ürünleri işaretleme; menüde "Tükendi" damgasıyla görünür |

Değişiklikler **Yayınla** düğmesiyle tek seferde GitHub'a kaydedilir ve yaklaşık 1 dakika içinde sitede görünür.

### Giriş

Panele **yalnızca şifreyle** girilir. İlk açılışta bir kez kurulum yapılır:

1. https://github.com/settings/personal-access-tokens/new adresinde yeni bir *fine-grained token* oluşturun
   (Expiration: uzun bir süre; Repository access: yalnızca `qr-menu`; Permissions → Contents: **Read and write**).
2. Panelin kurulum ekranına bu anahtarı yapıştırın ve en az 10 karakterlik bir şifre belirleyin.

Anahtar, şifreyle (PBKDF2 + AES-256-GCM) şifrelenerek `data/admin-key.json` dosyasına kaydedilir; şifrenin kendisi hiçbir yere kaydedilmez.
Şifreyi değiştirmek ya da süresi dolan anahtarı yenilemek için giriş ekranındaki **Şifreyi değiştir / kurulumu yenile** bağlantısını kullanın.

## Menü verisi

Tüm içerik [`data/menu.json`](data/menu.json) dosyasındadır; panel bu dosyayı düzenler. Elle de düzenlenebilir.

## Yerelde çalıştırma

```bash
python -m http.server 5173
```

Ardından tarayıcıda http://localhost:5173 adresini açın.

## QR kod

Canlı adres için herhangi bir QR kod oluşturucuyla kod üretip masalara koyabilirsiniz.
Adres değişmediği sürece menüyü güncellemek için QR kodu yeniden basmanız gerekmez.
