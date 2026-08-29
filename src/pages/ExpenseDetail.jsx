import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

function ExpenseDetail() {
  const { index } = useParams();
  const idx = parseInt(index, 10);
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    // Keep current theme
    const savedExpenses = JSON.parse(localStorage.getItem("expenses")) || [];
    const savedCategories = JSON.parse(localStorage.getItem("categories")) || [];
    setCategories(savedCategories);
    const exp = savedExpenses[idx];
    if (!exp) {
      localStorage.setItem(
        "globalToast",
        JSON.stringify({ message: "Data tidak ditemukan", type: "error" })
      );
      navigate("/");
      return;
    }
    setTitle(exp.title || "");
    setAmount(String(exp.amount ?? ""));
    setCategory(exp.category || "");
  }, [idx, navigate]);

  const onSave = (e) => {
    e.preventDefault();
    const amt = parseFloat(amount);
    if (isNaN(amt)) return;
    const list = JSON.parse(localStorage.getItem("expenses")) || [];
    if (!list[idx]) return;
    list[idx] = {
      ...list[idx],
      title,
      amount: amt,
      category,
    };
    localStorage.setItem("expenses", JSON.stringify(list));
    localStorage.setItem(
      "globalToast",
      JSON.stringify({ message: "Perubahan disimpan", type: "success" })
    );
    navigate("/");
  };

  const onDelete = () => {
    if (!confirm("Yakin hapus pengeluaran ini?")) return;
    const list = JSON.parse(localStorage.getItem("expenses")) || [];
    if (!list[idx]) return;
    list.splice(idx, 1);
    localStorage.setItem("expenses", JSON.stringify(list));
    localStorage.setItem(
      "globalToast",
      JSON.stringify({ message: "Pengeluaran dihapus", type: "warning" })
    );
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-theme-primary text-theme-primary p-4 sm:p-6 pb-24 sm:pb-6 flex items-start justify-center">
      <div className="max-w-md w-full bg-theme-primary p-5 sm:p-6 rounded-2xl shadow-lg border border-theme-primary">
        <h1 className="text-2xl font-semibold mb-2 text-center">Detail Pengeluaran</h1>

        <form onSubmit={onSave} className="space-y-4">
          <div>
            <label className="block text-sm mb-1">Judul</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Judul"
              className="w-full px-3 py-2 rounded-lg bg-theme-primary border border-theme-secondary text-theme-primary placeholder-theme-muted focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
            />
          </div>

          <div>
            <label className="block text-sm mb-1">Jumlah (Rp)</label>
            <input
              type="number"
              inputMode="numeric"
              pattern="[0-9]*"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Jumlah (Rp)"
              className="w-full px-3 py-2 rounded-lg bg-theme-primary border border-theme-secondary text-theme-primary placeholder-theme-muted focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
            />
          </div>

          <div>
            <label className="block text-sm mb-1">Kategori</label>
            <div className="relative">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full appearance-none px-3 py-2 pr-9 rounded-lg bg-theme-primary border border-theme-secondary text-theme-primary focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
              >
                <option value="">Tanpa kategori</option>
                {categories.map((c, i) => (
                  <option key={i} value={c}>{c}</option>
                ))}
              </select>
              <svg className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-theme-muted" fill="currentColor" viewBox="0 0 20 20"><path d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z"/></svg>
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <button type="submit" className="flex-1 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white">Simpan</button>
            <button type="button" onClick={onDelete} className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white">Hapus</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ExpenseDetail;
