import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ensureGIS, getAccessToken, listLatestBackupsInRoot, downloadFileContent, getLatestBackupForMode, getLatestUniversalBackup } from "../utils/drive";

export default function Onboarding() {
  const navigate = useNavigate();

  const [step, setStep] = useState(1); // 1: Drive, 2: Period, 3: Categories
  const [driveAuthorized, setDriveAuthorized] = useState(() => localStorage.getItem("driveAuthorized") === "true");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [categories, setCategories] = useState([]);
  const [newCat, setNewCat] = useState("");

  useEffect(() => {
    // Keep current theme (don't force remove dark)
    const today = new Date();
    const todayISO = today.toISOString().slice(0,10);
    const prev = new Date();
    prev.setMonth(prev.getMonth() - 1);
    const prevISO = prev.toISOString().slice(0,10);
    setStart(prevISO);
    setEnd(todayISO);
  }, []);

  const connectDrive = async () => {
    try {
      await ensureGIS();
      const token = await getAccessToken({ interactive: true });
      localStorage.setItem("driveAuthorized", "true");
      setDriveAuthorized(true);
      
      console.log("[Onboarding] Drive connected, checking for backup to restore...");
      
      // Auto-restore if local data empty
      const hasLocal = (JSON.parse(localStorage.getItem("expenses") || "[]").length > 0);
      console.log("[Onboarding] Has local data:", hasLocal);
      
      if (!hasLocal) {
        try {
          // Gunakan universal backup function (sama seperti Settings)
          const files = await getLatestUniversalBackup(token);
          console.log("[Onboarding] Found backup files:", files.length);
          
          if (files.length) {
            const data = await downloadFileContent(files[0].id, token);
            console.log("[Onboarding] Downloaded backup data:", {
              isArray: Array.isArray(data),
              hasExpenses: data?.expenses ? data.expenses.length : 0,
              dataKeys: data ? Object.keys(data) : []
            });
            
            let restoredExpensesCount = 0;
            if (Array.isArray(data)) {
              // Old format: array of expenses
              localStorage.setItem("expenses", JSON.stringify(data));
              restoredExpensesCount = data.length;
            } else {
              // New format: object with expenses, categories, etc
              if (Array.isArray(data.expenses)) {
                localStorage.setItem("expenses", JSON.stringify(data.expenses));
                restoredExpensesCount = data.expenses.length;
              }
              if (Array.isArray(data.categories)) {
                localStorage.setItem("categories", JSON.stringify(data.categories));
              }
              if (data.payPeriod) {
                localStorage.setItem("payPeriod", JSON.stringify(data.payPeriod));
              }
              if (Array.isArray(data.customReports)) {
                localStorage.setItem("customReports", JSON.stringify(data.customReports));
              }
              // Preserve theme value from backup
              if (data.theme === 'light' || data.theme === 'dark') {
                try { localStorage.setItem('theme', data.theme); } catch {}
              }
            }
            
            console.log("[Onboarding] Restored expenses count:", restoredExpensesCount);
            
            // Finish onboarding if expenses restored (existing user)
            if (restoredExpensesCount > 0) {
              console.log("[Onboarding] Completing onboarding and navigating to dashboard...");
              localStorage.setItem("onboardingCompleted", "true");
              navigate("/");
              return;
            } else {
              console.log("[Onboarding] No expenses in backup, continuing to setup...");
            }
          } else {
            console.log("[Onboarding] No backup files found, continuing to setup...");
          }
        } catch (err) {
          console.error("[Onboarding] Restore error:", err);
          // ignore restore error in onboarding
        }
      } else {
        console.log("[Onboarding] Local data exists, skipping restore");
      }
      
      // Advance to next step after success (only if not returned above)
      console.log("[Onboarding] Advancing to step 2...");
      setStep(2);
    } catch (e) {
      console.error("[Onboarding] Drive connection error:", e);
      localStorage.setItem("driveAuthorized", "false");
      setDriveAuthorized(false);
    }
  };

  const addCategory = () => {
    if (!newCat.trim()) return;
    setCategories((prev) => [...prev, newCat.trim()]);
    setNewCat("");
  };

  const finish = () => {
    if (start && end) {
      localStorage.setItem("payPeriod", JSON.stringify({ start, end }));
      // also store as a custom report entry if not already
      try {
        const key = "customReports";
        const current = JSON.parse(localStorage.getItem(key) || "[]");
        const exists = current.some((r) => r && r.start === start && r.end === end);
        if (!exists) {
          const next = [...current, { name: "Periode Onboarding", start, end }];
          localStorage.setItem(key, JSON.stringify(next));
        }
      } catch {}
    }
    if (categories.length) {
      localStorage.setItem("categories", JSON.stringify(categories));
    }
    localStorage.setItem("onboardingCompleted", "true");
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-theme-primary text-theme-primary p-4 pb-24 sm:p-6">
      <div className="max-w-md mx-auto space-y-6">
        <h1 className="text-2xl font-semibold text-center">Mulai Pengaturan</h1>

        {step === 1 && (
          <div className="bg-theme-primary rounded-2xl border border-theme-primary p-5">
            <div className="font-semibold mb-2">1. Integrasi Google Drive (opsional)</div>
            <p className="text-sm text-theme-tertiary mb-3">Hubungkan untuk backup otomatis/manual. Kamu bisa skip sekarang.</p>
            {driveAuthorized ? (
              <div className="text-emerald-700 dark:text-emerald-400 text-sm mb-3">Status: Terhubung</div>
            ) : (
              <button onClick={connectDrive} className="px-3 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-sm text-white">Hubungkan</button>
            )}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button onClick={()=>setStep(2)} className="w-full px-4 py-2 rounded bg-blue-600 hover:bg-blue-500 text-white">Lanjut</button>
              <button onClick={()=>setStep(2)} className="w-full px-4 py-2 rounded bg-theme-secondary hover:bg-theme-tertiary text-theme-primary">Lewati</button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="bg-theme-primary rounded-2xl border border-theme-primary p-5">
            <div className="font-semibold mb-2">2. Set Periode Gajian</div>
            <div className="grid grid-cols-1 gap-2">
              <input type="date" value={start} onChange={(e)=>setStart(e.target.value)} className="px-3 py-2 rounded bg-theme-primary border border-theme-secondary text-theme-primary focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-gray-400" />
              <input type="date" value={end} onChange={(e)=>setEnd(e.target.value)} className="px-3 py-2 rounded bg-theme-primary border border-theme-secondary text-theme-primary focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-gray-400" />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button onClick={()=>setStep(1)} className="w-full px-4 py-2 rounded bg-theme-secondary hover:bg-theme-tertiary text-theme-primary">Kembali</button>
              <button onClick={()=>setStep(3)} className="w-full px-4 py-2 rounded bg-blue-600 hover:bg-blue-500 text-white">Lanjut</button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="bg-theme-primary rounded-2xl border border-theme-primary p-5">
            <div className="font-semibold mb-2">3. Tambahkan Kategori</div>
            <div className="flex gap-2 mb-2 items-stretch">
              <div className="flex-1 min-w-0">
                <input value={newCat} onChange={(e)=>setNewCat(e.target.value)} placeholder="Nama kategori" className="w-full px-3 py-2 rounded bg-theme-primary border border-theme-secondary text-theme-primary placeholder-theme-muted focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-gray-400" />
              </div>
              <button onClick={addCategory} className="px-3 py-2 rounded bg-blue-600 hover:bg-blue-500 shrink-0 text-white">Tambah</button>
            </div>
             {categories.length>0 && (
               <ul className="text-sm text-theme-secondary list-disc pl-5 space-y-1">
                 {categories.map((c)=>(<li key={c}>{c}</li>))}
               </ul>
             )}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button onClick={()=>setStep(2)} className="w-full px-4 py-2 rounded bg-theme-secondary hover:bg-theme-tertiary text-theme-primary">Kembali</button>
              <button onClick={finish} className="w-full px-4 py-2 rounded bg-blue-600 hover:bg-blue-500 text-white">Selesai</button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-center">
          <button onClick={()=>{localStorage.setItem("onboardingCompleted","true"); navigate("/");}} className="w-full max-w-xs px-4 py-2 rounded bg-theme-secondary hover:bg-theme-tertiary text-theme-primary">Lewati seluruhnya</button>
        </div>
      </div>
    </div>
  );
}
