import { useEffect, useMemo, useState } from "react";
import { ensureGIS, getAccessToken, uploadJsonToDrive, listLatestBackupsInRoot, findOrCreateFolder, listLatestInFolder, downloadFileContent, isGISEnvironmentSupported, validateFilesIntegrity, getLatestBackupForMode, generateUniversalBackupFiles, getLatestUniversalBackup } from "../utils/drive";
import { pwaBackupToDrive, pwaRestoreFromDrive, isPWAEnvironment, getPWAEnvironmentInfo } from "../utils/pwa-backup";

function BackupRestore() {
  const [message, setMessage] = useState("");
  const [debugInfo, setDebugInfo] = useState("");
  const [backupInfo, setBackupInfo] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const driveAuthorized = localStorage.getItem("driveAuthorized") === "true";
  const isGISEnabled = isGISEnvironmentSupported();
  const isPWA = isPWAEnvironment(); // PWA detection terpisah

  // Debug monitoring setelah state didefinisikan
  useEffect(() => {
    console.log("debugInfo changed:", debugInfo.length, "characters");
    console.log("debugInfo content preview:", debugInfo.substring(0, 100));
  }, [debugInfo]);

  // Debug helper untuk menampilkan info di UI
  const addDebugInfo = (info) => {
    const timestamp = new Date().toLocaleTimeString();
    const debugLine = `[${timestamp}] ${info}\n`;
    console.log("DEBUG:", debugLine.trim()); // Tambah console log
    console.log("Current debugInfo length:", debugInfo.length);
    setDebugInfo(prev => {
      const newDebugInfo = prev + debugLine;
      console.log("New debugInfo length:", newDebugInfo.length);
      return newDebugInfo;
    });
  };

  const buildPayload = useMemo(() => {
    return () => {
      const lsExpenses = JSON.parse(localStorage.getItem("expenses") || "[]");
      const categories = JSON.parse(localStorage.getItem("categories") || "[]");
      const payPeriod = JSON.parse(localStorage.getItem("payPeriod") || "null");
      const customReports = JSON.parse(localStorage.getItem("customReports") || "[]");
      const theme = localStorage.getItem("theme") || "dark";
      const recurringExpenses = JSON.parse(localStorage.getItem("recurringExpenses") || "[]");
      return { expenses: lsExpenses, categories, payPeriod, customReports, theme, recurringExpenses };
    };
  }, []);

  // Pindahkan fungsi helper ke atas untuk fix hoisting
  const handleChromeBackup = async (payload, today) => {
    // Chrome backup dengan universal format
    const backupFiles = generateUniversalBackupFiles(payload, today);
    
    await ensureGIS();
    const token = await getAccessToken({ interactive: false });
    
    // Upload universal file
    for (const file of backupFiles) {
      const result = await uploadJsonToDrive(file.name, file.data, token);
      console.log("Chrome universal backup result:", result);
    }
    
    localStorage.setItem("lastDriveBackupDate", today);
    setMessage("✅ Backup universal ke Google Drive berhasil (Chrome mode)");
  };

  const handlePWABackup = async (payload, today) => {
    // Gunakan PWA module terpisah
    addDebugInfo("🔄 Memulai PWA backup dengan dedicated module...");
    
    const envInfo = getPWAEnvironmentInfo();
    addDebugInfo(`📱 PWA Environment: ${JSON.stringify(envInfo)}`);
    
    const result = await pwaBackupToDrive(payload, today, addDebugInfo);
    
    if (result.success) {
      setMessage(result.message);
      addDebugInfo(`✅ PWA backup selesai: ${result.filename}`);
    } else {
      setMessage(result.message);
      addDebugInfo(`❌ PWA backup gagal: ${result.message}`);
    }
  };

   const handleCheckBackup = async () => {
    if (!driveAuthorized) {
      setMessage("❌ Google Drive belum terhubung.");
      return;
    }

    setIsLoading(true);
    setMessage("⏳ Mengecek backup terakhir...");

    try {
      setMessage("🔍 Mengecek backup terakhir...");
      
      let token;
      if (isPWA) {
        // PWA mode: gunakan dedicated PWA auth
        await ensureGIS();
        token = await getAccessToken({ interactive: true });
      } else {
        // Chrome mode: gunakan existing logic
        await ensureGIS();
        try {
          token = await getAccessToken({ interactive: false });
        } catch {
          token = await getAccessToken({ interactive: true });
        }
      }

      // Cek backup terbaru
      const files = await getLatestUniversalBackup(token);
      
      if (!files.length) {
        setBackupInfo({
          found: false,
          message: "Tidak ada backup di Google Drive"
        });
        setMessage("❌ Tidak ada backup di Google Drive");
        return;
      }

      const latestBackup = files[0];
      
      // Format tanggal dan waktu
      const modifiedDate = new Date(latestBackup.modifiedTime);
      const formattedDate = modifiedDate.toLocaleDateString('id-ID', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
      const formattedTime = modifiedDate.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit'
      });

      setBackupInfo({
        found: true,
        filename: latestBackup.name,
        date: formattedDate,
        time: formattedTime,
        fileId: latestBackup.id,
        modifiedTime: latestBackup.modifiedTime
      });

      setMessage(`✅ Backup terakhir ditemukan: ${latestBackup.name}`);
      
     } catch (e) {
       console.error("Check backup error:", e);
       setMessage("❌ Gagal mengecek backup");
       setBackupInfo({
         found: false,
         message: "Gagal mengecek backup: " + e.message
       });
     } finally {
       setIsLoading(false);
       setTimeout(() => setMessage(""), 5000);
     }
   };

  const handleBackup = () => {
    const data = buildPayload();
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const now = new Date();
    const date = now.toISOString().slice(0, 10);
    const ts = `${date}_${String(now.getHours()).padStart(2,'0')}-${String(now.getMinutes()).padStart(2,'0')}-${String(now.getSeconds()).padStart(2,'0')}`;
    a.download = `my-budget-backup-${ts}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage("✅ Backup diunduh");
    setTimeout(() => setMessage(""), 3000);
  };

  const handleBackupDrive = async () => {
    if (!driveAuthorized) {
      setMessage("❌ Google Drive belum terhubung. Buka Pengaturan → Hubungkan.");
      return;
    }

    setIsLoading(true);
    setMessage("⏳ Sedang backup...");

    try {
      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      const payload = buildPayload();
      
      if (isPWA) {
        // PWA mode: gunakan dedicated PWA module
        addDebugInfo("📱 Menggunakan PWA backup module...");
        await handlePWABackup(payload, today);
      } else {
        // Chrome mode: gunakan existing logic yang sudah berfungsi
        addDebugInfo("🌐 Menggunakan Chrome backup logic...");
        await handleChromeBackup(payload, today);
      }
    } catch (e) {
      console.error(e);
      setMessage("❌ Gagal backup ke Google Drive");
      addDebugInfo(`❌ Backup error: ${e.message}`);
    } finally {
      setIsLoading(false);
      setTimeout(() => setMessage(""), 5000);
    }
  };

   const handleRestoreFromDrive = async () => {
     setDebugInfo("");
     addDebugInfo("🔄 Mulai restore...");
     
     if (!driveAuthorized) {
       setMessage("❌ Google Drive belum terhubung.");
       return;
     }

     setIsLoading(true);
     setMessage("⏳ Sedang restore dari Google Drive...");
     
     try {
      if (isPWA) {
        // PWA mode: gunakan dedicated PWA restore module
        addDebugInfo("📱 Menggunakan PWA restore module...");
        const result = await pwaRestoreFromDrive(addDebugInfo);
        
        if (result.success) {
          // Restore data ke localStorage dan state
          const data = result.data;
          addDebugInfo(`📥 Data downloaded: type=${typeof data}, isArray=${Array.isArray(data)}`);
          
          const dataKeys = typeof data === 'object' && data !== null ? Object.keys(data) : 'N/A';
          addDebugInfo(`🔑 Data keys: ${dataKeys}`);
          addDebugInfo(`📊 Expenses count: ${data.expenses?.length || 0}`);
          
          if (Array.isArray(data)) {
            addDebugInfo(`💰 Restore legacy array: ${data.length} items`);
            localStorage.setItem("expenses", JSON.stringify(data));
            setMessage(`✅ Restore berhasil: ${data.length} pengeluaran`);
          } else {
            let restoredCount = 0;
            
            if (Array.isArray(data.expenses)) {
              localStorage.setItem("expenses", JSON.stringify(data.expenses));
              restoredCount = data.expenses.length;
              addDebugInfo(`💰 Restore expenses: ${restoredCount} items`);
              addDebugInfo(`📝 Sample expense: ${JSON.stringify(data.expenses[0] || {})}`);
            }
            
            if (data.categories) {
              localStorage.setItem("categories", JSON.stringify(data.categories));
              addDebugInfo(`📂 Restore categories: ${data.categories.length} items`);
            }
            
            if (data.payPeriod) {
              localStorage.setItem("payPeriod", JSON.stringify(data.payPeriod));
              addDebugInfo(`📅 Restore pay period`);
            }
            
            if (data.customReports) {
              localStorage.setItem("customReports", JSON.stringify(data.customReports));
              addDebugInfo(`📊 Restore reports: ${data.customReports.length} items`);
            }
            
            if (data.recurringExpenses) {
              localStorage.setItem("recurringExpenses", JSON.stringify(data.recurringExpenses));
              addDebugInfo(`🔁 Restore recurring: ${data.recurringExpenses.length} items`);
            }
            
            if (data.theme) {
              localStorage.setItem("theme", data.theme);
            }
            
            setMessage(`✅ Restore berhasil: ${restoredCount} pengeluaran`);
          }
          
          addDebugInfo(`✅ Selesai restore dari Google Drive (PWA Module)`);
        } else {
          setMessage(result.message);
          addDebugInfo(`❌ PWA restore gagal: ${result.message}`);
        }
      } else {
        // Chrome mode: gunakan existing logic yang sudah berfungsi
        addDebugInfo("🌐 Menggunakan Chrome restore logic...");
        
        let token;
        if (isGISEnabled) {
          await ensureGIS();
          try {
            token = await getAccessToken({ interactive: false });
            addDebugInfo("✅ Auth berhasil");
          } catch {
            token = await getAccessToken({ interactive: true });
            addDebugInfo("✅ Auth berhasil (interactive)");
          }
        } else {
          addDebugInfo("📱 PWA mode");
          await ensureGIS();
          token = await getAccessToken({ interactive: true });
          addDebugInfo("✅ PWA auth berhasil");
        }
        
        const files = await getLatestUniversalBackup(token, addDebugInfo);
        if (!files.length) {
          addDebugInfo("❌ Tidak ada backup");
          return;
        }
        
        const picked = files[0];
        addDebugInfo(`📁 File selected: ${picked.name}`);
        addDebugInfo(`📅 Modified: ${picked.modifiedTime}`);
        addDebugInfo(`🆔 File ID: ${picked.id}`);
        addDebugInfo(`🌍 Environment: GIS=${isGISEnabled}, Auth=${driveAuthorized}`);
        
        const data = await downloadFileContent(picked.id, token);
        addDebugInfo(`📥 Data downloaded: type=${typeof data}, isArray=${Array.isArray(data)}`);
        
        // Debug detail data yang di-download
        console.log("Downloaded data details:", {
          expensesCount: data.expenses?.length || 0,
          categoriesCount: data.categories?.length || 0,
          hasPayPeriod: !!data.payPeriod,
          hasCustomReports: !!data.customReports,
          sampleExpense: data.expenses?.[0] || null,
          lastExpense: data.expenses?.[data.expenses?.length - 1] || null
        });
        
        // Cari "Dari PWA" dalam data yang di-download
        const dariPWAInDownloaded = data.expenses?.find(e => e.title?.includes("Dari PWA"));
        console.log("Found 'Dari PWA' in downloaded data:", dariPWAInDownloaded);
        
        // Restore logic dengan debug UI
        const dataKeys = typeof data === 'object' && data !== null ? Object.keys(data) : 'N/A';
        addDebugInfo(`🔑 Data keys: ${dataKeys}`);
        addDebugInfo(`📊 Expenses count: ${data.expenses?.length || 0}`);
        
        if (Array.isArray(data)) {
          addDebugInfo(`💰 Restore legacy array: ${data.length} items`);
          localStorage.setItem("expenses", JSON.stringify(data));
          setMessage(`✅ Restore berhasil: ${data.length} pengeluaran`);
        } else {
          let restoredCount = 0;
          
          if (Array.isArray(data.expenses)) {
            localStorage.setItem("expenses", JSON.stringify(data.expenses));
            restoredCount = data.expenses.length;
            addDebugInfo(`💰 Restore expenses: ${restoredCount} items`);
            addDebugInfo(`� Sample expense: ${JSON.stringify(data.expenses[0] || {})}`);
          }
          
          if (data.categories) {
            localStorage.setItem("categories", JSON.stringify(data.categories));
            addDebugInfo(`📂 Restore categories: ${data.categories.length} items`);
          }
          
          if (data.payPeriod) {
            localStorage.setItem("payPeriod", JSON.stringify(data.payPeriod));
            addDebugInfo(`📅 Restore pay period`);
          }
          
          if (data.customReports) {
            localStorage.setItem("customReports", JSON.stringify(data.customReports));
            addDebugInfo(`📊 Restore reports: ${data.customReports.length} items`);
          }
          
          if (data.recurringExpenses) {
            localStorage.setItem("recurringExpenses", JSON.stringify(data.recurringExpenses));
            addDebugInfo(`🔁 Restore recurring: ${data.recurringExpenses.length} items`);
          }
          
          if (data.theme) {
            localStorage.setItem("theme", data.theme);
          }
          
          setMessage(`✅ Restore berhasil: ${restoredCount} pengeluaran`);
        }
        
        addDebugInfo(`✅ Selesai restore dari Google Drive (Chrome)`);
      }
     } catch (e) {
       addDebugInfo(`❌ Error: ${e.message}`);
       setMessage("❌ Gagal restore dari Google Drive");
     } finally {
       setIsLoading(false);
       setTimeout(() => setMessage(""), 5000);
     }
   };

  const handleRestore = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target.result);
        if (!Array.isArray(data)) throw new Error("Format tidak valid");
        localStorage.setItem("expenses", JSON.stringify(data));
        setMessage("✅ Data berhasil di-restore!");
      } catch (err) {
        setMessage("❌ File tidak valid.");
      }
      setTimeout(() => setMessage(""), 3000);
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-screen bg-theme-primary text-theme-primary p-6 pb-24 sm:pb-6">
      <div className="max-w-md mx-auto bg-theme-primary rounded-2xl shadow-lg p-6 text-center border border-theme-primary">
        <h2 className="text-2xl font-semibold mb-4">Backup & Restore</h2>
        <p className="text-gray-500 mb-6 text-sm">
          Simpan salinan data pengeluaranmu, atau pulihkan dari file backup.
        </p>

        <div className="flex flex-col gap-4">
          <button
            onClick={handleBackup}
            className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg transition-all"
          >
            💾 Backup ke File
          </button>

           <button
             onClick={handleBackupDrive}
             data-testid="backup-drive-button"
             className={`px-4 py-2 rounded-lg transition-all ${
               driveAuthorized 
                 ? "bg-emerald-600 hover:bg-emerald-500 text-white" 
                 : "bg-gray-200 text-gray-500"
             }`}
             disabled={!driveAuthorized || isLoading}
             title={driveAuthorized ? "" : "Hubungkan Google Drive di Pengaturan terlebih dahulu"}
           >
             {isLoading ? "⏳ Backup..." : "☁️ Backup ke Google Drive"}
           </button>

           <button
             onClick={handleRestoreFromDrive}
             className={`px-4 py-2 rounded-lg transition-all ${
               driveAuthorized 
                 ? "bg-indigo-600 hover:bg-indigo-500 text-white" 
                 : "bg-gray-200 text-gray-500"
             }`}
             disabled={!driveAuthorized || isLoading}
             title={driveAuthorized ? "" : "Hubungkan Google Drive di Pengaturan terlebih dahulu"}
           >
             {isLoading ? "⏳ Restore..." : "⬇️ Restore dari Google Drive (terbaru)"}
           </button>

           <button
             onClick={handleCheckBackup}
             className={`px-4 py-2 rounded-lg transition-all ${
               driveAuthorized 
                 ? "bg-gray-600 hover:bg-gray-500 text-white" 
                 : "bg-gray-200 text-gray-500"
             }`}
             disabled={!driveAuthorized || isLoading}
             title={driveAuthorized ? "" : "Hubungkan Google Drive di Pengaturan terlebih dahulu"}
           >
             {isLoading ? "⏳ Mengecek..." : "🔍 Cek Backup"}
           </button>

          <label className="cursor-pointer bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-all">
            📂 Restore dari File
            <input
              type="file"
              accept="application/json"
              onChange={handleRestore}
              className="hidden"
            />
          </label>
        </div>

        {message && (
          <p className="mt-4 text-sm text-blue-700 animate-pulse">{message}</p>
        )}

        {/* Debug Info Popup */}
        {(() => {
          console.log("Popup conditional check - debugInfo length:", debugInfo.length);
          console.log("Popup conditional check - debugInfo truthy:", !!debugInfo);
          return debugInfo;
        })() && (
          <div className="mt-4 p-3 bg-gray-900 text-green-400 rounded-lg text-xs font-mono max-h-40 overflow-y-auto">
            <div className="flex justify-between items-center mb-2">
              <span className="text-yellow-400 font-bold">🐛 Debug Info:</span>
              <div className="flex gap-2">
                <button 
                  onClick={(e) => {
                    navigator.clipboard.writeText(debugInfo);
                    const originalText = e.target.textContent;
                    e.target.textContent = '✅ Copied!';
                    setTimeout(() => {
                      e.target.textContent = originalText;
                    }, 2000);
                  }}
                  className="text-blue-400 hover:text-blue-300 text-xs px-2 py-1 border border-blue-400 rounded"
                >
                  📋 Copy
                </button>
                <button 
                  onClick={() => setDebugInfo("")}
                  className="text-red-400 hover:text-red-300 text-xs"
                >
                  ✕ Clear
                </button>
              </div>
            </div>
            <pre className="whitespace-pre-wrap">{debugInfo}</pre>
          </div>
        )}

        {!isGISEnabled && (
          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-xs text-blue-800">
              💡 Mode PWA: Backup dan restore sekarang berfungsi penuh. Backup akan generate 2 file (Chrome + PWA) untuk compatibility.
            </p>
          </div>
        )}

        {/* Popup Info Backup Terakhir */}
        {backupInfo && (
          <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-theme-primary shadow-lg p-4 z-50">
            <div className="max-w-md mx-auto">
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-semibold text-gray-900">🔍 Info Backup Terakhir</h3>
                <button
                  onClick={() => setBackupInfo(null)}
                  className="text-gray-500 hover:text-gray-700 text-sm"
                >
                  ✕
                </button>
              </div>
              
              {backupInfo.found ? (
                <div className="text-sm text-gray-700 space-y-1">
                  <p><span className="font-medium">File:</span> {backupInfo.filename}</p>
                  <p><span className="font-medium">Tanggal:</span> {backupInfo.date}</p>
                  <p><span className="font-medium">Jam:</span> {backupInfo.time}</p>
                  <p className="text-xs text-gray-500 mt-2">
                    File ID: {backupInfo.fileId}
                  </p>
                </div>
              ) : (
                <div className="text-sm text-red-600">
                  <p>{backupInfo.message}</p>
                </div>
              )}
            </div>
          </div>
        )}

        
      </div>
    </div>
  );
}

export default BackupRestore;
