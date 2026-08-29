import { useMemo, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";

function ReportDetail() {
  const [searchParams] = useSearchParams();
  const start = searchParams.get("start");
  const end = searchParams.get("end");
  const name = searchParams.get("name") || "Report Details";

  const [tab, setTab] = useState("category"); // 'category' | 'title'

  const { list, total } = useMemo(() => {
    const expenses = JSON.parse(localStorage.getItem("expenses") || "[]");
    if (!start || !end) return { list: [], total: 0 };
    const s = new Date(start);
    const e = new Date(end);
    e.setHours(23, 59, 59, 999);
    const withIndex = expenses.map((x, idx) => ({ ...x, idx }));
    const inRange = withIndex.filter((x) => {
      if (!x.date) return false;
      const d = new Date(x.date);
      return d >= s && d <= e;
    });
    const tot = inRange.reduce((a, b) => a + (b.amount || 0), 0);
    return { list: inRange, total: tot };
  }, [start, end]);

  const fmt = (n) => `Rp${(n || 0).toLocaleString()}`;
  const dayStr = (d) =>
    d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });

  const byCategory = useMemo(() => {
    const map = new Map();
    list.forEach((x) => {
      const key = x.category || "Tanpa kategori";
      map.set(key, (map.get(key) || 0) + (x.amount || 0));
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [list]);

  const byTitle = useMemo(() => {
    const map = new Map(); // title -> items[]
    list.forEach((x) => {
      const key = x.title || "(Tanpa judul)";
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(x);
    });
    // sort by total desc
    return Array.from(map.entries()).sort((a, b) => {
      const totalA = a[1].reduce((s, it) => s + (it.amount || 0), 0);
      const totalB = b[1].reduce((s, it) => s + (it.amount || 0), 0);
      return totalB - totalA;
    });
  }, [list]);

  const percent = (val) => (total ? Math.round((val / total) * 100) : 0);

  return (
    <div className="min-h-screen bg-theme-primary text-theme-primary p-4 sm:p-6 pb-24 sm:pb-6">
      <div className="max-w-3xl mx-auto">
        <h2 className="text-2xl font-semibold text-center mb-2 text-theme-primary">Report Details</h2>

        <div className="text-center mb-4">
          <div className="font-semibold text-theme-primary">{name}</div>
          {start && end && (
            <div className="text-xs text-theme-muted">
              {dayStr(new Date(start))} - {dayStr(new Date(end))}
            </div>
          )}
        </div>

        <div className="bg-theme-primary border border-theme-primary rounded-xl p-4 mb-4">
          <div className="flex items-center justify-between">
            <div className="text-theme-secondary">Expenses</div>
            <div className="font-semibold text-theme-primary">{fmt(total)}</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center justify-center gap-2 mb-3">
          <button
            onClick={() => setTab("category")}
            className={`px-4 py-2 rounded-lg text-sm ${
              tab === "category" ? "bg-blue-600 text-white" : "bg-theme-secondary hover:bg-theme-tertiary text-theme-primary"
            }`}
          >
            Category
          </button>
          <button
            onClick={() => setTab("title")}
            className={`px-4 py-2 rounded-lg text-sm ${
              tab === "title" ? "bg-blue-600 text-white" : "bg-theme-secondary hover:bg-theme-tertiary text-theme-primary"
            }`}
          >
            Title
          </button>
        </div>

        {/* Lists */}
        {tab === "category" && (
          <ul className="space-y-2">
            {byCategory.map(([label, val]) => (
              <li key={label} className="bg-theme-primary border border-theme-primary rounded-lg p-3">
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="text-theme-primary">{label}</span>
                  <span className="font-semibold text-theme-primary">{fmt(val)}</span>
                </div>
                <div className="h-2 bg-theme-tertiary rounded">
                  <div
                    className="h-2 bg-blue-500 rounded"
                    style={{ width: `${percent(val)}%` }}
                  />
                </div>
              </li>
            ))}
            {byCategory.length === 0 && (
              <li className="text-center text-theme-muted">Tidak ada data.</li>
            )}
          </ul>
        )}

        {tab === "title" && (
          <ul className="space-y-2">
            {byTitle.map(([label, items]) => {
              const totalTitle = items.reduce((s, it) => s + (it.amount || 0), 0);
              return (
                <li key={label} className="bg-theme-primary border border-theme-primary rounded-lg p-3">
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span className="text-theme-primary">{label}</span>
                    <span className="font-semibold text-theme-primary">{fmt(totalTitle)}</span>
                  </div>
                  <div className="space-y-1">
                    {items.map((it) => (
                      <Link
                        key={`${label}-${it.idx}`}
                        to={`/expense/${it.idx}`}
                        className="flex items-center justify-between rounded px-2 py-1 bg-theme-secondary hover:bg-theme-tertiary text-theme-primary border border-theme-secondary text-sm"
                      >
                        <span className="text-theme-primary">
                          {dayStr(new Date(it.date))} {it.category ? `• ${it.category}` : ''}
                        </span>
                        <span className="font-medium text-theme-primary">{fmt(it.amount)}</span>
                      </Link>
                    ))}
                  </div>
                </li>
              );
            })}
            {byTitle.length === 0 && (
              <li className="text-center text-theme-muted">Tidak ada data.</li>
            )}
          </ul>
        )}
      </div>
    </div>
  );
}

export default ReportDetail;
