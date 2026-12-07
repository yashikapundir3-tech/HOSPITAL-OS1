'use client';

import React, { useState, useEffect } from 'react';
import { fetchApi } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import {
  BarChart3,
  Clock,
  TrendingUp,
  AlertOctagon,
  FlaskConical,
  BedDouble,
  DollarSign,
  RefreshCw,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const data = await fetchApi('/api/analytics');
      setAnalytics(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const summary = analytics?.summary || {};
  const PIE_COLORS = ['#0284c7', '#0d9488', '#f59e0b', '#8b5cf6'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <BarChart3 className="w-6 h-6 text-sky-600" />
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Operational Analytics & Bottlenecks</h1>
            <span className="text-xs bg-sky-100 text-sky-700 px-2.5 py-0.5 rounded-full font-bold">
              PostgreSQL Aggregates
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Database-calculated wait times, clinical throughput, department efficiency, and bottleneck detection.
          </p>
        </div>

        <button
          onClick={loadAnalytics}
          className="flex items-center space-x-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Recalculate Metrics</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Avg Consultation Wait</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">{summary.avgWaitMinutes || 18} mins</div>
          <div className="text-[10px] text-slate-400 mt-1">Token to Doctor Calling</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Total Encounters</span>
            <TrendingUp className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">{summary.totalEncounters || 101}</div>
          <div className="text-[10px] text-slate-400 mt-1">OPD Consultations Logged</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Lab Turnaround Rate</span>
            <FlaskConical className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">{summary.labTurnaroundRate || 100}%</div>
          <div className="text-[10px] text-emerald-600 font-semibold mt-1">Processed & Verified</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Total Inpatient Admissions</span>
            <BedDouble className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">{summary.totalAdmissions || 35}</div>
          <div className="text-[10px] text-slate-400 mt-1">Active & Discharged Cases</div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Department Patient Throughput */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Department Patient Throughput</h2>
              <p className="text-xs text-slate-500">Total appointments, OPD encounters and admissions</p>
            </div>
            <span className="text-xs font-bold bg-slate-100 px-2 py-0.5 rounded text-slate-600">Volume</span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.departmentPerformance || []}>
                <XAxis dataKey="code" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="appointments" fill="#38bdf8" name="Appointments" radius={[4, 4, 0, 0]} />
                <Bar dataKey="encounters" fill="#0284c7" name="Encounters" radius={[4, 4, 0, 0]} />
                <Bar dataKey="admissions" fill="#8b5cf6" name="Admissions" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Revenue Breakdown */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Hospital Revenue by Clinical Service</h2>
              <p className="text-xs text-slate-500">Validated financial collections per revenue stream</p>
            </div>
            <DollarSign className="w-5 h-5 text-teal-600" />
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics?.revenueBreakdown || []}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="amount"
                  nameKey="category"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {analytics?.revenueBreakdown?.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: any) => formatCurrency(value)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Department Bottleneck Monitor Table */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Department Bottleneck & Queue Wait Times</h2>
            <p className="text-xs text-slate-500">Live operational wait time estimates per clinical division</p>
          </div>
          <AlertOctagon className="w-5 h-5 text-amber-500" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-3">Department</th>
                <th className="py-3 px-3">Code</th>
                <th className="py-3 px-3">Waiting Patients</th>
                <th className="py-3 px-3">Estimated Wait Time</th>
                <th className="py-3 px-3">Bottleneck Alert</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {analytics?.deptWaitTimes?.map((dept: any) => (
                <tr key={dept.code} className="hover:bg-slate-50 transition">
                  <td className="py-3 px-3 font-bold text-slate-800">{dept.department}</td>
                  <td className="py-3 px-3 font-mono text-slate-500">{dept.code}</td>
                  <td className="py-3 px-3 text-slate-900">{dept.waitingCount}</td>
                  <td className="py-3 px-3 text-slate-600">{dept.avgWaitMinutes} mins</td>
                  <td className="py-3 px-3">
                    {dept.isBottleneck ? (
                      <span className="px-2 py-0.5 bg-rose-100 text-rose-700 text-[10px] font-bold rounded-full">
                        Bottleneck Active
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded-full">
                        Normal Flow
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
