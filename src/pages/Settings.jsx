import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { ensureGIS, getAccessToken, isStandaloneMode, isGISEnvironmentSupported } from "../utils/drive";
import { X } from "lucide-react";

function Settings() {
  const [driveAuthorized, setDriveAuthorized] = useState(() => localStorage.getItem("driveAuthorized") === "true");
  const [autoBackup, setAutoBackup] = useState(() => localStorage.getItem("autoBackup") === "true");
  const [isDarkMode, setIsDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');
  
  // Pengeluaran Rutin state
  const [recurringExpenses, setRecurringExpenses] = useState(() => {
    try { return JSON.parse(localStorage.getItem("recurringExpenses")) || []; } catch { return []; }
  });
  const [categories] = useState(() => {
    try { return JSON.parse(localStorage.getItem("categories")) || []; } catch { return []; }
  });
  const [newRecurringTitle, setNewRecurringTitle] = useState("");
  const [newRecurringCategory, setNewRecurringCategory] = useState("");

  // Detect PWA mode for informational purposes
  const isStandalone = isStandaloneMode();
  const isGISEnabled = isGISEnvironmentSupported();

  useEffect(() => {
    localStorage.setItem("autoBackup", autoBackup ? "true" : "false");
  }, [autoBackup]);

  // Toggle dark mode function
  const toggleDarkMode = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    if (newMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      updateThemeColor('#000000');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
      updateThemeColor('#ffffff');
    }
  };

  // Function to update theme-color meta tag
  const updateThemeColor = (color) => {
    let metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (!metaThemeColor) {
      metaThemeColor = document.createElement('meta');
      metaThemeColor.name = 'theme-color';
      document.head.appendChild(metaThemeColor);
    }
    metaThemeColor.setAttribute('content', color);
    document.documentElement.style.backgroundColor = color;
  };

  const connectDrive = async () => {
    try {
      await ensureGIS();
      await getAccessToken({ interactive: true });
      localStorage.setItem("driveAuthorized", "true");
      setDriveAuthorized(true);
    } catch (e) {
      console.error(e);
      localStorage.setItem("driveAuthorized", "false");
      setDriveAuthorized(false);
    }
  };

  const disconnectDrive = () => {
    localStorage.setItem("driveAuthorized", "false");
    setDriveAuthorized(false);
  };

  // Pengeluaran Rutin CRUD
  const addRecurringExpense = () => {
    const title = newRecurringTitle.trim();
    const category = newRecurringCategory.trim();
    if (!title || !category) return;
    const updated = [...recurringExpenses, { title, category }];
    setRecurringExpenses(updated);
    localStorage.setItem("recurringExpenses", JSON.stringify(updated));
    setNewRecurringTitle("");
    setNewRecurringCategory("");
  };

  const removeRecurringExpense = (index) => {
    const updated = recurringExpenses.filter((_, i) => i !== index);
    setRecurringExpenses(updated);
    localStorage.setItem("recurringExpenses", JSON.stringify(updated));
  };

  const clearLocalData = async () => {
    if (!confirm("Hapus semua data lokal (pengeluaran, kategori, periode, pengaturan)?")) return;
    try {
      // Hapus hanya data aplikasi ini secara selektif
      const keys = ['expenses', 'categories', 'payPeriod', 'customReports', 'theme', 'budgetIncome', 'budgetTargetMode', 'budgetTargetNominal', 'budgetTargetPct', 'driveAuthorized', 'autoBackup', 'lastDriveBackupDate', 'driveFolderId', 'onboardingCompleted', 'swipeHintShown', 'globalToast', 'recurringExpenses'];
      keys.forEach(key => {
        try { localStorage.removeItem(key); } catch {}
      });
      // Try unregister service workers (PWA)
      if (navigator.serviceWorker) {
        const regs = await navigator.serviceWorker.getRegistrations();
        for (const r of regs) {
          try { await r.unregister(); } catch {}
        }
      }
    } finally {
      // Reload app
      window.location.href = "/";
    }
  };

  return (
    <div className="min-h-screen bg-theme-primary text-theme-primary p-4 sm:p-6 pb-24 sm:pb-6">
      <div className="max-w-md mx-auto bg-theme-primary rounded-2xl shadow-lg p-6 border border-theme-primary">
        <h2 className="text-2xl font-semibold mb-4 text-center">Pengaturan</h2>
        <p className="text-theme-muted text-sm mb-6 text-center">
          Kelola kategori dan cadangkan/pulihkan data pengeluaranmu.
        </p>

        {/* Theme Toggle */}
        <div className="mb-6">
          <div className="bg-theme-secondary rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold text-theme-primary">Tema Aplikasi</div>
                <div className="text-sm text-theme-tertiary">Pilih tema terang atau gelap</div>
              </div>
              <button
                onClick={toggleDarkMode}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold flex items-center gap-2"
              >
                {isDarkMode ? (
                  <>
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" fillRule="evenodd" clipRule="evenodd" />
                    </svg>
                    Light
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
                    </svg>
                    Dark
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Google Drive */}
        <div className="mb-6">
          <div className="bg-theme-secondary rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold">Google Drive</div>
                <div className="text-sm text-theme-tertiary">Aktifkan backup otomatis dan manual</div>
              </div>
              {driveAuthorized ? (
                <button onClick={disconnectDrive} className="px-3 py-2 rounded bg-red-600 hover:bg-red-500 text-sm text-white">Putuskan</button>
              ) : (
                <button onClick={connectDrive} className="px-3 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-sm text-white">Hubungkan</button>
              )}
            </div>
            <div className="mt-2 text-xs">
              Status: {driveAuthorized ? <span className="text-emerald-600 dark:text-emerald-400">Terhubung</span> : <span className="text-theme-tertiary">Belum terhubung</span>}
            </div>
            <div className="mt-3 flex items-center justify-between">
              <div className="text-sm text-theme-secondary">Backup otomatis harian</div>
              <label className="inline-flex items-center gap-2">
                <input 
                  type="checkbox" 
                  checked={autoBackup} 
                  disabled={!driveAuthorized}
                  onChange={(e) => {
                    if (!driveAuthorized) return;
                    setAutoBackup(e.target.checked);
                  }} 
                />
                <span className="text-sm">{autoBackup ? 'ON' : 'OFF'}</span>
              </label>
            </div>
            {!driveAuthorized && (
              <div className="mt-2 text-xs text-orange-600 dark:text-orange-400">
                ⚠️ Hubungkan Google Drive terlebih dahulu untuk mengaktifkan backup.
              </div>
            )}
            {driveAuthorized && !isGISEnabled && (
              <div className="mt-2 text-xs text-blue-600 dark:text-blue-400">
                💡 PWA mode: Backup harian akan meminta upload ke Google Drive App.
              </div>
            )}
          </div>
        </div>

        {/* Pengeluaran Rutin */}
        <div className="mb-6">
          <div className="bg-theme-secondary rounded-xl p-4">
            <div className="mb-3">
              <div className="font-semibold text-theme-primary">Pengeluaran Rutin</div>
              <div className="text-sm text-theme-tertiary">Daftar tagihan wajib tiap bulan. Otomatis tercentang jika ada pengeluaran dengan kategori & judul yang sama.</div>
            </div>

            {/* Daftar item */}
            {recurringExpenses.length > 0 && (
              <div className="space-y-2 mb-3">
                {recurringExpenses.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between bg-theme-primary rounded-lg px-3 py-2">
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-theme-primary truncate">{item.title}</div>
                      <div className="text-xs text-theme-tertiary">{item.category}</div>
                    </div>
                    <button
                      onClick={() => removeRecurringExpense(idx)}
                      className="ml-2 p-1 rounded-full hover:bg-red-100 dark:hover:bg-red-900/30 text-red-500"
                      aria-label="Hapus"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Form tambah */}
            <div className="space-y-2">
              <input
                type="text"
                placeholder="Nama pengeluaran (mis. Kredit A)"
                value={newRecurringTitle}
                onChange={(e) => setNewRecurringTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-theme-primary border border-theme-primary text-theme-primary placeholder-theme-muted focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <select
                value={newRecurringCategory}
                onChange={(e) => setNewRecurringCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-theme-primary border border-theme-primary text-theme-primary focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Pilih kategori</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              <button
                onClick={addRecurringExpense}
                disabled={!newRecurringTitle.trim() || !newRecurringCategory}
                className="w-full px-3 py-2 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Tambah
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          <Link
            to="/categories"
            className="block rounded-xl bg-theme-secondary hover:bg-theme-tertiary transition-colors p-4"
          >
            <div className="font-semibold">Kategori</div>
            <div className="text-sm text-theme-secondary">Tambah, ubah, atau hapus kategori pengeluaran.</div>
          </Link>

          <Link
            to="/backup"
            className="block rounded-xl bg-theme-secondary hover:bg-theme-tertiary transition-colors p-4"
          >
            <div className="font-semibold">Backup & Restore</div>
            <div className="text-sm text-theme-secondary">Simpan cadangan data atau pulihkan dari file.</div>
          </Link>

          <button
            onClick={clearLocalData}
            className="block text-left rounded-xl bg-theme-primary border border-red-200 dark:border-red-900 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors p-4"
          >
            <div className="font-semibold">Hapus Semua Data Lokal</div>
            <div className="text-sm text-theme-tertiary">Gunakan bila perlu reset total (termasuk cache PWA). Aksi ini tidak bisa dibatalkan.</div>
          </button>
        </div>

        
      </div>
    </div>
  );
}

export default Settings;
