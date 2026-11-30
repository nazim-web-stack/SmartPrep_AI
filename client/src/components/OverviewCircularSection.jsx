import React from 'react';

/**
 * SmartPrep AI - Enterprise Circular Analytics & Forecasting Overview
 * Features crisp SVG radial gauges, circular donut demand breakdown, and real-time inference stats.
 * Conforms to SRS/SDD Module FR-05 & FR-06.
 */
export default function OverviewCircularSection({
  isDark,
  curLang,
  dishForecast,
  isGeneratingForecast,
  onReRunForecast
}) {
  const [weather, setWeather] = React.useState('SUNNY');
  const [event, setEvent] = React.useState('NONE');
  const [leadTimeDays, setLeadTimeDays] = React.useState('1');

  // Total predicted units
  const totalOrders = dishForecast.reduce((sum, item) => sum + (item.predictedUnits || 0), 0);

  // Colors for dishes in circular donut
  const sliceColors = [
    { stroke: '#10b981', fill: 'text-emerald-500', bg: 'bg-emerald-500', label: 'Emerald' }, // Zinger
    { stroke: '#3b82f6', fill: 'text-blue-500', bg: 'bg-blue-500', label: 'Blue' },          // Fajita Pizza
    { stroke: '#8b5cf6', fill: 'text-purple-500', bg: 'bg-purple-500', label: 'Purple' },    // Beef Burger
    { stroke: '#f59e0b', fill: 'text-amber-500', bg: 'bg-amber-500', label: 'Amber' }        // Pepperoni Pizza
  ];

  // Calculate SVG donut segments
  const radius = 68;
  const circumference = 2 * Math.PI * radius; // ~427.25
  let accumulatedPercent = 0;

  const donutSlices = dishForecast.map((dish, idx) => {
    const percent = totalOrders > 0 ? (dish.predictedUnits / totalOrders) : 0.25;
    const strokeDasharray = `${percent * circumference} ${circumference}`;
    const strokeDashoffset = -accumulatedPercent * circumference;
    accumulatedPercent += percent;

    return {
      dishName: dish.dishName,
      units: dish.predictedUnits,
      percent: Math.round(percent * 100),
      color: sliceColors[idx % sliceColors.length],
      strokeDasharray,
      strokeDashoffset
    };
  });

  
  // Empty State: No Sales Ingested Yet
  if (!dishForecast || dishForecast.length === 0) {
    return (
      <div className={`p-12 rounded-2xl border text-center space-y-4 ${
        isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
      }`}>
        <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center text-3xl mx-auto font-bold border border-emerald-500/20">
          📥
        </div>
        <h3 className="text-xl font-bold">No POS Sales Records Ingested Yet</h3>
        <p className={`text-xs max-w-md mx-auto leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          SmartPrep AI needs at least 7-30 days of your restaurant's billing history to train the Random Forest demand model and generate accurate kitchen prep sheets.
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={() => onReRunForecast && onReRunForecast('goToIngestion')}
            className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-600/30 transition flex items-center space-x-2 mx-auto"
          >
            <span>📄</span>
            <span>Upload POS Sales CSV File (FR-02) →</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
            {/* ============================================================== */}
      {/* CONTEXT-AWARE AI FORECASTING CONTROLS (FR-10)                  */}
      {/* ============================================================== */}
      <div className={`rounded-2xl border p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 transition ${
        isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
      }`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center text-lg font-bold flex-shrink-0">
            🌧️
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-bold text-sm">Context-Aware AI Forecasting Simulator</h4>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                FR-10 Context AI
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Simulate external demand variables (rain, heat, cricket match, holidays) to evaluate dynamic prep shifts
            </p>
          </div>
        </div>

        {/* Interactive Parameter Dropdowns */}
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={weather}
            onChange={(e) => setWeather(e.target.value)}
            className={`p-2 rounded-xl text-xs font-semibold border outline-none ${
              isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
            }`}
          >
            <option value="SUNNY">☀️ Sunny / Normal</option>
            <option value="RAINY">🌧️ Rainy Weather (+20% Demand)</option>
            <option value="COLD">❄️ Winter Night (+15% Demand)</option>
            <option value="HEATWAVE">☀️ Extreme Heatwave (-12% Demand)</option>
          </select>

          <select
            value={event}
            onChange={(e) => setEvent(e.target.value)}
            className={`p-2 rounded-xl text-xs font-semibold border outline-none ${
              isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
            }`}
          >
            <option value="NONE">🚫 Normal Shift</option>
            <option value="WEEKEND_RUSH">🎉 Weekend Rush (+25%)</option>
            <option value="PSL_MATCH">🏏 PSL Match Screening (+30%)</option>
            <option value="EID_HOLIDAY">🌙 Eid Holiday Feast (+40%)</option>
          </select>

          <select
            value={leadTimeDays}
            onChange={(e) => setLeadTimeDays(e.target.value)}
            className={`p-2 rounded-xl text-xs font-semibold border outline-none ${
              isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
            }`}
          >
            <option value="1">📦 24h Supplier Lead Time</option>
            <option value="2">📦 48h Supplier Lead Time</option>
            <option value="3">📦 72h Supplier Lead Time</option>
          </select>

          <button
            onClick={() => onReRunForecast && onReRunForecast({ weather, event, leadTimeDays })}
            disabled={isGeneratingForecast}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/30 transition disabled:opacity-50 whitespace-nowrap"
          >
            {isGeneratingForecast ? 'Simulating...' : '⚡ Apply & Re-Run'}
          </button>
        </div>
      </div>

{/* ============================================================== */}
      {/* 1. TOP EXECUTIVE KPI CARDS WITH CIRCULAR RADIAL GAUGES         */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Tomorrow's Orders + Circular Load Meter */}
        <div className={`p-5 rounded-2xl border shadow-sm transition flex items-center justify-between ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <div>
            <span className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Tomorrow's Orders
            </span>
            <div className="mt-2 flex items-baseline space-x-2">
              <span className="text-3xl font-extrabold tracking-tight">{totalOrders}</span>
              <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                +26% Surge
              </span>
            </div>
            <p className={`text-[11px] mt-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Weekend customer demand
            </p>
          </div>

          {/* Circular Radial Gauge: 83% Kitchen Load */}
          <div className="relative w-16 h-16 flex items-center justify-center">
            <svg className="w-16 h-16 transform -rotate-90" viewBox="0 0 36 36">
              <path
                className={isDark ? 'text-slate-800' : 'text-slate-100'}
                strokeWidth="3.5"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="text-emerald-500 transition-all duration-1000 ease-out"
                strokeDasharray="83, 100"
                strokeWidth="3.5"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <div className="absolute text-center">
              <span className="text-xs font-extrabold text-emerald-500">83%</span>
              <span className="block text-[8px] text-slate-400 font-bold uppercase">Load</span>
            </div>
          </div>
        </div>

        {/* Card 2: AI Accuracy + Circular Accuracy Gauge */}
        <div className={`p-5 rounded-2xl border shadow-sm transition flex items-center justify-between ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <div>
            <span className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Forecast Accuracy
            </span>
            <div className="mt-2 flex items-baseline space-x-2">
              <span className="text-3xl font-extrabold text-blue-500 tracking-tight">91.4%</span>
              <span className="text-xs font-bold text-blue-500 bg-blue-500/10 px-2 py-0.5 rounded-full">
                High
              </span>
            </div>
            <p className={`text-[11px] mt-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Random Forest Regressor
            </p>
          </div>

          {/* Circular Radial Gauge: 91% Accuracy */}
          <div className="relative w-16 h-16 flex items-center justify-center">
            <svg className="w-16 h-16 transform -rotate-90" viewBox="0 0 36 36">
              <path
                className={isDark ? 'text-slate-800' : 'text-slate-100'}
                strokeWidth="3.5"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="text-blue-500 transition-all duration-1000 ease-out"
                strokeDasharray="91.4, 100"
                strokeWidth="3.5"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <div className="absolute text-center">
              <span className="text-xs font-extrabold text-blue-500">91%</span>
              <span className="block text-[8px] text-slate-400 font-bold uppercase">Prec.</span>
            </div>
          </div>
        </div>

        {/* Card 3: Spoilage Risk Shield + Circular Protection Gauge */}
        <div className={`p-5 rounded-2xl border shadow-sm transition flex items-center justify-between ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <div>
            <span className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Perishable Spoilage Risk
            </span>
            <div className="mt-2 flex items-baseline space-x-2">
              <span className="text-3xl font-extrabold text-amber-500 tracking-tight">4.5 kg</span>
              <span className="text-xs font-bold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full">
                &lt; 24h
              </span>
            </div>
            <p className={`text-[11px] mt-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              FEFO Priority Routing
            </p>
          </div>

          {/* Circular Radial Gauge: 88% Stock Safe */}
          <div className="relative w-16 h-16 flex items-center justify-center">
            <svg className="w-16 h-16 transform -rotate-90" viewBox="0 0 36 36">
              <path
                className={isDark ? 'text-slate-800' : 'text-slate-100'}
                strokeWidth="3.5"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="text-amber-500 transition-all duration-1000 ease-out"
                strokeDasharray="88, 100"
                strokeWidth="3.5"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <div className="absolute text-center">
              <span className="text-xs font-extrabold text-amber-500">88%</span>
              <span className="block text-[8px] text-slate-400 font-bold uppercase">Saved</span>
            </div>
          </div>
        </div>

        {/* Card 4: POS Ingestion Sync + Circular Sync Meter */}
        <div className={`p-5 rounded-2xl border shadow-sm transition flex items-center justify-between ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <div>
            <span className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              POS Ingestion Sync
            </span>
            <div className="mt-2 flex items-baseline space-x-2">
              <span className="text-2xl font-extrabold tracking-tight">80 Sync</span>
              <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse"></span>
            </div>
            <p className={`text-[11px] mt-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              30-Day POS training data
            </p>
          </div>

          {/* Circular Radial Gauge: 100% Synced */}
          <div className="relative w-16 h-16 flex items-center justify-center">
            <svg className="w-16 h-16 transform -rotate-90" viewBox="0 0 36 36">
              <path
                className={isDark ? 'text-slate-800' : 'text-slate-100'}
                strokeWidth="3.5"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="text-emerald-500 transition-all duration-1000 ease-out"
                strokeDasharray="100, 100"
                strokeWidth="3.5"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <div className="absolute text-center">
              <span className="text-xs font-extrabold text-emerald-500">100%</span>
              <span className="block text-[8px] text-slate-400 font-bold uppercase">Sync</span>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 2. CIRCULAR ANALYTICS HUB: DONUT BREAKDOWN & YIELD RADAR      */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Interactive Circular Donut Chart (7 Cols) */}
        <div className={`lg:col-span-7 rounded-2xl border p-6 shadow-sm transition ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-base font-bold flex items-center space-x-2">
                <span>🍩</span>
                <span>Demand Share Breakdown (Circular Donut)</span>
              </h3>
              <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Visual distribution of tomorrow's {totalOrders} predicted customer orders
              </p>
            </div>
            <button
              onClick={onReRunForecast}
              disabled={isGeneratingForecast}
              className="mt-3 sm:mt-0 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-sm transition flex items-center space-x-1.5 disabled:opacity-50"
            >
              <span>{isGeneratingForecast ? 'Recalculating...' : '⚡ Re-Run Forecast'}</span>
            </button>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row items-center justify-around gap-6">
            {/* The SVG Donut Ring */}
            <div className="relative w-52 h-52 flex items-center justify-center flex-shrink-0">
              <svg className="w-52 h-52 transform -rotate-90 drop-shadow-sm" viewBox="0 0 180 180">
                {/* Background Track */}
                <circle
                  cx="90"
                  cy="90"
                  r={radius}
                  fill="none"
                  stroke={isDark ? '#1e293b' : '#f1f5f9'}
                  strokeWidth="20"
                />

                {/* Slices */}
                {donutSlices.map((slice, idx) => (
                  <circle
                    key={idx}
                    cx="90"
                    cy="90"
                    r={radius}
                    fill="none"
                    stroke={slice.color.stroke}
                    strokeWidth="20"
                    strokeDasharray={slice.strokeDasharray}
                    strokeDashoffset={slice.strokeDashoffset}
                    className="transition-all duration-700 ease-out hover:opacity-80"
                  />
                ))}
              </svg>

              {/* Glowing Center Hub */}
              <div className="absolute text-center pointer-events-none">
                <span className="text-3xl font-black tracking-tight">{totalOrders}</span>
                <span className={`block text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Orders
                </span>
                <span className="text-[10px] text-emerald-500 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded-full mt-0.5 inline-block">
                  Tomorrow
                </span>
              </div>
            </div>

            {/* Circular Legend & Details */}
            <div className="w-full space-y-3">
              {donutSlices.map((slice, idx) => (
                <div
                  key={idx}
                  className={`p-2.5 rounded-xl border transition flex items-center justify-between ${
                    isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50/70 border-slate-200'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <span className={`w-3.5 h-3.5 rounded-md ${slice.color.bg} shadow-sm`}></span>
                    <div>
                      <h4 className="text-xs font-bold">{slice.dishName}</h4>
                      <span className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {slice.dishName.includes('Pizza') ? '🍕 Woodfire Pizza' : '🍔 Gourmet Burger'}
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs font-extrabold">{slice.units} units</div>
                    <div className={`text-[10px] font-bold ${slice.color.fill}`}>
                      {slice.percent}% share
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Triple Radial Performance Gauges (5 Cols) */}
        <div className={`lg:col-span-5 rounded-2xl border p-6 shadow-sm transition flex flex-col justify-between ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="text-base font-bold flex items-center space-x-2">
              <span>🎯</span>
              <span>Kitchen Optimization Gauges</span>
            </h3>
            <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Real-time operational efficiency metrics
            </p>
          </div>

          {/* 3 Circular Visual Rings */}
          <div className="py-4 grid grid-cols-3 gap-2 text-center">
            {/* Radial Ring 1: Yield Efficiency */}
            <div className="flex flex-col items-center">
              <div className="relative w-20 h-20 flex items-center justify-center">
                <svg className="w-20 h-20 transform -rotate-90" viewBox="0 0 36 36">
                  <path
                    className={isDark ? 'text-slate-800' : 'text-slate-100'}
                    strokeWidth="3.5"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-emerald-500 transition-all duration-1000 ease-out"
                    strokeDasharray="85, 100"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <div className="absolute text-center">
                  <span className="text-sm font-black text-emerald-500">85%</span>
                </div>
              </div>
              <span className="text-[11px] font-bold mt-2">Cooking Yield</span>
              <span className={`text-[9px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>15% Shrinkage</span>
            </div>

            {/* Radial Ring 2: FEFO Spoilage Defense */}
            <div className="flex flex-col items-center">
              <div className="relative w-20 h-20 flex items-center justify-center">
                <svg className="w-20 h-20 transform -rotate-90" viewBox="0 0 36 36">
                  <path
                    className={isDark ? 'text-slate-800' : 'text-slate-100'}
                    strokeWidth="3.5"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-amber-500 transition-all duration-1000 ease-out"
                    strokeDasharray="92, 100"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <div className="absolute text-center">
                  <span className="text-sm font-black text-amber-500">92%</span>
                </div>
              </div>
              <span className="text-[11px] font-bold mt-2">FEFO Rotation</span>
              <span className={`text-[9px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Zero Trash Dump</span>
            </div>

            {/* Radial Ring 3: Model Confidence */}
            <div className="flex flex-col items-center">
              <div className="relative w-20 h-20 flex items-center justify-center">
                <svg className="w-20 h-20 transform -rotate-90" viewBox="0 0 36 36">
                  <path
                    className={isDark ? 'text-slate-800' : 'text-slate-100'}
                    strokeWidth="3.5"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-blue-500 transition-all duration-1000 ease-out"
                    strokeDasharray="91, 100"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <div className="absolute text-center">
                  <span className="text-sm font-black text-blue-500">91%</span>
                </div>
              </div>
              <span className="text-[11px] font-bold mt-2">AI Confidence</span>
              <span className={`text-[9px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>R² Score 0.88</span>
            </div>
          </div>

          {/* Sahiwal Pilot Insight Box */}
          <div className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
            isDark ? 'bg-slate-950/70 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
          }`}>
            <span className="font-bold text-emerald-500">💡 Sahiwal Pilot Impact: </span>
            Morning prep calculations with culinary cooking shrinkage have eliminated over-portioning waste from Rs. 48,000/month to zero.
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 3. ITEM-LEVEL PREDICTION CARDS WITH CIRCULAR MINI GAUGES      */}
      {/* ============================================================== */}
      <div className={`rounded-2xl border p-6 shadow-sm transition ${
        isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
      }`}>
        <div className="flex justify-between items-center pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-base font-bold">7-Day AI Demand Predictions (Item Level)</h3>
            <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Supervised Random Forest Regressor trained on 80 historical POS transactions & weekend surge multipliers
            </p>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-500 font-bold border border-emerald-500/20">
            FR-05 Live Engine
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {dishForecast.map((item, idx) => {
            const color = sliceColors[idx % sliceColors.length];
            const percentOfTotal = totalOrders > 0 ? Math.round((item.predictedUnits / totalOrders) * 100) : 25;

            return (
              <div
                key={idx}
                className={`p-4 rounded-xl border transition shadow-sm hover:border-emerald-500 ${
                  isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-bold text-sm tracking-tight">{item.dishName}</h4>
                    <span className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      {item.dishName.includes('Pizza') ? '🍕 Pizza Category' : '🍔 Burger Category'}
                    </span>
                  </div>

                  {/* Circular Mini Gauge */}
                  <div className="relative w-11 h-11 flex items-center justify-center">
                    <svg className="w-11 h-11 transform -rotate-90" viewBox="0 0 36 36">
                      <path
                        className={isDark ? 'text-slate-800' : 'text-slate-200'}
                        strokeWidth="4"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                      <path
                        className="transition-all duration-700 ease-out"
                        stroke={color.stroke}
                        strokeDasharray={`${percentOfTotal}, 100`}
                        strokeWidth="4"
                        strokeLinecap="round"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                    </svg>
                    <span className="absolute text-[9px] font-extrabold">{percentOfTotal}%</span>
                  </div>
                </div>

                <div className="mt-3 flex items-baseline space-x-2">
                  <span className={`text-3xl font-extrabold ${color.fill}`}>
                    {item.predictedUnits}
                  </span>
                  <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Predicted Orders
                  </span>
                </div>

                <div className={`mt-2.5 pt-2.5 border-t text-xs flex justify-between items-center ${
                  isDark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-600'
                }`}>
                  <span>Baseline: {item.baselineAvg}</span>
                  <span className="text-emerald-500 font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded text-[11px]">
                    +{item.predictedUnits - item.baselineAvg} Spike
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
