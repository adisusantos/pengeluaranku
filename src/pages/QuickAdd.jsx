import { useEffect, useMemo, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

export default function QuickAdd() {
  const navigate = useNavigate();
  const location = useLocation();
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [categories, setCategories] = useState([]);
  const [dateStr, setDateStr] = useState("");

  useEffect(() => {
    // Keep current theme
    const cats = JSON.parse(localStorage.getItem("categories") || "[]");
    setCategories(cats);
    const params = new URLSearchParams(location.search);
    const qTitle = params.get("title") || "";
    const qAmount = params.get("amount") || "";
    const qCategory = params.get("category") || "";
    const qDate = params.get("date");
    const today = new Date();
    const toYMD = (d) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    setTitle(qTitle);
    setAmount(qAmount);
    setCategory(qCategory);
    setDateStr(qDate === 'today' || !qDate ? toYMD(today) : qDate);
  }, [location.search]);

  const save = (e) => {
    e?.preventDefault();
    if (!title || !amount) return;
    const newExpense = {
      title,
      amount: parseFloat(amount),
      category,
      date: new Date(dateStr + "T12:00:00").toISOString(),
    };
    const existing = JSON.parse(localStorage.getItem("expenses") || "[]");
    localStorage.setItem("expenses", JSON.stringify([...existing, newExpense]));
    localStorage.setItem("globalToast", JSON.stringify({ message: "Pengeluaran tersimpan", type: "success" }));
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-theme-primary text-theme-primary p-4 sm:p-6 pb-24 sm:pb-6 flex items-center justify-center">
      <div className="max-w-md w-full bg-theme-primary rounded-2xl shadow-lg p-5 sm:p-6 border border-theme-primary">
        <h1 className="text-xl font-semibold mb-3 text-center">Quick Add</h1>
        <form onSubmit={save} className="space-y-3">
          <input value={title} onChange={(e)=>setTitle(e.target.value)} placeholder="Judul" className="w-full px-3 py-2 rounded-lg bg-theme-primary border border-theme-secondary text-theme-primary placeholder-theme-muted focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-gray-400" />
          <input type="number" value={amount} onChange={(e)=>setAmount(e.target.value)} placeholder="Jumlah (Rp)" className="w-full px-3 py-2 rounded-lg bg-theme-primary border border-theme-secondary text-theme-primary placeholder-theme-muted focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-gray-400" />
            <select value={category} onChange={(e)=>setCategory(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-theme-primary border border-theme-secondary text-theme-primary focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-gray-400">
              <option value="">Pilih kategori</option>
              {categories.map((c)=>(<option key={c} value={c}>{c}</option>))}
            </select>
          <input type="date" value={dateStr} onChange={(e)=>setDateStr(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-theme-primary border border-theme-secondary text-theme-primary focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-gray-400" />
          <button type="submit" className="w-full bg-blue-600 hover:bg-blue-500 py-3 rounded-lg font-medium text-white">Simpan</button>
        </form>
      </div>
    </div>
  );
}
