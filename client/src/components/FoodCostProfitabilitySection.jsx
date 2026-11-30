import React, { useState, useEffect } from 'react';

/**
 * SmartPrep AI - Food Cost & Dish Profitability Analysis (FR-12)
 * Recipe BOM plate cost calculation, selling price comparison, gross margins, and low-margin menu alerts
 */
export default function FoodCostProfitabilitySection({ isDark }) {
  const [analytics, setAnalytics] = useState({
    overallFoodCostRatio: 31,
    overallGrossMargin: 69,
    targetFoodCostRatio: '28% - 32%',
    lowMarginDishesCount: 0,
    dishes: []
  });
  const [expandedDish, setExpandedDish] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchAnalytics = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/analytics/profitability');
      const data = await res.json();
      if (data.success) {
        setAnalytics(data);
      }
    } catch (err) {
      console.error('Failed to fetch profitability analytics:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const handleExportCSV = () => {
    const headers = ['Dish Name', 'Selling Price (PKR)', 'Recipe Food Cost (PKR)', 'Gross Profit (PKR)', 'Food Cost %', 'Gross Margin %', 'Profitability Tier'];
    const rows = (analytics.dishes || []).map(d => [
      `"${d.dishName}"`,
      d.sellingPrice,
      d.foodCost,
      d.grossProfit,
      `${d.foodCostPercent}%`,
      `${d.grossMarginPercent}%`,
      `"${d.marginTier}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `SmartPrep_Dish_Profitability_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const card = `rounded-2xl border p-6 shadow-sm transition ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`;
  const textMuted = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className={card}>
        <div className={`border-b pb-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h2 className="text-xl font-bold">Food Cost &amp; Menu Profitability Analysis</h2>
              <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold px-2 py-0.5 rounded-full">FR-12 Margins</span>
            </div>
            <p className={`text-xs ${textMuted}`}>
              Aggregates raw BOM ingredient costs with preparation yield loss factors against POS transaction selling prices to analyze gross margins.
            </p>
          </div>
          <button
            onClick={handleExportCSV}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition self-start md:self-auto ${isDark ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'}`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Export Margins CSV
          </button>
        </div>

        {/* Executive Benchmark KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-5">
          <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <span className={`text-[10px] font-bold uppercase tracking-wider ${textMuted}`}>Overall Food Cost %</span>
            <p className="text-2xl font-black text-blue-400 mt-1">
              {analytics.overallFoodCostRatio}%
            </p>
            <p className={`text-[10px] mt-1 ${textMuted}`}>Industry benchmark: 28% – 32%</p>
          </div>

          <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <span className={`text-[10px] font-bold uppercase tracking-wider ${textMuted}`}>Average Gross Margin</span>
            <p className="text-2xl font-black text-emerald-400 mt-1">
              {analytics.overallGrossMargin}%
            </p>
            <p className={`text-[10px] mt-1 ${textMuted}`}>Retained before labor &amp; utilities</p>
          </div>

          <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <span className={`text-[10px] font-bold uppercase tracking-wider ${textMuted}`}>Low-Margin Dish Alerts</span>
            <p className={`text-2xl font-black mt-1 ${analytics.lowMarginDishesCount > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
              {analytics.lowMarginDishesCount} Items
            </p>
            <p className={`text-[10px] mt-1 ${textMuted}`}>Margin below 45% threshold</p>
          </div>

          <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <span className={`text-[10px] font-bold uppercase tracking-wider ${textMuted}`}>Culinary Yield Integration</span>
            <p className="text-sm font-bold text-emerald-400 mt-2">
              ✓ Active (Gross = Net ÷ Yield)
            </p>
            <p className={`text-[10px] mt-0.5 ${textMuted}`}>Shrinkage included in plate cost</p>
          </div>
        </div>
      </div>

      {/* Menu Dish Financial Table */}
      <div className={card}>
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="text-base font-bold">Dish-by-Dish Profitability Breakdown</h3>
            <p className={`text-xs ${textMuted}`}>Click on any dish to expand individual ingredient cost contributions</p>
          </div>
          <span className="text-xs text-slate-400 font-mono">Sorted by Gross Margin %</span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className={isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-700'}>
                <th className="px-4 py-3 font-bold text-[11px] uppercase tracking-wider">Dish Name</th>
                <th className="px-4 py-3 font-bold text-[11px] uppercase tracking-wider">Selling Price</th>
                <th className="px-4 py-3 font-bold text-[11px] uppercase tracking-wider">Plate Food Cost</th>
                <th className="px-4 py-3 font-bold text-[11px] uppercase tracking-wider">Gross Profit</th>
                <th className="px-4 py-3 font-bold text-[11px] uppercase tracking-wider">Food Cost %</th>
                <th className="px-4 py-3 font-bold text-[11px] uppercase tracking-wider">Gross Margin %</th>
                <th className="px-4 py-3 font-bold text-[11px] uppercase tracking-wider">Margin Status</th>
                <th className="px-4 py-3 font-bold text-[11px] uppercase tracking-wider">Action</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-200'}`}>
              {(analytics.dishes || []).map((dish, idx) => {
                const isExpanded = expandedDish === dish.dishName;
                let badgeClass = 'bg-blue-500/10 text-blue-400 border border-blue-500/20';
                if (dish.marginTier.includes('Star')) badgeClass = 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
                else if (dish.marginTier.includes('Alert')) badgeClass = 'bg-rose-500/10 text-rose-400 border border-rose-500/20';

                return (
                  <React.Fragment key={idx}>
                    <tr
                      onClick={() => setExpandedDish(isExpanded ? null : dish.dishName)}
                      className={`cursor-pointer transition ${isDark ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50'} ${isExpanded ? (isDark ? 'bg-slate-800/30' : 'bg-slate-100/50') : ''}`}
                    >
                      <td className="px-4 py-3.5 font-bold flex items-center gap-2">
                        <span className="text-slate-400 text-[10px]">{isExpanded ? '▼' : '►'}</span>
                        <span>{dish.dishName}</span>
                      </td>
                      <td className="px-4 py-3.5 font-mono font-bold">PKR {dish.sellingPrice}</td>
                      <td className="px-4 py-3.5 font-mono text-slate-400">PKR {dish.foodCost}</td>
                      <td className="px-4 py-3.5 font-mono font-bold text-emerald-400">PKR {dish.grossProfit}</td>
                      <td className="px-4 py-3.5 font-mono text-slate-400">{dish.foodCostPercent}%</td>
                      <td className="px-4 py-3.5 font-mono font-black text-sm text-emerald-400">
                        {dish.grossMarginPercent}%
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${badgeClass}`}>
                          {dish.marginTier}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-slate-400 text-[11px] underline">
                        {isExpanded ? 'Hide BOM' : 'View BOM'}
                      </td>
                    </tr>

                    {/* Expandable Ingredient BOM Cost Breakdown */}
                    {isExpanded && (
                      <tr className={isDark ? 'bg-slate-950/80' : 'bg-slate-50'}>
                        <td colSpan={8} className="px-6 py-4">
                          <div className="space-y-2">
                            <div className="flex justify-between items-center text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                              <span>Ingredient BOM Explosion (Yield: {Math.round(dish.yieldFactor * 100)}%)</span>
                              <span>Total Recipe Plate Cost: PKR {dish.foodCost}</span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                              {dish.ingredients && dish.ingredients.map((ing, i) => (
                                <div key={i} className={`p-2.5 rounded-lg border text-xs flex justify-between items-center ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                                  <div>
                                    <p className="font-semibold">{ing.ingredient}</p>
                                    <p className={`text-[10px] ${textMuted}`}>{ing.netQty} {ing.unit} @ PKR {ing.unitCost}/{ing.unit}</p>
                                  </div>
                                  <span className="font-mono font-bold text-emerald-400 text-xs">
                                    PKR {ing.ingredientCost}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
