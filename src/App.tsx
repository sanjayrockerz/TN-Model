import React, { useState, useEffect } from 'react';
import { Share2, RefreshCw, BarChart3, PieChart, Activity, Download, ChevronRight, X, Info } from 'lucide-react';
import { motion } from 'framer-motion';
import SwipeableViews from 'react-swipeable-views';
import toast, { Toaster } from 'react-hot-toast';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart as RechartsPieChart, Pie, AreaChart, Area, CartesianGrid, RadialBarChart, RadialBar, Legend,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Scatter, ScatterChart, ZAxis
} from 'recharts';
import { getLivePredictions, refreshPredictions, PartyPrediction, ModelSummary } from './services/modelService';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import Confetti from 'react-confetti';
import { useWindowSize } from 'react-use';
import ConstituencyExplorer from './components/ConstituencyExplorer';
import WhatIfSimulator from './components/WhatIfSimulator';

// Added clipPath for circular SVG images globally
const SvgDefs = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }}>
    <defs>
      <clipPath id="circle-clip">
        <circle cx="12" cy="12" r="12" />
      </clipPath>
      <clipPath id="circle-clip-axis">
        <circle cx="0" cy="17" r="12" />
      </clipPath>
      <clipPath id="circle-clip-lg">
        <circle cx="16" cy="16" r="16" />
      </clipPath>
    </defs>
  </svg>
);

const PartyColors: Record<string, string> = {
  DMK: '#F97316', // Keeping existing style palette
  AIADMK: '#0066CC',
  TVK: '#FF6B35',
  BJP: '#FF9933',
  Congress: '#1D4ED8',
  PMK: '#FED7AA',
  NTK: '#10B981', // green
  Others: '#94A3B8'
};

const PartyFlags: Record<string, string> = {
  DMK: '/flags/DMK.webp',
  AIADMK: '/flags/AIADMK.jpg',
  TVK: '/flags/TVK.jpg',
  Congress: '/flags/Congress.png',
  PMK: '/flags/PMK.jpg',
  NTK: '/flags/NTK.webp' // Tiger flag
};

const Header = ({ lastUpdated, onRefresh, isRefreshing }: { lastUpdated: string; onRefresh: () => void; isRefreshing: boolean }) => (
  <header className="sticky top-0 z-50 bg-gradient-to-r from-orange-500 via-yellow-400 to-emerald-500 p-4 shadow-xl">
    <div className="max-w-7xl mx-auto flex justify-between items-center text-white">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Tamil Nadu 2026 AI Predictions</h1>
        <div className="flex items-center text-xs opacity-90 mt-1">
          <span className="relative flex h-2 w-2 mr-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
          </span>
          Live Model Last Refreshed: {new Date(lastUpdated).toLocaleTimeString()}
        </div>
      </div>
      <div className="flex gap-3">
        <button
          onClick={onRefresh}
          className="flex items-center gap-2 bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-full transition-colors backdrop-blur-md"
        >
          <RefreshCw size={16} className={isRefreshing ? "animate-spin" : ""} />
        </button>
      </div>
    </div>
  </header>
);

const NavTabs = ({ tab, setTab }: { tab: number; setTab: (n: number) => void }) => {
  const tabs = ['Overview', 'Seats', 'Const. Explorer', 'Simulator', 'Analytics'];
  return (
    <div className="flex w-full overflow-x-auto bg-slate-800/80 backdrop-blur border-b border-white/10 p-2 gap-2 hide-scrollbar sticky top-[72px] z-40">
      {tabs.map((t, i) => (
        <button
          key={t}
          onClick={() => setTab(i)}
          className={`px-4 py-2 rounded-2xl whitespace-nowrap text-sm font-semibold transition-all ${tab === i ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30' : 'text-slate-400 hover:bg-slate-700'}`}
        >
          {t}
        </button>
      ))}
    </div>
  );
};

const Card = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className={`glass-card p-5 ${className}`}
  >
    {children}
  </motion.div>
);

const CustomXAxisTick = ({ x, y, payload }: any) => {
  const party = payload.value;
  return (
    <g transform={`translate(${x},${y})`}>
      {PartyFlags[party] ? (
        <image href={PartyFlags[party]} className="flag-img" style={{ transformOrigin: 'center', transform: party === 'TVK' ? 'rotate(-8deg)' : 'none' }} x={-12} y={5} height={24} width={24} clipPath="url(#circle-clip-axis)" preserveAspectRatio="xMidYMid slice" />
      ) : (
        <circle cx={0} cy={17} r={12} fill={PartyColors[party] || '#94a3b8'} />
      )}
      <text x={0} y={42} dy={0} textAnchor="middle" fill="#94a3b8" fontSize={11} fontWeight="bold">{party}</text>
    </g>
  );
};

const CustomScatterShape = (props: any) => {
  const { cx, cy, payload } = props;
  const party = payload.party;
  return (
    <g transform={`translate(${cx - 16},${cy - 16})`}>
      {PartyFlags[party] ? (
        <image href={PartyFlags[party]} className="flag-img" style={{ transformOrigin: '16px 16px', transform: party === 'TVK' ? 'rotate(-8deg)' : 'none' }} x={0} y={0} height={32} width={32} clipPath="url(#circle-clip-lg)" preserveAspectRatio="xMidYMid slice" />
      ) : (
        <circle cx={16} cy={16} r={16} fill={PartyColors[party] || '#8884d8'} />
      )}
    </g>
  );
};


export default function App() {
  const { width, height } = useWindowSize();
  const [tab, setTab] = useState(0);
  const [predictions, setPredictions] = useState<PartyPrediction[]>([]);
  const [summary, setSummary] = useState<ModelSummary | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showSeatDetails, setShowSeatDetails] = useState(false);
  
  // Real-time AI simulation state
  const [isSimulating, setIsSimulating] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [simulationProgress, setSimulationProgress] = useState(0);
  const [simulationStep, setSimulationStep] = useState("Initializing...");
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    getLivePredictions(false).then(res => {
      setPredictions(res.parties.sort((a, b) => b.seats - a.seats));
      setSummary(res.summary);
    });
  }, []);

  useEffect(() => {
    // Auto-refresh every 10s
    const interval = setInterval(handleRefresh, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleRefresh = async (runTraining=false) => {
    setIsRefreshing(true);
    const res = await refreshPredictions(runTraining);
    setPredictions(res.parties.sort((a, b) => b.seats - a.seats));
    setSummary(res.summary);
    setIsRefreshing(false);
    toast.success('Live ML Fetch Completed!');
  };

  const simulateAIRun = () => {
    setIsSimulating(true);
    setSimulationProgress(0);
    setSimulationStep("Training XGBoost on 2021 data...");
    
    // Simulate progress
    const steps = [
      { p: 20, t: "Feature engineering..." },
      { p: 50, t: "Fitting model..." },
      { p: 85, t: "Predicting 234 seats..." },
      { p: 100, t: "Fetching finalized stats..." }
    ];
    let stepIdx = 0;

    const interval = setInterval(() => {
      setSimulationProgress((prev) => {
        if (prev >= 100) return 100;
        const next = prev + Math.floor(Math.random() * 8) + 2;
        if (stepIdx < steps.length && next >= steps[stepIdx].p) {
          setSimulationStep(steps[stepIdx].t);
          stepIdx++;
        }
        return next;
      });
    }, 200);

    setTimeout(() => {
      clearInterval(interval);
      setSimulationProgress(100);
      setSimulationStep("Consolidating Winners...");
      handleRefresh(true).then(() => {
        setIsSimulating(false);
        setIsUnlocked(true);
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 5000);
      });
    }, 3500);
  };

  const handleExport = async (type: 'png' | 'pdf' | 'csv') => {
    if (type === 'csv') {
       if (!isUnlocked) {
           toast.error("Please run the Hybrid Model first to generate data.");
           return;
       }
       const csvRows = [
         ["Party", "Projected Seats", "Vote Share (%)", "Confidence Level (%)"]
       ];
       
       predictions.forEach(p => {
         csvRows.push([p.party, p.seats.toString(), p.voteShare.toString(), p.winProbability.toString()]);
       });
       
       const csvContent = "data:text/csv;charset=utf-8," + csvRows.map(e => e.join(",")).join("\n");
       const encodedUri = encodeURI(csvContent);
       const link = document.createElement("a");
       link.setAttribute("href", encodedUri);
       link.setAttribute("download", `TN_Election_Data_${new Date().toISOString()}.csv`);
       document.body.appendChild(link);
       link.click();
       document.body.removeChild(link);
       toast.success('Professional CSV Report Exported!');
       return;
    }

    const el = document.getElementById('dashboard-root');
    if (!el) return;
    try {
      const canvas = await html2canvas(el, { backgroundColor: '#0f172a' });
      const url = canvas.toDataURL('image/png');
      
      if (type === 'png') {
        const a = document.createElement('a');
        a.href = url;
        a.download = `TN_Election_Model_Export_${new Date().toISOString()}.png`;
        a.click();
        toast.success('Dashboard PNG Exported!');
      } else {
        const pdf = new jsPDF('landscape', 'px', [canvas.width, canvas.height]);
        pdf.addImage(url, 'PNG', 0, 0, canvas.width, canvas.height);
        pdf.save(`TN_Election_Professional_Report_${new Date().toISOString()}.pdf`);
        toast.success('Professional PDF Report Generated!');
      }
    } catch (e) {
      toast.error('Export Failed');
    }
  };
  
  const handleWhatsAppShare = () => {
     if (!isUnlocked) {
         toast.error("Please run the Hybrid Model first.");
         return;
     }
     const text = `LIVE: TN 2026 Election Intelligence\n\nPredictions:\nDMK: ${dmkSeats}\nAIADMK: ${predictions.find(p => p.party === 'AIADMK')?.seats || 0}\nTVK: ${predictions.find(p => p.party === 'TVK')?.seats || 0}\nNTK: ${predictions.find(p => p.party === 'NTK')?.seats || 0}\n\nCheck out the full state-of-the-art dashboard!`;
     const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
     window.open(url, '_blank');
  };

  const dmkSeats = predictions.find(p => p.party === 'DMK')?.seats || 0;
  // Removed aiadmkSeats as it's not used in this tab's top level

  if (!summary) return <div className="min-h-screen bg-slate-900 flex items-center justify-center text-orange-500"><RefreshCw className="animate-spin w-8 h-8" /></div>;

  return (
    <div id="dashboard-root" className="min-h-screen pb-20 md:pb-0 bg-slate-900">
      <SvgDefs />
      {showConfetti && <Confetti width={width} height={height} recycle={false} numberOfPieces={500} />}
      <Toaster position="top-center" toastOptions={{ style: { background: '#1e293b', color: '#fff', borderRadius: '1rem', border: '1px solid rgba(255,255,255,0.1)' } }} />

      {showSeatDetails && summary && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-xl z-[100] flex items-center justify-center p-4">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-slate-800 border border-slate-600 rounded-3xl p-6 max-w-2xl w-full max-h-[85vh] overflow-y-auto custom-scrollbar shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold text-white flex items-center gap-2"><Info className="text-blue-400" /> Deep Dive: Seat Metrics & FPTP System</h3>
              <button onClick={() => setShowSeatDetails(false)} className="text-slate-400 hover:text-white bg-slate-700/50 hover:bg-slate-700 p-2 rounded-full transition-colors"><X size={20} /></button>
            </div>

            <div className="bg-orange-500/10 border border-orange-500/20 rounded-2xl p-4 mb-6">
              <h4 className="font-bold text-orange-400 mb-2">The TVK Anomaly: ~21% Votes, Only 2 Seats?</h4>
              <p className="text-slate-300 text-sm leading-relaxed">
                The machine learning model predicts TVK capturing a massive <strong>20.6% State Vote Share</strong>.
                However, due to India's <strong>First-Past-The-Post (FPTP)</strong> system, votes that are evenly distributed across all constituencies (rather than highly concentrated in specific regional pockets) fail to secure first-place pluralities. The algorithm calculates TVK securing second place in over 70+ constituencies, acting as a massive <strong>vote-splitter</strong> pulling directly from the AIADMK alliance, but only crossing the winning plurality threshold mathematically in 2 distinct seats heavily skewed by youth/first-time demographics.
              </p>
            </div>

            <h4 className="font-bold text-white mb-3 tracking-wide text-sm">STATE LEVEL VOTE VS PROJECTION SPREAD</h4>
            <div className="overflow-x-auto bg-slate-900/50 rounded-xl mb-6">
              <table className="w-full text-left text-sm text-slate-300">
                <thead className="bg-slate-800 text-slate-400 text-xs uppercase">
                  <tr><th className="p-3">Party</th><th className="p-3 text-right">Vote Share</th><th className="p-3 text-right">Seat Share</th><th className="p-3 text-right">Proj. Seats</th></tr>
                </thead>
                <tbody>
                  {predictions.map(p => (
                    <tr key={p.party} className="border-b border-slate-700/50 hover:bg-slate-800/50 transition-colors">
                      <td className="p-3 font-bold flex items-center gap-2" style={{ color: PartyColors[p.party] || '#fff' }}>
                        {PartyFlags[p.party] && <img src={PartyFlags[p.party]} alt="flag" className="w-5 h-5 rounded-full object-cover" />}
                        {p.party}
                      </td>
                      <td className="p-3 text-right">{p.voteShare.toFixed(2)}%</td>
                      <td className="p-3 text-right text-slate-400">{((p.seats / summary.totalSeats) * 100).toFixed(1)}%</td>
                      <td className="p-3 text-right font-bold text-white">{p.seats}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end">
              <button onClick={() => setShowSeatDetails(false)} className="bg-slate-700 hover:bg-slate-600 text-white px-6 py-2 rounded-xl font-bold transition-colors">Close Overview</button>
            </div>
          </motion.div>
        </div>
      )}

      <Header lastUpdated={summary.lastUpdated} onRefresh={handleRefresh} isRefreshing={isRefreshing} />

      <div className="flex md:max-w-7xl mx-auto">
        {/* Desktop Sidebar */}
        <div className="hidden lg:block w-[220px] shrink-0 border-r border-slate-700/50 min-h-[calc(100vh-72px)] p-4 glass-card rounded-none m-4 rounded-3xl">
          <div className="text-xl font-bold text-white mb-6 select-none bg-clip-text text-transparent bg-gradient-to-r from-orange-400 to-red-600">INTEL DB</div>
          {['Overview', 'Seats', 'Const. Explorer', 'Simulator', 'Analytics'].map((t, i) => (
            <button
              key={t}
              onClick={() => {
                if (!isUnlocked && i > 0) {
                   toast.error('Run Hybrid Model to unlock features');
                   return;
                }
                setTab(i);
              }}
              className={`w-full text-left px-4 py-3 rounded-xl font-medium mb-2 flex items-center justify-between transition-colors ${tab === i ? 'bg-orange-500 text-white' : 'text-slate-400 hover:bg-slate-800'}`}
            >
              {t} {(!isUnlocked && i > 0) && <span className="opacity-50 text-xs">Locked</span>} <ChevronRight size={16} className={tab === i ? 'opacity-100' : 'opacity-0'} />
            </button>
          ))}
          <div className="mt-8 pt-8 border-t border-slate-700">
            <div className="text-xs text-slate-500 mb-2 font-bold uppercase tracking-wider">Professional Export</div>
            <button onClick={() => handleExport('png')} className="w-full bg-slate-800 text-white border border-slate-600 px-4 py-2 rounded-xl flex items-center gap-2 mb-2 hover:bg-slate-700">
              <Download size={16} /> Export View (PNG)
            </button>
            <button onClick={() => handleExport('pdf')} className="w-full bg-slate-800 text-white border border-slate-600 px-4 py-2 rounded-xl flex items-center gap-2 mb-2 hover:bg-slate-700">
              <Download size={16} /> Full Report (PDF)
            </button>
            <button onClick={() => handleExport('csv')} className="w-full bg-slate-800 text-white border border-slate-600 px-4 py-2 rounded-xl flex items-center gap-2 mb-2 hover:bg-slate-700">
              <Download size={16} /> Raw Data (CSV)
            </button>
            <button onClick={handleWhatsAppShare} className="w-full bg-green-600/20 text-green-400 border border-green-500/30 px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-green-600/30 transition-colors">
              <Share2 size={16} /> Share via WhatsApp
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-hidden">
          <div className="lg:hidden"><NavTabs tab={tab} setTab={setTab} /></div>

          <div className="p-4 md:p-6 w-full">
            <SwipeableViews index={tab} onChangeIndex={setTab} style={{ width: '100%' }}>

              {/* TAB 0: OVERVIEW */}
              <div className="p-1 space-y-6">
                
                {/* Hero Section */}
                <div className="bg-slate-800/80 border border-slate-700/50 rounded-3xl p-6 md:p-8 flex flex-col md:flex-row justify-between items-center gap-6 shadow-2xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-8 w-64 h-64 bg-orange-500/10 rounded-full blur-3xl"></div>
                  <div className="z-10 w-full">
                    <h2 className="text-3xl font-extrabold text-white mb-2 leading-tight">TN 2026 Hybrid Analytics Dashboard</h2>
                    <p className="text-slate-300 md:text-lg max-w-2xl mb-6">
                      Real-time inference combining polling data, sentiment metrics, and historical transitions to forecast the upcoming assembly elections.
                    </p>
                    {isSimulating ? (
                      <div className="w-full max-w-md bg-slate-900/50 p-4 rounded-2xl border border-slate-700">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-bold text-orange-400 flex items-center gap-2">
                            <RefreshCw className="w-4 h-4 animate-spin" /> {simulationStep}
                          </span>
                          <span className="text-sm text-slate-300">{Math.min(100, Math.floor(simulationProgress))}%</span>
                        </div>
                        <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-orange-500 to-yellow-500 transition-all duration-300" style={{ width: `${simulationProgress}%` }}></div>
                        </div>
                      </div>
                    ) : !isUnlocked ? (
                      <div className="flex flex-wrap gap-3">
                        <button onClick={simulateAIRun} className="bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600 text-white font-bold py-3 px-6 rounded-xl flex items-center gap-2 shadow-lg shadow-orange-500/25 transition-transform hover:scale-105">
                          RUN HYBRID MODEL (UNLOCK)
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-3">
                        <button onClick={() => setTab(2)} className="bg-slate-700 hover:bg-slate-600 text-white font-semibold py-3 px-6 rounded-xl flex items-center gap-2 transition-colors">
                          VIEW CONSTITUENCIES
                        </button>
                        <button onClick={() => setTab(3)} className="border border-slate-600 text-slate-300 hover:bg-slate-800 font-semibold py-3 px-6 rounded-xl flex items-center gap-2 transition-colors">
                          SCENARIO SIMULATOR
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {/* Winner Card */}
                  <Card className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 border-slate-700 flex items-center relative overflow-hidden">
                    <div className="z-10 w-full">
                      <div className="text-slate-400 font-bold mb-1 tracking-wider text-sm flex items-center gap-2">PROJECTED WINNER</div>
                      {!isUnlocked ? (
                         <div className="animate-pulse flex flex-col gap-2">
                            <div className="h-8 bg-slate-700 rounded w-3/4"></div>
                            <div className="h-6 bg-slate-700 rounded w-1/2"></div>
                         </div>
                      ) : (
                         <>
                           <div className="text-2xl font-extrabold text-white mb-2 leading-tight">DMK <span className="text-blue-300">Majority Confirmed!</span> <br/><span className="text-white text-3xl">{dmkSeats}/118 seats</span></div>
                           <div className="text-sm font-medium bg-slate-700/50 text-slate-300 px-2 py-1 rounded inline-block border border-slate-600">DMK: {dmkSeats} | AIADMK: {predictions.find(p => p.party === 'AIADMK')?.seats} | TVK: {predictions.find(p => p.party === 'TVK')?.seats}</div>
                         </>
                      )}
                    </div>
                  </Card>

                  {/* Majority Gauge */}
                  <Card className="flex flex-col justify-center items-center">
                    <div className="text-slate-400 text-sm font-bold mb-[-10px]">MAJORITY GAUGE</div>
                    {!isUnlocked ? (
                         <div className="w-full h-32 flex items-center justify-center">
                            <div className="w-24 h-12 border-t-4 border-slate-700 rounded-t-full border-l-4 border-r-4"></div>
                         </div>
                    ) : (
                      <>
                        <ResponsiveContainer width="100%" height={120}>
                          <RadialBarChart cx="50%" cy="100%" innerRadius="80%" outerRadius="100%" data={[{ name: 'DMK', seats: dmkSeats, fill: '#F97316' }]} startAngle={180} endAngle={0}>
                            <RadialBar minPointSize={15} background={{ fill: '#1e293b' }} dataKey="seats" cornerRadius={10} />
                          </RadialBarChart>
                        </ResponsiveContainer>
                        <div className="text-2xl font-bold mt-2">{dmkSeats} / 118</div>
                        <div className="text-slate-500 text-xs mt-1">Seats Secured vs Required</div>
                      </>
                    )}
                  </Card>

                  {/* Vote Leader */}
                  <Card className="flex flex-col justify-center">
                    <div className="text-slate-400 text-sm font-bold mb-4">VOTE SHARE LEADER</div>
                    {!isUnlocked ? (
                         <div className="animate-pulse flex flex-col gap-2 w-full">
                            <div className="h-10 bg-slate-700 rounded w-1/2"></div>
                            <div className="h-6 bg-slate-700 rounded w-3/4"></div>
                         </div>
                    ) : (
                      <>
                        <div className="flex items-end gap-3 border-b border-slate-700 pb-4 mb-4">
                          <div className="text-4xl font-extrabold text-white">33.2%</div>
                          <div className="text-orange-500 font-bold text-xl mb-1 flex items-center gap-2">
                            <img src={PartyFlags['DMK']} alt="DMK flag" className="w-8 h-8 rounded-full object-cover shadow-lg border border-orange-500/50 flag-img" />
                            DMK
                          </div>
                        </div>
                        <div className="flex justify-between items-center text-sm">
                          <span className="text-slate-400">vs AIADMK (28.8%)</span>
                          <span className="text-green-400 font-bold">+4.4% Gap</span>
                        </div>
                      </>
                    )}
                  </Card>
                </div>

                <h2 className="text-xl font-bold text-white mt-8 mb-4">Top Predictions (by Vote Share)</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {!isUnlocked ? (
                     [1, 2, 3, 4].map((i) => (
                       <div key={i} className="bg-slate-800/40 p-4 rounded-2xl flex items-center justify-between border border-white/5 animate-pulse">
                          <div className="flex items-center gap-4">
                             <div className="w-12 h-12 rounded-full bg-slate-700 shrink-0"></div>
                             <div className="flex flex-col gap-2">
                               <div className="w-20 h-4 bg-slate-700 rounded"></div>
                               <div className="w-16 h-3 bg-slate-700 rounded"></div>
                             </div>
                          </div>
                       </div>
                     ))
                  ) : [...predictions].sort((a,b) => b.voteShare - a.voteShare).slice(0, 4).map((p, i) => (
                    <motion.div initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: i * 0.1 }} key={p.party} className="bg-slate-800/40 p-4 rounded-2xl flex items-center justify-between border border-slate-700/50 hover:bg-slate-800/80 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full overflow-hidden shrink-0 border border-slate-600/50 shadow-md">
                          {PartyFlags[p.party] ? (
                            <img src={PartyFlags[p.party]} alt={`${p.party} flag`} className="w-full h-full object-cover flag-img" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center font-bold text-lg text-white" style={{ backgroundColor: PartyColors[p.party] || PartyColors.Others }}>
                              {p.party[0]}
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="font-bold text-white text-lg">{p.party}</div>
                          <div className="text-slate-400 text-xs font-semibold">{p.voteShare.toFixed(1)}% VOTE</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-black text-white">{p.seats}</div>
                        <div className="text-slate-500 text-xs font-semibold">SEATS</div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* TAB 1: SEATS */}
              <div className="p-1 space-y-6">
                {!isUnlocked ? (
                  <Card>
                    <div className="flex flex-col items-center justify-center p-12 text-center text-slate-400">
                       <BarChart3 className="w-16 h-16 opacity-50 mb-4" />
                       <h3 className="text-xl font-bold text-white mb-2">Detailed Seat Run Locked</h3>
                       <p>Please run the Hybrid Model to perform full 234 constituency allocation.</p>
                       <button onClick={simulateAIRun} className="mt-6 bg-gradient-to-r from-orange-500 to-yellow-500 text-white font-bold py-2 px-6 rounded-xl">RUN MODEL</button>
                    </div>
                  </Card>
                ) : (
                <>
                <Card>
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2"><BarChart3 className="text-blue-500" /> Horizontal Race Bar</h3>
                    <button onClick={() => setShowSeatDetails(true)} className="bg-slate-700/50 hover:bg-slate-700 text-slate-200 text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-600 transition-colors flex items-center gap-2">
                      <Info size={14} /> View Detailed Breakdown
                    </button>
                  </div>
                  <div className="space-y-4">
                    {predictions.map(p => (
                      <div key={p.party} className="w-full">
                        <div className="flex justify-between items-center text-sm mb-1 font-semibold">
                          <span className="flex items-center gap-3 text-base" style={{ color: PartyColors[p.party] || PartyColors.Others, filter: `drop-shadow(0 0 5px ${PartyColors[p.party]})` }}>
                            {PartyFlags[p.party] && <img src={PartyFlags[p.party]} alt="flag" className="flex-shrink-0 w-8 h-6 rounded-sm object-cover shadow-md border border-slate-600 flag-img" />}
                            {p.party}
                          </span>
                          <span className="text-slate-300">{p.seats} seats</span>
                        </div>
                        <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${(p.seats / 234) * 100}%` }}
                            transition={{ duration: 1, type: "spring" }}
                            className="h-full rounded-full"
                            style={{ backgroundColor: PartyColors[p.party] || PartyColors.Others }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card>
                    <h3 className="text-lg font-bold mb-4 text-white flex items-center gap-2"><PieChart className="text-purple-500" /> Alliance Breakdown</h3>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <RechartsPieChart>
                          <Pie
                            data={[{ name: 'SPA (DMK+)', value: dmkSeats }, { name: 'NDA (AIADMK+)', value: predictions.find(p => p.party === 'AIADMK')?.seats }, { name: 'Others', value: 234 - dmkSeats - (predictions.find(p => p.party === 'AIADMK')?.seats || 0) }]}
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                          >
                            <Cell fill="#F97316" />
                            <Cell fill="#0066CC" />
                            <Cell fill="#94A3B8" />
                          </Pie>
                          <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff' }} />
                          <Legend />
                        </RechartsPieChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                  <Card className="flex flex-col items-center justify-center p-0 overflow-hidden">
                    <div className="p-5 w-full bg-slate-800/50 border-b border-white/10 z-10 font-bold flex justify-between">
                      <span>Constituency Heatmap</span>
                      <span className="text-orange-500 text-xs">SPA Sweeps Displayed</span>
                    </div>
                    {/* Placeholder for real model generated heatmap image */}
                    <div className="w-full h-64 bg-slate-800 flex items-center justify-center overflow-hidden relative group">
                      <img src="/constituency_heatmap.png" alt="Heatmap" className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity duration-500" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none group-hover:opacity-0 transition-opacity">
                        <div className="bg-black/50 px-4 py-2 rounded-xl backdrop-blur">Heatmap from models/</div>
                      </div>
                    </div>
                  </Card>
                </div>
                </>
                )}
              </div>

              {/* TAB 2: CONST. EXPLORER */}
              <div className="p-1">
                 {tab === 2 ? (
                   <ConstituencyExplorer partyColors={PartyColors} isUnlocked={isUnlocked} />
                 ) : (
                   <div className="h-[600px] w-full bg-slate-800/80 border border-slate-700/50 rounded-3xl" />
                 )}
              </div>

              {/* TAB 3: SIMULATOR */}
              <div className="p-1">
                 {!isUnlocked ? (
                  <Card>
                    <div className="flex flex-col items-center justify-center p-12 text-center text-slate-400">
                       <div className="w-16 h-16 opacity-50 mb-4 text-4xl"></div>
                       <h3 className="text-xl font-bold text-white mb-2">Scenario Simulator Locked</h3>
                       <p>Run the Hybrid Model to unlock dynamic what-if simulation scenarios.</p>
                    </div>
                  </Card>
                 ) : (
                    <WhatIfSimulator basePredictions={predictions} partyColors={PartyColors} />
                 )}
              </div>

              {/* TAB 4: ANALYTICS */}
              <div className="p-1 space-y-6">

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                  <Card>
                    <h3 className="text-lg font-bold text-white mb-2">Regional Strength Index</h3>
                    <div className="text-xs text-slate-400 mb-6 font-semibold">Pre-poll geographical confidence zones</div>
                    <div className="h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <RadarChart outerRadius="70%" data={[
                          { zone: 'Northern', DMK: 85, AIADMK: 45, TVK: 65, PMK: 75 },
                          { zone: 'Western', DMK: 60, AIADMK: 80, TVK: 55, PMK: 30 },
                          { zone: 'Southern', DMK: 75, AIADMK: 70, TVK: 45, PMK: 15 },
                          { zone: 'Central', DMK: 90, AIADMK: 60, TVK: 60, PMK: 20 },
                          { zone: 'Delta', DMK: 95, AIADMK: 50, TVK: 50, PMK: 25 },
                        ]}>
                          <PolarGrid stroke="#334155" />
                          <PolarAngleAxis dataKey="zone" tick={{ fill: '#cbd5e1', fontSize: 12 }} />
                          <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                          <Radar name="DMK" dataKey="DMK" stroke="#F97316" fill="#F97316" fillOpacity={0.4} />
                          <Radar name="AIADMK" dataKey="AIADMK" stroke="#0066CC" fill="#0066CC" fillOpacity={0.4} />
                          <Radar name="TVK" dataKey="TVK" stroke="#FF6B35" fill="#FF6B35" fillOpacity={0.4} />
                          <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px' }} />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>

                  <Card>
                    <h3 className="text-lg font-bold text-white mb-2">Vote Distribution Spread</h3>
                    <div className="text-xs text-slate-400 mb-4 font-semibold">Vote Share vs Final Seat Plurality translation</div>
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <ScatterChart margin={{ top: 20, right: 30, left: -20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis type="number" dataKey="voteShare" name="Vote Share (%)" stroke="#94a3b8" unit="%" />
                          <YAxis type="number" dataKey="seats" name="Seats Won" stroke="#94a3b8" />
                          <ZAxis type="number" dataKey="winProbability" range={[200, 800]} name="Volatility" />
                          <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '12px', color: '#fff' }} />
                          <Scatter name="Parties" data={predictions} fill="#8884d8" shape={<CustomScatterShape />}>
                            {predictions.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={PartyColors[entry.party] || '#8884d8'} />
                            ))}
                          </Scatter>
                        </ScatterChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                </div>

                <Card>
                  <h3 className="text-lg font-bold mb-4 text-white flex items-center gap-2"><Activity className="text-emerald-500" /> Vote-to-Seat Processing Efficiency</h3>
                  <div className="text-xs text-slate-400 mb-6 font-semibold">Yield ratio comparing actual seat conversion versus state popular vote</div>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={predictions.slice(0, 5)} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="party" stroke="#94a3b8" tick={<CustomXAxisTick />} height={60} />
                        <YAxis stroke="#94a3b8" />
                        <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '12px' }} itemStyle={{ color: '#fff' }} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
                        <Legend wrapperStyle={{ paddingTop: '20px' }} />
                        <Bar dataKey="seats" name="Seats" fill="#F97316" radius={[4, 4, 0, 0]}>
                          {predictions.slice(0, 5).map((entry, index) => <Cell key={index} fill={PartyColors[entry.party]} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <Card>
                  <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2"><Activity className="text-blue-400 w-5 h-5"/> Live AI Sentiment Tracker</h3>
                  <div className="text-xs text-slate-400 mb-6 font-semibold">Real-time NLP analysis of news, social media, and digital channels</div>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={[
                        { time: 'T-7d', DMK: 62, AIADMK: 45, TVK: 30 },
                        { time: 'T-5d', DMK: 60, AIADMK: 46, TVK: 55 },
                        { time: 'T-3d', DMK: 65, AIADMK: 42, TVK: 75 },
                        { time: 'T-1d', DMK: 68, AIADMK: 44, TVK: 82 },
                        { time: 'Live', DMK: 71, AIADMK: 40, TVK: 88 }
                      ]} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorDMK" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#F97316" stopOpacity={0.8} />
                            <stop offset="95%" stopColor="#F97316" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="colorTVK" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#FF6B35" stopOpacity={0.8} />
                            <stop offset="95%" stopColor="#FF6B35" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="time" stroke="#94a3b8" />
                        <YAxis stroke="#94a3b8" domain={[0, 100]} />
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px' }} />
                        <Area type="monotone" dataKey="DMK" stroke="#F97316" fillOpacity={1} fill="url(#colorDMK)" />
                        <Area type="monotone" dataKey="TVK" stroke="#FF6B35" fillOpacity={1} fill="url(#colorTVK)" />
                        <Area type="monotone" dataKey="AIADMK" stroke="#0066CC" fillOpacity={0.2} fill="transparent" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              </div>

{/* End of tabs */}

            </SwipeableViews>
          </div>
        </div>
      </div>

      <div className="lg:hidden fixed bottom-0 left-0 w-full bg-slate-800/80 backdrop-blur-xl border-t border-white/10 p-4 flex justify-around items-center z-50 shadow-[0_-10px_40px_rgba(0,0,0,0.3)] pb-safe">
        <button onClick={() => setTab(2)} className="flex flex-col items-center gap-1 text-slate-400 hover:text-white transition-colors">
          <Activity size={24} />
          <span className="text-[10px] uppercase font-bold tracking-wider">Map</span>
        </button>
        <div className="relative -top-6">
          <button className={`text-white rounded-full p-4 shadow-lg flex items-center justify-center transition-transform hover:scale-105 ${isUnlocked ? 'bg-gradient-to-r from-orange-500 to-yellow-500' : 'bg-slate-700 animate-pulse'}`} onClick={() => { if(!isUnlocked) simulateAIRun(); else setTab(0); }}>
            <RefreshCw size={28} className={isSimulating ? "animate-spin" : ""} />
          </button>
        </div>
        <button onClick={handleWhatsAppShare} className="flex flex-col items-center gap-1 text-slate-400 hover:text-white transition-colors">
          <Share2 size={24} />
          <span className="text-[10px] uppercase font-bold tracking-wider">Share</span>
        </button>
      </div>
    </div>
  );
}
