import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  TrendingUp,
  Info
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { weeklyAdherenceData } from '../../data/history';

export const HistoryPage: React.FC = () => {
  const { historyEvents, patient } = useApp();
  const [filterPeriod, setFilterPeriod] = useState<'Today' | '7 Days' | '30 Days'>('7 Days');
  const [actionFilter, setActionFilter] = useState<'All' | 'Taken' | 'Missed' | 'Snoozed' | 'Refilled'>('All');

  const filteredEvents = historyEvents.filter(ev => {
    if (actionFilter !== 'All' && ev.action !== actionFilter) return false;
    if (filterPeriod === 'Today') return ev.timestamp.toLowerCase().includes('today');
    return true;
  });

  return (
    <div className="space-y-6 text-left max-w-5xl mx-auto animate-fade-up">
      
      {/* Header */}
      <div className="medrag-card p-6 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              Medication Activity & Logs
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F0FDFA] text-[#0F766E] dark:bg-[#102238] dark:text-[#2DD4BF] border border-[#CCFBF1] dark:border-[#1E3348]">
              {historyEvents.length} Events Logged
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] mt-1">
            Historical log of taken, missed, snoozed, and refilled medication events for {patient.name}.
          </p>
        </div>

        {/* Date Filters */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F7FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#1E3348] text-xs font-semibold">
          {(['Today', '7 Days', '30 Days'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setFilterPeriod(tab)}
              className={`px-3.5 py-1.5 rounded-lg transition-colors ${
                filterPeriod === tab
                  ? 'bg-white dark:bg-[#0B1728] text-[#0F766E] dark:text-[#2DD4BF] shadow-sm font-bold border border-[#E2E8F0] dark:border-[#1E3348]'
                  : 'text-[#64748B] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Adherence / Activity Trend Chart */}
      <div className="medrag-card p-6 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#16A34A]" />
              Medication Activity Trend (Demo Data)
            </h3>
            <p className="text-xs text-[#64748B] dark:text-[#CBD5E1]">
              Demonstrates consistent scheduled dose acknowledgment over time.
            </p>
          </div>
          <span className="text-xs font-bold text-[#16A34A] dark:text-[#22c55e] bg-[#DCFCE7] dark:bg-[#16A34A]/20 px-2.5 py-1 rounded-full border border-[#16A34A]/30">
            94% Average Activity Rate
          </span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={weeklyAdherenceData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="adherenceColor" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0F766E" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#14B8A6" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.15} />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} domain={[0, 100]} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0F172A',
                  borderRadius: '12px',
                  color: '#fff',
                  fontSize: '12px',
                  border: 'none'
                }}
                formatter={(val) => [`${val}%`, 'Daily Activity']}
              />
              <Area
                type="monotone"
                dataKey="adherence"
                stroke="#0F766E"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#adherenceColor)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-[#64748B] dark:text-[#CBD5E1]">
          <Info className="w-3.5 h-3.5" />
          <span>Note: Terminology is designated as "Medication Activity" for demo purposes and does not assert clinical trials.</span>
        </div>
      </div>

      {/* Action Filters Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-semibold">
          {(['All', 'Taken', 'Missed', 'Snoozed', 'Refilled'] as const).map(act => (
            <button
              key={act}
              onClick={() => setActionFilter(act)}
              className={`px-3 py-1.5 rounded-xl border transition-colors ${
                actionFilter === act
                  ? 'bg-[#0F766E] text-white border-transparent shadow-sm'
                  : 'bg-white dark:bg-[#0B1728] text-[#475569] dark:text-[#CBD5E1] border-[#E2E8F0] dark:border-[#1E3348] hover:bg-[#F0FDFA]'
              }`}
            >
              {act}
            </button>
          ))}
        </div>
      </div>

      {/* Events Timeline List */}
      <div className="medrag-card rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
        {filteredEvents.map(ev => {
          const isTaken = ev.action === 'Taken';
          const isMissed = ev.action === 'Missed';
          const isSnoozed = ev.action === 'Snoozed';

          return (
            <div
              key={ev.id}
              className="p-5 hover:bg-[#F0FDFA]/50 dark:hover:bg-[#102238]/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
                    isTaken
                      ? 'bg-[#DCFCE7] text-[#16A34A] dark:bg-[#16A34A]/20 dark:text-[#22c55e] border-[#16A34A]/30'
                      : isMissed
                      ? 'bg-[#FEE2E2] text-[#DC2626] dark:bg-[#DC2626]/20 dark:text-[#f87171] border-[#DC2626]/30'
                      : isSnoozed
                      ? 'bg-[#FEF3C7] text-[#D97706] dark:bg-[#D97706]/20 dark:text-[#fbbf24] border-[#D97706]/30'
                      : 'bg-[#F0FDFA] text-[#0F766E] dark:bg-[#102238] dark:text-[#2DD4BF] border-[#CCFBF1] dark:border-[#1E3348]'
                  }`}
                >
                  {isTaken ? (
                    <CheckCircle2 className="w-5 h-5 stroke-[1.75]" />
                  ) : isMissed ? (
                    <XCircle className="w-5 h-5 stroke-[1.75]" />
                  ) : isSnoozed ? (
                    <Clock className="w-5 h-5 stroke-[1.75]" />
                  ) : (
                    <RefreshCw className="w-5 h-5 stroke-[1.75]" />
                  )}
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#64748B] dark:text-[#CBD5E1]">
                      {ev.timestamp}
                    </span>
                    <span
                      className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${
                        isTaken
                          ? 'bg-[#DCFCE7] text-[#16A34A] dark:bg-[#16A34A]/30 dark:text-[#22c55e] border-[#16A34A]/30'
                          : isMissed
                          ? 'bg-[#FEE2E2] text-[#DC2626] dark:bg-[#DC2626]/30 dark:text-[#f87171] border-[#DC2626]/30'
                          : isSnoozed
                          ? 'bg-[#FEF3C7] text-[#D97706] dark:bg-[#D97706]/30 dark:text-[#fbbf24] border-[#D97706]/30'
                          : 'bg-[#F0FDFA] text-[#0F766E] dark:bg-[#102238] dark:text-[#2DD4BF] border-[#CCFBF1] dark:border-[#1E3348]'
                      }`}
                    >
                      {ev.action}
                    </span>
                  </div>

                  <h4 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">
                    {ev.medicationName}
                  </h4>

                  {ev.notes && (
                    <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-0.5">
                      {ev.notes}
                    </p>
                  )}
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className="text-xs text-[#64748B] dark:text-[#CBD5E1] block">Logged By</span>
                <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {ev.recordedBy}
                </span>
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
};
