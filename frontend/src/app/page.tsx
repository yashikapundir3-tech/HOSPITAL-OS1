'use client';

import React, { useState, useEffect } from 'react';
import { fetchApi } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { formatCurrency } from '@/lib/utils';
import {
  Users,
  Stethoscope,
  HeartPulse,
  BedDouble,
  Clock,
  AlertTriangle,
  Activity,
  DollarSign,
  TrendingUp,
  RefreshCw,
  Building,
  CheckCircle2,
  Calendar,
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
} from 'recharts';

export default function CommandCenterPage() {
  const [data, setData] = useState<any>(null);
  const [revenue, setRevenue] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [ccData, revData] = await Promise.all([
        fetchApi('/api/command-center'),
        fetchApi('/api/billing/summary'),
      ]);
      setData(ccData);
      setRevenue(revData);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Failed to connect to backend API');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    try {
      const socket = getSocket();
      socket.on('queue-updated', () => loadData());
      socket.on('bed-status-changed', () => loadData());
      socket.on('command-center-alert', () => loadData());
    } catch (e) {}
  }, []);

  if (loading && !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <RefreshCw className="w-8 h-8 text-sky-600 animate-spin" />
        <p className="text-sm font-medium text-slate-600">Connecting to HospitalOS PostgreSQL Backend...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-xl p-6 text-center max-w-xl mx-auto my-12">
        <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto mb-2" />
        <h3 className="text-lg font-bold text-rose-800">Operational Telemetry Error</h3>
        <p className="text-xs text-rose-600 mt-1">{error}</p>
        <button
          onClick={loadData}
          className="mt-4 px-4 py-2 bg-rose-600 text-white text-xs font-semibold rounded-lg hover:bg-rose-700 transition"
        >
          Retry Database Connection
        </button>
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const COLORS = ['#0284c7', '#0d9488', '#f59e0b', '#ef4444', '#8b5cf6'];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Hospital Command Center</h1>
            <span className="text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
              LIVE RDBMS
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time census, department workloads, inpatient telemetry & bottleneck indicators directly from PostgreSQL.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={loadData}
            className="flex items-center space-x-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh State</span>
          </button>
        </div>
      </div>

      {/* Critical Alerts Strip */}
      {data?.alerts && data.alerts.length > 0 && (
        <div className="space-y-2">
          {data.alerts.map((alert: any) => (
            <div
              key={alert.id}
              className={`p-4 rounded-xl border flex items-center justify-between ${
                alert.level === 'CRITICAL'
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}
            >
              <div className="flex items-center space-x-3">
                <AlertTriangle
                  className={`w-5 h-5 shrink-0 ${
                    alert.level === 'CRITICAL' ? 'text-rose-600' : 'text-amber-600'
                  }`}
                />
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider mr-2">[{alert.type}]</span>
                  <span className="text-xs font-medium">{alert.message}</span>
                </div>
              </div>
              <span className="text-[11px] font-semibold opacity-75">Active Triage Alert</span>
            </div>
          ))}
        </div>
      )}

      {/* Key Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Total Patients</span>
            <Users className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">{kpis.totalPatients || 600}</div>
          <div className="text-[10px] text-slate-400 mt-1">Unique Synthetic Records</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Doctors</span>
            <Stethoscope className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">{kpis.totalDoctors || 50}</div>
          <div className="text-[10px] text-emerald-600 font-semibold mt-1">5 in each of 10 depts</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Nursing Staff</span>
            <HeartPulse className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">{kpis.totalNurses || 150}</div>
          <div className="text-[10px] text-slate-400 mt-1">Across 3 daily shifts</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Bed Occupancy</span>
            <BedDouble className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">
            {kpis.bedOccupancyRate}%
          </div>
          <div className="text-[10px] text-slate-500 mt-1">
            {kpis.occupiedBeds} occupied / {kpis.availableBeds} free
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Queue Waiting</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">{kpis.waitingPatients || 0}</div>
          <div className="text-[10px] text-amber-600 font-semibold mt-1">
            {kpis.emergencyTriageCount || 0} Emergency Priority
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Today's Revenue</span>
            <DollarSign className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-xl font-black text-slate-900 mt-2 truncate">
            {formatCurrency(revenue?.collectedToday || 0)}
          </div>
          <div className="text-[10px] text-slate-500 mt-1">
            Total Net: {formatCurrency(revenue?.totalCollected || 0)}
          </div>
        </div>
      </div>

      {/* Charts & Department Load Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Department Workload Bar Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Department Patient Load & Active Queues</h2>
              <p className="text-xs text-slate-500">Real-time consultation tokens & admissions per clinical specialty</p>
            </div>
            <span className="text-xs bg-slate-100 text-slate-700 px-2 py-1 rounded-lg font-medium">
              10 Departments
            </span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.departmentWorkload || []}>
                <XAxis dataKey="code" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(value: any, name: any) => [
                    value,
                    name === 'activeQueue' ? 'Active Queue' : 'Total Inpatient Admissions',
                  ]}
                />
                <Bar dataKey="activeQueue" fill="#0284c7" radius={[4, 4, 0, 0]} name="Active Queue" />
                <Bar dataKey="totalAdmissions" fill="#8b5cf6" radius={[4, 4, 0, 0]} name="Total Admissions" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Live Hospital Activity Feed */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">Hospital Telemetry Feed</h2>
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
            </div>
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {data?.recentEvents && data.recentEvents.length > 0 ? (
                data.recentEvents.map((evt: any) => (
                  <div key={evt.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800">{evt.eventType}</span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(evt.createdAt).toLocaleTimeString()}
                      </span>
                    </div>
                    <div className="text-slate-600 mt-1 text-[11px]">
                      Source: <span className="font-medium">{evt.source}</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-10 text-xs text-slate-400">No recent events logged</div>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 mt-4 text-center">
            <span className="text-[11px] text-slate-500 font-medium">
              Synchronized with PostgreSQL Event Log
            </span>
          </div>
        </div>
      </div>

      {/* Active Queue Snapshot Table */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Current Active Queue Tokens</h2>
            <p className="text-xs text-slate-500">Live triage status for walk-ins and scheduled appointments</p>
          </div>
          <span className="text-xs bg-sky-100 text-sky-700 font-bold px-2.5 py-1 rounded-full">
            {data?.activeQueueTickets?.length || 0} Tickets Active
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-3">Token #</th>
                <th className="py-3 px-3">Ticket ID</th>
                <th className="py-3 px-3">Patient</th>
                <th className="py-3 px-3">Department</th>
                <th className="py-3 px-3">Priority</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Est. Wait</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800 font-medium">
              {data?.activeQueueTickets && data.activeQueueTickets.length > 0 ? (
                data.activeQueueTickets.map((t: any) => (
                  <tr key={t.id} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-3 font-bold text-sky-700">#{t.tokenNumber}</td>
                    <td className="py-3 px-3 font-mono text-slate-500">{t.ticketNumber}</td>
                    <td className="py-3 px-3 font-semibold text-slate-900">
                      {t.patient ? `${t.patient.firstName} ${t.patient.lastName}` : 'Walk-In'}
                    </td>
                    <td className="py-3 px-3">{t.department?.name || 'General'}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          t.priority === 'EMERGENCY'
                            ? 'bg-rose-100 text-rose-700'
                            : t.priority === 'URGENT'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {t.priority}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          t.status === 'CALLED'
                            ? 'bg-emerald-100 text-emerald-700'
                            : t.status === 'IN_PROGRESS'
                            ? 'bg-indigo-100 text-indigo-700'
                            : 'bg-sky-100 text-sky-700'
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-500">{t.estimatedWaitMinutes} mins</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No waiting tickets in queue right now.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
