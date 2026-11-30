import React, { useState } from 'react';

/**
 * SmartPrep AI - POS Sales Ingestion & Dynamic Column Normalizer (FR-02)
 * Real CSV upload -> client-side parse -> column auto-map -> POST to MongoDB Atlas
 */
export default function PosIngestionSection({ isDark, onIngestSuccess, onNavigateToTab }) {
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState('');
  const [rawHeaders, setRawHeaders] = useState([]);
  const [parsedRows, setParsedRows] = useState([]);
  const [columnMapping, setColumnMapping] = useState({ date: '', item: '', qty: '', price: '', revenue: '' });
  const [isProcessing, setIsProcessing] = useState(false);
  const [ingestResult, setIngestResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  // Sample CSV embedded for instant demo/evaluator loading
  const sampleCsvContent = `Date,Dish_Name,Quantity_Sold,Unit_Price,Total_Revenue
2026-09-01,Zinger Burger,35,450,15750
2026-09-01,Large Fajita Pizza,22,1400,30800
2026-09-01,Beef Burger,18,550,9900
2026-09-01,Medium Pepperoni Pizza,15,950,14250
2026-09-02,Zinger Burger,38,450,17100
2026-09-02,Large Fajita Pizza,25,1400,35000
2026-09-02,Beef Burger,20,550,11000
2026-09-02,Medium Pepperoni Pizza,18,950,17100
2026-09-03,Zinger Burger,42,450,18900
2026-09-03,Large Fajita Pizza,28,1400,39200
2026-09-03,Beef Burger,22,550,12100
2026-09-03,Medium Pepperoni Pizza,19,950,18050
2026-09-04,Zinger Burger,65,450,29250
2026-09-04,Large Fajita Pizza,48,1400,67200
2026-09-04,Beef Burger,35,550,19250
2026-09-04,Medium Pepperoni Pizza,32,950,30400
2026-09-05,Zinger Burger,78,450,35100
2026-09-05,Large Fajita Pizza,58,1400,81200
2026-09-05,Beef Burger,42,550,23100
2026-09-05,Medium Pepperoni Pizza,36,950,34200
2026-09-06,Zinger Burger,55,450,24750
2026-09-06,Large Fajita Pizza,40,1400,56000
2026-09-06,Beef Burger,28,550,15400
2026-09-06,Medium Pepperoni Pizza,24,950,22800
2026-09-07,Zinger Burger,70,450,31500
2026-09-07,Large Fajita Pizza,52,1400,72800
2026-09-07,Beef Burger,38,550,20900
2026-09-07,Medium Pepperoni Pizza,30,950,28500
2026-09-08,Zinger Burger,33,450,14850
2026-09-08,Large Fajita Pizza,20,1400,28000
2026-09-08,Beef Burger,16,550,8800
2026-09-08,Medium Pepperoni Pizza,13,950,12350
2026-09-09,Zinger Burger,36,450,16200
2026-09-09,Large Fajita Pizza,24,1400,33600
2026-09-09,Beef Burger,19,550,10450
2026-09-09,Medium Pepperoni Pizza,16,950,15200
2026-09-10,Zinger Burger,45,450,20250
2026-09-10,Large Fajita Pizza,32,1400,44800
2026-09-10,Beef Burger,24,550,13200
2026-09-10,Medium Pepperoni Pizza,20,950,19000
2026-09-11,Zinger Burger,68,450,30600
2026-09-11,Large Fajita Pizza,50,1400,70000
2026-09-11,Beef Burger,36,550,19800
2026-09-11,Medium Pepperoni Pizza,28,950,26600
2026-09-12,Zinger Burger,80,450,36000
2026-09-12,Large Fajita Pizza,60,1400,84000
2026-09-12,Beef Burger,45,550,24750
2026-09-12,Medium Pepperoni Pizza,38,950,36100
2026-09-13,Zinger Burger,58,450,26100
2026-09-13,Large Fajita Pizza,42,1400,58800
2026-09-13,Beef Burger,30,550,16500
2026-09-13,Medium Pepperoni Pizza,25,950,23750
2026-09-14,Zinger Burger,72,450,32400
2026-09-14,Large Fajita Pizza,55,1400,77000
2026-09-14,Beef Burger,40,550,22000
2026-09-14,Medium Pepperoni Pizza,32,950,30400
2026-09-15,Zinger Burger,30,450,13500
2026-09-15,Large Fajita Pizza,18,1400,25200
2026-09-15,Beef Burger,14,550,7700
2026-09-15,Medium Pepperoni Pizza,11,950,10450
2026-09-16,Zinger Burger,34,450,15300
2026-09-16,Large Fajita Pizza,22,1400,30800
2026-09-16,Beef Burger,17,550,9350
2026-09-16,Medium Pepperoni Pizza,14,950,13300
2026-09-17,Zinger Burger,48,450,21600
2026-09-17,Large Fajita Pizza,35,1400,49000
2026-09-17,Beef Burger,26,550,14300
2026-09-17,Medium Pepperoni Pizza,21,950,19950
2026-09-18,Zinger Burger,74,450,33300
2026-09-18,Large Fajita Pizza,56,1400,78400
2026-09-18,Beef Burger,40,550,22000
2026-09-18,Medium Pepperoni Pizza,33,950,31350
2026-09-19,Zinger Burger,82,450,36900
2026-09-19,Large Fajita Pizza,62,1400,86800
2026-09-19,Beef Burger,47,550,25850
2026-09-19,Medium Pepperoni Pizza,40,950,38000
2026-09-20,Zinger Burger,61,450,27450
2026-09-20,Large Fajita Pizza,45,1400,63000`;

  const autoDetectColumns = (headers) => {
    const mapping = { date: '', item: '', qty: '', price: '', revenue: '' };
    headers.forEach((h) => {
      const lc = h.toLowerCase();
      if (!mapping.date && (lc.includes('date') || lc.includes('time'))) mapping.date = h;
      else if (!mapping.item && (lc.includes('dish') || lc.includes('item') || lc.includes('product') || lc.includes('name'))) mapping.item = h;
      else if (!mapping.qty && (lc.includes('qty') || lc.includes('quantity') || lc.includes('sold') || lc.includes('units'))) mapping.qty = h;
      else if (!mapping.price && (lc.includes('unit_price') || lc.includes('price'))) mapping.price = h;
      else if (!mapping.revenue && (lc.includes('revenue') || lc.includes('total') || lc.includes('amount'))) mapping.revenue = h;
    });
    return mapping;
  };

  const parseCsvText = (text, name) => {
    setErrorMessage('');
    try {
      const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
      if (lines.length < 2) { setErrorMessage('CSV file is empty or missing data rows.'); return; }
      const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
      const rows = lines.slice(1).map((line) => {
        const vals = line.split(',').map((v) => v.trim().replace(/^"|"$/g, ''));
        const obj = {};
        headers.forEach((h, i) => { obj[h] = vals[i] || ''; });
        return obj;
      }).filter((r) => Object.values(r).some((v) => v.trim().length > 0));
      setRawHeaders(headers);
      setParsedRows(rows);
      setFileName(name || 'uploaded_sales.csv');
      setColumnMapping(autoDetectColumns(headers));
      setIngestResult(null);
    } catch (err) {
      setErrorMessage('Error parsing CSV file. Please check the format.');
    }
  };

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    const reader = new FileReader();
    reader.onload = (ev) => parseCsvText(ev.target.result, f.name);
    reader.readAsText(f);
  };

  const handleLoadSample = () => {
    parseCsvText(sampleCsvContent, 'pos_sales_sample.csv');
  };

  const handleIngest = async () => {
    if (!parsedRows.length) { setErrorMessage('No data to ingest. Please upload a CSV file first.'); return; }
    if (!columnMapping.date || !columnMapping.item || !columnMapping.qty) {
      setErrorMessage('Please map at least Date, Item/Dish, and Quantity columns before ingesting.'); return;
    }
    setIsProcessing(true);
    setErrorMessage('');
    setIngestResult(null);
    try {
      const records = parsedRows.map((row) => ({
        date: row[columnMapping.date] || '',
        dishName: row[columnMapping.item] || '',
        quantitySold: parseFloat(row[columnMapping.qty]) || 0,
        unitPrice: parseFloat(row[columnMapping.price]) || 0,
        totalRevenue: parseFloat(row[columnMapping.revenue]) || 0,
      })).filter((r) => r.dishName && r.quantitySold > 0);

      const token = localStorage.getItem('smartprep_token');
      const res = await fetch('/api/forecast/ingest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ records, fileName }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setErrorMessage(err.message || `Server error ${res.status}. Make sure backend is running.`);
        setIsProcessing(false);
        return;
      }

      const data = await res.json();
      setIngestResult(data);
      if (onIngestSuccess) onIngestSuccess(data);
    } catch (err) {
      setErrorMessage('Cannot connect to backend server. Please ensure it is running on port 5000.');
    } finally {
      setIsProcessing(false);
    }
  };

  const card = `rounded-xl border p-6 shadow-sm transition ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`;
  const textMuted = isDark ? 'text-slate-400' : 'text-slate-500';
  const selectCls = `w-full border rounded-lg p-2 text-xs font-medium focus:ring-2 focus:ring-emerald-500 outline-none ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`;

  return (
    <div className="space-y-6">

      {/* Header Card */}
      <div className={card}>
        <div className={`border-b pb-4 flex justify-between items-center ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h2 className="text-lg font-bold">POS Sales Data Ingestion &amp; Dynamic Column Normalizer</h2>
              <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold px-2 py-0.5 rounded-full">FR-02 Ingestion</span>
            </div>
            <p className={`text-xs ${textMuted}`}>
              Non-invasive plug-and-play integration. Upload exports from any restaurant POS; system normalizes heterogeneous columns into a standardized training schema.
            </p>
          </div>
          <button
            onClick={handleLoadSample}
            className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-white px-3 py-2 rounded-lg text-xs font-bold shadow transition whitespace-nowrap ml-4"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Load Sahiwal POS Sample CSV
          </button>
        </div>

        {/* Upload Zone */}
        <div className="mt-6">
          <label className={`flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition ${isDark ? 'border-slate-700 bg-slate-950/60 hover:bg-slate-900 hover:border-emerald-600' : 'border-slate-300 bg-slate-50 hover:bg-slate-100/60 hover:border-emerald-500'}`}>
            <input type="file" accept=".csv,.txt" onChange={handleFileChange} className="hidden" />
            {/* Upload Icon */}
            <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
              <svg className={`w-8 h-8 ${fileName ? 'text-emerald-500' : (isDark ? 'text-slate-500' : 'text-slate-400')}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            {fileName ? (
              <div>
                <p className="text-sm font-bold text-emerald-500 font-mono">{fileName}</p>
                <p className={`text-xs mt-1 ${textMuted}`}>
                  {rawHeaders.length} columns &bull; {parsedRows.length} records detected
                </p>
                <span className="inline-block mt-3 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-500 font-semibold text-xs border border-emerald-500/20">
                  Ready to map &amp; ingest
                </span>
              </div>
            ) : (
              <div>
                <p className="text-sm font-semibold">Click to Browse or Drag &amp; Drop your POS Sales CSV here</p>
                <p className={`text-xs mt-1 ${textMuted}`}>Supports standard CSV exports from any POS system (Date, Item, Quantity, Price)</p>
              </div>
            )}
          </label>
        </div>
      </div>

      {/* Column Mapping Card — only show when file loaded */}
      {rawHeaders.length > 0 && (
        <div className={card}>
          <h3 className={`text-sm font-bold uppercase tracking-wider mb-4 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
            Column Mapping Matrix
          </h3>
          <p className={`text-xs mb-4 ${textMuted}`}>
            System auto-detected {rawHeaders.length} columns. Verify the mapping below before ingesting.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { key: 'date', label: '1. Transaction Date', required: true },
              { key: 'item', label: '2. Dish / Item Name', required: true },
              { key: 'qty', label: '3. Quantity Sold', required: true },
              { key: 'price', label: '4. Unit Price', required: false },
              { key: 'revenue', label: '5. Total Revenue', required: false },
            ].map(({ key, label, required }) => (
              <div key={key} className="space-y-1">
                <label className={`text-xs font-semibold block ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  {label} {required && <span className="text-rose-400">*</span>}
                </label>
                <select
                  value={columnMapping[key]}
                  onChange={(e) => setColumnMapping({ ...columnMapping, [key]: e.target.value })}
                  className={selectCls}
                >
                  <option value="">— Select column —</option>
                  {rawHeaders.map((h) => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>
            ))}
          </div>

          {/* 5-Row Preview */}
          <div className="mt-6 overflow-x-auto rounded-xl border border-slate-700">
            <table className="w-full text-xs">
              <thead>
                <tr className={isDark ? 'bg-slate-800' : 'bg-slate-100'}>
                  {rawHeaders.map((h) => (
                    <th key={h} className={`text-left px-3 py-2 font-semibold text-[11px] uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {parsedRows.slice(0, 5).map((row, i) => (
                  <tr key={i} className={`border-t ${isDark ? 'border-slate-800 hover:bg-slate-800/50' : 'border-slate-100 hover:bg-slate-50'}`}>
                    {rawHeaders.map((h) => (
                      <td key={h} className={`px-3 py-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{row[h]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className={`px-3 py-2 text-[11px] ${textMuted} border-t ${isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-100 bg-slate-50'}`}>
              Showing 5 of {parsedRows.length} rows
            </div>
          </div>

          {/* Error */}
          {errorMessage && (
            <div className="mt-4 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-medium flex items-start gap-2">
              <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M12 3a9 9 0 110 18A9 9 0 0112 3z" />
              </svg>
              {errorMessage}
            </div>
          )}

          {/* Ingest Button */}
          <div className="mt-6 flex justify-end">
            <button
              onClick={handleIngest}
              disabled={isProcessing || parsedRows.length === 0}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-md shadow-emerald-600/30 transition"
            >
              {isProcessing ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Ingesting {parsedRows.length} Records...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Process &amp; Ingest {parsedRows.length} Sales Records
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Success Card */}
      {ingestResult && (
        <div className={`${card} border-emerald-500/30 bg-emerald-500/5`}>
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <h3 className="font-bold text-emerald-400 text-sm">Ingestion Successful!</h3>
              <p className={`text-xs mt-1 ${textMuted}`}>{ingestResult.message || `${ingestResult.count || parsedRows.length} records saved to MongoDB Atlas.`}</p>
              <p className={`text-xs mt-2 ${textMuted}`}>
                Go to <strong className="text-emerald-400">Overview &amp; Forecast</strong> tab and click <strong className="text-emerald-400">Re-Run Live Forecast</strong> to see real AI predictions.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Records Loaded', value: parsedRows.length || 0, unit: 'rows', icon: 'M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
          { label: 'Columns Detected', value: rawHeaders.length || 0, unit: 'cols', icon: 'M3 10h18M3 14h18M10 3v18M14 3v18' },
          { label: 'Unique Dishes', value: parsedRows.length ? [...new Set(parsedRows.map(r => r[columnMapping.item]).filter(Boolean))].length : 0, unit: 'items', icon: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253' },
          { label: 'Ingestion Status', value: ingestResult ? 'Done' : (parsedRows.length ? 'Ready' : 'Pending'), unit: '', icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' },
        ].map(({ label, value, unit, icon }) => (
          <div key={label} className={`${card} flex items-center gap-3`}>
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
              <svg className="w-4 h-4 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={icon} />
              </svg>
            </div>
            <div>
              <p className={`text-[11px] ${textMuted}`}>{label}</p>
              <p className="text-base font-black text-emerald-500">{value} <span className={`text-[11px] font-normal ${textMuted}`}>{unit}</span></p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
