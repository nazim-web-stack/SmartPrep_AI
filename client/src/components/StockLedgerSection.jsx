import React, { useState, useEffect } from 'react';

/**
 * SmartPrep AI - Inventory & Stock Ledger Subsystem (FR-08)
 * Ingredient-wise stock tracking, batch-level expiry auditing, and transaction history
 */
export default function StockLedgerSection({ isDark }) {
  const [stockSummary, setStockSummary] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [selectedFilter, setSelectedFilter] = useState('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State for New Transaction
  const [ingredientName, setIngredientName] = useState('');
  const [txType, setTxType] = useState('PURCHASE');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('kg');
  const [batchNumber, setBatchNumber] = useState('');
  const [reason, setReason] = useState('');
  const [unitCost, setUnitCost] = useState('');
  const [recordedBy, setRecordedBy] = useState('Manager Nazim');

  const fetchLedger = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/ledger');
      const data = await res.json();
      if (data.success) {
        setStockSummary(data.ingredientStock || []);
        setTransactions(data.recentTransactions || []);
      }
    } catch (err) {
      console.error('Failed to fetch ledger:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLedger();
  }, []);

  const handleCreateTransaction = async (e) => {
    e.preventDefault();
    if (!ingredientName.trim() || !quantity) return;

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/ledger/transaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ingredientName: ingredientName.trim(),
          type: txType,
          quantity: parseFloat(quantity),
          unit,
          batchNumber: batchNumber.trim() || 'GENERAL-LOT',
          reason: reason.trim() || `${txType} entry`,
          recordedBy,
          unitCost: parseFloat(unitCost) || 0
        })
      });

      if (res.ok) {
        setIsModalOpen(false);
        setIngredientName('');
        setQuantity('');
        setBatchNumber('');
        setReason('');
        setUnitCost('');
        fetchLedger();
      }
    } catch (err) {
      alert('Error recording transaction: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExportCSV = () => {
    const headers = ['Date', 'Ingredient', 'Type', 'Quantity', 'Unit', 'Batch', 'Reason', 'Recorded By', 'Total Value (PKR)'];
    const rows = transactions.map(t => [
      new Date(t.createdAt).toLocaleDateString(),
      `"${t.ingredientName}"`,
      t.type,
      t.quantity,
      t.unit,
      t.batchNumber,
      `"${t.reason}"`,
      `"${t.recordedBy}"`,
      t.totalValue || 0
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `SmartPrep_Stock_Ledger_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredTransactions = transactions.filter(t => {
    if (selectedFilter === 'ALL') return true;
    return t.type === selectedFilter;
  });

  const card = `rounded-2xl border p-6 shadow-sm transition ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`;
  const textMuted = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className={card}>
        <div className={`border-b pb-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h2 className="text-xl font-bold">Inventory &amp; Stock Ledger Subsystem</h2>
              <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[10px] font-bold px-2 py-0.5 rounded-full">FR-08 Ledger</span>
            </div>
            <p className={`text-xs ${textMuted}`}>
              Perpetual inventory ledger recording every purchase, prep consumption, wastage write-off, and physical stock adjustment.
            </p>
          </div>
          <div className="flex gap-2 self-start md:self-auto">
            <button
              onClick={handleExportCSV}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${isDark ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'}`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Export CSV
            </button>
            <button
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md shadow-emerald-600/30 transition"
            >
              + Record Stock Movement
            </button>
          </div>
        </div>

        {/* Live Ingredient Stock Overview */}
        <div className="mt-5">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-3">
            Real-Time Ingredient Inventory (Aggregated Across Batches):
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {stockSummary.map(item => (
              <div
                key={item.ingredientName}
                className={`p-4 rounded-xl border flex flex-col justify-between ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-bold text-sm">{item.ingredientName}</h4>
                    <p className={`text-[11px] mt-0.5 ${textMuted}`}>{item.activeBatches} Active Batches</p>
                  </div>
                  <span className="text-base font-black text-emerald-400 font-mono">
                    {item.totalQuantity} <span className="text-xs font-normal text-slate-400">{item.unit}</span>
                  </span>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-800/60 flex justify-between text-[10px] text-slate-400">
                  <span>Earliest Expiry:</span>
                  <span className="font-semibold text-amber-400">
                    {item.nearestExpiry ? new Date(item.nearestExpiry).toLocaleDateString() : 'N/A'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Ledger Filter Tabs & Audit Table */}
      <div className={card}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h3 className="text-base font-bold">Perpetual Stock Transaction Audit Trail</h3>
            <p className={`text-xs ${textMuted}`}>Immutable ledger verifying chronological stock movements and reason codes</p>
          </div>
          {/* Filters */}
          <div className="flex gap-1.5 p-1 rounded-xl bg-slate-950/60 border border-slate-800 text-xs">
            {['ALL', 'PURCHASE', 'CONSUMPTION', 'WASTAGE', 'ADJUSTMENT'].map(filter => (
              <button
                key={filter}
                onClick={() => setSelectedFilter(filter)}
                className={`px-3 py-1 rounded-lg font-semibold text-[11px] transition ${
                  selectedFilter === filter
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        {/* Audit Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className={isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-700'}>
                <th className="px-4 py-3 font-bold text-[11px] uppercase tracking-wider">Timestamp</th>
                <th className="px-4 py-3 font-bold text-[11px] uppercase tracking-wider">Type</th>
                <th className="px-4 py-3 font-bold text-[11px] uppercase tracking-wider">Ingredient</th>
                <th className="px-4 py-3 font-bold text-[11px] uppercase tracking-wider">Qty Change</th>
                <th className="px-4 py-3 font-bold text-[11px] uppercase tracking-wider">Batch Ref</th>
                <th className="px-4 py-3 font-bold text-[11px] uppercase tracking-wider">Operational Reason</th>
                <th className="px-4 py-3 font-bold text-[11px] uppercase tracking-wider">Recorded By</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-200'}`}>
              {filteredTransactions.map((tx, idx) => {
                let badgeCls = 'bg-slate-800 text-slate-300';
                if (tx.type === 'PURCHASE') badgeCls = 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
                else if (tx.type === 'CONSUMPTION') badgeCls = 'bg-blue-500/10 text-blue-400 border border-blue-500/20';
                else if (tx.type === 'WASTAGE') badgeCls = 'bg-rose-500/10 text-rose-400 border border-rose-500/20';
                else if (tx.type === 'ADJUSTMENT') badgeCls = 'bg-purple-500/10 text-purple-400 border border-purple-500/20';

                return (
                  <tr key={idx} className={isDark ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50'}>
                    <td className="px-4 py-3 text-slate-400 whitespace-nowrap">{new Date(tx.createdAt).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${badgeCls}`}>
                        {tx.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold">{tx.ingredientName}</td>
                    <td className={`px-4 py-3 font-mono font-bold ${tx.quantity > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {tx.quantity > 0 ? `+${tx.quantity}` : tx.quantity} {tx.unit}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-400 text-[11px]">{tx.batchNumber || 'GENERAL'}</td>
                    <td className={`px-4 py-3 ${textMuted}`}>{tx.reason}</td>
                    <td className="px-4 py-3 text-slate-400">{tx.recordedBy}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Record Stock Movement */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl relative ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
            <div className="flex justify-between items-center pb-3 border-b border-slate-800">
              <h3 className="font-bold text-base">Record Stock Movement (Audit Entry)</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleCreateTransaction} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1 opacity-80">Movement Type</label>
                <select
                  value={txType}
                  onChange={e => setTxType(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs outline-none ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-300'}`}
                >
                  <option value="PURCHASE">PURCHASE (Stock Inflow)</option>
                  <option value="CONSUMPTION">CONSUMPTION (Kitchen Usage)</option>
                  <option value="WASTAGE">WASTAGE (Spoiled/Expired Outflow)</option>
                  <option value="ADJUSTMENT">ADJUSTMENT (Audit Correction)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1 opacity-80">Raw Ingredient Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Chicken Breast, Mozzarella Cheese"
                  value={ingredientName}
                  onChange={e => setIngredientName(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs outline-none ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-300'}`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1 opacity-80">Quantity</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="e.g. 10 or -3.5"
                    value={quantity}
                    onChange={e => setQuantity(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border text-xs font-mono outline-none ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-300'}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1 opacity-80">Unit</label>
                  <select
                    value={unit}
                    onChange={e => setUnit(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border text-xs outline-none ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-300'}`}
                  >
                    <option value="kg">kg</option>
                    <option value="g">g</option>
                    <option value="pcs">pcs</option>
                    <option value="liters">liters</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1 opacity-80">Batch Reference</label>
                <input
                  type="text"
                  placeholder="e.g. LOT-CH-102"
                  value={batchNumber}
                  onChange={e => setBatchNumber(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs font-mono outline-none ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-300'}`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1 opacity-80">Operational Reason</label>
                <input
                  type="text"
                  placeholder="e.g. Supplier Fresh Delivery, Over-thaw Discard"
                  value={reason}
                  onChange={e => setReason(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs outline-none ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-300'}`}
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 text-slate-300 hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition disabled:opacity-50"
                >
                  {isSubmitting ? 'Recording...' : 'Commit to Ledger'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
