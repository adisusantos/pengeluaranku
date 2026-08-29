import { Link } from "react-router-dom";
import { Search, Plus, Store, AlertTriangle } from "lucide-react";
import { useState, useEffect, useMemo } from "react";


function Dashboard() {
  const [expenses, setExpenses] = useState([]);
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [toast, setToast] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const savedExpenses = JSON.parse(localStorage.getItem("expenses")) || [];
    setExpenses(savedExpenses);
  }, []);

  useEffect(() => {
    const queued = localStorage.getItem("globalToast");
    if (queued) {
      try {
        const data = JSON.parse(queued);
        if (data && data.message) {
          showToast(data.message, data.type || "success");
        }
      } catch {}
      localStorage.removeItem("globalToast");
    }
  }, []);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 2500);
  };

  const [touchStartX, setTouchStartX] = useState(null);
  const handleTouchStart = (e) => {
    if (e.touches && e.touches.length > 0) {
      setTouchStartX(e.touches[0].clientX);
    }
  };
  const handleTouchEnd = (e) => {
    if (touchStartX === null) return;
    const endX = e.changedTouches && e.changedTouches.length > 0 ? e.changedTouches[0].clientX : null;
    if (endX === null) return;
    const deltaX = endX - touchStartX;
    const threshold = 50;
    if (deltaX <= -threshold) {
      nextDay();
    } else if (deltaX >= threshold) {
      prevDay();
    }
    setTouchStartX(null);
  };

  // Note: delete operation dilakukan via ExpenseDetail.jsx

  const isSameDay = (a, b) => {
    return (
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate()
    );
  };

  // Show swipe hint once
  useEffect(() => {
    const shown = localStorage.getItem('swipeHintShown');
    if (!shown) {
      showToast('Geser kiri/kanan untuk pindah hari', 'warning');
      localStorage.setItem('swipeHintShown', '1');
    }
  }, []);

  // Filter expenses based on search query
  const filteredExpenses = expenses
    .map((e, idx) => ({ ...e, idx }))
    .filter(e =>
      searchQuery === '' || 
      (e.title && e.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (e.category && e.category.toLowerCase().includes(searchQuery.toLowerCase()))
    );

  // Group by date
  const expensesByDate = filteredExpenses.reduce((groups, expense) => {
    const date = expense.date ? new Date(expense.date).toDateString() : 'no-date';
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(expense);
    return groups;
  }, {});

  // Get current day expenses or all expenses if searching
  const currentDayKey = searchQuery ? 'all' : selectedDate.toDateString();
  let itemsByDay = searchQuery 
    ? Object.values(expensesByDate).flat() 
    : expensesByDate[currentDayKey] || [];

  // Group by category for normal view, by date for search
  const groupedData = searchQuery
    ? // For search: group by date
      itemsByDay.reduce((groups, item) => {
        const date = item.date ? new Date(item.date).toDateString() : 'no-date';
        if (!groups[date]) {
          groups[date] = [];
        }
        groups[date].push(item);
        return groups;
      }, {})
    : // For normal view: group by category
      itemsByDay.reduce((groups, item) => {
        const category = item.category || 'Tanpa Kategori';
        if (!groups[category]) {
          groups[category] = [];
        }
        groups[category].push(item);
        return groups;
      }, {});

  // Calculate total for current day
  const total = itemsByDay.reduce((sum, e) => sum + e.amount, 0);

  const prevDay = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() - 1);
    setSelectedDate(d);
  };
  const nextDay = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + 1);
    setSelectedDate(d);
  };
  const formatDate = (d) =>
    d.toLocaleDateString("id-ID", { 
      weekday: "long", 
      day: "2-digit", 
      month: "long", 
      year: "numeric" 
    });
    
  // Informasi toko
  const storeInfo = {
    name: "Toko Kelontong Mbah Karso",
    address: "Jl. Kenangan Mantan No. 7, RT 03 RW 04",
    city: "Ngawi - Jawa Timur",
    phone: "0800-123-SAYANG (0800-123-729264)",
    thanks: "Makasih ya, mampir lagi ya sayangkuu~",
    note: "Barang yang udah dibeli kalo ditukar, nanti Mbah bingung"
  };
  const toYMD = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  // Pengeluaran Rutin — auto-match logic
  const unpaidRecurring = useMemo(() => {
    let recurring = [];
    try { recurring = JSON.parse(localStorage.getItem("recurringExpenses")) || []; } catch { return []; }
    if (recurring.length === 0) return [];
    
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    // Filter expenses bulan ini
    const thisMonthExpenses = expenses.filter(e => {
      if (!e.date) return false;
      const d = new Date(e.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });
    
    // Cek mana yang belum terbayar
    return recurring.filter(item => {
      return !thisMonthExpenses.some(e =>
        e.category && item.category &&
        e.title && item.title &&
        e.category.toLowerCase() === item.category.toLowerCase() &&
        e.title.toLowerCase() === item.title.toLowerCase()
      );
    });
  }, [expenses]);

  return (
    <div className="min-h-screen bg-theme-primary text-theme-primary p-4 sm:p-6 pb-24 sm:pb-6" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
      <div className="max-w-3xl mx-auto">
        {/* Header dengan tanggal dan pencarian */}
        <div className={`sticky top-0 z-10 -mx-4 sm:mx-0 px-4 py-3 bg-theme-primary border-b border-theme-primary shadow-sm`}>
          <div className="flex justify-between items-center mb-3">
            <button
              onClick={prevDay}
              className={`p-2 rounded-full hover:bg-theme-secondary`}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className={`h-5 w-5 text-theme-primary`}
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
            <h2 className={`text-lg font-semibold text-theme-secondary`}>
              {formatDate(selectedDate)}
            </h2>
            <button
              onClick={nextDay}
              className={`p-2 rounded-full hover:bg-theme-secondary`}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className={`h-5 w-5 text-theme-secondary`}
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          </div>
          <div className="relative">
            <input
              type="text"
              placeholder="Cari pengeluaran..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full p-2 pl-10 border rounded-lg focus:outline-none focus:ring-2 bg-theme-primary border-theme-secondary text-theme-primary placeholder-theme-muted focus:ring-gray-400 focus:border-gray-400`}
            />
            <Search className={`absolute left-3 top-2.5 h-5 w-5 text-theme-muted`} />
          </div>
        </div>

        {/* Banner Pengeluaran Rutin Belum Dibayar */}
        {unpaidRecurring.length > 0 && (
          <div className="max-w-xs mx-auto mt-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-3">
            <div className="flex items-start gap-2">
              <AlertTriangle size={18} className="text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                  {unpaidRecurring.length} pengeluaran rutin belum dibayar
                </div>
                <div className="mt-1 space-y-0.5">
                  {unpaidRecurring.slice(0, 3).map((item, idx) => (
                    <div key={idx} className="text-xs text-amber-700 dark:text-amber-400 truncate">
                      &bull; {item.title} <span className="text-amber-500 dark:text-amber-500">({item.category})</span>
                    </div>
                  ))}
                  {unpaidRecurring.length > 3 && (
                    <div className="text-xs text-amber-500 dark:text-amber-500">
                      +{unpaidRecurring.length - 3} lagi
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Struk Belanja */}
        <div className={`max-w-xs mx-auto mt-4 bg-theme-primary text-theme-secondary shadow-sm receipt-font`}>
          {/* Header Struk */}
          <div className="p-3 border-b border-dashed border-theme-secondary">
            {/* Logo Toko */}
            <div className="flex justify-center mb-2">
              <div className="w-16 h-16 rounded-full bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center text-yellow-600 dark:text-yellow-500">
                <Store size={32} />
              </div>
            </div>
            <h1 className="text-center text-lg font-bold tracking-wider">STRUK BELANJA</h1>
            <p className="text-center text-sm font-medium">{storeInfo.name}</p>
            <p className={`text-center text-[10px] text-theme-primary`}>{storeInfo.address}</p>
            <p className={`text-center text-[10px] text-theme-primary`}>{storeInfo.city}</p>
            <p className={`text-center text-[10px] text-theme-primary`}>Telp: {storeInfo.phone}</p>
            <p className={`text-center text-xs mt-1 text-theme-primary`}>
              {searchQuery ? 'Hasil Pencarian' : formatDate(selectedDate)}
            </p>
            <div className="text-center text-[10px] mt-1 text-theme-muted">-------------------------------</div>
          </div>

          {/* Daftar Item */}
          <div className="divide-y divide-dashed divide-theme-secondary">
            {itemsByDay.length === 0 ? (
              <p className="p-4 text-center text-xs text-theme-muted">
                {searchQuery ? 'Tidak ada hasil pencarian' : 'Tidak ada pengeluaran hari ini'}
              </p>
            ) : searchQuery ? (
              // Search mode: group by date
              Object.entries(groupedData)
                .sort((a, b) => new Date(b[0]) - new Date(a[0]))
                .map(([dateKey, dateItems]) => {
                  const date = new Date(dateKey);
                  const isToday = isSameDay(date, new Date());
                  const isYesterday = isSameDay(date, new Date(Date.now() - 86400000));
                  
                  let dateText = '';
                  if (isToday) {
                    dateText = 'Hari ini';
                  } else if (isYesterday) {
                    dateText = 'Kemarin';
                  } else {
                    dateText = date.toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'short',
                      year: '2-digit',
                    });
                  }

                  // Group items by category within each date
                  const groupedByCategory = dateItems.reduce((groups, item) => {
                    const category = item.category || 'Tanpa Kategori';
                    if (!groups[category]) {
                      groups[category] = [];
                    }
                    groups[category].push(item);
                    return groups;
                  }, {});

                  return (
                    <div key={dateKey} className="mb-4">
                      <div className="text-[10px] text-theme-muted px-3 pt-2 font-semibold">
                        {dateText}
                      </div>
                      {Object.entries(groupedByCategory)
                        .sort((a, b) => b[1].reduce((sum, i) => sum + i.amount, 0) - a[1].reduce((sum, i) => sum + i.amount, 0))
                        .map(([category, items]) => {
                          const categoryTotal = items.reduce((sum, i) => sum + i.amount, 0);
                          const sortedItems = [...items].sort((a, b) => new Date(b.date || a.date) - new Date(a.date || b.date));
                          
                          return (
                            <div key={category} className="mb-2">
                              <div className={`bg-theme-primary`}>
                                <div className="flex justify-between items-center px-3 py-2 border-b border-dashed border-theme-primary">
                                  <div className="flex items-center">
                                    <div className={`font-bold text-sm text-theme-primary`}>{category}</div>
                                  </div>
                                  <div className="font-semibold text-sm">
                                    {categoryTotal.toLocaleString()}
                                  </div>
                                </div>
                                <div className="divide-y divide-dashed divide-theme-secondary">
                                  {sortedItems.map((item) => (
                                    <Link
                                      to={`/expense/${item.idx}?date=${item.date || toYMD(new Date())}`}
                                      key={item.idx}
                                      className={`block py-2 px-3 active:bg-theme-secondary`}
                                    >
                                      <div className="flex justify-between text-sm">
                                        <div className="flex-1 pl-4 text-theme-primary font-normal">
                                          {item.title || '(Tanpa judul)'}
                                        </div>
                                        <div className="font-medium ml-3 min-w-[80px] text-right font-mono">
                                          {item.amount.toLocaleString()}
                                        </div>
                                      </div>
                                    </Link>
                                  ))}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  );
                })
            ) : (
              // Normal mode: group by category for current day
              Object.entries(groupedData)
                .sort((a, b) => b[1].reduce((sum, i) => sum + i.amount, 0) - a[1].reduce((sum, i) => sum + i.amount, 0))
                .map(([category, items], idx) => {
                  const sortedItems = [...items].sort((a, b) => {
                    const aDate = a.date ? new Date(a.date) : new Date();
                    const bDate = b.date ? new Date(b.date) : new Date();
                    return new Date(bDate) - new Date(aDate);
                  });
                  const categoryTotal = sortedItems.reduce((sum, i) => sum + i.amount, 0);
                  const firstItem = sortedItems[0];
                  const itemDate = firstItem.date ? new Date(firstItem.date) : new Date();
                  const isToday = isSameDay(itemDate, new Date());
                  const isYesterday = isSameDay(itemDate, new Date(Date.now() - 86400000));
                  let dateText = '';
                  if (!searchQuery && !isToday && !isYesterday) {
                    dateText = itemDate.toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'short',
                      year: '2-digit',
                    });
                  } else if (isYesterday) {
                    dateText = 'Kemarin';
                  }
                  return (
                    <div key={category} className="mb-2">
                      {dateText && (
                        <div className="text-[10px] text-theme-muted px-3 pt-2">
                          {dateText}
                        </div>
                      )}
                      <div className={`bg-theme-primary`}>
                        <div className="flex justify-between items-center px-3 py-2 border-b border-dashed border-theme-primary">
                          <div className="flex items-center">
                            <div className="w-6 text-right mr-2 text-theme-muted">{idx + 1}.</div>
                            <div className={`font-bold text-sm text-theme-primary`}>{category}</div>
                          </div>
                          <div className="font-semibold text-sm">
                            {categoryTotal.toLocaleString()}
                          </div>
                        </div>
                        <div className="divide-y divide-dashed divide-theme-secondary">
                          {sortedItems.map((item, index) => (
                            <Link
                              to={`/expense/${item.idx}?date=${item.date || toYMD(new Date())}`}
                              key={item.idx}
                              className={`block py-2 px-3 active:bg-theme-secondary`}
                            >
                              <div className="flex justify-between text-sm">
                                <div className="flex-1 pl-8 text-theme-primary font-normal">
                                  {item.title || '(Tanpa judul)'}
                                </div>
                                <div className="font-medium ml-3 min-w-[80px] text-right font-mono">
                                  {item.amount.toLocaleString()}
                                </div>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })
            )}
          </div>

          {/* Total */}
          <div className={`p-3 border-t border-dashed border-theme-secondary`}>
            <div className="flex justify-between text-sm font-bold">
              <span>TOTAL</span>
              <span>{total.toLocaleString()}</span>
            </div>
            <div className="text-center text-[10px] mt-1 text-theme-muted">-------------------------------</div>
            <p className={`mt-1 text-center text-[10px] text-theme-primary`}>
              {storeInfo.thanks}
            </p>
            <p className={`text-center text-[9px] mt-0.5 text-theme-primary`}>
              {storeInfo.note}
            </p>
          </div>
        </div>

        {/* Toast Notification */}
        {toast && (
          <div
            className={`fixed z-50 bottom-24 left-1/2 transform -translate-x-1/2 px-6 py-3 rounded-lg shadow-lg ${
              toast.type === "error"
                ? "bg-red-500 text-white"
                : toast.type === "warning"
                ? "bg-yellow-500 text-theme-primary"
                : "bg-green-500 text-white"
            }`}
          >
            {toast.message}
          </div>
        )}

        {/* FAB */}
        <Link
          to={`/add?date=${toYMD(selectedDate)}`}
          className="fixed right-6 bottom-24 inline-flex items-center justify-center w-14 h-14 rounded-full bg-blue-600 hover:bg-blue-500 text-white shadow-lg"
          aria-label="Tambah pengeluaran"
        >
          <Plus size={24} />
        </Link>
      </div>
    </div>
  );
}

export default Dashboard;
