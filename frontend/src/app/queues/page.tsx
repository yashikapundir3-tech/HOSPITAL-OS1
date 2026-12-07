'use client';

import React, { useState, useEffect } from 'react';
import { fetchApi } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import {
  ListOrdered,
  Volume2,
  PhoneCall,
  CheckCircle2,
  Clock,
  AlertTriangle,
  User,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';

export default function QueuesPage() {
  const [queues, setQueues] = useState<any[]>([]);
  const [selectedDeptId, setSelectedDeptId] = useState<string>('');
  const [deptQueue, setDeptQueue] = useState<any>(null);
  const [departments, setDepartments] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [announcement, setAnnouncement] = useState<string | null>(null);
  const [showWalkInModal, setShowWalkInModal] = useState(false);

  const [walkInData, setWalkInData] = useState({
    patientId: '',
    departmentId: '',
    doctorId: '',
    priority: 'NORMAL',
  });

  const loadAll = async () => {
    try {
      const [allQ, depts, pts, docs] = await Promise.all([
        fetchApi('/api/queues'),
        fetchApi('/api/departments'),
        fetchApi('/api/patients?limit=20'),
        fetchApi('/api/doctors'),
      ]);
      setQueues(allQ);
      setDepartments(depts);
      setPatients(pts.data);
      setDoctors(docs);

      const defaultDept = selectedDeptId || (depts.length > 0 ? depts[0].id : '');
      setSelectedDeptId(defaultDept);
      if (defaultDept) {
        const dq = await fetchApi(`/api/queues/department/${defaultDept}`);
        setDeptQueue(dq);
        setWalkInData((prev) => ({
          ...prev,
          departmentId: defaultDept,
          patientId: pts.data[0]?.id || '',
        }));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();

    try {
      const socket = getSocket();
      socket.on('queue-updated', () => loadAll());
      socket.on('doctor-called-patient', (call: any) => {
        setAnnouncement(
          `Token #${call.tokenNumber} (${call.patientName}) called to ${call.roomNumber} by ${call.doctorName}!`,
        );
        setTimeout(() => setAnnouncement(null), 8000);
      });
    } catch (e) {}
  }, []);

  const selectDepartment = async (deptId: string) => {
    setSelectedDeptId(deptId);
    try {
      const dq = await fetchApi(`/api/queues/department/${deptId}`);
      setDeptQueue(dq);
    } catch (e) {
      console.error(e);
    }
  };

  const handleCallNext = async (ticketId: string) => {
    const deptDoc = doctors.find((d) => d.departmentId === selectedDeptId) || doctors[0];
    try {
      await fetchApi(`/api/queues/ticket/${ticketId}/call`, {
        method: 'PUT',
        body: JSON.stringify({ doctorId: deptDoc.id }),
      });
      selectDepartment(selectedDeptId);
    } catch (err: any) {
      alert(`Call Error: ${err.message}`);
    }
  };

  const handleUpdateStatus = async (ticketId: string, status: string) => {
    try {
      await fetchApi(`/api/queues/ticket/${ticketId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      selectDepartment(selectedDeptId);
    } catch (err: any) {
      alert(`Status Error: ${err.message}`);
    }
  };

  const handleWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const ticket = await fetchApi('/api/queues/ticket', {
        method: 'POST',
        body: JSON.stringify(walkInData),
      });
      setShowWalkInModal(false);
      selectDepartment(selectedDeptId);
      alert(`Walk-In Ticket Issued: #${ticket.tokenNumber} (${ticket.ticketNumber})`);
    } catch (err: any) {
      alert(`Walk-In Error: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Real-Time Announcement Banner */}
      {announcement && (
        <div className="bg-emerald-600 text-white p-4 rounded-2xl shadow-xl flex items-center justify-between animate-bounce">
          <div className="flex items-center space-x-3">
            <Volume2 className="w-6 h-6 animate-pulse" />
            <span className="font-bold text-sm tracking-wide">{announcement}</span>
          </div>
          <span className="text-xs bg-emerald-700 px-2 py-1 rounded font-semibold uppercase">Live Call</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <ListOrdered className="w-6 h-6 text-sky-600" />
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Real-Time Queue Management</h1>
            <span className="text-xs bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full font-bold">
              Automated Token Calling
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Live queue monitors, doctor calling audio simulation, priority triage, and walk-in ticket issuing.
          </p>
        </div>

        <button
          onClick={() => setShowWalkInModal(true)}
          className="flex items-center space-x-2 bg-sky-600 hover:bg-sky-700 text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow-md shadow-sky-600/20 transition"
        >
          <Plus className="w-4 h-4" />
          <span>Issue Walk-In Token</span>
        </button>
      </div>

      {/* Department Selector Tabs */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-2">
        {departments.map((d) => (
          <button
            key={d.id}
            onClick={() => selectDepartment(d.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
              selectedDeptId === d.id
                ? 'bg-slate-900 text-white shadow-md'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {d.name} ({d.code})
          </button>
        ))}
      </div>

      {/* Queue Board */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Currently Called / In-Consultation Spotlight */}
        <div className="bg-gradient-to-br from-sky-600 to-indigo-700 text-white p-6 rounded-2xl shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-sky-200 text-xs font-bold uppercase tracking-wider mb-4">
              <span>Now Calling</span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            </div>

            {deptQueue?.currentTicket ? (
              <div className="space-y-3">
                <div className="text-5xl font-black tracking-tight">
                  #{deptQueue.currentTicket.tokenNumber}
                </div>
                <div className="font-mono text-xs text-sky-200">
                  {deptQueue.currentTicket.ticketNumber}
                </div>
                <div className="pt-2 border-t border-sky-500/50">
                  <div className="text-lg font-bold">
                    {deptQueue.currentTicket.patient
                      ? `${deptQueue.currentTicket.patient.firstName} ${deptQueue.currentTicket.patient.lastName}`
                      : 'Walk-In'}
                  </div>
                  <div className="text-xs text-sky-200 mt-1">
                    Room: {deptQueue.currentTicket.doctor?.roomNumber || 'OPD-101'}
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-sky-200 text-sm">
                No active ticket currently called.
              </div>
            )}
          </div>

          <div className="pt-6 border-t border-sky-500/40 text-[11px] text-sky-200 flex items-center justify-between">
            <span>Status: {deptQueue?.currentTicket?.status || 'IDLE'}</span>
            <span>Est. Wait: 0 mins</span>
          </div>
        </div>

        {/* Queue Tickets List */}
        <div className="lg:col-span-3 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Today's Active Department Queue</h2>
              <p className="text-xs text-slate-500">Live order of consultation based on priority triage</p>
            </div>
            <div className="flex items-center space-x-2 text-xs">
              <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-bold">
                {deptQueue?.waitingCount || 0} Waiting
              </span>
              <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                {deptQueue?.completedCount || 0} Completed
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-3">Token</th>
                  <th className="py-3 px-3">Ticket ID</th>
                  <th className="py-3 px-3">Patient</th>
                  <th className="py-3 px-3">Priority</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {deptQueue?.tickets && deptQueue.tickets.length > 0 ? (
                  deptQueue.tickets.map((t: any) => (
                    <tr key={t.id} className="hover:bg-slate-50 transition">
                      <td className="py-3 px-3 font-black text-sky-700 text-sm">#{t.tokenNumber}</td>
                      <td className="py-3 px-3 font-mono text-slate-500">{t.ticketNumber}</td>
                      <td className="py-3 px-3 font-bold text-slate-800">
                        {t.patient ? `${t.patient.firstName} ${t.patient.lastName}` : 'Walk-In'}
                      </td>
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
                              : t.status === 'COMPLETED'
                              ? 'bg-slate-100 text-slate-600'
                              : 'bg-sky-100 text-sky-700'
                          }`}
                        >
                          {t.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right space-x-1.5">
                        {t.status === 'WAITING' && (
                          <button
                            onClick={() => handleCallNext(t.id)}
                            className="px-2.5 py-1 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-[11px] font-semibold transition"
                          >
                            Call Patient
                          </button>
                        )}
                        {t.status === 'CALLED' && (
                          <button
                            onClick={() => handleUpdateStatus(t.id, 'IN_PROGRESS')}
                            className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-semibold transition"
                          >
                            Start Consult
                          </button>
                        )}
                        {t.status === 'IN_PROGRESS' && (
                          <button
                            onClick={() => handleUpdateStatus(t.id, 'COMPLETED')}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-semibold transition"
                          >
                            Complete
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      No active tickets for this department today.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Walk-in Token Modal */}
      {showWalkInModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-base font-bold text-slate-900">Issue Walk-In Queue Token</h2>
              <button onClick={() => setShowWalkInModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleWalkIn} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Select Patient *</label>
                <select
                  required
                  value={walkInData.patientId}
                  onChange={(e) => setWalkInData({ ...walkInData, patientId: e.target.value })}
                  className="w-full p-2.5 border rounded-lg"
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.mrn} — {p.firstName} {p.lastName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Clinical Department *</label>
                <select
                  required
                  value={walkInData.departmentId}
                  onChange={(e) => setWalkInData({ ...walkInData, departmentId: e.target.value })}
                  className="w-full p-2.5 border rounded-lg"
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Triage Priority</label>
                <select
                  value={walkInData.priority}
                  onChange={(e) => setWalkInData({ ...walkInData, priority: e.target.value })}
                  className="w-full p-2.5 border rounded-lg"
                >
                  <option value="NORMAL">NORMAL (Standard OPD)</option>
                  <option value="URGENT">URGENT (Accelerated OPD)</option>
                  <option value="EMERGENCY">EMERGENCY (Immediate Trauma/Code)</option>
                </select>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowWalkInModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-semibold shadow-md shadow-sky-600/20"
                >
                  Generate Token
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
