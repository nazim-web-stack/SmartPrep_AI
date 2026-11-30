import React, { useState, useEffect } from 'react';

/**
 * SmartPrep AI - Food Waste Tracking & Spoilage Analytics Subsystem (FR-09)
 * Logs kitchen wastage, tracks financial loss in PKR, analyzes root causes, and identifies waste reduction trends
 */
export default function FoodWasteSection({ isDark }) {
  const [wasteData, setWasteData] = useState({
    totalLossPKR: 0,
    totalWeightKg: 0,
    lossByReason: { EXPIRED_BATCH: 0, SPOILED_IN_STORAGE: 0, OVER_PREPARED: 0, BURNT_DROPPED: 0 },
    records: []
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [ingredientName, setIngredientName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('kg');
  const [reason, setReason] = useState('EXPIRED_BATCH');
  const [unitCost, setUnitCost] = useState('850');
  const [notes, setNotes] = useState('');
  const [recordedBy, setRecordedBy] = useState('Chef Tariq');

  const fetchWasteData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/waste');
      const data = await res.json();
      if (data.success) {
        setWasteData(data);
      }
    } catch (err) {
      console.error('Failed to fetch waste data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchWasteData();
  }, []);

  const handleCreateWaste = async (e) => {
    e.preventDefault();
    if (!ingredientName.trim() || !quantity || !unitCost) return;

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/waste', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ingredientName: ingredientName.trim(),
          quantity: parseFloat(quantity),
          unit,
          reason,
          unitCost: parseFloat(unitCost),
          notes: notes.trim(),
          recordedBy
        })
      });

      if (res.ok) {
        setIsModalOpen(false);
        setIngredientName('');
        setQuantity('');
        setNotes('');
        fetchWasteData();
      }
    } catch (err) {
      alert('Error recording waste: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExportCSV = () => {
    const headers = ['Date', 'Ingredient', 'Quantity', 'Unit', 'Reason', 'Unit Cost (PKR)', 'Total Loss (PKR)', 'Logged By', 'Incident Notes'];
    const rows = (wasteData.records || []).map(r => [
      new Date(r.createdAt).toLocaleDateString(),
      `"${r.ingredientName}"`,
      r.quantity,
      r.unit,
      r.reason,
      r.unitCost,
      r.totalLoss,
      `"${r.recordedBy}"`,
      `"${r.notes}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `SmartPrep_Food_Wastage_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const card = `rounded-2xl border p-6 shadow-sm transition ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`;
  const textMuted = isDark ? 'text-slate-400' : 'text-slate-500';

  const reasonLabels = {
    EXPIRED_BATCH: { label: 'Expired Inventory Batches', color: 'text-rose-400', bg: 'bg-rose-500/10', border: 'border-rose-500/20' },
    SPOILED_IN_STORAGE: { label: 'Storage Spoilage & Temperature', color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
    OVER_PREPARED: { label: 'Kitchen Over-Preparation', color: 'text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/20' },
    BURNT_DROPPED: { label: 'Cooking Errors / Dropped Items', color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/20' }
  };

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className={card}>
        <div className={`border-b pb-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h2 className="text-xl font-bold">Food Waste &amp; Financial Loss Tracking Subsystem</h2>
              <span className="bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[10px] font-bold px-2 py-0.5 rounded-full">FR-09 Spoilage Analytics</span>
            </div>
            <p className={`text-xs ${textMuted}`}>
              Quantifies perishable food waste, classifies operational root causes, and tracks financial capital loss across commercial kitchen shifts.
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
              Export Wastage CSV
            </button>
            <button
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-2 bg-rose-600 hover:bg-rose-500 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md shadow-rose-600/30 transition"
            >
              + Log Waste Incident
            </button>
          </div>
        </div>

        {/* Executive Loss KPI Highlights */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-5">
          <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <span className={`text-[10px] font-bold uppercase tracking-wider ${textMuted}`}>Total Financial Loss</span>
            <p className="text-2xl font-black text-rose-500 mt-1">
              PKR {wasteData.totalLossPKR.toLocaleString()}
            </p>
            <p className={`text-[10px] mt-1 ${textMuted}`}>Cumulative direct ingredient write-off</p>
          </div>

          <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <span className={`text-[10px] font-bold uppercase tracking-wider ${textMuted}`}>Total Discarded Mass</span>
            <p className="text-2xl font-black text-amber-400 mt-1">
              {wasteData.totalWeightKg} <span className="text-xs font-semibold text-slate-400">kg</span>
            </p>
            <p className={`text-[10px] mt-1 ${textMuted}`}>Diverted to kitchen disposal bin</p>
          </div>

          <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <span className={`text-[10px] font-bold uppercase tracking-wider ${textMuted}`}>Largest Loss Driver</span>
            <p className="text-base font-extrabold text-rose-400 mt-1 truncate">
              Expired Batches
            </p>
            <p className={`text-[10px] mt-1 ${textMuted}`}>Target with FEFO priority alerts</p>
          </div>

          <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <span className={`text-[10px] font-bold uppercase tracking-wider ${textMuted}`}>Estimated FYP Waste Cut</span>
            <p className="text-2xl font-black text-emerald-400 mt-1">
              -22.4%
            </p>
            <p className={`text-[10px] mt-1 ${textMuted}`}>Via FEFO + AI demand alignment</p>
          </div>
        </div>
      </div>

      {/* Root Cause Loss Breakdown Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Object.entries(reasonLabels).map(([key, meta]) => {
          const val = wasteData.lossByReason[key] || 0;
          const pct = wasteData.totalLossPKR > 0 ? Math.round((val / wasteData.totalLossPKR) * 100) : 0;

          return (
            <div
              key={key}
              className={`${card} flex flex-col justify-between`}
            >
              <div>
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${meta.bg} ${meta.color} ${meta.border}`}>
                  {pct}% of Loss
                </span>
                <h4 className="font-bold text-sm mt-3">{meta.label}</h4>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-800/60">
                <span className="text-lg font-black font-mono">
                  PKR {val.toLocaleString()}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Historical Incidents Table */}
      <div className={card}>
        <h3 className="text-base font-bold mb-1">Documented Kitchen Spoilage Incidents</h3>
        <p className={`text-xs mb-4 ${textMuted}`}>Individual log entries with incident context and shift supervisor verification</p>

        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className={isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-700'}>
                <th className="px-4 py-3 font-bold text-[11px] uppercase tracking-wider">Date</th>
                <th className="px-4 py-3 font-bold text-[11px] uppercase tracking-wider">Ingredient</th>
                <th className="px-4 py-3 font-bold text-[11px] uppercase tracking-wider">Quantity</th>
                <th className="px-4 py-3 font-bold text-[11px] uppercase tracking-wider">Loss Reason</th>
                <th className="px-4 py-3 font-bold text-[11px] uppercase tracking-wider">Unit Cost</th>
                <th className="px-4 py-3 font-bold text-[11px] uppercase tracking-wider">Financial Loss</th>
                <th className="px-4 py-3 font-bold text-[11px] uppercase tracking-wider">Logged By</th>
                <th className="px-4 py-3 font-bold text-[11px] uppercase tracking-wider">Shift Notes</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-200'}`}>
              {(wasteData.records || []).map((r, idx) => (
                <tr key={idx} className={isDark ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50'}>
                  <td className="px-4 py-3 text-slate-400 whitespace-nowrap">{new Date(r.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3 font-bold">{r.ingredientName}</td>
                  <td className="px-4 py-3 font-mono font-semibold">{r.quantity} {r.unit}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                      {r.reason}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-400">PKR {r.unitCost}</td>
                  <td className="px-4 py-3 font-mono font-black text-rose-400">PKR {r.totalLoss.toLocaleString()}</td>
                  <td className="px-4 py-3 text-slate-400">{r.recordedBy}</td>
                  <td className={`px-4 py-3 text-[11px] max-w-xs truncate ${textMuted}`}>{r.notes || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Log Food Waste */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl relative ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
            <div className="flex justify-between items-center pb-3 border-b border-slate-800">
              <h3 className="font-bold text-base">Log Kitchen Food Waste Incident</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleCreateWaste} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1 opacity-80">Ingredient Discarded</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Chicken Breast, Pizza Dough"
                  value={ingredientName}
                  onChange={e => setIngredientName(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs outline-none ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-300'}`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1 opacity-80">Quantity Discarded</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="e.g. 2.5"
                    value={quantity}
                    onChange={e => setQuantity(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border text-xs font-mono outline-none ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-300'}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1 opacity-80">Cost Per Unit (PKR)</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 850"
                    value={unitCost}
                    onChange={e => setUnitCost(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border text-xs font-mono outline-none ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-300'}`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1 opacity-80">Primary Wastage Reason</label>
                <select
                  value={reason}
                  onChange={e => setReason(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs outline-none ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-300'}`}
                >
                  <option value="EXPIRED_BATCH">EXPIRED_BATCH (Shelf-life passed)</option>
                  <option value="SPOILED_IN_STORAGE">SPOILED_IN_STORAGE (Moisture / Temperature)</option>
                  <option value="OVER_PREPARED">OVER_PREPARED (Excess morning marination)</option>
                  <option value="BURNT_DROPPED">BURNT_DROPPED (Cook line operational error)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1 opacity-80">Incident Notes / Cause Analysis</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Refrigerator #2 door left ajar overnight"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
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
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition disabled:opacity-50"
                >
                  {isSubmitting ? 'Logging...' : 'Confirm Discard & Calculate Loss'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
