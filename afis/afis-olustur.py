"""Afişe QR kodu yerleştirip A4 ve 2'li A5 baskı dosyaları üretir.
Kullanım: python make_poster.py <afiş> <çıktı klasörü>
"""
import sys, os
import qrcode
from PIL import Image, ImageFilter, ImageDraw
from reportlab.pdfgen import canvas
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader

URL = "https://familyc0mp.github.io/qr-menu/"
DPI = 300
MARGIN_MM = 4                      # sayfa kenarı boşluğu
BOX = (316, 528, 515, 724)         # orijinal afişteki beyaz kutu (x0,y0,x1,y1), 832x1248
QR_COLOR = (83, 15, 13)            # çerçevenin bordo rengi
QUIET = 2                          # kutu içinde QR çevresi boşluk (modül)

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
poster = Image.open(src).convert("RGB")
PW, PH = poster.size

# QR matrisi
qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_Q, border=0)
qr.add_data(URL); qr.make(fit=True)
matrix = qr.get_matrix()
N = len(matrix)
print("QR modules:", N)

px = lambda mmv: round(mmv / 25.4 * DPI)

def fit(slot_w, slot_h):
    s = min(slot_w / PW, slot_h / PH)
    return PW * s, PH * s

def qr_geometry(x, y, w, h):
    """Afiş (x,y,w,h) konumundayken QR'ın kutu içindeki konumu: (bx0,by0,bw,bh, qx,qy,module)."""
    s = w / PW
    bx0, by0 = x + BOX[0] * s, y + BOX[1] * s
    bw, bh = (BOX[2] - BOX[0]) * s, (BOX[3] - BOX[1]) * s
    side = min(bw, bh)
    module = side / (N + 2 * QUIET)
    qx = bx0 + (bw - module * N) / 2
    qy = by0 + (bh - module * N) / 2
    return bx0, by0, bw, bh, qx, qy, module

# ---------- PNG (300 dpi) ----------
def render_png(page_w_mm, page_h_mm, slots_mm, cut_x_mm=None):
    W, H = px(page_w_mm), px(page_h_mm)
    page = Image.new("RGB", (W, H), "white")
    d = ImageDraw.Draw(page)
    for (sx, sy, sw, sh) in slots_mm:
        aw, ah = px(sw - 2 * MARGIN_MM), px(sh - 2 * MARGIN_MM)
        w, h = fit(aw, ah)
        w, h = round(w), round(h)
        x = px(sx) + (px(sw) - w) // 2
        y = px(sy) + (px(sh) - h) // 2
        img = poster.resize((w, h), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2, 60, 2))
        page.paste(img, (x, y))
        bx0, by0, bw, bh, qx, qy, m = qr_geometry(x, y, w, h)
        d.rectangle([bx0, by0, bx0 + bw, by0 + bh], fill="white")
        # modül kenarlarını tam piksele oturt
        for r, row in enumerate(matrix):
            for c, v in enumerate(row):
                if v:
                    x0, y0 = round(qx + c * m), round(qy + r * m)
                    x1, y1 = round(qx + (c + 1) * m), round(qy + (r + 1) * m)
                    d.rectangle([x0, y0, x1 - 1, y1 - 1], fill=QR_COLOR)
    if cut_x_mm is not None:
        cx = px(cut_x_mm)
        for yy in range(0, H, 40):
            d.line([(cx, yy), (cx, yy + 20)], fill=(170, 170, 170), width=3)
    return page

# ---------- PDF (QR vektörel) ----------
def render_pdf(path, page_w_mm, page_h_mm, slots_mm, cut_x_mm=None):
    c = canvas.Canvas(path, pagesize=(page_w_mm * mm, page_h_mm * mm))
    c.setTitle("Yıldız Lezzet Sofrası - QR Menü Afişi")
    # yüksek çözünürlüklü büyütülmüş afiş (A4 boyutu için 300 dpi)
    big_w, big_h = fit(px(210 - 2 * MARGIN_MM), px(297 - 2 * MARGIN_MM))
    big = poster.resize((round(big_w), round(big_h)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2, 60, 2))
    import io
    buf = io.BytesIO(); big.save(buf, 'JPEG', quality=93, subsampling=0); buf.seek(0)
    reader = ImageReader(buf)
    for (sx, sy, sw, sh) in slots_mm:
        w, h = fit(sw - 2 * MARGIN_MM, sh - 2 * MARGIN_MM)
        x = sx + (sw - w) / 2
        y = sy + (sh - h) / 2              # üstten mm
        top = page_h_mm - y - h            # PDF alttan ölçer
        c.drawImage(reader, x * mm, top * mm, w * mm, h * mm)
        bx0, by0, bw, bh, qx, qy, m = qr_geometry(x, y, w, h)
        c.setFillColorRGB(1, 1, 1); c.setStrokeColorRGB(1, 1, 1)
        c.rect(bx0 * mm, (page_h_mm - by0 - bh) * mm, bw * mm, bh * mm, stroke=0, fill=1)
        c.setFillColorRGB(*[v / 255 for v in QR_COLOR])
        for r, row in enumerate(matrix):
            # yatay koşuları tek dikdörtgen yap (ince boşluk oluşmasın)
            col = 0
            while col < N:
                if row[col]:
                    start = col
                    while col < N and row[col]: col += 1
                    c.rect((qx + start * m) * mm, (page_h_mm - qy - (r + 1) * m) * mm,
                           (col - start) * m * mm, m * mm * 1.002, stroke=0, fill=1)
                else:
                    col += 1
    if cut_x_mm is not None:
        c.setStrokeColorRGB(0.67, 0.67, 0.67); c.setLineWidth(0.4); c.setDash(3, 3)
        c.line(cut_x_mm * mm, 0, cut_x_mm * mm, page_h_mm * mm)
    c.showPage(); c.save()

# A4 dikey, tek afiş
a4 = [(0, 0, 210, 297)]
render_png(210, 297, a4).save(os.path.join(out, "afis-A4.png"), dpi=(DPI, DPI))
render_pdf(os.path.join(out, "afis-A4.pdf"), 210, 297, a4)

# A4 yatay, 2 adet A5 (ortadan kesilecek)
a5x2 = [(0, 0, 148.5, 210), (148.5, 0, 148.5, 210)]
render_png(297, 210, a5x2, cut_x_mm=148.5).save(os.path.join(out, "afis-A5-2li.png"), dpi=(DPI, DPI))
render_pdf(os.path.join(out, "afis-A5-2li.pdf"), 297, 210, a5x2, cut_x_mm=148.5)
print("done")
