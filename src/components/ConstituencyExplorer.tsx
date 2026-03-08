import { useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Tooltip, LayerGroup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

interface ConstituencyExplorerProps {
  partyColors: Record<string, string>;
  isUnlocked: boolean;
}

const MOCK_CONSTITUENCIES = [
  { name: 'Chennai North', lat: 13.1143, lng: 80.2676, pred: 'DMK', conf: 82 },
  { name: 'Coimbatore South', lat: 10.9983, lng: 76.9601, pred: 'AIADMK', conf: 64 },
  { name: 'Madurai Central', lat: 9.9252, lng: 78.1198, pred: 'DMK', conf: 75 },
  { name: 'Trichy West', lat: 10.8050, lng: 78.6856, pred: 'DMK', conf: 68 },
  { name: 'Salem North', lat: 11.6643, lng: 78.1460, pred: 'AIADMK', conf: 59 },
  { name: 'Tirunelveli', lat: 8.7139, lng: 77.7567, pred: 'TVK', conf: 45 },
  { name: 'Vellore', lat: 12.9165, lng: 79.1325, pred: 'DMK', conf: 71 },
  { name: 'Thoothukudi', lat: 8.7642, lng: 78.1348, pred: 'DMK', conf: 85 },
  { name: 'Erode East', lat: 11.3410, lng: 77.7172, pred: 'AIADMK', conf: 52 },
  { name: 'Kanyakumari', lat: 8.0883, lng: 77.5385, pred: 'NTK', conf: 38 },
  { name: 'Villupuram', lat: 11.9401, lng: 79.4861, pred: 'TVK', conf: 51 },
  { name: 'Kanchipuram', lat: 12.8342, lng: 79.7036, pred: 'TVK', conf: 49 },
  { name: 'Tenkasi', lat: 8.9594, lng: 77.3161, pred: 'NTK', conf: 32 }
];

export default function ConstituencyExplorer({ partyColors, isUnlocked }: ConstituencyExplorerProps) {
  const [selected, setSelected] = useState(MOCK_CONSTITUENCIES[0]);

  if (!isUnlocked) {
    return (
      <div className="bg-slate-800/80 border border-slate-700/50 rounded-3xl p-6 shadow-2xl h-[500px] flex items-center justify-center">
        <div className="text-center text-slate-400">
          <div className="w-16 h-16 bg-slate-700 rounded-full animate-pulse mx-auto mb-4"></div>
          <h3 className="font-bold">Constituency Explorer Locked</h3>
          <p className="text-sm">Run Hybrid Model to unlock map view.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-800/80 border border-slate-700/50 rounded-3xl p-6 shadow-2xl relative overflow-hidden flex flex-col h-[600px]">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-2xl font-bold text-white">Constituency Explorer (Live Prediction)</h3>
        <select 
          className="bg-slate-900 border border-slate-700 text-white p-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
          value={selected.name}
          onChange={e => setSelected(MOCK_CONSTITUENCIES.find(c => c.name === e.target.value) || MOCK_CONSTITUENCIES[0])}
        >
          {MOCK_CONSTITUENCIES.map(c => (
            <option key={c.name} value={c.name}>{c.name}</option>
          ))}
        </select>
      </div>

      <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-700 mb-4 flex gap-6">
         <div>
            <div className="text-slate-400 text-xs font-bold uppercase tracking-wider">Selected Area</div>
            <div className="text-white font-extrabold text-xl">{selected.name}</div>
         </div>
         <div>
            <div className="text-slate-400 text-xs font-bold uppercase tracking-wider">Projected Winner</div>
            <div className="font-extrabold text-xl" style={{ color: partyColors[selected.pred] }}>
              {selected.pred} <span className="text-sm opacity-80">({selected.conf}% conf)</span>
            </div>
         </div>
      </div>

      <div className="flex-1 rounded-2xl overflow-hidden border border-slate-700 z-10 w-full relative">
        <MapContainer center={[11.1271, 78.6569]} zoom={6} style={{ height: '100%', width: '100%', backgroundColor: '#0f172a' }}>
          <LayerGroup>
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
            />
            {MOCK_CONSTITUENCIES.map(c => (
              <CircleMarker
                key={c.name}
                center={[c.lat, c.lng]}
                radius={8}
                fillColor={partyColors[c.pred]}
                color={selected.name === c.name ? '#fff' : partyColors[c.pred]}
                weight={selected.name === c.name ? 3 : 1}
                opacity={1}
                fillOpacity={0.8}
                eventHandlers={{
                  click: () => setSelected(c),
                }}
              >
                <Tooltip direction="top" offset={[0, -10]} opacity={1}>
                  <div className="font-bold text-slate-800">{c.name}</div>
                  <div style={{ color: partyColors[c.pred], fontWeight: 'bold' }}>{c.pred} Win</div>
                </Tooltip>
              </CircleMarker>
            ))}
          </LayerGroup>
        </MapContainer>
      </div>
    </div>
  );
}
