import { useState, useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";

function Report() {
  const [expenses, setExpenses] = useState([]);
  const [tab, setTab] = useState("monthly"); // 'monthly' | 'custom'
  const [ranges, setRanges] = useState([]); // {name, start:'YYYY-MM-DD', end:'YYYY-MM-DD'}[]
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const handleStorageChange = () => {
      const savedExpenses = localStorage.getItem("expenses");
      if (savedExpenses) setExpenses(JSON.parse(savedExpenses));
      const savedRanges = localStorage.getItem("customReports");
      if (savedRanges) {
        const parsed = JSON.parse(savedRanges);
        // Sort by end date descending (newest first)
        const sorted = parsed.sort((a, b) => new Date(b.end) - new Date(a.end));
        setRanges(sorted);
      }
    };

    // Initial load
    handleStorageChange();

    // Listen for storage changes from other tabs/windows
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  useEffect(() => {
    const t = searchParams.get("tab");
    if (t === "custom" || t === "monthly" || t === "compare") setTab(t);
  }, [searchParams]);

  const toStartOfDay = (date) => {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
  };
  const toEndOfDay = (date) => {
    const d = new Date(date);
    d.setHours(23, 59, 59, 999);
    return d;
  };

  const totalInRange = (from, to) => {
    const start = toStartOfDay(from);
    const end = toEndOfDay(to);
    return expenses
      .filter((e) => {
        if (!e.date) return false;
        const d = new Date(e.date);
        return d >= start && d <= end;
      })
      .reduce((a, b) => a + (b.amount || 0), 0);
  };

  const monthName = (d) =>
    d.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
  const dayStr = (d) =>
    d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });

  const getMonthRanges = (count = 4) => {
    const arr = [];
    const base = new Date();
    base.setDate(1);
    for (let i = 0; i < count; i++) {
      const d = new Date(base);
      d.setMonth(base.getMonth() - i);
      const start = new Date(d.getFullYear(), d.getMonth(), 1);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
      arr.push({ start, end });
    }
    return arr;
  };

  // removed unused customTitle()

  const removeRange = (idx) => {
    const next = ranges.filter((_, i) => i !== idx);
    setRanges(next);
    localStorage.setItem("customReports", JSON.stringify(next));
  };

  const [cmpMode, setCmpMode] = useState("month");
  const today = new Date();
  const [customStart, setCustomStart] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 29);
    return d.toISOString().slice(0, 10);
  });
  const [customEnd, setCustomEnd] = useState(() => new Date().toISOString().slice(0, 10));

  const getComparePeriods = () => {
    let currStart, currEnd;
    if (cmpMode === "month") {
      currStart = new Date(today.getFullYear(), today.getMonth(), 1);
      currEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      currEnd.setHours(23,59,59,999);
    } else if (cmpMode === "week") {
      const d = new Date(today);
      const day = (d.getDay() + 6) % 7;
      currStart = new Date(d);
      currStart.setDate(d.getDate() - day);
      currStart.setHours(0,0,0,0);
      currEnd = new Date(currStart);
      currEnd.setDate(currStart.getDate() + 6);
      currEnd.setHours(23,59,59,999);
    } else {
      currStart = new Date(customStart + "T00:00:00");
      currEnd = new Date(customEnd + "T23:59:59");
    }
    const duration = currEnd - currStart;
    const baseEnd = new Date(currStart);
    baseEnd.setMilliseconds(-1);
    const baseStart = new Date(baseEnd - duration);
    return { currStart, currEnd, baseStart, baseEnd };
  };

   const expensesList = useMemo(() => expenses, [expenses]);

  const fmt = (n) => `Rp${(n || 0).toLocaleString()}`;
  const dayStrShort = (d) => d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });

  // Budget inputs (optional)
  const [budgetIncome, setBudgetIncome] = useState(() => {
    const v = localStorage.getItem('budgetIncome');
    return v ? Number(v) : '';
  });
  const [targetMode, setTargetMode] = useState(() => localStorage.getItem('budgetTargetMode') || 'nominal');
  const [targetNominal, setTargetNominal] = useState(() => {
    const v = localStorage.getItem('budgetTargetNominal');
    return v ? Number(v) : '';
  });
  const [targetPct, setTargetPct] = useState(() => {
    const v = localStorage.getItem('budgetTargetPct');
    return v ? Number(v) : 20;
  });

  useEffect(() => {
    if (budgetIncome !== '') localStorage.setItem('budgetIncome', String(budgetIncome));
    else localStorage.removeItem('budgetIncome');
  }, [budgetIncome]);
  useEffect(() => {
    localStorage.setItem('budgetTargetMode', targetMode);
  }, [targetMode]);
  useEffect(() => {
    if (targetNominal !== '') localStorage.setItem('budgetTargetNominal', String(targetNominal));
    else localStorage.removeItem('budgetTargetNominal');
  }, [targetNominal]);
  useEffect(() => {
    localStorage.setItem('budgetTargetPct', String(targetPct || 0));
  }, [targetPct]);


  const cmpData = useMemo(() => {
    const { currStart, currEnd, baseStart, baseEnd } = getComparePeriods();
    const inRange = (e, s, e2) => {
      if (!e.date) return false;
      const d = new Date(e.date);
      return d >= s && d <= e2;
    };
    const curr = expensesList.filter((e) => inRange(e, currStart, currEnd));
    const base = expensesList.filter((e) => inRange(e, baseStart, baseEnd));

    const sum = (arr) => arr.reduce((a, b) => a + (b.amount || 0), 0);
    const totals = { current: sum(curr), baseline: sum(base) };
    const days = {
      current: Math.max(1, Math.ceil((+currEnd - +currStart + 1) / 86400000)),
      baseline: Math.max(1, Math.ceil((+baseEnd - +baseStart + 1) / 86400000)),
    };
    const avgPerDay = { current: Math.round(totals.current / days.current), baseline: Math.round(totals.baseline / days.baseline) };
    const count = { current: curr.length, baseline: base.length };

    const group = (arr) => {
      const m = new Map();
      arr.forEach((x) => {
        const key = x.category || "Tanpa kategori";
        m.set(key, (m.get(key) || 0) + (x.amount || 0));
      });
      return Object.fromEntries(m);
    };
    const gCurr = group(curr);
    const gBase = group(base);
    const categories = Array.from(new Set([...Object.keys(gCurr), ...Object.keys(gBase)])).map((k) => {
      const c = gCurr[k] || 0;
      const b = gBase[k] || 0;
      const delta = c - b;
      const deltaPct = b ? delta / b : null;
      return { name: k, current: c, baseline: b, delta, deltaPct };
    }).sort((a,b) => Math.abs(b.delta) - Math.abs(a.delta));

    const delta = totals.current - totals.baseline;
    const deltaPct = totals.baseline ? delta / totals.baseline : null;

    return { totals: { ...totals, delta, deltaPct, avgPerDay, count }, categories, period: { currStart, currEnd, baseStart, baseEnd } };
  }, [expensesList, cmpMode, customStart, customEnd]);

  // Compute budget projections based on cmpData
  const budgetProjection = useMemo(() => {
    const hasBudget = budgetIncome !== '' && Number(budgetIncome) > 0;
    if (!hasBudget) return { hasBudget: false };

    const income = Number(budgetIncome);
    const start = cmpData.period.currStart;
    const end = cmpData.period.currEnd;

    const msPerDay = 86400000;
    const daysTotal = Math.max(1, Math.ceil((+end - +start + 1) / msPerDay));

    const now = new Date();
    const clampNow = now > end ? end : now;
    const daysElapsed = Math.max(1, Math.min(daysTotal, Math.ceil((+clampNow - +start + 1) / msPerDay)));
    const daysLeft = Math.max(0, daysTotal - daysElapsed);

    const spendToDate = cmpData.totals.current;
    const avgPerDayCurrent = Math.max(0, Math.round(spendToDate / daysElapsed));
    const projectedSpend = Math.round(avgPerDayCurrent * daysTotal);

    const targetSavings = targetMode === 'percent'
      ? Math.round(income * (Number(targetPct || 0) / 100))
      : Math.round(Number(targetNominal || 0));

    const expectedSavings = income - projectedSpend;
    const gap = expectedSavings - targetSavings; // positive = above target, negative = short

    const dailySpendCap = daysLeft > 0
      ? Math.round((income - targetSavings - spendToDate) / daysLeft)
      : null;

    return {
      hasBudget: true,
      income,
      daysTotal,
      daysElapsed,
      daysLeft,
      spendToDate,
      avgPerDayCurrent,
      projectedSpend,
      targetSavings,
      expectedSavings,
      gap,
      dailySpendCap,
    };
  }, [budgetIncome, targetMode, targetPct, targetNominal, cmpData]);

  return (
    <div className="min-h-screen bg-theme-primary text-theme-primary p-4 sm:p-6 pb-24 sm:pb-6">
      <div className="max-w-3xl mx-auto">
        <h2 className="text-2xl font-semibold mb-4 text-center text-theme-primary">Report</h2>

        {/* Tabs */}
        <div className="flex items-center justify-center gap-2 mb-4">
          <button
            onClick={() => setTab("monthly")}
            className={`px-4 py-2 rounded-lg text-sm ${
              tab === "monthly" 
                ? "bg-blue-600 text-white" 
                : "bg-theme-secondary hover:bg-theme-tertiary text-theme-primary"
            }`}
          >
            Monthly
          </button>
          <button
            onClick={() => setTab("custom")}
            className={`px-4 py-2 rounded-lg text-sm ${
              tab === "custom" 
                ? "bg-blue-600 text-white" 
                : "bg-theme-secondary hover:bg-theme-tertiary text-theme-primary"
            }`}
          >
            Custom
          </button>
          <button
            onClick={() => setTab("compare")}
            className={`px-4 py-2 rounded-lg text-sm ${
              tab === "compare" 
                ? "bg-blue-600 text-white" 
                : "bg-theme-secondary hover:bg-theme-tertiary text-theme-primary"
            }`}
          >
            Compare
          </button>
        </div>

        {/* Monthly */}
        {tab === "monthly" && (
          <div className="space-y-4">
            {getMonthRanges(6).map(({ start, end }) => {
              const total = totalInRange(start, end);
              return (
                <Link to={`/report/detail?start=${start.toISOString().slice(0,10)}&end=${end.toISOString().slice(0,10)}&name=${encodeURIComponent(monthName(start))}`} key={start.toISOString()} className="block bg-theme-primary rounded-xl border border-theme-primary hover:bg-theme-secondary active:scale-[.99]">
                  <header className="px-4 py-3 border-b border-theme-primary">
                    <div className="text-center font-semibold text-theme-primary">{monthName(start)}</div>
                    <div className="text-center text-xs text-theme-muted">
                      {dayStr(start)} - {dayStr(end)}
                    </div>
                  </header>
                  <div className="px-4 py-3 flex items-center justify-between">
                    <div className="text-theme-secondary">Expenses</div>
                    <div className="font-semibold text-theme-primary">Rp{total.toLocaleString()}</div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* Custom */}
        {tab === "custom" && (
          <div className="space-y-3">
            {ranges.length === 0 ? (
              <p className="text-center text-theme-muted">Belum ada custom report. Gunakan tombol + untuk menambah.</p>
            ) : (
              ranges.map((r, i) => (
                <Link to={`/report/detail?start=${r.start}&end=${r.end}&name=${encodeURIComponent(r.name || 'Custom Report')}`} key={`${r.start}-${r.end}-${i}`} className="block bg-theme-primary rounded-xl border border-theme-primary hover:bg-theme-secondary active:scale-[.99]">
                  <header className="px-4 py-3 border-b border-theme-primary flex items-center justify-between">
                    <div className="flex-1 text-center">
                      <div className="font-semibold text-theme-primary">{r.name || "Custom Report"}</div>
                      <div className="text-xs text-theme-muted">
                        {dayStr(new Date(r.start))} - {dayStr(new Date(r.end))}
                      </div>
                    </div>
                    <div className="ml-3 flex items-center gap-2">
                      <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); window.location.href = `/report/edit-custom?start=${r.start}&end=${r.end}`; }} className="text-xs px-2 py-1 rounded bg-theme-tertiary hover:bg-theme-secondary text-theme-primary">Edit</button>
                      <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); if (window.confirm(`Hapus periode "${r.name || 'Custom Report'}"?`)) removeRange(i); }} className="text-xs px-2 py-1 rounded bg-red-600 hover:bg-red-500 text-white">Hapus</button>
                    </div>
                  </header>
                  <div className="px-4 py-3 flex items-center justify-between">
                    <div className="text-theme-secondary">Expenses</div>
                    <div className="font-semibold text-theme-primary">Rp{totalInRange(r.start, r.end).toLocaleString()}</div>
                  </div>
                </Link>
              ))
            )}
          </div>
        )}

        {/* Compare */}
        {tab === "compare" && (
          <div className="space-y-4">
            <div className="flex items-center justify-center gap-2">
              <button onClick={() => setCmpMode("month")} className={`px-3 py-1.5 rounded-lg text-sm ${cmpMode === 'month' ? 'bg-blue-600 text-white' : 'bg-theme-secondary hover:bg-theme-tertiary text-theme-primary'}`}>Bulan ini vs bulan lalu</button>
              <button onClick={() => setCmpMode("week")} className={`px-3 py-1.5 rounded-lg text-sm ${cmpMode === 'week' ? 'bg-blue-600 text-white' : 'bg-theme-secondary hover:bg-theme-tertiary text-theme-primary'}`}>Minggu ini vs minggu lalu</button>
              <button onClick={() => setCmpMode("custom")} className={`px-3 py-1.5 rounded-lg text-sm ${cmpMode === 'custom' ? 'bg-blue-600 text-white' : 'bg-theme-secondary hover:bg-theme-tertiary text-theme-primary'}`}>Custom</button>
            </div>

            {cmpMode === 'custom' && (
              <div className="flex items-end justify-center gap-2">
                <div>
                  <label className="block text-xs mb-1 text-theme-secondary">Tanggal Mulai</label>
                  <input type="date" value={customStart} onChange={(e)=>setCustomStart(e.target.value)} className="px-3 py-2 rounded-lg bg-theme-primary border border-theme-secondary text-theme-primary focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
                </div>
                <div>
                  <label className="block text-xs mb-1 text-theme-secondary">Tanggal Selesai</label>
                  <input type="date" value={customEnd} onChange={(e)=>setCustomEnd(e.target.value)} className="px-3 py-2 rounded-lg bg-theme-primary border border-theme-secondary text-theme-primary focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-theme-primary border border-theme-primary rounded-xl p-4">
                <div className="text-sm text-theme-secondary">Periode sekarang</div>
                <div className="text-xs text-theme-muted">{dayStrShort(cmpData.period.currStart)} - {dayStrShort(cmpData.period.currEnd)}</div>
                <div className="mt-2 text-theme-secondary">Total</div>
                <div className="text-xl font-semibold text-theme-primary">{fmt(cmpData.totals.current)}</div>
                <div className="mt-1 text-sm text-theme-secondary">Rata/hari: {fmt(cmpData.totals.avgPerDay.current)} • Transaksi: {cmpData.totals.count.current}</div>
              </div>
              <div className="bg-theme-primary border border-theme-primary rounded-xl p-4">
                <div className="text-sm text-theme-secondary">Periode sebelumnya</div>
                <div className="text-xs text-theme-muted">{dayStrShort(cmpData.period.baseStart)} - {dayStrShort(cmpData.period.baseEnd)}</div>
                <div className="mt-2 text-theme-secondary">Total</div>
                <div className="text-xl font-semibold text-theme-primary">{fmt(cmpData.totals.baseline)}</div>
                <div className="mt-1 text-sm text-theme-secondary">Rata/hari: {fmt(cmpData.totals.avgPerDay.baseline)} • Transaksi: {cmpData.totals.count.baseline}</div>
              </div>
            </div>

            <div className="bg-theme-primary border border-theme-primary rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div className="text-theme-secondary">Perubahan total</div>
                <div className={`font-semibold ${cmpData.totals.delta >= 0 ? 'text-red-600' : 'text-green-700'}`}>
                  {fmt(cmpData.totals.delta)} {cmpData.totals.deltaPct != null ? `(${Math.round(cmpData.totals.deltaPct*100)}%)` : ''}
                </div>
              </div>
              <div className="mt-2 text-sm text-theme-secondary">
                {(() => {
                  const d = cmpData.totals.delta;
                  const pct = cmpData.totals.deltaPct != null ? Math.round(cmpData.totals.deltaPct*100) : null;
                  if (cmpData.totals.baseline === 0) return `Periode sebelumnya nol. Fokus ke nominal: ${fmt(d)}`;
                  if (d > 0) return `Pengeluaran naik ${pct}% (${fmt(d)}) vs periode sebelumnya.`;
                  if (d < 0) return `Pengeluaran turun ${pct}% (${fmt(Math.abs(d))}) vs periode sebelumnya.`;
                  return 'Tidak ada perubahan total.';
                })()}
              </div>
            </div>

            {/* Budget & Savings (optional) */}
            <div className="bg-theme-primary border border-theme-primary rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="font-medium text-theme-primary">Budget & Savings</div>
                <div className="flex items-center gap-2 text-xs">
                  <button onClick={() => setTargetMode('nominal')} className={`px-2 py-1 rounded ${targetMode === 'nominal' ? 'bg-blue-600 text-white' : 'bg-theme-secondary text-theme-primary hover:bg-theme-tertiary'}`}>Target Rp</button>
                  <button onClick={() => setTargetMode('percent')} className={`px-2 py-1 rounded ${targetMode === 'percent' ? 'bg-blue-600 text-white' : 'bg-theme-secondary text-theme-primary hover:bg-theme-tertiary'}`}>Target %</button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-3">
                <div>
                  <label className="block text-xs mb-1 text-theme-secondary">Budget bulanan</label>
                  <input type="number" inputMode="numeric" placeholder="Rp" value={budgetIncome}
                    onChange={(e)=> setBudgetIncome(e.target.value === '' ? '' : Math.max(0, Number(e.target.value)))}
                    className="w-full px-3 py-2 rounded-lg bg-theme-primary border border-theme-secondary text-theme-primary focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"/>
                </div>
                {targetMode === 'nominal' ? (
                  <div>
                    <label className="block text-xs mb-1 text-theme-secondary">Target tabungan (Rp)</label>
                    <input type="number" inputMode="numeric" placeholder="Rp" value={targetNominal}
                      onChange={(e)=> setTargetNominal(e.target.value === '' ? '' : Math.max(0, Number(e.target.value)))}
                      className="w-full px-3 py-2 rounded-lg bg-theme-primary border border-theme-secondary text-theme-primary focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"/>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs mb-1 text-theme-secondary">Target tabungan (%)</label>
                    <input type="number" inputMode="numeric" min="0" max="100" value={targetPct}
                      onChange={(e)=> setTargetPct(Math.max(0, Math.min(100, Number(e.target.value || 0))))}
                      className="w-full px-3 py-2 rounded-lg bg-theme-primary border border-theme-secondary text-theme-primary focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"/>
                  </div>
                )}
              </div>

              {!(budgetProjection.hasBudget) ? (
                <div className="text-xs text-theme-muted">Isi "Budget bulanan" untuk melihat proyeksi tabungan dan sisa aman per hari.</div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="bg-theme-primary border border-theme-secondary rounded-lg p-3">
                      <div className="text-xs text-theme-secondary">Spend-to-date</div>
                      <div className="text-lg font-semibold text-theme-primary">{fmt(budgetProjection.spendToDate)}</div>
                    </div>
                    <div className="bg-theme-primary border border-theme-secondary rounded-lg p-3">
                      <div className="text-xs text-theme-secondary">Projected spend</div>
                      <div className="text-lg font-semibold text-theme-primary">{fmt(budgetProjection.projectedSpend)}</div>
                    </div>
                    <div className="bg-theme-primary border border-theme-secondary rounded-lg p-3">
                      <div className="text-xs text-theme-secondary">Target savings</div>
                      <div className="text-lg font-semibold text-theme-primary">{fmt(budgetProjection.targetSavings)}</div>
                    </div>
                    <div className="bg-theme-primary border border-theme-secondary rounded-lg p-3">
                      <div className="flex items-center justify-between">
                        <div className="text-xs text-theme-secondary">Expected savings</div>
                        <span className={`text-[10px] px-2 py-0.5 rounded ${budgetProjection.gap >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {budgetProjection.gap >= 0 ? 'Tercapai' : 'Kurang'}
                        </span>
                      </div>
                      <div className="text-lg font-semibold text-theme-primary">{fmt(budgetProjection.expectedSavings)}</div>
                    </div>
                  </div>

                  {budgetProjection.daysLeft > 0 && (
                    <div className="bg-theme-primary border border-theme-secondary rounded-lg p-3">
                      <div className="text-xs text-theme-secondary">Sisa aman per hari agar capai target</div>
                      <div className="text-lg font-semibold text-theme-primary">{fmt(Math.max(0, budgetProjection.dailySpendCap || 0))}</div>
                      <div className="text-[10px] text-theme-muted">{budgetProjection.daysLeft} hari tersisa</div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="bg-theme-primary border border-theme-primary rounded-xl p-4">
              <div className="font-medium mb-2 text-theme-primary">Kategori yang paling ngaruh</div>
              <ul className="space-y-2">
                {cmpData.categories.slice(0,8).map((c) => (
                  <li key={c.name} className="flex items-center justify-between text-sm">
                    <div className="flex-1">
                      <div className="text-theme-primary">{c.name}</div>
                      <div className="text-xs text-theme-muted">Sebelumnya {fmt(c.baseline)} • Sekarang {fmt(c.current)}</div>
                    </div>
                    <div className={`ml-3 font-semibold ${c.delta >= 0 ? 'text-red-600' : 'text-green-700'}`}>{c.delta >= 0 ? '+' : '-'}{fmt(Math.abs(c.delta))}{c.deltaPct != null ? ` (${Math.round(Math.abs(c.deltaPct)*100)}%)` : ''}</div>
                  </li>
                ))}
                {cmpData.categories.length === 0 && (
                  <li className="text-center text-theme-muted">Tidak ada data.</li>
                )}
              </ul>
            </div>

            <div className="bg-theme-primary border border-theme-primary rounded-xl p-4">
              <div className="font-medium mb-3 text-theme-primary">Financial Insights</div>
              <div className="space-y-3">
                {(() => {
                  const ups = cmpData.categories.filter(x => x.delta > 0).slice(0,2).map(x => `${x.name} (+${fmt(x.delta)})`);
                  const downs = cmpData.categories.filter(x => x.delta < 0).slice(0,1).map(x => `${x.name} (−${fmt(Math.abs(x.delta))})`);
                  const parts = [];
                  const d = cmpData.totals.delta;
                  const pct = cmpData.totals.deltaPct != null ? Math.round(cmpData.totals.deltaPct*100) : null;
                  if (d > 0) parts.push(`Pengeluaran naik ${pct}% (${fmt(d)}).`);
                  else if (d < 0) parts.push(`Pengeluaran turun ${pct}% (${fmt(Math.abs(d))}).`);
                  else parts.push('Total pengeluaran stabil.');
                  if (ups.length) parts.push(`Didorong oleh ${ups.join(' dan ')}.`);
                  if (downs.length) parts.push(`Diimbangi oleh ${downs.join(' dan ')}.`);
                  
                   return parts.map((part, index) => {
                     // Kategorisasi warna berdasarkan isi insight
                     let iconColor = 'text-gray-500';
                     let bgColor = 'bg-gray-100';
                     let borderColor = 'border-gray-100';
                     
                     if (part.toLowerCase().includes('naik') || part.toLowerCase().includes('didorong')) {
                       iconColor = 'text-red-500';
                       bgColor = 'bg-red-50';
                       borderColor = 'border-red-200';
                     } else if (part.toLowerCase().includes('turun') || part.toLowerCase().includes('diimbangi')) {
                       iconColor = 'text-green-500';
                       bgColor = 'bg-green-50';
                       borderColor = 'border-green-200';
                     } else if (part.toLowerCase().includes('stabil')) {
                       iconColor = 'text-blue-500';
                       bgColor = 'bg-blue-50';
                       borderColor = 'border-blue-200';
                     }
 
                     // Create a safe key from the part string
                     const safeKey = part.replace(/[^a-z0-9]/gi, '_').toLowerCase();
 
                     return (
                       <div 
                         key={`insight-${safeKey}-${index}`} 
                         className={`flex items-start space-x-3 p-3 rounded-lg border ${borderColor} ${bgColor} hover:shadow-md transition-all duration-200 hover:scale-105`}
                       >
                        <div className={`flex-shrink-0 w-3 h-3 rounded-full mt-0.5 ${iconColor}`}>
                          <div className={`w-3 h-3 bg-current rounded-full animate-pulse opacity-80`}></div>
                        </div>
                        <span className="text-sm text-gray-700 leading-relaxed flex-1 font-medium">
                          {part}
                        </span>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          </div>
        )}
      </div>

    {/* FAB: add custom report */}
    <Link
      to="/report/add-custom?from=report&tab=custom"
      className="fixed right-4 sm:right-6 bottom-24 sm:bottom-28 inline-flex items-center justify-center w-14 h-14 rounded-full bg-blue-600 hover:bg-blue-500 text-white shadow-lg"
      aria-label="Tambah pengeluaran"
    >
      +
    </Link>
    </div>
  );
}

export default Report;
