# Generator Nota - Jajanan Ibun 🧾

Generator nota/struk belanja sederhana untuk toko Jajanan Ibun.

## ✨ Fitur

- 📝 Input nota dengan informasi customer dan item belanja
- 🔢 Nomor nota otomatis (format: YYYYMMDD-HHMMSS)
- 👁️ Preview struk real-time
- 💾 Export nota ke gambar (PNG)
- 📚 History nota dengan fitur search
- 🔍 Cari nota berdasarkan nama customer atau nomor nota
- 📱 Responsive design (mobile & desktop)

## 🚀 Cara Pakai

### 1. Buka file `index.html` di browser

Atau jalankan dengan local server:
```bash
# Dengan Python
python -m http.server 8000

# Dengan Node.js (http-server)
npx http-server

# Dengan PHP
php -S localhost:8000
```

Akses di browser: `http://localhost:8000`

### 2. Buat Nota Baru

1. Isi nama customer
2. Pilih tanggal (default: hari ini)
3. Tambah item belanja (nama, qty, harga)
4. Klik "Preview Nota"
5. Klik "Simpan & Export Gambar"

### 3. Lihat History

1. Klik tab "History"
2. Gunakan search untuk cari nota
3. Klik nota untuk lihat detail
4. Export ulang jika diperlukan

## 📁 Struktur File

```
nota-generator/
├── index.html      # Halaman utama
├── style.css       # Styling
├── app.js          # Logic aplikasi
└── README.md       # Dokumentasi
```

## 💾 Penyimpanan Data

- Data nota disimpan di `localStorage` browser
- Format: JSON
- Tidak ada database server (100% client-side)
- Data tetap ada selama tidak clear browser data

## 🎨 Customisasi

### Ubah Info Toko

Edit di `app.js` fungsi `generateStrukHTML()`:

```javascript
<p style="font-weight: 600; margin-top: 8px;">Jajanan Ibun</p>
<p>Perum Godean Jogja Hills, D1-14</p>
<p>Sleman - Yogyakarta</p>
<p>Telp: 085778111136</p>
```

### Ubah Warna Tema

Edit di `style.css`:

```css
header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}
```

## 🌐 Deploy

### Deploy ke Subdirectory `/nota/`

1. Upload semua file ke folder `/nota/` di server
2. Akses via: `https://catetanku.xo.je/nota/`

### Deploy ke Netlify/Vercel

```bash
# Drag & drop folder nota-generator ke Netlify
# Atau gunakan CLI
netlify deploy --dir=nota-generator --prod
```

## 📱 Screenshot

```
┌─────────────────────┐
│  🧾 Generator Nota  │
│   Jajanan Ibun      │
├─────────────────────┤
│ [Buat Nota][History]│
├─────────────────────┤
│ Nomor: 20250304...  │
│ Customer: [____]    │
│ Tanggal: [____]     │
│                     │
│ Item Belanja:       │
│ [Nama][Qty][Harga]  │
│ [+ Tambah Item]     │
│                     │
│ Total: Rp 0         │
│ [Preview] [Reset]   │
└─────────────────────┘
```

## 🔧 Troubleshooting

### Export gambar tidak jalan
- Pastikan browser support html2canvas
- Coba di browser lain (Chrome/Firefox recommended)

### Data hilang
- Data tersimpan di localStorage browser
- Jangan clear browser data
- Backup dengan export semua nota

### Tampilan berantakan di mobile
- Pastikan viewport meta tag ada di HTML
- Refresh halaman

## 📄 License

Free to use untuk personal/commercial.

---

Made with ❤️ for Jajanan Ibun
