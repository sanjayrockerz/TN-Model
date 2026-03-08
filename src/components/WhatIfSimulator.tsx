import { useState } from 'react';
import { PartyPrediction } from '../services/modelService';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface WhatIfProps {
  basePredictions: PartyPrediction[];
  partyColors: Record<string, string>;
}

export default function WhatIfSimulator({ basePredictions, partyColors }: WhatIfProps) {
  const [turnout, setTurnout] = useState(60);
  const [youthToTvk, setYouthToTvk] = useState(0);
  const [ruralToNtk, setRuralToNtk] = useState(0);

  // Recalculate predictions based on sliders
  // Base logic:
  // Youth to TVK pulls evenly from DMK & AIADMK
  // Rural to NTK pulls mainly from DMK & AIADMK
  
  const simulatedPredictions = basePredictions.map(p => {
    let newSeats = p.seats;
    let newVote = p.voteShare;

    if (p.party === 'DMK') {
      newSeats -= Math.floor(youthToTvk * 0.4) + Math.floor(ruralToNtk * 0.3);
      newVote -= (youthToTvk * 0.1) + (ruralToNtk * 0.05);
    } else if (p.party === 'AIADMK') {
      newSeats -= Math.floor(youthToTvk * 0.5) + Math.floor(ruralToNtk * 0.4);
      newVote -= (youthToTvk * 0.12) + (ruralToNtk * 0.06);
    } else if (p.party === 'TVK') {
      newSeats += Math.floor(youthToTvk * 0.9);
      newVote += (youthToTvk * 0.22);
    } else if (p.party === 'NTK') {
      newSeats += Math.floor(ruralToNtk * 0.7);
      newVote += (ruralToNtk * 0.11);
    }

    // Turnout impact (higher turnout generally favors Opposition, let's say TVK and AIADMK mildly)
    if (turnout > 75) {
        if (p.party === 'TVK') newSeats += 2;
        if (p.party === 'AIADMK') newSeats += 3;
        if (p.party === 'DMK') newSeats -= 5;
    }

    return {
      ...p,
      seats: Math.max(0, newSeats),
      voteShare: Math.max(0, newVote),
    };
  }).sort((a,b) => b.seats - a.seats);

  return (
    <div className="bg-slate-800/80 border border-slate-700/50 rounded-3xl p-6 shadow-2xl relative overflow-hidden">
      <h3 className="text-2xl font-bold text-white mb-6">What-If Scenario Simulator</h3>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-700">
            <div className="flex justify-between mb-2">
              <label className="text-white font-semibold">Total Voter Turnout</label>
              <span className="text-orange-400 font-bold">{turnout}%</span>
            </div>
            <input type="range" min="50" max="85" value={turnout} onChange={e => setTurnout(Number(e.target.value))} className="w-full accent-orange-500" />
            <div className="text-xs text-slate-400 mt-1">Historical average: ~73%</div>
          </div>

          <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-700">
            <div className="flex justify-between mb-2">
              <label className="text-white font-semibold">Youth Vote Swing to TVK</label>
              <span className="text-orange-400 font-bold">+{youthToTvk}%</span>
            </div>
            <input type="range" min="0" max="25" value={youthToTvk} onChange={e => setYouthToTvk(Number(e.target.value))} className="w-full accent-orange-500" />
            <div className="text-xs text-slate-400 mt-1">Pulls heavily from AIADMK base</div>
          </div>

          <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-700">
            <div className="flex justify-between mb-2">
              <label className="text-white font-semibold">Rural Anti-Incumbency to NTK</label>
              <span className="text-orange-400 font-bold">+{ruralToNtk}%</span>
            </div>
            <input type="range" min="0" max="15" value={ruralToNtk} onChange={e => setRuralToNtk(Number(e.target.value))} className="w-full accent-emerald-500" />
            <div className="text-xs text-slate-400 mt-1">Impacts DMK strongholds</div>
          </div>
          
          <button 
             onClick={() => {
                setTurnout(60);
                setYouthToTvk(0);
                setRuralToNtk(0);
             }}
             className="w-full bg-slate-700 hover:bg-slate-600 text-white font-bold py-3 px-6 rounded-xl transition-colors">
            Reset Scenarios
          </button>
        </div>

        <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-700 h-[400px]">
          <h4 className="text-slate-300 font-bold mb-4 text-center">Simulated Seat Allocation</h4>
          <ResponsiveContainer width="100%" height="85%">
            <BarChart data={simulatedPredictions} layout="vertical" margin={{ top: 0, right: 30, left: 40, bottom: 0 }}>
              <XAxis type="number" hide />
              <YAxis dataKey="party" type="category" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontWeight: 'bold'}} />
              <Tooltip cursor={{fill: 'transparent'}} contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '12px' }} />
              <Bar dataKey="seats" radius={[0, 4, 4, 0]}>
                {simulatedPredictions.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={partyColors[entry.party] || '#8884d8'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
