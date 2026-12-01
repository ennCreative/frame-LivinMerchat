# Frame Foto QRIS

Web sederhana untuk memasukkan foto ke dalam frame QRIS lalu mengunduh hasilnya.
Semua proses berjalan di browser (tidak ada server / database).

## Fitur
- Unggah foto (tombol atau seret file ke preview)
- Foto otomatis pas di kotak frame
- Geser foto, zoom (slider, scroll mouse, atau pinch di HP), putar 90°
- Download sebagai PNG atau JPG dengan resolusi asli frame (1749 × 2481 px)
- Tema gelap dengan latar marmer, responsif (desktop & HP), branding **ennCreative Tools**

## Struktur
```
index.html   halaman utama
style.css    tampilan
script.js    logika (upload, atur posisi, download)
frame.jpg    gambar frame
bg.jpg       gambar latar belakang
```

## Pasang di GitHub Pages
1. Buat repository baru di GitHub (misal `frame-foto`).
2. Upload keempat file di atas ke repository (Add file → Upload files → Commit).
3. Buka **Settings → Pages**.
4. Di *Source* pilih **Deploy from a branch**, branch **main**, folder **/(root)**, lalu **Save**.
5. Tunggu 1–2 menit. Web bisa dibuka di `https://<username>.github.io/frame-foto/`.

## Ganti frame
1. Ganti `frame.jpg` dengan frame baru.
2. Di `script.js`, ubah `BOX` (posisi dan ukuran kotak foto dalam piksel gambar frame).
3. Di `style.css`, sesuaikan `aspect-ratio` pada `.canvas-wrap` dan posisi `.empty-hint` (persen).
