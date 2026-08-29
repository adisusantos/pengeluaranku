import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

export default function EditCustomReport() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const paramStart = searchParams.get("start") || "";
  const paramEnd = searchParams.get("end") || "";

  const [name, setName] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");

  useEffect(() => {
    const list = JSON.parse(localStorage.getItem("customReports") || "[]");
    const r = list.find((x) => x.start === paramStart && x.end === paramEnd);
    if (r) {
      setName(r.name || "Custom Report");
      setStart(r.start || "");
      setEnd(r.end || "");
    } else {
      navigate("/report?tab=custom");
    }
  }, [paramStart, paramEnd, navigate]);

  const onSave = (e) => {
    e.preventDefault();
    if (!start || !end) return;
    const s = new Date(start + "T00:00:00");
    const eDate = new Date(end + "T23:59:59");
    if (isNaN(s) || isNaN(eDate) || s > eDate) return;

    const key = "customReports";
    const current = JSON.parse(localStorage.getItem(key) || "[]");
    const idx = current.findIndex((x) => x.start === paramStart && x.end === paramEnd);
    if (idx === -1) return;
    current[idx] = { name: (name || "Custom Report").trim(), start, end };
    localStorage.setItem(key, JSON.stringify(current));
    navigate("/report?tab=custom");
  };

  const onDelete = () => {
    if (!window.confirm(`Hapus periode "${name}"?`)) return;
    const key = "customReports";
    const current = JSON.parse(localStorage.getItem(key) || "[]");
    const next = current.filter((x) => !(x.start === paramStart && x.end === paramEnd));
    localStorage.setItem(key, JSON.stringify(next));
    navigate("/report?tab=custom");
  };

  return (
    <div className="min-h-screen bg-theme-primary text-theme-primary p-4 sm:p-6 pb-24 sm:pb-6 flex items-start justify-center">
      <div className="w-full max-w-md bg-theme-primary rounded-2xl shadow-lg p-5 sm:p-6 border border-theme-primary">
        <h1 className="text-xl font-semibold mb-4 text-center text-theme-primary">Edit Periode</h1>
        <form onSubmit={onSave} className="space-y-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama periode"
            className="w-full px-3 py-2 rounded-lg bg-theme-primary text-theme-primary border border-theme-secondary focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
          <input type="date" value={start} onChange={(e)=>setStart(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-theme-primary text-theme-primary border border-theme-secondary focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
          <input type="date" value={end} onChange={(e)=>setEnd(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-theme-primary text-theme-primary border border-theme-secondary focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
          <div className="pt-2 flex justify-between">
            <button type="button" onClick={onDelete} className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white">Hapus</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white" disabled={!start || !end}>Simpan</button>
          </div>
        </form>
      </div>
    </div>
  );
}
