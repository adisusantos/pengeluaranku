# My Budget App 💰

Aplikasi pencatat pengeluaran sederhana dengan tampilan struk belanja yang unik dan backup otomatis ke Google Drive.

## ✨ Fitur Utama

- 📝 Pencatatan pengeluaran cepat & mudah
- 🔔 Pengeluaran rutin & checklist reminder bulanan (auto-match otomatis)
- 🗂️ Kategori pengeluaran yang bisa dikustomisasi
- 📊 Laporan bulanan, custom range & perbandingan periode
- 💰 Budget tracking dengan proyeksi tabungan
- ☁️ Backup otomatis & manual ke Google Drive
- 🔄 Sinkronisasi antar perangkat (Universal Backup)
- 🎨 Tampilan struk belanja yang unik
- 🌙 Dark mode support
- 📱 PWA - bisa diinstall di mobile & desktop

## 🚀 Tech Stack

- React 19 + Vite 7
- Tailwind CSS v4
- React Router v7
- Lucide React (Icons)
- Google Drive API (GIS OAuth2)
- PWA (Progressive Web App)
- Capacitor (untuk Android build)

## 🛠️ Development

### Prerequisites
```bash
node >= 18.0.0
npm >= 9.0.0
```

### Installation
```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### Environment Variables
Salin template `.env.example` menjadi `.env`:
```bash
cp .env.example .env
```
Isi dengan Google OAuth Client ID kamu:
```env
VITE_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
```

## 🌙 Dark Theme

Aplikasi mendukung dark mode dengan toggle di menu Pengaturan. Theme tersimpan otomatis di localStorage.

### CSS Variables
Dark theme menggunakan CSS variables yang didefinisikan di `src/index.css`:
- `bg-theme-primary` - Background utama
- `bg-theme-secondary` - Background sekunder
- `text-theme-primary` - Text utama
- `text-theme-secondary` - Text sekunder
- `border-theme-primary` - Border

## 📱 Build Android App

### Setup Capacitor
```bash
# Install Capacitor
npm install @capacitor/core @capacitor/cli @capacitor/android

# Initialize Capacitor
npx cap init

# Build web assets
npm run build

# Add Android platform
npx cap add android

# Sync & open Android Studio
npx cap sync android
npx cap open android
```

### Generate Signing Key
```bash
keytool -genkey -v -keystore my-budget-app.keystore \
  -alias my-budget-app \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000
```

### Build Release APK/AAB
```bash
cd android
./gradlew assembleRelease  # APK
./gradlew bundleRelease    # AAB (untuk Play Store)
```

## ☁️ Google Drive Integration

### Setup OAuth
1. Buka [Google Cloud Console](https://console.cloud.google.com)
2. Enable Google Drive API
3. Buat OAuth Client ID:
   - Web: untuk development
   - Android: untuk production app
4. Tambahkan Client ID ke `.env`

### Required Scopes
- `https://www.googleapis.com/auth/drive.file`
- `https://www.googleapis.com/auth/userinfo.email`
- `https://www.googleapis.com/auth/userinfo.profile`

## 📦 Project Structure

```
src/
├── components/       # Reusable components
│   ├── Navbar.jsx
│   └── BottomNav.jsx
├── pages/           # Page components
│   ├── Dashboard.jsx
│   ├── AddExpense.jsx
│   ├── Report.jsx
│   ├── Settings.jsx
│   └── ...
├── utils/           # Utility functions
│   ├── drive.js     # Google Drive integration
│   └── pwa-backup.js
├── App.jsx          # Main app component
├── main.jsx         # Entry point
└── index.css        # Global styles + theme variables
```

## 🎨 Design Guidelines

- Minimal & clean interface
- Mobile-first responsive design
- Struk belanja style untuk expense list
- Smooth transitions & animations
- Accessible color contrast (WCAG AA)

## 📝 License

MIT License - feel free to use for personal or commercial projects

## 🤝 Contributing

Contributions are welcome! Feel free to open issues or submit PRs.

---

Made with ❤️ using React + Vite
