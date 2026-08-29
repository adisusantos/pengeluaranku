import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

function AddCustomReport() {
  useEffect(() => {
    
  }, []);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const todayISO = new Date().toISOString().slice(0, 10);
  const prevMonthISO = (() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return d.toISOString().slice(0, 10);
  })();

  const [name, setName] = useState("");
  const [start, setStart] = useState(prevMonthISO);
  const [end, setEnd] = useState(todayISO);

  const onSave = (e) => {
    e.preventDefault();
    if (!start || !end) return;
    // Normalize to midnight to avoid TZ issues
    const s = new Date(start + "T00:00:00");
    const eDate = new Date(end + "T23:59:59");
    if (isNaN(s) || isNaN(eDate) || s > eDate) return;

    const key = "customReports";
    const current = JSON.parse(localStorage.getItem(key) || "[]");
    const next = [...current, { name: (name || "Custom Report").trim(), start, end }];
    localStorage.setItem(key, JSON.stringify(next));

    const tab = searchParams.get("tab") || "custom";
    navigate(`/report?tab=${tab}`);
  };

  return (
    <div className="min-h-screen bg-theme-primary text-theme-primary p-4 sm:p-6 pb-24 sm:pb-6 flex items-start justify-center">
      <div className="w-full max-w-md bg-theme-primary rounded-2xl shadow-lg p-5 sm:p-6 border border-theme-primary">
        <h1 className="text-xl font-semibold mb-4 text-center">Add Report</h1>

        <form onSubmit={onSave} className="space-y-3">
          <div>
            <label className="block text-sm mb-1">Nama Report</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama report"
              className="w-full px-3 py-2 rounded-lg bg-theme-primary border border-theme-secondary focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
            />
          </div>

          <div className="min-w-0">
            <label className="block text-sm mb-1">Tanggal Mulai</label>
            <input
              type="date"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              className="w-full min-w-0 appearance-none px-3 py-2 rounded-lg bg-theme-primary border border-theme-secondary focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
            />
          </div>

          <div className="min-w-0">
            <label className="block text-sm mb-1">Tanggal Selesai</label>
            <input
              type="date"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              className="w-full min-w-0 appearance-none px-3 py-2 rounded-lg bg-theme-primary border border-theme-secondary focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
            />
          </div>

          <div className="pt-2 flex justify-end">
            <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white" disabled={!start || !end}>Save</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddCustomReport;
