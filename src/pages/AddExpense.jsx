import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";

function AddExpense() {
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [categories, setCategories] = useState([]);
  const [dateStr, setDateStr] = useState("");
  const [toast, setToast] = useState("");

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const savedCategories = JSON.parse(localStorage.getItem("categories")) || [];
    setCategories(savedCategories);
    // default date from query or today
    const params = new URLSearchParams(location.search);
    const qDate = params.get("date");
    const today = new Date();
    const toYMD = (d) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    setDateStr(qDate || toYMD(today));
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!title || !amount) {
      setToast("Judul dan jumlah wajib diisi!");
      setTimeout(()=>setToast(""), 2000);
      return;
    }

    const newExpense = {
      title,
      amount: parseFloat(amount),
      category,
      date: new Date(dateStr + "T12:00:00").toISOString(),
    };

    const existingExpenses = JSON.parse(localStorage.getItem("expenses")) || [];
    const updatedExpenses = [...existingExpenses, newExpense];

    localStorage.setItem("expenses", JSON.stringify(updatedExpenses));
    localStorage.setItem(
      "globalToast",
      JSON.stringify({ message: "Pengeluaran berhasil disimpan!", type: "success" })
    );

    navigate("/");
  };

  return (
    <div className="min-h-screen bg-theme-primary text-theme-primary p-4 sm:p-6 pb-24 sm:pb-6 flex items-center justify-center">
      <div className="max-w-md w-full bg-theme-primary p-5 sm:p-6 rounded-2xl shadow-lg border border-theme-primary">
        <h1 className="text-2xl font-semibold mb-2 text-center">
          ✏️ Tambah Pengeluaran
        </h1>
        <p className="text-theme-tertiary text-sm mb-6 text-center">
          Isi data pengeluaran dan simpan untuk dicatat.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="min-w-0">
            <label className="block text-sm mb-1">Tanggal</label>
            <input
              type="date"
              value={dateStr}
              onChange={(e) => setDateStr(e.target.value)}
              className="w-full min-w-0 appearance-none p-2 rounded-lg bg-theme-primary border border-theme-secondary text-theme-primary focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
            />
          </div>
          <div>
            <label className="block text-sm mb-1">Judul</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full p-2 rounded-lg bg-theme-primary border border-theme-secondary text-theme-primary placeholder-theme-muted focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
              placeholder="mis. Beli kopi"
            />
          </div>

          <div>
            <label className="block text-sm mb-1">Jumlah (Rp)</label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full p-2 rounded-lg bg-theme-primary border border-theme-secondary text-theme-primary placeholder-theme-muted focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
              placeholder="mis. 20000"
            />
          </div>

          <div>
            <label className="block text-sm mb-1">Kategori</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full p-2 rounded-lg bg-theme-primary border border-theme-secondary text-theme-primary focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
            >
              <option value="">Pilih kategori</option>
              {categories.map((cat, i) => (
                <option key={i} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-500 py-3 rounded-lg font-medium text-base text-white"
          >
            Simpan Pengeluaran
          </button>
        </form>
        {toast && (
          <div className="mt-4 text-center text-sm text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/30 rounded px-3 py-2">{toast}</div>
        )}
      </div>
    </div>
  );
}

export default AddExpense;
