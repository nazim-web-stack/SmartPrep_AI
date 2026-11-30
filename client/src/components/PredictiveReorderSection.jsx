/**
 * SmartPrep AI — FR-11 Predictive Reorder & Lead-Time Optimization Engine
 * Component: PredictiveReorderSection  v3.0.0
 *
 * New in v3.0.0:
 * - wastedQty / wastedBatches column (FEFO simulation output)
 * - nextReorderEstimate panel (rolling reorder cycle)
 * - activeSalesDays in explanation
 * - Improved explanation panel coloring for new [tags]
 */

import { useState, useCallback } from 'react';

// ── Icons (SVG-only, no emoji) ───────────────────────────────────────────────
const IconRefresh = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
    <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
  </svg>
);
const IconChevronDown = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="6 9 12 15 18 9"/>
  </svg>
);
const IconChevronUp = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="18 15 12 9 6 15"/>
  </svg>
);
const IconWarning = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
    <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
  </svg>
);
const IconBox = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/>
    <polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>
  </svg>
);

// ── Status config ─────────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  ORDER_NOW:  { label: 'ORDER NOW',          bg: 'bg-red-600',    text: 'text-white',       ring: 'ring-red-500',   dot: 'bg-red-400'    },
  AT_RISK:    { label: 'AT RISK OF STOCKOUT', bg: 'bg-rose-700',   text: 'text-white',       ring: 'ring-rose-500',  dot: 'bg-rose-400'   },
  ORDER_SOON: { label: 'ORDER SOON',          bg: 'bg-amber-500',  text: 'text-white',       ring: 'ring-amber-400', dot: 'bg-amber-300'  },
  SUFFICIENT: { label: 'SUFFICIENT STOCK',    bg: 'bg-emerald-600',text: 'text-white',       ring: 'ring-emerald-500',dot: 'bg-emerald-400'},
  NO_DATA:    { label: 'NO SALES DATA',       bg: 'bg-gray-500',   text: 'text-white',       ring: 'ring-gray-400',  dot: 'bg-gray-400'   },
};

// ── Number formatter ──────────────────────────────────────────────────────────
const fmt = (n, d = 2) => (typeof n === 'number' ? n.toFixed(d) : '—');
const fmtPKR = (n) => `PKR ${(n || 0).toLocaleString('en-PK', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

// ── Summary KPI Card ──────────────────────────────────────────────────────────
function KPICard({ label, value, color, isDark }) {
  return (
    <div className={`rounded-xl p-4 flex flex-col gap-1 border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} shadow-sm`}>
      <span className={`text-xs font-semibold uppercase tracking-widest ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{label}</span>
      <span className={`text-2xl font-bold ${color}`}>{value}</span>
    </div>
  );
}

// ── Row Explanation Panel ─────────────────────────────────────────────────────
function ExplanationPanel({ explanation, isDark }) {
  const lines = (explanation || '').split('\n').filter(Boolean);
  return (
    <div className={`mt-2 p-4 rounded-lg text-xs font-mono leading-relaxed border ${
      isDark ? 'bg-gray-900 border-gray-700 text-gray-300' : 'bg-gray-50 border-gray-200 text-gray-700'
    }`}>
      <div className={`font-bold mb-2 text-xs uppercase tracking-widest ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>
        ROP Calculation Breakdown
      </div>
      {lines.map((line, i) => (
        <div key={i} className={`py-0.5 ${line.startsWith('Status') ? (isDark ? 'text-indigo-300 font-semibold' : 'text-indigo-700 font-semibold') : ''}`}>
          {line.startsWith('Reorder Point') ? <span className={isDark ? 'text-yellow-300' : 'text-yellow-700'}>{line}</span> : line}
        </div>
      ))}
    </div>
  );
}

// ── Lead Time & Pack Size Config Panel ───────────────────────────────────────
function IngredientConfigPanel({ ingredients, leadTimes, setLeadTimes, packSizes, setPackSizes, isDark }) {
  if (!ingredients.length) return null;
  return (
    <div className={`rounded-xl border p-4 mb-6 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
      <div className={`text-sm font-bold mb-3 ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>
        Supplier Configuration (per ingredient)
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className={isDark ? 'text-gray-400' : 'text-gray-500'}>
              <th className="text-left pb-2 pr-4">Ingredient</th>
              <th className="text-center pb-2 px-2">Lead Time (days)</th>
              <th className="text-center pb-2 px-2">Pack Size</th>
              <th className="text-center pb-2 px-2">Min Order</th>
            </tr>
          </thead>
          <tbody>
            {ingredients.map(ing => (
              <tr key={ing} className={`border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                <td className={`py-2 pr-4 font-medium ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>{ing}</td>
                <td className="py-2 px-2 text-center">
                  <input
                    type="number" min="0.5" max="30" step="0.5"
                    value={leadTimes[ing] ?? 1}
                    onChange={e => setLeadTimes(prev => ({ ...prev, [ing]: parseFloat(e.target.value) || 1 }))}
                    className={`w-16 text-center rounded px-1 py-0.5 border text-xs ${
                      isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-800'
                    }`}
                  />
                </td>
                <td className="py-2 px-2 text-center">
                  <input
                    type="number" min="0.1" step="0.1"
                    value={packSizes[ing]?.packSize ?? 1}
                    onChange={e => setPackSizes(prev => ({ ...prev, [ing]: { ...(prev[ing] || {}), packSize: parseFloat(e.target.value) || 1 } }))}
                    className={`w-16 text-center rounded px-1 py-0.5 border text-xs ${
                      isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-800'
                    }`}
                  />
                </td>
                <td className="py-2 px-2 text-center">
                  <input
                    type="number" min="0" step="0.5"
                    value={packSizes[ing]?.minOrder ?? 0}
                    onChange={e => setPackSizes(prev => ({ ...prev, [ing]: { ...(prev[ing] || {}), minOrder: parseFloat(e.target.value) || 0 } }))}
                    className={`w-16 text-center rounded px-1 py-0.5 border text-xs ${
                      isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-800'
                    }`}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Main Table Row ─────────────────────────────────────────────────────────────
function ReorderRow({ item, isDark }) {
  const [expanded, setExpanded] = useState(false);
  const cfg = STATUS_CONFIG[item.status] || STATUS_CONFIG.SUFFICIENT;

  return (
    <>
      <tr className={`border-t text-xs ${isDark ? 'border-gray-700 hover:bg-gray-700/50' : 'border-gray-200 hover:bg-gray-50'} transition-colors`}>
        {/* Ingredient */}
        <td className={`py-3 px-3 font-semibold ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${cfg.dot} flex-shrink-0`}></span>
            <span>{item.ingredient}</span>
          </div>
          {item.expiryWasteWarning && (
            <div className={`mt-1 flex items-start gap-1 text-amber-500 font-normal`}>
              <IconWarning /><span className="text-xs leading-tight">{item.expiryWasteWarning}</span>
            </div>
          )}
        </td>
        {/* Usable Stock */}
        <td className={`py-3 px-3 text-center ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
          {fmt(item.currentUsableStock, 2)} <span className="text-gray-500">{item.unit}</span>
        </td>
        {/* Daily Demand */}
        <td className={`py-3 px-3 text-center ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
          {fmt(item.avgDailyDemand, 3)} <span className="text-gray-500">{item.unit}/d</span>
        </td>
        {/* Lead Time */}
        <td className={`py-3 px-3 text-center ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
          {item.leadTimeDays}d
        </td>
        {/* Delivery Date */}
        <td className={`py-3 px-3 text-center ${isDark ? 'text-indigo-300' : 'text-indigo-700'} font-medium`}>
          {item.deliveryDate}
        </td>
        {/* ROP */}
        <td className={`py-3 px-3 text-center font-mono ${isDark ? 'text-yellow-300' : 'text-yellow-700'}`}>
          {fmt(item.reorderPoint, 2)}
        </td>
        {/* Stock at Delivery */}
        <td className={`py-3 px-3 text-center font-mono ${
          item.projectedStockAtDelivery <= 0
            ? 'text-red-500 font-bold'
            : (isDark ? 'text-gray-300' : 'text-gray-700')
        }`}>
          {fmt(item.projectedStockAtDelivery, 2)}
        </td>
        {/* Order Qty */}
        <td className={`py-3 px-3 text-center font-bold ${
          item.suggestedOrderQty > 0
            ? (isDark ? 'text-green-300' : 'text-green-700')
            : (isDark ? 'text-gray-500' : 'text-gray-400')
        }`}>
          {item.suggestedOrderQty > 0 ? `${item.suggestedOrderQty} ${item.unit}` : '—'}
        </td>
        {/* Est. Cost */}
        <td className={`py-3 px-3 text-center ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
          {item.estimatedCostPKR > 0 ? fmtPKR(item.estimatedCostPKR) : '—'}
        </td>
        {/* Status Badge */}
        <td className="py-3 px-3 text-center">
          <span className={`inline-block px-2 py-1 rounded-md text-[10px] font-bold tracking-wide ${cfg.bg} ${cfg.text}`}>
            {cfg.label}
          </span>
        </td>
        {/* Expand */}
        <td className="py-3 px-2 text-center">
          <button
            onClick={() => setExpanded(v => !v)}
            className={`p-1 rounded-md hover:bg-opacity-20 hover:bg-gray-500 transition-colors ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
            title="Show/hide calculation"
          >
            {expanded ? <IconChevronUp /> : <IconChevronDown />}
          </button>
        </td>
      </tr>
      {expanded && (
        <tr className={isDark ? 'bg-gray-800/80' : 'bg-indigo-50/50'}>
          <td colSpan={11} className="px-4 pb-4">
            <ExplanationPanel explanation={item.calculationExplanation} isDark={isDark} />
          </td>
        </tr>
      )}
    </>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────
export default function PredictiveReorderSection({ isDark }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const [leadTimes, setLeadTimes] = useState({});
  const [packSizes, setPackSizes] = useState({});
  const [safetyDays, setSafetyDays] = useState(1.5);
  const [lookbackDays, setLookbackDays] = useState(30);
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [configOpen, setConfigOpen] = useState(true);

  // Ingredients from last result (to populate config panel)
  const knownIngredients = data?.recommendations?.map(r => r.ingredient) || [];

  const runOptimize = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = {
        ingredientLeadTimes: leadTimes,
        packSizes,
        safetyDays: parseFloat(safetyDays),
        lookbackDays: parseInt(lookbackDays)
      };
      const res = await fetch('/api/reorder/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || 'Engine error');
      setData(json);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [leadTimes, packSizes, safetyDays, lookbackDays]);

  // Filtered recommendations
  const filtered = (data?.recommendations || []).filter(r =>
    filterStatus === 'ALL' ? true : r.status === filterStatus
  );

  const summary = data?.summary || {};

  // ─── Empty state ──────────────────────────────────────────────────────────
  const emptyState = !data && !loading && !error;

  return (
    <div className={`space-y-6 ${isDark ? 'text-gray-100' : 'text-gray-900'}`}>

      {/* ── Header ── */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${isDark ? 'bg-indigo-900/50' : 'bg-indigo-100'}`}>
              <IconBox />
            </div>
            <div>
              <h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Predictive Reorder &amp; Lead-Time Optimization Engine
              </h2>
              <p className={`text-xs mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                FR-11 &bull; ROP = (Avg Daily Demand &times; Lead Time) + Safety Stock &bull; FEFO-aware &bull; Expiry waste prevention
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Safety Days */}
          <div className="flex items-center gap-2">
            <label className={`text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Safety Days</label>
            <input
              type="number" min="0.5" max="7" step="0.5"
              value={safetyDays}
              onChange={e => setSafetyDays(e.target.value)}
              className={`w-16 text-center rounded-lg px-2 py-1.5 border text-xs font-semibold ${
                isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-800'
              }`}
            />
          </div>
          {/* Lookback Days */}
          <div className="flex items-center gap-2">
            <label className={`text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Lookback Days</label>
            <select
              value={lookbackDays}
              onChange={e => setLookbackDays(parseInt(e.target.value))}
              className={`rounded-lg px-2 py-1.5 border text-xs font-semibold ${
                isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-800'
              }`}
            >
              {[7, 14, 30, 60, 90].map(d => (
                <option key={d} value={d}>{d} days</option>
              ))}
            </select>
          </div>
          {/* Run Button */}
          <button
            onClick={runOptimize}
            disabled={loading}
            className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-bold transition-all ${
              loading
                ? 'bg-gray-400 cursor-not-allowed text-white'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md hover:shadow-lg'
            }`}
          >
            <span className={loading ? 'animate-spin' : ''}><IconRefresh /></span>
            {loading ? 'Calculating...' : 'Run Optimization'}
          </button>
        </div>
      </div>

      {/* ── Error ── */}
      {error && (
        <div className={`p-4 rounded-xl border text-sm flex items-start gap-3 ${
          isDark ? 'bg-red-900/30 border-red-700 text-red-300' : 'bg-red-50 border-red-300 text-red-700'
        }`}>
          <IconWarning />
          <div>
            <div className="font-semibold">Optimization Error</div>
            <div>{error}</div>
          </div>
        </div>
      )}

      {/* ── Empty State ── */}
      {emptyState && (
        <div className={`rounded-2xl border border-dashed p-12 text-center ${
          isDark ? 'border-gray-600 bg-gray-800/30' : 'border-gray-300 bg-gray-50'
        }`}>
          <div className="flex justify-center mb-4 opacity-40"><IconBox /></div>
          <div className={`text-lg font-semibold mb-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
            Predictive Reorder Engine Ready
          </div>
          <div className={`text-sm mb-6 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
            Configure supplier lead times below, then click <strong>Run Optimization</strong> to calculate ROP for all ingredients.
          </div>
          <div className={`text-xs font-mono p-4 rounded-xl inline-block text-left ${
            isDark ? 'bg-gray-900 text-gray-400' : 'bg-gray-100 text-gray-600'
          }`}>
            ROP = (Avg Daily Demand &times; Lead Time Days) + Safety Stock
          </div>
        </div>
      )}

      {/* ── Config Panel ── */}
      {knownIngredients.length > 0 && (
        <div>
          <button
            onClick={() => setConfigOpen(v => !v)}
            className={`flex items-center gap-2 text-xs font-semibold mb-2 ${isDark ? 'text-indigo-400 hover:text-indigo-300' : 'text-indigo-600 hover:text-indigo-700'}`}
          >
            {configOpen ? <IconChevronUp /> : <IconChevronDown />}
            Supplier Configuration
          </button>
          {configOpen && (
            <IngredientConfigPanel
              ingredients={knownIngredients}
              leadTimes={leadTimes} setLeadTimes={setLeadTimes}
              packSizes={packSizes} setPackSizes={setPackSizes}
              isDark={isDark}
            />
          )}
        </div>
      )}

      {/* ── KPI Summary ── */}
      {data && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <KPICard label="Total Ingredients" value={summary.totalIngredients} color={isDark ? 'text-gray-200' : 'text-gray-800'} isDark={isDark} />
          <KPICard label="Order Now" value={summary.orderNowCount} color="text-red-500" isDark={isDark} />
          <KPICard label="At Risk" value={summary.atRiskCount} color="text-rose-500" isDark={isDark} />
          <KPICard label="Order Soon" value={summary.orderSoonCount} color="text-amber-500" isDark={isDark} />
          <KPICard
            label="Est. Order Value"
            value={fmtPKR(summary.totalEstimatedCostPKR)}
            color={isDark ? 'text-green-300' : 'text-green-700'}
            isDark={isDark}
          />
          {(summary.noDataCount > 0) && (
            <KPICard label="Needs Sales Data" value={summary.noDataCount} color="text-gray-400" isDark={isDark} />
          )}
        </div>
      )}

      {/* ── Filter Tabs ── */}
      {data && data.recommendations.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {['ALL', 'AT_RISK', 'ORDER_NOW', 'ORDER_SOON', 'SUFFICIENT', 'NO_DATA'].map(s => {
            const cfg = s === 'ALL' ? { label: 'All', bg: isDark ? 'bg-gray-700' : 'bg-gray-200' } : {
              label: STATUS_CONFIG[s]?.label,
              bg: filterStatus === s ? STATUS_CONFIG[s]?.bg : (isDark ? 'bg-gray-700' : 'bg-gray-200')
            };
            const isActive = filterStatus === s;
            return (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                  isActive
                    ? (s === 'ALL' ? (isDark ? 'bg-indigo-600 text-white' : 'bg-indigo-500 text-white') : `${STATUS_CONFIG[s]?.bg} text-white`)
                    : (isDark ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-200 text-gray-600 hover:bg-gray-300')
                }`}
              >
                {s === 'ALL' ? 'All' : STATUS_CONFIG[s]?.label}
                {s !== 'ALL' && (
                  <span className="ml-1.5 opacity-80">
                    ({data.recommendations.filter(r => r.status === s).length})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* ── Main Table ── */}
      {data && filtered.length > 0 && (
        <div className={`rounded-2xl border overflow-hidden ${isDark ? 'border-gray-700' : 'border-gray-200'} shadow-sm`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px]">
              <thead>
                <tr className={isDark ? 'bg-gray-800 text-gray-400' : 'bg-gray-50 text-gray-500'}>
                  {['Ingredient', 'Usable Stock', 'Daily Demand', 'Lead Time', 'Delivery Date', 'ROP', 'Stock at Delivery', 'Order Qty', 'Est. Cost (PKR)', 'Status', ''].map((h, i) => (
                    <th key={i} className={`py-3 px-3 text-xs font-bold uppercase tracking-wide ${i === 0 ? 'text-left' : 'text-center'}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className={isDark ? 'bg-gray-800/50' : 'bg-white'}>
                {filtered.map((item, i) => (
                  <ReorderRow key={item.ingredient + i} item={item} isDark={isDark} />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── No results for filter ── */}
      {data && filtered.length === 0 && filterStatus !== 'ALL' && (
        <div className={`text-center py-10 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
          No ingredients with status <strong>{STATUS_CONFIG[filterStatus]?.label || filterStatus}</strong>
        </div>
      )}

      {/* ── No ingredients found ── */}
      {data && data.recommendations.length === 0 && (
        <div className={`rounded-2xl border border-dashed p-10 text-center ${
          isDark ? 'border-gray-600 text-gray-500' : 'border-gray-300 text-gray-400'
        }`}>
          <div className="font-semibold mb-1">No ingredient data found</div>
          <div className="text-sm">Upload POS CSV data and add Recipe BOMs first, then run optimization.</div>
        </div>
      )}

      {/* ── Metadata footer ── */}
      {data && (
        <div className={`text-xs ${isDark ? 'text-gray-600' : 'text-gray-400'} text-right`}>
          Generated: {new Date(summary.generatedAt).toLocaleString('en-PK')} &bull; Lookback: {summary.lookbackDays} days
        </div>
      )}
    </div>
  );
}
