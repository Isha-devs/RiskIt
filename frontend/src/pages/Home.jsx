import React, { useEffect, useState, useCallback } from 'react';
import { fetchStocks, fetchStockDetail, saveHistory } from '../api';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  TrendingUp, TrendingDown, Activity, Zap, X, BarChart3,
  ArrowUpRight, ArrowDownRight, Volume2, Clock, IndianRupee, Lock, LogIn, ChevronLeft
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, BarChart, Bar, Cell, PieChart, Pie, Legend
} from 'recharts';

const formatINR = (val) => {
  if (val == null || isNaN(val)) return '₹0';
  return '₹' + Number(val).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const formatVolume = (vol) => {
  if (vol >= 10000000) return (vol / 10000000).toFixed(2) + ' Cr';
  if (vol >= 100000) return (vol / 100000).toFixed(2) + ' L';
  if (vol >= 1000) return (vol / 1000).toFixed(1) + 'K';
  return vol;
};

const SECTOR_COLORS = {
  'Energy': '#f97316', 'IT': '#3b82f6', 'Banking': '#22c55e',
  'Telecom': '#a855f7', 'FMCG': '#eab308', 'Infrastructure': '#06b6d4', 'Infra': '#06b6d4',
};

// Custom tooltip component — shows proper labels, no "area" text
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) return null;
  return (
    <div style={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '10px', padding: '10px 14px', fontSize: '13px' }}>
      <p style={{ color: '#94a3b8', fontWeight: 600, marginBottom: 6, fontSize: 12 }}>{label}</p>
      {payload.map((item, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '2px 0' }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: item.stroke || item.fill || item.color, display: 'inline-block' }}></span>
          <span style={{ color: '#cbd5e1' }}>{item.name}:</span>
          <span style={{ color: '#fff', fontWeight: 600 }}>
            {typeof item.value === 'number' ? (item.name === 'Volume' ? formatVolume(item.value) : formatINR(item.value)) : item.value}
          </span>
        </div>
      ))}
    </div>
  );
};

const BarCustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) return null;
  const entry = payload[0]?.payload;
  return (
    <div style={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '10px', padding: '10px 14px', fontSize: '13px' }}>
      <p style={{ color: '#94a3b8', fontWeight: 600, marginBottom: 4, fontSize: 12 }}>{entry?.symbol || label}</p>
      <p style={{ color: '#fff', fontWeight: 600 }}>{entry?.change_pct >= 0 ? '+' : ''}{entry?.change_pct}%</p>
    </div>
  );
};

const Home = () => {
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedStock, setSelectedStock] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();

  const loadStocks = useCallback(async () => {
    if (!isLoggedIn) { setLoading(false); return; }
    try {
      const data = await fetchStocks();
      setStocks(data);
    } catch (err) {
      console.error('Failed to load stocks');
    } finally {
      setLoading(false);
    }
  }, [isLoggedIn]);

  useEffect(() => {
    loadStocks();
    if (!isLoggedIn) return;
    const interval = setInterval(loadStocks, 60000);
    return () => clearInterval(interval);
  }, [loadStocks, isLoggedIn]);

  const handleStockClick = async (stock) => {
    setSelectedStock(stock);
    setDetailLoading(true);
    setDetailData(null);
    try {
      await saveHistory(stock.symbol);
      const detail = await fetchStockDetail(stock.full_symbol || stock.symbol);
      setDetailData(detail);
    } catch (e) {
      console.error(e);
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetail = () => {
    setSelectedStock(null);
    setDetailData(null);
  };

  // Sector distribution for pie chart
  const sectorMap = {};
  stocks.forEach(s => {
    const sector = s.sector || 'Other';
    sectorMap[sector] = (sectorMap[sector] || 0) + 1;
  });
  const sectorData = Object.entries(sectorMap).map(([name, value]) => ({ name, value }));

  // Top gainers/losers for bar chart
  const sortedStocks = [...stocks].sort((a, b) => b.change_pct - a.change_pct);

  return (
    <div className="flex-grow p-3 sm:p-4 md:p-8 flex flex-col gap-5 sm:gap-8">

      {/* Hero Section */}
      <section className="relative glass-panel overflow-hidden p-6 sm:p-10 md:p-14 text-center rounded-2xl sm:rounded-3xl flex flex-col items-center justify-center min-h-[220px] sm:min-h-[280px]">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-purple-500/10 to-blue-500/10 z-0"></div>
        <div className="absolute top-0 right-0 w-40 sm:w-72 h-40 sm:h-72 bg-blue-500/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-0 left-0 w-40 sm:w-72 h-40 sm:h-72 bg-indigo-500/15 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>

        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold mb-3 sm:mb-5 tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-blue-400 text-glow">
            RISKIT
          </h1>
          <p className="text-base sm:text-lg md:text-xl text-slate-300 mb-5 sm:mb-8 font-medium leading-relaxed italic">
            "Calculate the drop before you take the leap."
          </p>
          {isLoggedIn ? (
            <button
              onClick={() => navigate('/simulate')}
              className="flex items-center gap-2 mx-auto px-6 py-3 sm:px-8 sm:py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 rounded-full font-bold text-base sm:text-lg shadow-[0_0_20px_rgba(79,70,229,0.5)] transition-all hover:scale-105 active:scale-95 text-white"
            >
              <Activity size={24} />
              Run Simulation
            </button>
          ) : (
            <Link
              to="/auth"
              className="inline-flex items-center gap-2 px-6 py-3 sm:px-8 sm:py-4 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 rounded-full font-bold text-base sm:text-lg shadow-[0_0_20px_rgba(79,70,229,0.5)] transition-all hover:scale-105 active:scale-95 text-white"
            >
              <LogIn size={24} />
              Sign In to Get Started
            </Link>
          )}
        </div>
      </section>

      {/* ─── GATED CONTENT: Only shown when logged in ─── */}
      {isLoggedIn ? (
        <>
          {/* Market Overview Charts Row */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            {/* Performance Bar Chart */}
            <div className="glass-panel p-4 sm:p-6">
              <div className="flex items-center gap-2 mb-4">
                <BarChart3 className="text-blue-400" size={22} />
                <h3 className="text-lg font-bold">Today's Performance</h3>
              </div>
              <div className="h-[200px] sm:h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sortedStocks} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                    <XAxis dataKey="symbol" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} tickFormatter={v => `${v}%`} />
                    <RechartsTooltip content={<BarCustomTooltip />} cursor={false} />
                    <Bar dataKey="change_pct" radius={[4, 4, 0, 0]} cursor="pointer">
                      {sortedStocks.map((entry, i) => (
                        <Cell key={i} fill={entry.change_pct >= 0 ? '#22c55e' : '#ef4444'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Sector Distribution — Professional Horizontal Bar */}
            <div className="glass-panel p-4 sm:p-6">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <IndianRupee className="text-yellow-400" size={22} />
                  <h3 className="text-lg font-bold">Sector Distribution</h3>
                </div>
                <span className="text-xs text-slate-500">{stocks.length} Stocks Tracked</span>
              </div>
              <div className="space-y-3">
                {sectorData.map((sector, i) => {
                  const color = SECTOR_COLORS[sector.name] || '#64748b';
                  const pct = ((sector.value / stocks.length) * 100).toFixed(0);
                  return (
                    <div key={i}>
                      <div className="flex justify-between items-center mb-1.5">
                        <div className="flex items-center gap-2">
                          <span style={{ backgroundColor: color }} className="w-3 h-3 rounded-full inline-block"></span>
                          <span className="text-sm font-medium text-slate-200">{sector.name}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-slate-400">{sector.value} {sector.value === 1 ? 'stock' : 'stocks'}</span>
                          <span className="text-sm font-bold text-white w-10 text-right">{pct}%</span>
                        </div>
                      </div>
                      <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${color}, ${color}88)` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Live Market Data */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2 sm:gap-3">
                <Zap className="text-yellow-400" size={22} />
                <h2 className="text-xl sm:text-2xl md:text-3xl font-bold">NSE Live Market</h2>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Clock size={14} />
                <span>Auto-refreshes every 60s</span>
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => (
                  <div key={i} className="glass-panel h-[120px] sm:h-[140px] animate-pulse bg-slate-800/80 rounded-xl"></div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
                {stocks.map(stock => {
                  const isPositive = stock.change_pct >= 0;
                  const isSelected = selectedStock?.symbol === stock.symbol;
                  return (
                    <div
                      key={stock.symbol}
                      onClick={() => handleStockClick(stock)}
                      className={`glass-panel p-3 sm:p-5 cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_8px_30px_rgba(0,0,0,0.3)] group relative overflow-hidden ${
                        isSelected ? 'ring-2 ring-blue-500 bg-slate-700/60' : 'hover:bg-slate-700/60'
                      }`}
                    >
                      <div className={`absolute top-0 right-0 w-20 h-20 rounded-full blur-2xl opacity-20 ${isPositive ? 'bg-green-500' : 'bg-red-500'}`}></div>
                      <div className="flex justify-between items-start mb-3 relative z-10">
                        <div>
                          <h3 className="text-base sm:text-xl font-bold leading-none truncate max-w-[120px] sm:max-w-[150px]">{stock.name}</h3>
                          <p className="text-[10px] sm:text-[11px] text-slate-500 mt-1">{stock.symbol}</p>
                        </div>
                        <div className={`p-1.5 rounded-full ${isPositive ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                          {isPositive ? <ArrowUpRight size={18} /> : <ArrowDownRight size={18} />}
                        </div>
                      </div>
                      <div className="flex flex-col relative z-10">
                        <span className="text-lg sm:text-2xl font-semibold tracking-wide">{formatINR(stock.price)}</span>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`text-sm font-bold ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
                            {isPositive ? '+' : ''}{stock.change_pct}%
                          </span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${isPositive ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                            {stock.sector}
                          </span>
                        </div>
                      </div>
                      <div className="absolute bottom-1 right-2 text-[10px] text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity">
                        Click for details →
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* ─── Inline Stock Detail Panel (shown below stocks on dashboard) ─── */}
          {selectedStock && (
            <section className="glass-panel p-0 overflow-hidden relative animate-in" id="stock-detail">
              {/* Header */}
              <div className="p-6 pb-4 border-b border-slate-700/50 flex justify-between items-center bg-slate-800/40">
                <div className="flex items-center gap-4">
                  <button
                    onClick={closeDetail}
                    className="p-2 rounded-lg hover:bg-slate-700 transition-colors text-slate-400 hover:text-white"
                  >
                    <ChevronLeft size={22} />
                  </button>
                  <div>
                    <h2 className="text-2xl font-bold flex items-center gap-3">
                      {detailData?.symbol || selectedStock.symbol}
                      {detailData && (
                        <span className={`text-sm px-2 py-0.5 rounded font-semibold ${detailData.change_pct >= 0 ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                          {detailData.change_pct >= 0 ? '+' : ''}{detailData.change_pct}%
                        </span>
                      )}
                    </h2>
                    <p className="text-sm text-slate-400 mt-0.5">{detailData?.name || selectedStock.name} · {detailData?.sector || selectedStock.sector}</p>
                  </div>
                </div>
                <button onClick={closeDetail} className="p-2 rounded-lg hover:bg-slate-700 transition-colors text-slate-400 hover:text-white">
                  <X size={22} />
                </button>
              </div>

              {detailLoading ? (
                <div className="flex flex-col items-center justify-center h-[300px] gap-4">
                  <div className="animate-spin rounded-full h-10 w-10 border-2 border-blue-500 border-t-transparent"></div>
                  <p className="text-slate-400">Fetching live data…</p>
                </div>
              ) : detailData ? (
                <div className="p-6 flex flex-col gap-6">
                  {/* Key Stats Row */}
                  <div className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-4">
                    <div className="bg-slate-800/60 rounded-lg p-3 sm:p-4 text-center">
                      <p className="text-[10px] sm:text-[11px] text-slate-500 uppercase tracking-wider mb-1">Current Price</p>
                      <p className="text-base sm:text-xl font-bold">{formatINR(detailData.price)}</p>
                    </div>
                    <div className="bg-slate-800/60 rounded-lg p-3 sm:p-4 text-center">
                      <p className="text-[10px] sm:text-[11px] text-slate-500 uppercase tracking-wider mb-1">Prev Close</p>
                      <p className="text-base sm:text-xl font-bold text-slate-300">{formatINR(detailData.prev_close)}</p>
                    </div>
                    <div className="bg-slate-800/60 rounded-lg p-3 sm:p-4 text-center">
                      <p className="text-[10px] sm:text-[11px] text-slate-500 uppercase tracking-wider mb-1">Day Range</p>
                      <p className="text-xs sm:text-lg font-semibold text-slate-300">{formatINR(detailData.day_low)} – {formatINR(detailData.day_high)}</p>
                    </div>
                    <div className="bg-slate-800/60 rounded-lg p-3 sm:p-4 text-center">
                      <p className="text-[10px] sm:text-[11px] text-slate-500 uppercase tracking-wider mb-1">Volume</p>
                      <p className="text-base sm:text-xl font-bold text-slate-300">{formatVolume(detailData.volume)}</p>
                    </div>
                  </div>

                  {/* Charts Row */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* 30-Day Price Chart — takes 2 cols */}
                    <div className="lg:col-span-2">
                      <h3 className="text-lg font-bold mb-3 flex items-center gap-2">
                        <TrendingUp size={18} className="text-blue-400" />
                        30-Day Price History
                      </h3>
                      <div className="h-[220px] sm:h-[300px] bg-slate-900/40 rounded-xl p-2 sm:p-3">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={detailData.history} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                            <defs>
                              <linearGradient id="colorClose" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor={detailData.change_pct >= 0 ? '#22c55e' : '#ef4444'} stopOpacity={0.4} />
                                <stop offset="95%" stopColor={detailData.change_pct >= 0 ? '#22c55e' : '#ef4444'} stopOpacity={0.02} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                            <XAxis dataKey="date" stroke="#475569" fontSize={11} tickLine={false} />
                            <YAxis stroke="#475569" fontSize={11} tickLine={false} domain={['dataMin - 20', 'dataMax + 20']} tickFormatter={v => `₹${v}`} />
                            <RechartsTooltip content={<CustomTooltip />} cursor={false} />
                            <Area type="monotone" dataKey="close" name="Close" stroke={detailData.change_pct >= 0 ? '#22c55e' : '#ef4444'} strokeWidth={2.5} fill="url(#colorClose)" dot={false} />
                            <Area type="monotone" dataKey="high" name="High" stroke="#3b82f6" strokeWidth={1} strokeDasharray="4 4" fill="none" dot={false} />
                            <Area type="monotone" dataKey="low" name="Low" stroke="#f59e0b" strokeWidth={1} strokeDasharray="4 4" fill="none" dot={false} />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Volume Chart — 1 col */}
                    <div>
                      <h3 className="text-lg font-bold mb-3 flex items-center gap-2">
                        <Volume2 size={18} className="text-purple-400" />
                        Volume (30 Days)
                      </h3>
                      <div className="h-[220px] sm:h-[300px] bg-slate-900/40 rounded-xl p-2 sm:p-3">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={detailData.history} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                            <XAxis dataKey="date" stroke="#475569" fontSize={10} tickLine={false} />
                            <YAxis stroke="#475569" fontSize={10} tickLine={false} tickFormatter={v => formatVolume(v)} />
                            <RechartsTooltip
                              cursor={false}
                              content={({ active, payload, label }) => {
                                if (!active || !payload?.length) return null;
                                return (
                                  <div style={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '10px', padding: '10px 14px', fontSize: '13px' }}>
                                    <p style={{ color: '#94a3b8', fontWeight: 600, marginBottom: 4, fontSize: 12 }}>{label}</p>
                                    <p style={{ color: '#fff', fontWeight: 600 }}>Volume: {formatVolume(payload[0].value)}</p>
                                  </div>
                                );
                              }}
                            />
                            <Bar dataKey="volume" name="Volume" fill="#8b5cf6" radius={[3, 3, 0, 0]} opacity={0.7} cursor="pointer" />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-10 text-center text-slate-500">Could not load stock data.</div>
              )}
            </section>
          )}
        </>
      ) : (
        /* ─── Locked state: user is NOT logged in ─── */
        <section className="glass-panel p-6 sm:p-12 flex flex-col items-center justify-center text-center border-dashed border-2 border-slate-700 min-h-[250px] sm:min-h-[300px]">
          <div className="bg-slate-800/80 p-5 rounded-full mb-6">
            <Lock size={48} className="text-slate-500" />
          </div>
          <h3 className="text-2xl font-bold mb-3 text-slate-300">Sign In Required</h3>
          <p className="text-slate-500 max-w-md mb-6">
            Create an account and log in to access live NSE market data, interactive stock charts, and AI-powered investment simulations.
          </p>
          <Link
            to="/auth"
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 rounded-xl font-bold text-white shadow-[0_0_15px_rgba(79,70,229,0.3)] transition-all hover:scale-105 active:scale-95"
          >
            <LogIn size={20} />
            Sign In / Create Account
          </Link>
        </section>
      )}
    </div>
  );
};

export default Home;
