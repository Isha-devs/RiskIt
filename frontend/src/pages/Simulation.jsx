import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { runSimulation } from '../api';
import { useAuth } from '../context/AuthContext';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer,
  LineChart, Line, AreaChart, Area, PieChart, Pie, Cell, RadialBarChart, RadialBar
} from 'recharts';
import { emailReport } from '../api';
import { Settings2, ShieldAlert, TrendingUp, TrendingDown, Info, Activity, IndianRupee, Target, Lock, LogIn, Send, CheckCircle } from 'lucide-react';

const formatINR = (val) => {
  if (val == null || isNaN(val)) return '₹0';
  return '₹' + Number(val).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const Simulation = () => {
  const [form, setForm] = useState({
    amount: 100000,
    time_period: 5,
    risk_level: 'Medium',
    portfolio_frequency: 'Neutral'
  });

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [activeInsightTab, setActiveInsightTab] = useState(0);

  const { user } = useAuth();
  const [emailing, setEmailing] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [emailError, setEmailError] = useState('');

  const handleEmailReport = async (dataOverride = null) => {
    const dataToSend = dataOverride || result;
    if (!user || emailing || !dataToSend) return;
    const payloadToSend = { ...dataToSend, inputs: form };
    setEmailing(true);
    setEmailError('');
    try {
      await emailReport(user.email, payloadToSend);
      setEmailSent(true);
      setTimeout(() => setEmailSent(false), 5000);
    } catch (e) {
      console.error(e);
      setEmailError(e.response?.data?.error || "Failed to send email. The email address might not exist.");
      setTimeout(() => setEmailError(''), 7000);
    } finally {
      setEmailing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await runSimulation(form);
      setResult(data);
      if (user && user.email) {
        handleEmailReport(data);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const getRiskColor = (cat) => {
    if (cat === 'Low') return 'text-risk-low bg-risk-low/20 border-risk-low/50';
    if (cat === 'Medium') return 'text-risk-med bg-risk-med/20 border-risk-med/50';
    return 'text-risk-high bg-risk-high/20 border-risk-high/50';
  };

  const getRiskGlowColor = (cat) => {
    if (cat === 'Low') return '#22c55e';
    if (cat === 'Medium') return '#eab308';
    return '#ef4444';
  };

  // Growth trajectory chart data
  const generateTrajectoryData = (res) => {
    const data = [];
    let currentVal = form.amount;
    let worstVal = form.amount;
    let bestVal = form.amount;

    for (let i = 0; i <= form.time_period; i++) {
      if (i === 0) {
        data.push({ year: `Year ${i}`, projected: currentVal, worstCase: worstVal, bestCase: bestVal });
        continue;
      }
      const yearlyGrowth = res.growth_pct / form.time_period;
      const yearlyLoss = res.loss_pct / form.time_period;

      currentVal = currentVal * (1 + yearlyGrowth / 100);
      worstVal = worstVal * (1 - yearlyLoss / 100);
      bestVal = bestVal * (1 + (yearlyGrowth * 1.3) / 100);

      data.push({
        year: `Year ${i}`,
        projected: Math.round(currentVal),
        worstCase: Math.round(worstVal),
        bestCase: Math.round(bestVal)
      });
    }
    return data;
  };

  // Profit vs Loss bar comparison
  const generateProfitLossData = (res) => [
    { name: 'Estimated Profit', value: res.estimated_profit, fill: '#22c55e' },
    { name: 'Estimated Loss', value: res.estimated_loss, fill: '#ef4444' }
  ];

  // Risk breakdown donut
  const generateRiskDonut = (res) => {
    const riskVal = res.risk_category === 'Low' ? 30 : res.risk_category === 'Medium' ? 60 : 90;
    return [
      { name: 'Risk', value: riskVal, fill: getRiskGlowColor(res.risk_category) },
      { name: 'Safe', value: 100 - riskVal, fill: '#1e293b' }
    ];
  };

  // Capital allocation breakdown
  const generateAllocationData = (res) => {
    const safe = res.risk_category === 'High' ? 20 : res.risk_category === 'Medium' ? 40 : 65;
    const mod = res.risk_category === 'High' ? 30 : res.risk_category === 'Medium' ? 35 : 25;
    const agg = 100 - safe - mod;
    return [
      { name: 'Conservative', value: safe, fill: '#22c55e' },
      { name: 'Moderate', value: mod, fill: '#eab308' },
      { name: 'Aggressive', value: agg, fill: '#ef4444' }
    ];
  };

  const trajectoryData = result ? generateTrajectoryData(result) : [];
  const profitLossData = result ? generateProfitLossData(result) : [];
  const riskDonutData = result ? generateRiskDonut(result) : [];
  const allocationData = result ? generateAllocationData(result) : [];

  return (
    <div className="flex-grow p-3 sm:p-4 lg:p-8 flex flex-col xl:flex-row gap-4 sm:gap-6 max-w-[1700px] mx-auto w-full">

      {/* ─── Input Form Column ─── */}
      <div className="w-full xl:w-[340px] flex-shrink-0 flex flex-col gap-4 sm:gap-6">
        <div className="glass-panel p-5 sm:p-6 md:p-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl"></div>

          <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-6 pb-3 sm:pb-4 border-b border-slate-700/50">
            <Settings2 className="text-blue-400" size={22} />
            <h2 className="text-lg sm:text-xl font-bold">Simulator Parameters</h2>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4 sm:gap-5 relative z-10">
            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-2">
                <span className="flex items-center gap-1"><IndianRupee size={14} /> Initial Investment (₹)</span>
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={form.amount}
                onChange={e => setForm({ ...form, amount: parseFloat(e.target.value) })}
                className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-4 py-3 focus:outline-none focus:border-blue-500 transition-colors text-lg"
                placeholder="₹1,00,000"
              />
              <p className="text-xs text-slate-500 mt-1">{formatINR(form.amount)}</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-2">Time Horizon</label>
              <input
                type="range"
                min="1" max="30"
                value={form.time_period}
                onChange={e => setForm({ ...form, time_period: parseInt(e.target.value) })}
                className="w-full accent-blue-500"
              />
              <div className="flex justify-between text-slate-400 text-xs mt-1">
                <span>1 Year</span>
                <span className="text-white font-bold text-sm">{form.time_period} Years</span>
                <span>30 Years</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-2">Risk Appetite</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { level: 'Low', color: 'green', emoji: '🛡️' },
                  { level: 'Medium', color: 'yellow', emoji: '⚖️' },
                  { level: 'High', color: 'red', emoji: '🔥' }
                ].map(({ level, color, emoji }) => (
                  <button
                    type="button"
                    key={level}
                    onClick={() => setForm({ ...form, risk_level: level })}
                    className={`py-2.5 rounded-lg text-sm font-bold border transition-all flex items-center justify-center gap-1 ${form.risk_level === level
                      ? `bg-${color === 'green' ? 'green' : color === 'yellow' ? 'yellow' : 'red'}-600/30 border-${color === 'green' ? 'green' : color === 'yellow' ? 'yellow' : 'red'}-500/50 text-white shadow-md`
                      : 'bg-slate-800/50 border-slate-600 text-slate-400 hover:border-slate-500'
                      }`}
                    style={form.risk_level === level ? { boxShadow: `0 0 12px ${getRiskGlowColor(level)}40` } : {}}
                  >
                    <span>{emoji}</span> {level}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-2">Portfolio Frequency</label>
              <select
                value={form.portfolio_frequency}
                onChange={e => setForm({ ...form, portfolio_frequency: e.target.value })}
                className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-4 py-3 focus:outline-none focus:border-blue-500 transition-colors"
              >
                <option value="Low">Low Activity (Buy & Hold)</option>
                <option value="Neutral">Neutral (Quarterly)</option>
                <option value="High">High Activity (Active Trading)</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-4 w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl font-bold text-lg shadow-[0_0_15px_rgba(79,70,229,0.3)] transition-all active:scale-[0.98] flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-6 w-6 border-2 border-white border-t-transparent"></div>
              ) : (
                <><Target size={20} /> Run AI Simulation</>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* ─── Output / Results Column ─── */}
      <div className="w-full flex flex-col gap-4 sm:gap-5 min-w-0">
        {result ? (
          <div>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
              <h2 className="text-xl sm:text-2xl font-bold">Simulation Results</h2>
              <div className="flex items-center gap-3 flex-wrap">
                {emailError && <span className="text-red-400 text-sm font-semibold">{emailError}</span>}
                <button
                  onClick={() => handleEmailReport()}
                  disabled={emailing || emailSent}
                  className={`flex items-center gap-2 px-4 py-2 border rounded-lg font-semibold text-sm transition-all ${
                    emailSent 
                    ? 'bg-green-600/30 border-green-500 text-green-400' 
                    : 'bg-slate-800 hover:bg-slate-700 border-slate-600 active:scale-95 text-white'
                  }`}
                >
                  {emailing ? (
                    <><div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div> Sending...</>
                  ) : emailSent ? (
                    <><CheckCircle size={16} /> Report Sent!</>
                  ) : (
                    <><Send size={16} /> Email Report</>
                  )}
                </button>
              </div>
            </div>
            
            <div id="report-content" className="flex flex-col gap-4 sm:gap-5 p-1 sm:p-2 rounded-xl bg-[#0f172a]">
              {/* Key Metric Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-2 sm:gap-4">
              <div className="glass-panel p-3 sm:p-5 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-16 h-16 bg-green-500/10 rounded-full blur-xl"></div>
                <div className="flex items-center gap-1 sm:gap-2 text-slate-400 mb-1 sm:mb-2 text-xs sm:text-sm"><TrendingUp size={14} /> Expected Growth</div>
                <div className="text-xl sm:text-3xl font-bold text-green-400">+{result.growth_pct}%</div>
              </div>
              <div className="glass-panel p-3 sm:p-5 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-16 h-16 bg-red-500/10 rounded-full blur-xl"></div>
                <div className="flex items-center gap-1 sm:gap-2 text-slate-400 mb-1 sm:mb-2 text-xs sm:text-sm"><TrendingDown size={14} /> Max Drawdown</div>
                <div className="text-xl sm:text-3xl font-bold text-red-500">-{result.loss_pct}%</div>
              </div>
              <div className="glass-panel p-3 sm:p-5 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-16 h-16 bg-green-500/10 rounded-full blur-xl"></div>
                <div className="flex items-center gap-1 sm:gap-2 text-slate-400 mb-1 sm:mb-2 text-xs sm:text-sm"><IndianRupee size={14} /> Est. Profit</div>
                <div className="text-lg sm:text-2xl font-bold text-green-400">{formatINR(result.estimated_profit)}</div>
              </div>
              <div className="glass-panel p-3 sm:p-5 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-16 h-16 bg-red-500/10 rounded-full blur-xl"></div>
                <div className="flex items-center gap-1 sm:gap-2 text-slate-400 mb-1 sm:mb-2 text-xs sm:text-sm"><TrendingDown size={14} /> Est. Loss</div>
                <div className="text-lg sm:text-2xl font-bold text-red-400">{formatINR(result.estimated_loss)}</div>
              </div>
              <div className={`glass-panel p-3 sm:p-5 border relative overflow-hidden col-span-2 lg:col-span-1 ${getRiskColor(result.risk_category)}`}>
                <div className="flex items-center gap-1 sm:gap-2 font-semibold mb-1 sm:mb-2 text-xs sm:text-sm"><ShieldAlert size={14} /> Risk Profile</div>
                <div className="text-xl sm:text-3xl font-bold">{result.risk_category}</div>
              </div>
            </div>

            {/* AI Insight (Visual Redesign) */}
            <div className="flex flex-col gap-4 mt-2">
              <div className="flex items-center gap-2 mb-1">
                <div className="bg-gradient-to-r from-indigo-500 to-blue-500 text-[11px] px-2.5 py-1 rounded font-bold text-white tracking-widest uppercase shadow-[0_0_10px_rgba(99,102,241,0.5)]">
                  Simulated AI Insight
                </div>
                <div className="h-px flex-1 bg-gradient-to-r from-indigo-500/50 to-transparent"></div>
              </div>
              
              <div className="glass-panel p-6 sm:p-8 bg-gradient-to-br from-slate-800/80 to-slate-900/40 border-l-4 border-indigo-500 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-[0.03] pointer-events-none"><Info size={120} /></div>
                <p className="text-white text-xl sm:text-2xl font-bold leading-snug tracking-wide relative z-10 flex items-start gap-4">
                  <span className="text-5xl text-indigo-400 opacity-50 mt-[-10px]">"</span>
                  {typeof result.ai_insight === 'string' ? result.ai_insight : result.ai_insight.summary}
                </p>
              </div>

              {typeof result.ai_insight === 'object' && result.ai_insight.sections && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {result.ai_insight.sections.map((section, idx) => {
                     let Icon = Info;
                     let colorClass = "text-blue-400";
                     let bgClass = "bg-blue-400/10";
                     if (section.type === 'risk' || section.title.includes('Risk')) { colorClass = "text-red-400"; bgClass = "bg-red-400/10"; Icon = ShieldAlert; }
                     if (section.type === 'growth' || section.title.includes('Growth')) { colorClass = "text-green-400"; bgClass = "bg-green-400/10"; Icon = TrendingUp; }
                     if (section.type === 'strategy' || section.title.includes('Strategy') || section.title.includes('ML')) { colorClass = "text-purple-400"; bgClass = "bg-purple-400/10"; Icon = Target; }
                     if (section.type === 'methodology' || section.title.includes('Calculated') || section.title.includes('Methodology')) { colorClass = "text-slate-400"; bgClass = "bg-slate-400/10"; Icon = Settings2; }

                     return (
                      <div key={idx} className="glass-panel p-5 sm:p-6 hover:border-slate-500 transition-colors group relative overflow-hidden flex flex-col justify-center">
                        <div className={`absolute top-0 right-0 w-24 h-24 rounded-bl-full ${bgClass} opacity-20 group-hover:opacity-40 transition-opacity`}></div>
                        <h4 className="font-bold text-base sm:text-lg mb-3 flex items-center gap-2 relative z-10">
                          <Icon size={18} className={colorClass} />
                          {section.title}
                        </h4>
                        <p className="text-slate-200 text-sm sm:text-[15px] font-medium leading-relaxed tracking-wide relative z-10">
                          {section.content}
                        </p>
                      </div>
                     );
                  })}
                </div>
              )}
            </div>

            {/* Charts Row 1: Trajectory + Profit vs Loss */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-5">
              {/* Growth Trajectory — 2 cols */}
              <div className="glass-panel p-4 sm:p-6 lg:col-span-2 flex flex-col">
                <h3 className="text-base sm:text-lg font-bold mb-3 sm:mb-4 flex items-center gap-2">
                  <TrendingUp size={18} className="text-blue-400" />
                  Portfolio Growth Trajectory
                </h3>
                <div className="h-[220px] sm:h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trajectoryData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                      <defs>
                        <linearGradient id="gradProj" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02} />
                        </linearGradient>
                        <linearGradient id="gradBest" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#22c55e" stopOpacity={0.2} />
                          <stop offset="95%" stopColor="#22c55e" stopOpacity={0.01} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                      <XAxis dataKey="year" stroke="#64748b" fontSize={12} />
                      <YAxis stroke="#64748b" fontSize={11} tickFormatter={val => `₹${(val / 1000).toFixed(0)}k`} />
                      <RechartsTooltip
                        cursor={false}
                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '10px', color: '#fff', fontSize: '13px' }}
                        formatter={(value, name) => [formatINR(value), name]}
                        labelStyle={{ color: '#94a3b8', fontWeight: 600, marginBottom: 4 }}
                        itemStyle={{ padding: '2px 0' }}
                      />
                      <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                      <Area type="monotone" dataKey="bestCase" name="Best Case" stroke="#22c55e" strokeWidth={2} fill="url(#gradBest)" dot={false} />
                      <Area type="monotone" dataKey="projected" name="Projected" stroke="#3b82f6" strokeWidth={3} fill="url(#gradProj)" dot={false} />
                      <Line type="monotone" dataKey="worstCase" name="Worst Case" stroke="#ef4444" strokeWidth={2} strokeDasharray="6 4" dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Profit vs Loss Bar */}
              <div className="glass-panel p-4 sm:p-6 flex flex-col">
                <h3 className="text-base sm:text-lg font-bold mb-3 sm:mb-4 flex items-center gap-2">
                  <IndianRupee size={18} className="text-yellow-400" />
                  Profit vs Loss
                </h3>
                <div className="h-[220px] sm:h-[280px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={profitLossData} margin={{ top: 10, right: 10, left: 10, bottom: 5 }} barCategoryGap="30%">
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                      <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                      <YAxis stroke="#64748b" fontSize={11} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} />
                      <RechartsTooltip
                        cursor={false}
                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '10px', color: '#fff' }}
                        formatter={(value, name, props) => [formatINR(value), props.payload.name]}
                        labelStyle={{ color: '#94a3b8', fontWeight: 600, marginBottom: 4 }}
                      />
                      <Bar dataKey="value" radius={[6, 6, 0, 0]} cursor="pointer">
                        {profitLossData.map((entry, i) => (
                          <Cell key={i} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Charts Row 2: Risk Donut + Capital Allocation */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-5">
              {/* Risk Score Donut */}
              <div className="glass-panel p-4 sm:p-6 flex flex-col items-center">
                <h3 className="text-lg font-bold mb-2 flex items-center gap-2 self-start">
                  <ShieldAlert size={18} className="text-yellow-400" />
                  Risk Score
                </h3>
                <div className="h-[220px] w-full relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={riskDonutData}
                        cx="50%"
                        cy="50%"
                        innerRadius={65}
                        outerRadius={85}
                        startAngle={180}
                        endAngle={0}
                        dataKey="value"
                        stroke="none"
                      >
                        {riskDonutData.map((entry, i) => (
                          <Cell key={i} fill={entry.fill} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none" style={{ top: '-20px' }}>
                    <span className="text-4xl font-extrabold" style={{ color: getRiskGlowColor(result.risk_category) }}>
                      {result.risk_category === 'Low' ? '30' : result.risk_category === 'Medium' ? '60' : '90'}
                    </span>
                    <span className="text-xs text-slate-400 uppercase tracking-widest">/ 100</span>
                  </div>
                </div>
                <p className="text-sm text-slate-400 text-center mt-1">
                  {result.risk_category === 'Low' && 'Low risk — suitable for conservative investors'}
                  {result.risk_category === 'Medium' && 'Moderate risk — balanced growth approach'}
                  {result.risk_category === 'High' && 'High risk — aggressive growth, high volatility'}
                </p>
              </div>

              {/* Capital Allocation Pie */}
              <div className="glass-panel p-4 sm:p-6 flex flex-col">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <Target size={18} className="text-purple-400" />
                  Suggested Allocation
                </h3>
                <div className="h-[220px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={allocationData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={85}
                        cornerRadius={6}
                        paddingAngle={5}
                        dataKey="value"
                        stroke="none"
                      >
                        {allocationData.map((entry, i) => (
                          <Cell key={i} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', color: '#94a3b8' }} />
                      <RechartsTooltip
                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '10px', color: '#fff' }}
                        formatter={(value, name) => [`${value}%`, name]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Summary Table */}
            <div className="glass-panel p-3 sm:p-6">
              <h3 className="text-base sm:text-lg font-bold mb-3 sm:mb-4">📊 Simulation Summary</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left border-b border-slate-700/60">
                      <th className="py-3 px-4 text-slate-400 font-medium">Metric</th>
                      <th className="py-3 px-4 text-slate-400 font-medium">Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-slate-800/50 hover:bg-slate-800/30">
                      <td className="py-3 px-4">Investment Amount</td>
                      <td className="py-3 px-4 font-semibold">{formatINR(form.amount)}</td>
                    </tr>
                    <tr className="border-b border-slate-800/50 hover:bg-slate-800/30">
                      <td className="py-3 px-4">Time Horizon</td>
                      <td className="py-3 px-4 font-semibold">{form.time_period} Years</td>
                    </tr>
                    <tr className="border-b border-slate-800/50 hover:bg-slate-800/30">
                      <td className="py-3 px-4">Estimated Profit</td>
                      <td className="py-3 px-4 font-bold text-green-400">{formatINR(result.estimated_profit)}</td>
                    </tr>
                    <tr className="border-b border-slate-800/50 hover:bg-slate-800/30">
                      <td className="py-3 px-4">Potential Loss</td>
                      <td className="py-3 px-4 font-bold text-red-400">{formatINR(result.estimated_loss)}</td>
                    </tr>
                    <tr className="border-b border-slate-800/50 hover:bg-slate-800/30">
                      <td className="py-3 px-4">Final Projected Value</td>
                      <td className="py-3 px-4 font-bold text-blue-400">{formatINR(form.amount + result.estimated_profit)}</td>
                    </tr>
                    <tr className="hover:bg-slate-800/30">
                      <td className="py-3 px-4">Risk Category</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-1 rounded text-xs font-bold ${getRiskColor(result.risk_category)}`}>
                          {result.risk_category}
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
        ) : (
          <div className="glass-panel p-6 sm:p-10 flex-grow flex flex-col items-center justify-center text-slate-500 border-dashed border-2 border-slate-700 min-h-[300px] sm:min-h-[500px]">
            <Activity size={48} className="sm:hidden mb-4 opacity-50 animate-pulse" />
            <Activity size={64} className="hidden sm:block mb-4 opacity-50 animate-pulse" />
            <h3 className="text-xl sm:text-2xl font-semibold mb-2">No Data Yet</h3>
            <p className="text-center text-sm sm:text-base max-w-md">Configure your investment parameters and run the AI simulation to see projected growth, risk analysis, and detailed charts.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Simulation;
