import React, { useState, useEffect } from 'react';

/**
 * SmartPrep AI - Recipe Bill of Materials (BOM) & Culinary Yield Factors (FR-03)
 * Real interactive CRUD backed by MongoDB Atlas
 */
export default function RecipeBomSection({ isDark, onRecipeChange }) {
  const [recipes, setRecipes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState({ type: '', text: '' });

  // Form State for New Recipe
  const [dishName, setDishName] = useState('');
  const [yieldPercent, setYieldPercent] = useState(85);
  const [ingredients, setIngredients] = useState([
    { name: '', netQty: '', unit: 'kg' }
  ]);

  // Load recipes from MongoDB Atlas on mount
  const fetchRecipes = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/inventory/recipes');
      const data = await res.json();
      if (data.success && data.data) {
        setRecipes(data.data);
      }
    } catch (err) {
      console.error('Failed to load recipes:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRecipes();
  }, []);

  const handleAddIngredientRow = () => {
    setIngredients([...ingredients, { name: '', netQty: '', unit: 'kg' }]);
  };

  const handleRemoveIngredientRow = (index) => {
    if (ingredients.length <= 1) return;
    setIngredients(ingredients.filter((_, i) => i !== index));
  };

  const handleIngredientChange = (index, field, value) => {
    const updated = [...ingredients];
    updated[index][field] = value;
    setIngredients(updated);
  };

  const handleCreateRecipe = async (e) => {
    e.preventDefault();
    if (!dishName.trim()) {
      setFeedbackMsg({ type: 'error', text: 'Please enter a dish name.' });
      return;
    }

    const validIngs = ingredients
      .filter(ing => ing.name.trim() && parseFloat(ing.netQty) > 0)
      .map(ing => ({
        name: ing.name.trim(),
        netQty: parseFloat(ing.netQty),
        unit: ing.unit || 'kg'
      }));

    if (validIngs.length === 0) {
      setFeedbackMsg({ type: 'error', text: 'Please provide at least one ingredient with a quantity.' });
      return;
    }

    setIsSubmitting(true);
    setFeedbackMsg({ type: '', text: '' });

    try {
      const yieldFactor = Math.min(1.0, Math.max(0.1, yieldPercent / 100));
      const res = await fetch('/api/inventory/recipes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dishName: dishName.trim(),
          yieldFactor,
          ingredients: validIngs
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setFeedbackMsg({ type: 'success', text: `Recipe "${dishName}" saved successfully to MongoDB Atlas!` });
        setDishName('');
        setYieldPercent(85);
        setIngredients([{ name: '', netQty: '', unit: 'kg' }]);
        setIsModalOpen(false);
        fetchRecipes();
        if (onRecipeChange) onRecipeChange();
      } else {
        setFeedbackMsg({ type: 'error', text: data.message || 'Error saving recipe.' });
      }
    } catch (err) {
      setFeedbackMsg({ type: 'error', text: 'Could not connect to backend server.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteRecipe = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete the recipe for "${name}"?`)) return;
    try {
      const res = await fetch(`/api/inventory/recipes/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setRecipes(recipes.filter(r => (r._id || r.id) !== id));
        if (onRecipeChange) onRecipeChange();
      }
    } catch (err) {
      alert('Error deleting recipe: ' + err.message);
    }
  };

  const card = `rounded-2xl border p-6 shadow-sm transition ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`;
  const textMuted = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="space-y-6">

      {/* Header & Concept Explanation Banner */}
      <div className={card}>
        <div className={`border-b pb-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h2 className="text-xl font-bold">Recipe Bill of Materials (BOM) &amp; Culinary Yield Factors</h2>
              <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold px-2 py-0.5 rounded-full">FR-03 BOM Engine</span>
            </div>
            <p className={`text-xs ${textMuted}`}>
              Decomposes finished dishes into raw ingredients while accounting for trimming shrinkage and moisture loss during cooking.
            </p>
          </div>
          <button
            onClick={() => { setIsModalOpen(true); setFeedbackMsg({ type: '', text: '' }); }}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-md shadow-emerald-600/30 transition whitespace-nowrap self-start md:self-auto"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            + Add New Recipe BOM
          </button>
        </div>

        {/* How It Works Formula Banner */}
        <div className={`mt-5 p-4 rounded-xl border flex flex-col md:flex-row items-start md:items-center justify-between gap-3 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-lg flex-shrink-0">
              ⚡
            </div>
            <div>
              <p className="text-xs font-bold text-emerald-400">Culinary Yield Formula (SRS / SDD Specification):</p>
              <p className={`text-xs font-mono mt-0.5 ${textMuted}`}>
                Gross Requirement = Net Portion ÷ Yield Factor
              </p>
            </div>
          </div>
          <div className={`text-xs ${textMuted} bg-slate-900/40 px-3 py-1.5 rounded-lg border ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
            Example: 0.15 kg Chicken @ 88% Yield = <strong className="text-emerald-400">0.17 kg Gross Prep</strong>
          </div>
        </div>
      </div>

      {/* Success Notification */}
      {feedbackMsg.text && (
        <div className={`p-4 rounded-xl text-xs font-medium border flex items-center justify-between ${
          feedbackMsg.type === 'success'
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
            : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
        }`}>
          <span>{feedbackMsg.text}</span>
          <button onClick={() => setFeedbackMsg({ type: '', text: '' })} className="hover:underline text-[11px]">Dismiss</button>
        </div>
      )}

      {/* Recipes Cards Grid */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className={`text-xs ${textMuted}`}>Loading live recipes from MongoDB Atlas...</p>
        </div>
      ) : recipes.length === 0 ? (
        <div className={`${card} text-center py-12`}>
          <p className="text-sm font-semibold">No Recipes Defined Yet</p>
          <p className={`text-xs mt-1 mb-4 ${textMuted}`}>Add your first menu dish to start automatic ingredient explosion.</p>
          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl text-xs font-bold"
          >
            + Add First Recipe
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {recipes.map((rcp) => {
            const yieldVal = rcp.yieldFactor || 0.85;
            const yieldPct = Math.round(yieldVal * 100);
            const lossPct = Math.round((1 - yieldVal) * 100);
            const id = rcp._id || rcp.id;

            return (
              <div
                key={id}
                className={`rounded-2xl p-5 border shadow-sm flex flex-col justify-between transition ${
                  isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                }`}
              >
                <div>
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h3 className="font-bold text-base">{rcp.dishName}</h3>
                      <p className={`text-[11px] mt-0.5 ${textMuted}`}>
                        Cooking/Trimming Loss: <span className="text-amber-400 font-semibold">{lossPct}%</span>
                      </p>
                    </div>
                    <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[11px] font-bold px-2.5 py-1 rounded-lg whitespace-nowrap">
                      Yield: {yieldPct}%
                    </span>
                  </div>

                  {/* Required Ingredients */}
                  <div className="mt-4 space-y-2">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                      Required Ingredients (Per Single Dish):
                    </span>
                    <div className={`rounded-xl border divide-y ${isDark ? 'bg-slate-950/60 border-slate-800 divide-slate-800/60' : 'bg-slate-50 border-slate-200 divide-slate-200'}`}>
                      {rcp.ingredients && rcp.ingredients.map((ing, i) => (
                        <div key={i} className="flex justify-between items-center text-xs px-3 py-2">
                          <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>{ing.name}</span>
                          <span className="font-mono font-semibold text-emerald-400">
                            {ing.netQty} {ing.unit}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Footer Controls */}
                <div className={`mt-5 pt-3 border-t text-[11px] flex justify-between items-center ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                  <span className={`font-mono text-[10px] ${textMuted}`}>
                    Gross = Net ÷ {yieldVal}
                  </span>
                  <button
                    onClick={() => handleDeleteRecipe(id, rcp.dishName)}
                    className="text-rose-400 hover:text-rose-300 font-semibold hover:underline"
                  >
                    Delete Recipe
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Interactive Modal: Add New Recipe */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className={`w-full max-w-lg rounded-2xl border p-6 shadow-2xl relative transition ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
            <div className="flex justify-between items-center pb-4 border-b border-slate-800">
              <h3 className="text-base font-bold">Configure Dish Bill of Materials (BOM)</h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateRecipe} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1 opacity-80">
                  Dish / Menu Item Name <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Chicken Karahi, Zinger Burger"
                  value={dishName}
                  onChange={(e) => setDishName(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs font-semibold outline-none focus:ring-2 focus:ring-emerald-500 ${isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label className="font-semibold opacity-80">Culinary Yield Factor (% Usable After Cook)</label>
                  <span className="font-bold text-emerald-400">{yieldPercent}%</span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="100"
                  value={yieldPercent}
                  onChange={(e) => setYieldPercent(Number(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
                <p className={`text-[11px] mt-1 ${textMuted}`}>
                  {100 - yieldPercent}% will be pre-calculated as moisture/trimming loss buffer during prep.
                </p>
              </div>

              {/* Dynamic Ingredients List */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-semibold opacity-80">Raw Ingredients Required (Per Portion)</label>
                  <button
                    type="button"
                    onClick={handleAddIngredientRow}
                    className="text-[11px] text-emerald-400 hover:underline font-bold"
                  >
                    + Add Ingredient
                  </button>
                </div>

                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {ingredients.map((ing, i) => (
                    <div key={i} className="flex gap-2 items-center">
                      <input
                        type="text"
                        required
                        placeholder="Ingredient name (e.g. Chicken Breast)"
                        value={ing.name}
                        onChange={(e) => handleIngredientChange(i, 'name', e.target.value)}
                        className={`flex-1 p-2 rounded-lg border text-xs outline-none ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-300'}`}
                      />
                      <input
                        type="number"
                        step="0.01"
                        required
                        placeholder="Net Qty"
                        value={ing.netQty}
                        onChange={(e) => handleIngredientChange(i, 'netQty', e.target.value)}
                        className={`w-20 p-2 rounded-lg border text-xs font-mono outline-none ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-300'}`}
                      />
                      <select
                        value={ing.unit}
                        onChange={(e) => handleIngredientChange(i, 'unit', e.target.value)}
                        className={`w-16 p-2 rounded-lg border text-xs outline-none ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-300'}`}
                      >
                        <option value="kg">kg</option>
                        <option value="g">g</option>
                        <option value="pcs">pcs</option>
                        <option value="liters">L</option>
                        <option value="ml">ml</option>
                      </select>
                      {ingredients.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveIngredientRow(i)}
                          className="w-7 h-7 rounded-lg text-rose-400 hover:bg-rose-500/10 flex items-center justify-center text-sm font-bold"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold ${isDark ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-200 text-slate-800 hover:bg-slate-300'}`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/30 transition disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving to Database...' : 'Save Recipe to MongoDB Atlas'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
