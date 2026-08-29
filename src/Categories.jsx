import { useState, useEffect } from "react";

function Categories() {
  const [categories, setCategories] = useState(() => {
    const saved = localStorage.getItem("categories");
    return saved ? JSON.parse(saved) : [];
  });

  const [newCat, setNewCat] = useState("");

  useEffect(() => {
    localStorage.setItem("categories", JSON.stringify(categories));
  }, [categories]);

  const addCategory = (e) => {
    e.preventDefault();
    if (!newCat.trim()) return;
    if (categories.includes(newCat.trim())) {
      alert("Kategori sudah ada!");
      return;
    }
    setCategories([...categories, newCat.trim()]);
    setNewCat("");
  };

  const deleteCategory = (name) => {
    if (confirm(`Hapus kategori "${name}"?`)) {
      setCategories(categories.filter((c) => c !== name));
    }
  };

  return (
    <div className="min-h-screen bg-theme-primary text-theme-primary p-4 sm:p-6 pb-24 sm:pb-6">
      <div className="max-w-lg mx-auto bg-theme-primary rounded-2xl shadow-lg p-6 border border-theme-primary">
        <h2 className="text-2xl font-semibold mb-4 text-center">
          Kelola Kategori
        </h2>

        {/* Form tambah kategori */}
        <form onSubmit={addCategory} className="flex flex-col sm:flex-row gap-2 mb-4">
          <input
            type="text"
            placeholder="Nama kategori baru"
            value={newCat}
            onChange={(e) => setNewCat(e.target.value)}
            className="flex-1 px-3 py-2 rounded-lg bg-theme-primary border border-theme-secondary text-theme-primary placeholder-theme-muted focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg w-full sm:w-auto"
          >
            Tambah
          </button>
        </form>

        {/* Daftar kategori */}
        {categories.length === 0 ? (
          <p className="text-center text-theme-muted">Belum ada kategori.</p>
        ) : (
          <ul className="space-y-1">
            {categories.map((c) => (
              <li
                key={c}
                className="flex justify-between items-center py-2 px-2 rounded-lg hover:bg-theme-secondary"
              >
                <span className="break-words mr-2">{c}</span>
                <button
                  onClick={() => deleteCategory(c)}
                  className="text-sm text-red-600 dark:text-red-400 hover:text-red-500"
                >
                  Hapus
                </button>
              </li>
            ))}
          </ul>
        )}

        
      </div>
    </div>
  );
}

export default Categories;
