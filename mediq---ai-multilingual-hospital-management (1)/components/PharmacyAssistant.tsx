
import React, { useState } from 'react';
import { Language, PharmacyResult } from '../types';
import { UI_STRINGS } from '../constants';
import { lookupMedicine } from '../services/geminiService';

interface PharmacyAssistantProps {
  language: Language;
}

const PharmacyAssistant: React.FC<PharmacyAssistantProps> = ({ language }) => {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<PharmacyResult | null>(null);
  const [loading, setLoading] = useState(false);
  const strings = UI_STRINGS[language];

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    try {
      const data = await lookupMedicine(query);
      setResult(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4">
      <div className="bg-white rounded-[2.5rem] p-10 shadow-xl border border-slate-100">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-3xl flex items-center justify-center text-3xl mx-auto mb-4 animate-float">💊</div>
          <h2 className="text-3xl font-extrabold text-slate-800">{strings.pharmacyTitle}</h2>
          <p className="text-slate-500 mt-2">Instant safety info and usage guides for any medication</p>
        </div>

        <form onSubmit={handleSearch} className="flex gap-3">
          <input 
            type="text"
            className="flex-1 px-6 py-4 rounded-2xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500 text-lg"
            placeholder={strings.pharmacySearch}
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          <button 
            type="submit"
            disabled={loading}
            className="bg-blue-600 text-white px-8 rounded-2xl font-bold hover:bg-blue-700 disabled:opacity-50 transition-all shadow-lg active:scale-95"
          >
            {loading ? 'Searching...' : 'Lookup'}
          </button>
        </form>
      </div>

      {result && (
        <div className="grid md:grid-cols-2 gap-6 animate-in zoom-in-95 duration-500">
          <div className="bg-white p-8 rounded-[2rem] shadow-md space-y-4">
            <div>
              <h3 className="text-[10px] font-black uppercase text-blue-600 tracking-widest mb-1">Description</h3>
              <p className="text-slate-700 leading-relaxed font-medium">{result.description}</p>
            </div>
            <div>
              <h3 className="text-[10px] font-black uppercase text-blue-600 tracking-widest mb-1">How to Use</h3>
              <p className="text-slate-700 leading-relaxed font-medium">{result.usage}</p>
            </div>
          </div>
          
          <div className="bg-rose-50 p-8 rounded-[2rem] shadow-md space-y-4 border border-rose-100">
            <div>
              <h3 className="text-[10px] font-black uppercase text-rose-600 tracking-widest mb-1">Side Effects</h3>
              <p className="text-rose-800 leading-relaxed font-medium">{result.sideEffects}</p>
            </div>
            <div>
              <h3 className="text-[10px] font-black uppercase text-rose-600 tracking-widest mb-1">Safety Precautions</h3>
              <p className="text-rose-800 leading-relaxed font-medium">{result.precautions}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PharmacyAssistant;
