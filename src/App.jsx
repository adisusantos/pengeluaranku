import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import Dashboard from "./pages/Dashboard";
import AddExpense from "./pages/AddExpense";
import BackupRestore from "./pages/BackupRestore";
import Categories from "./Categories";
import Report from "./pages/Report";
import BottomNav from "./components/BottomNav";
import Settings from "./pages/Settings";
import ExpenseDetail from "./pages/ExpenseDetail";
import AddCustomReport from "./pages/AddCustomReport";
import EditCustomReport from "./pages/EditCustomReport";
import ReportDetail from "./pages/ReportDetail";
import Onboarding from "./pages/Onboarding";
import { ensureGIS, getAccessToken, uploadJsonToDrive, isGISEnvironmentSupported } from "./utils/drive";
import { pwaBackupToDrive } from "./utils/pwa-backup";
import QuickAdd from "./pages/QuickAdd";

// Error Boundary component
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Error caught by boundary:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-theme-primary flex items-center justify-center p-6">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-red-600 mb-4">Terjadi Kesalahan</h1>
            <p className="text-theme-tertiary mb-4">Aplikasi mengalami error. Silakan refresh halaman.</p>
            <button 
              onClick={() => window.location.reload()} 
              className="bg-blue-600 text-white px-4 py-2 rounded-lg"
            >
              Refresh
            </button>
            {this.state.error && (
              <details className="mt-4 text-left text-xs text-theme-muted">
                <summary>Error details</summary>
                <pre>{this.state.error.toString()}</pre>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}



function App() {
  // Note: Semua state management dilakukan via localStorage langsung di masing-masing page.
  // Tidak ada state terpusat di sini karena setiap komponen read/write localStorage sendiri.
  // TODO: Jika scale up, implementasikan Zustand store (sudah ada di dependencies).

  // Enable dark theme by default
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('theme') || 'dark';
      localStorage.setItem('theme', savedTheme);
      if (savedTheme === 'dark') {
        document.documentElement.classList.add('dark');
        // Update status bar color
        updateThemeColor('#000000');
      } else {
        document.documentElement.classList.remove('dark');
        // Update status bar color
        updateThemeColor('#ffffff');
      }
    } catch {}
  }, []);

  // Function to update theme-color meta tag for status bar
  const updateThemeColor = (color) => {
    let metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (!metaThemeColor) {
      metaThemeColor = document.createElement('meta');
      metaThemeColor.name = 'theme-color';
      document.head.appendChild(metaThemeColor);
    }
    metaThemeColor.setAttribute('content', color);
    
    // Force repaint untuk PWA
    document.documentElement.style.backgroundColor = color;
  };

  // State for toast notification
  const [toast, setToast] = useState(null);

  // Auto-backup at app launch when enabled & authorized (hanya sekali saat launch)
  useEffect(() => {
    // Prevent multiple runs using sessionStorage
    const backupCheckDone = sessionStorage.getItem('backupCheckDone');
    if (backupCheckDone) {
      console.log("[Auto Backup] Skipped - already checked this session");
      return;
    }
    
    const run = async () => {
      const onboardingCompleted = localStorage.getItem("onboardingCompleted") === "true";
      const auto = localStorage.getItem("autoBackup") === "true";
      const authorized = localStorage.getItem("driveAuthorized") === "true";
      
      console.log("[Auto Backup] Launch Check:", {
        onboardingCompleted,
        autoBackupEnabled: auto,
        driveAuthorized: authorized
      });
      
      // Don't run auto-backup if onboarding not completed
      if (!onboardingCompleted || !auto || !authorized) {
        console.log("[Auto Backup] Skipped - conditions not met");
        sessionStorage.setItem('backupCheckDone', 'true');
        return;
      }

      // Check if environment supports silent auth
      if (!isGISEnvironmentSupported()) {
        const today = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}-${String(new Date().getDate()).padStart(2, "0")}`;
        const last = localStorage.getItem("lastDriveBackupDate");
        
        console.log("[PWA Auto Backup] Check:", {
          today,
          lastBackupDate: last,
          shouldSkip: last === today
        });
        
        if (last === today) {
          console.log("[PWA Auto Backup] Skipped - backup already done today");
          return;
        }

        setToast({
          type: "info",
          message: "Belum backup hari ini",
          action: {
            text: "Backup",
            onClick: async () => {
              try {
                const currentExpenses = JSON.parse(localStorage.getItem("expenses") || "[]");
                const categories = JSON.parse(localStorage.getItem("categories") || "[]");
                const payPeriod = JSON.parse(localStorage.getItem("payPeriod") || "null");
                const customReports = JSON.parse(localStorage.getItem("customReports") || "[]");
                const theme = localStorage.getItem("theme") || "light";
                const payload = { expenses: currentExpenses, categories, payPeriod, customReports, theme };

                console.log("[PWA Auto Backup] User tapped backup CTA");
                const result = await pwaBackupToDrive(payload, today);
                if (result && result.success) {
                  setToast({ type: "success", message: result.message || "Backup berhasil" });
                } else {
                  setToast({ type: "error", message: result?.message || "Backup gagal" });
                }
              } catch (err) {
                console.error("[PWA Auto Backup] CTA backup failed:", err);
                setToast({ type: "error", message: "Backup gagal. Silakan coba lagi." });
              }
            },
          },
        });

        return;
      }

      // Use local date (YYYY-MM-DD) instead of UTC ISO date
      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      const last = localStorage.getItem("lastDriveBackupDate");
      
      // Debug auto backup logic
      console.log("[Auto Backup] Check:", {
        today,
        lastBackupDate: last,
        shouldSkip: last === today,
        expensesCount: JSON.parse(localStorage.getItem("expenses") || "[]").length || 0
      });
      
      if (last === today) {
        console.log("[Auto Backup] Skipped - backup already done today");
        sessionStorage.setItem('backupCheckDone', 'true');
        return;
      }

      try {
        await ensureGIS();
        const token = await getAccessToken({ interactive: false });
        
        // Ambil current expenses dari localStorage (bukan dari state)
        const currentExpenses = JSON.parse(localStorage.getItem("expenses") || "[]");
        const categories = JSON.parse(localStorage.getItem("categories") || "[]");
        const payPeriod = JSON.parse(localStorage.getItem("payPeriod") || "null");
        const customReports = JSON.parse(localStorage.getItem("customReports") || "[]");
        const recurringExpenses = JSON.parse(localStorage.getItem("recurringExpenses") || "[]");
        const payload = { expenses: currentExpenses, categories, payPeriod, customReports, recurringExpenses };
        
        console.log("[Auto Backup] Chrome backup data:", {
          expensesCount: currentExpenses.length,
          today
        });
        
        await uploadJsonToDrive(`my-budget-backup-${today}.json`, payload, token);
        localStorage.setItem("lastDriveBackupDate", today);
        console.log("[Auto Backup] Success - backup completed for", today);
        setToast({ type: "success", message: "Auto-backup ke Google Drive berhasil" });
        sessionStorage.setItem('backupCheckDone', 'true');
      } catch (err) {
        // Silent token refresh failed; show a non-intrusive hint
        setToast({ type: "info", message: "Auto-backup gagal (Drive perlu dihubungkan ulang)" });
        sessionStorage.setItem('backupCheckDone', 'true');
      }
    };
    run();
  }, []); // Hanya trigger sekali saat app launch, bukan setiap expenses berubah

  // Hide toast after a few seconds
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const RequireOnboarding = ({ children }) => {
    const completed = localStorage.getItem("onboardingCompleted") === "true";
    const loc = useLocation();
    
    // Debug logging
    console.log("RequireOnboarding check:", {
      completed,
      pathname: loc.pathname,
      isOnboardingRoute: loc.pathname.startsWith("/onboarding"),
      shouldRedirect: !completed && !loc.pathname.startsWith("/onboarding")
    });
    
    if (!completed && !loc.pathname.startsWith("/onboarding")) {
      console.log("Redirecting to onboarding...");
      return <Navigate to="/onboarding" replace />;
    }
    return children;
  };

  const BottomNavSwitcher = () => {
    const loc = useLocation();
    if (loc.pathname.startsWith('/onboarding')) return null;
    return <BottomNav />;
  };

  return (
    <ErrorBoundary>
      <Router>
        <div className="min-h-screen bg-theme-primary pt-[env(safe-area-inset-top)]">
          <Routes>
            <Route path="/" element={<RequireOnboarding><Dashboard /></RequireOnboarding>} />
            <Route path="/add" element={<AddExpense />} />
            <Route path="/backup" element={<BackupRestore />} />
            <Route path="/categories" element={<Categories />} />
            <Route path="/report" element={<Report />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/expense/:index" element={<ExpenseDetail />} />
            <Route path="/report/add-custom" element={<AddCustomReport />} />
            <Route path="/report/edit-custom" element={<EditCustomReport />} />
            <Route path="/report/detail" element={<ReportDetail />} />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/quick-add" element={<QuickAdd />} />

          </Routes>
          <BottomNavSwitcher />
          
          {/* Toast notification */}
          {toast && (
            <div 
              className={`fixed bottom-20 left-4 right-4 px-4 py-3 rounded-xl shadow-xl text-sm z-50 transition-all duration-300 ease-in-out opacity-100 backdrop-blur-sm ${
                toast.type === "success" 
                  ? "bg-emerald-500/95 border border-emerald-400/50" 
                  : toast.type === "error" 
                  ? "bg-red-500/95 border border-red-400/50" 
                  : "bg-blue-500/95 border border-blue-400/50"
              } text-white`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  {toast.type === "success" && (
                    <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  )}
                  {toast.type === "error" && (
                    <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  )}
                  {toast.type === "info" && (
                    <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                    </svg>
                  )}
                  <span className="font-medium truncate">{toast.message}</span>
                </div>
                {toast.action && (
                  <button
                    onClick={toast.action.onClick}
                    className="bg-white/20 hover:bg-white/30 active:bg-white/40 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 flex-shrink-0 border border-white/20"
                  >
                    {toast.action.text}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </Router>
    </ErrorBoundary>
  );
}

export default App;
