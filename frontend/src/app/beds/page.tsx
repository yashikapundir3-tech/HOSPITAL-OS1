'use client';

import React, { useState, useEffect } from 'react';
import { fetchApi } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { formatDate, formatCurrency } from '@/lib/utils';
import { ConfirmationModal } from '@/components/ui/ConfirmationModal';
import {
  BedDouble,
  UserPlus,
  ArrowRightLeft,
  LogOut,
  Building,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  X,
  Plus,
  Trash2,
  Layers,
  DoorOpen,
} from 'lucide-react';

export default function BedsPage() {
  const [rooms, setRooms] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({});
  const [activeAdmissions, setActiveAdmissions] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showAdmitModal, setShowAdmitModal] = useState(false);
  const [showDischargeModal, setShowDischargeModal] = useState(false);
  const [selectedAdmission, setSelectedAdmission] = useState<any>(null);

  // Room Modal State
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [roomFormData, setRoomFormData] = useState({
    roomNumber: '',
    departmentId: '',
    type: 'GENERAL_WARD',
    floor: 1,
    dailyRate: 1000,
  });

  // Bed Modal State
  const [showBedModal, setShowBedModal] = useState(false);
  const [bedFormData, setBedFormData] = useState({
    bedNumber: '',
    roomId: '',
    status: 'AVAILABLE',
  });

  // Transfer State
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferAdmissionId, setTransferAdmissionId] = useState<string | null>(null);
  const [newBedId, setNewBedId] = useState('');

  // Deletion Modals
  const [deleteBedModalOpen, setDeleteBedModalOpen] = useState(false);
  const [bedToDelete, setBedToDelete] = useState<any | null>(null);
  const [deleteRoomModalOpen, setDeleteRoomModalOpen] = useState(false);
  const [roomToDelete, setRoomToDelete] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [admitData, setAdmitData] = useState({
    patientId: '',
    doctorId: '',
    departmentId: '',
    bedId: '',
    reason: 'Emergency IPD stabilization',
  });

  const [dischargeData, setDischargeData] = useState({
    admissionId: '',
    dischargeSummary: 'Patient hemodynamically stable and responding to therapy.',
    conditionAtDischarge: 'Stable, afebrile, vitals normal.',
    followUpInstructions: 'Review in OPD in 7 days.',
    followUpDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [rms, st, adms, pts, docs, depts] = await Promise.all([
        fetchApi('/api/beds/rooms'),
        fetchApi('/api/beds/occupancy-stats'),
        fetchApi('/api/beds/admissions/active'),
        fetchApi('/api/patients?limit=50'),
        fetchApi('/api/doctors'),
        fetchApi('/api/departments'),
      ]);
      setRooms(rms);
      setStats(st);
      setActiveAdmissions(adms);
      setPatients(pts.data);
      setDoctors(docs);
      setDepartments(depts);

      const availBeds: any[] = [];
      rms.forEach((r: any) => {
        r.beds.forEach((b: any) => {
          if (b.status === 'AVAILABLE') availBeds.push(b);
        });
      });

      if (availBeds.length > 0 && pts.data.length > 0 && docs.length > 0 && depts.length > 0) {
        setAdmitData((prev) => ({
          ...prev,
          bedId: prev.bedId || availBeds[0].id,
          patientId: prev.patientId || pts.data[0].id,
          doctorId: prev.doctorId || docs[0].id,
          departmentId: prev.departmentId || depts[0].id,
        }));
      }

      if (depts.length > 0 && !roomFormData.departmentId) {
        setRoomFormData((prev) => ({ ...prev, departmentId: depts[0].id }));
      }
      if (rms.length > 0 && !bedFormData.roomId) {
        setBedFormData((prev) => ({ ...prev, roomId: rms[0].id }));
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
      socket.on('bed-status-changed', () => loadAll());
    } catch (e) {}
  }, []);

  const handleAdmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetchApi('/api/beds/admissions', {
        method: 'POST',
        body: JSON.stringify(admitData),
      });
      setShowAdmitModal(false);
      await loadAll();
      alert('Patient admitted successfully! Bed marked OCCUPIED.');
    } catch (err: any) {
      alert(`Admission Error: ${err.message}`);
    }
  };

  const handleDischarge = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetchApi('/api/beds/admissions/discharge', {
        method: 'POST',
        body: JSON.stringify(dischargeData),
      });
      setShowDischargeModal(false);
      setSelectedAdmission(null);
      await loadAll();
      alert('Patient discharged successfully! Bed released to AVAILABLE.');
    } catch (err: any) {
      alert(`Discharge Error: ${err.message}`);
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetchApi('/api/beds/rooms', {
        method: 'POST',
        body: JSON.stringify(roomFormData),
      });
      setShowRoomModal(false);
      setRoomFormData({
        roomNumber: '',
        departmentId: departments[0]?.id || '',
        type: 'GENERAL_WARD',
        floor: 1,
        dailyRate: 1000,
      });
      await loadAll();
    } catch (err: any) {
      alert(`Error creating room: ${err.message}`);
    }
  };

  const handleCreateBed = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetchApi('/api/beds/beds', {
        method: 'POST',
        body: JSON.stringify(bedFormData),
      });
      setShowBedModal(false);
      setBedFormData({
        bedNumber: '',
        roomId: rooms[0]?.id || '',
        status: 'AVAILABLE',
      });
      await loadAll();
    } catch (err: any) {
      alert(`Error creating bed: ${err.message}`);
    }
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferAdmissionId || !newBedId) return;
    try {
      await fetchApi(`/api/beds/admissions/${transferAdmissionId}/transfer`, {
        method: 'PUT',
        body: JSON.stringify({ newBedId }),
      });
      setShowTransferModal(false);
      setTransferAdmissionId(null);
      await loadAll();
      alert('Patient transferred to new bed successfully.');
    } catch (err: any) {
      alert(`Transfer Error: ${err.message}`);
    }
  };

  const confirmDeleteBed = async () => {
    if (!bedToDelete) return;
    try {
      setDeleting(true);
      await fetchApi(`/api/beds/beds/${bedToDelete.id}`, { method: 'DELETE' });
      setDeleteBedModalOpen(false);
      setBedToDelete(null);
      await loadAll();
    } catch (err: any) {
      alert(`Delete Error: ${err.message}`);
    } finally {
      setDeleting(false);
    }
  };

  const confirmDeleteRoom = async () => {
    if (!roomToDelete) return;
    try {
      setDeleting(true);
      await fetchApi(`/api/beds/rooms/${roomToDelete.id}`, { method: 'DELETE' });
      setDeleteRoomModalOpen(false);
      setRoomToDelete(null);
      await loadAll();
    } catch (err: any) {
      alert(`Delete Error: ${err.message}`);
    } finally {
      setDeleting(false);
    }
  };

  const allAvailableBeds: any[] = [];
  rooms.forEach((r) => {
    r.beds.forEach((b: any) => {
      if (b.status === 'AVAILABLE') {
        allAvailableBeds.push({ ...b, roomNumber: r.roomNumber, roomType: r.type });
      }
    });
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <BedDouble className="w-6 h-6 text-sky-600" />
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Bed & Inpatient Ward Management</h1>
            <span className="text-xs bg-rose-100 text-rose-700 px-2.5 py-0.5 rounded-full font-bold">
              {stats.occupancyRate || 0}% Occupancy
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time ward layout, patient admission, transfers, discharge summaries, and ward room creation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowRoomModal(true)}
            className="flex items-center space-x-1.5 bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm transition"
          >
            <DoorOpen className="w-4 h-4" />
            <span>Add Ward Room</span>
          </button>
          <button
            onClick={() => setShowBedModal(true)}
            className="flex items-center space-x-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add Bed</span>
          </button>
          <button
            onClick={() => setShowAdmitModal(true)}
            className="flex items-center space-x-1.5 bg-sky-600 hover:bg-sky-700 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-md shadow-sky-600/20 transition"
          >
            <UserPlus className="w-4 h-4" />
            <span>Admit Patient</span>
          </button>
        </div>
      </div>

      {/* Occupancy Stats Banner */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Total Beds</div>
          <div className="text-2xl font-black text-slate-900 mt-1">{stats.totalBeds || 0}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Occupied Beds</div>
          <div className="text-2xl font-black text-rose-600 mt-1">{stats.occupiedBeds || 0}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Available Beds</div>
          <div className="text-2xl font-black text-emerald-600 mt-1">{stats.availableBeds || 0}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Active Inpatients</div>
          <div className="text-2xl font-black text-indigo-600 mt-1">{activeAdmissions.length}</div>
        </div>
      </div>

      {/* Active Admissions Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Current Inpatient Census ({activeAdmissions.length} Patients)</h2>
            <p className="text-xs text-slate-500">Live active admissions assigned to hospital ward beds</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Admission #</th>
                <th className="py-3 px-4">Patient Name</th>
                <th className="py-3 px-4">Bed & Room</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Attending Doctor</th>
                <th className="py-3 px-4">Admitted Since</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-sky-600" />
                    Syncing census from database...
                  </td>
                </tr>
              ) : activeAdmissions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No active admissions at present.
                  </td>
                </tr>
              ) : (
                activeAdmissions.map((adm) => (
                  <tr key={adm.id} className="hover:bg-slate-50 transition">
                    <td className="py-3.5 px-4 font-mono font-bold text-sky-700">{adm.admissionNumber}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      {adm.patient.firstName} {adm.patient.lastName}
                      <span className="text-[10px] text-slate-400 block font-mono">{adm.patient.mrn}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 bg-rose-50 border border-rose-200 text-rose-700 rounded font-bold text-[10px]">
                        {adm.bed?.bedNumber} ({adm.bed?.room?.roomNumber})
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{adm.department?.name}</td>
                    <td className="py-3.5 px-4 text-slate-600">
                      Dr. {adm.doctor?.user?.firstName} {adm.doctor?.user?.lastName}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">{formatDate(adm.admissionDate)}</td>
                    <td className="py-3.5 px-4 text-right space-x-1.5">
                      <button
                        onClick={() => {
                          setTransferAdmissionId(adm.id);
                          setShowTransferModal(true);
                        }}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-semibold transition"
                      >
                        Transfer
                      </button>
                      <button
                        onClick={() => {
                          setSelectedAdmission(adm);
                          setDischargeData((prev) => ({ ...prev, admissionId: adm.id }));
                          setShowDischargeModal(true);
                        }}
                        className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-[11px] font-semibold transition"
                      >
                        Discharge
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Ward Rooms Grid */}
      <div className="space-y-4">
        <h2 className="text-base font-black text-slate-900">Ward Rooms & Live Bed Matrix</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {rooms.map((room) => (
            <div key={room.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
                <div>
                  <div className="flex items-center space-x-2">
                    <h3 className="font-bold text-sm text-slate-900">Room {room.roomNumber}</h3>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold uppercase">
                      {room.type}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {room.department?.name} • Floor {room.floor} • {formatCurrency(room.dailyRate)}/day
                  </div>
                </div>
                <button
                  onClick={() => {
                    setRoomToDelete(room);
                    setDeleteRoomModalOpen(true);
                  }}
                  className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded"
                  title="Delete Room"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Beds Grid inside Room */}
              <div className="grid grid-cols-2 gap-2 mt-3">
                {room.beds.map((b: any) => {
                  const isOcc = b.status === 'OCCUPIED';
                  const activeAdm = b.admissions?.[0];
                  return (
                    <div
                      key={b.id}
                      className={`p-2.5 rounded-xl border flex flex-col justify-between transition-all ${
                        isOcc
                          ? 'bg-rose-50 border-rose-200 text-rose-900'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-xs">{b.bedNumber}</span>
                        <div className="flex items-center space-x-1">
                          <span
                            className={`w-2 h-2 rounded-full ${isOcc ? 'bg-rose-500' : 'bg-emerald-500'}`}
                          />
                          {!isOcc && (
                            <button
                              onClick={() => {
                                setBedToDelete(b);
                                setDeleteBedModalOpen(true);
                              }}
                              className="text-slate-400 hover:text-rose-600 p-0.5"
                              title="Delete Bed"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="text-[10px] mt-1.5 truncate">
                        {isOcc && activeAdm ? (
                          <span className="font-semibold">{activeAdm.patient?.firstName} {activeAdm.patient?.lastName}</span>
                        ) : (
                          <span className="text-emerald-700 font-medium">Ready for Patient</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add Ward Room Modal */}
      {showRoomModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-base font-bold text-slate-900">Add New Ward Room</h2>
              <button onClick={() => setShowRoomModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateRoom} className="space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Room Number *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. R-CARD-10"
                  value={roomFormData.roomNumber}
                  onChange={(e) => setRoomFormData({ ...roomFormData, roomNumber: e.target.value })}
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Department *</label>
                <select
                  required
                  value={roomFormData.departmentId}
                  onChange={(e) => setRoomFormData({ ...roomFormData, departmentId: e.target.value })}
                  className="w-full p-2.5 border rounded-xl bg-white"
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Room Type</label>
                  <select
                    value={roomFormData.type}
                    onChange={(e) => setRoomFormData({ ...roomFormData, type: e.target.value })}
                    className="w-full p-2.5 border rounded-xl bg-white"
                  >
                    <option value="GENERAL_WARD">GENERAL_WARD</option>
                    <option value="ICU">ICU</option>
                    <option value="PRIVATE">PRIVATE</option>
                    <option value="SEMI_PRIVATE">SEMI_PRIVATE</option>
                    <option value="EMERGENCY">EMERGENCY</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Floor (1-5)</label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={roomFormData.floor}
                    onChange={(e) => setRoomFormData({ ...roomFormData, floor: Number(e.target.value) })}
                    className="w-full p-2.5 border rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Daily Rate (INR)</label>
                <input
                  type="number"
                  min={100}
                  value={roomFormData.dailyRate}
                  onChange={(e) => setRoomFormData({ ...roomFormData, dailyRate: Number(e.target.value) })}
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>
              <div className="pt-3 border-t flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowRoomModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-slate-900 text-white rounded-xl font-semibold"
                >
                  Create Room
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Bed Modal */}
      {showBedModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-base font-bold text-slate-900">Add Bed to Ward Room</h2>
              <button onClick={() => setShowBedModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateBed} className="space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Bed Number *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. B-CARD-10-A"
                  value={bedFormData.bedNumber}
                  onChange={(e) => setBedFormData({ ...bedFormData, bedNumber: e.target.value })}
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Target Room *</label>
                <select
                  required
                  value={bedFormData.roomId}
                  onChange={(e) => setBedFormData({ ...bedFormData, roomId: e.target.value })}
                  className="w-full p-2.5 border rounded-xl bg-white"
                >
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      Room {r.roomNumber} ({r.department?.name} - {r.type})
                    </option>
                  ))}
                </select>
              </div>
              <div className="pt-3 border-t flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowBedModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 text-white rounded-xl font-semibold"
                >
                  Add Bed
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admit Patient Modal */}
      {showAdmitModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-base font-bold text-slate-900">Inpatient Admission & Bed Allocation</h2>
              <button onClick={() => setShowAdmitModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAdmit} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Select Patient *</label>
                <select
                  required
                  value={admitData.patientId}
                  onChange={(e) => setAdmitData({ ...admitData, patientId: e.target.value })}
                  className="w-full p-2.5 border rounded-xl bg-white"
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.mrn} — {p.firstName} {p.lastName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Available Bed *</label>
                <select
                  required
                  value={admitData.bedId}
                  onChange={(e) => setAdmitData({ ...admitData, bedId: e.target.value })}
                  className="w-full p-2.5 border rounded-xl bg-white"
                >
                  {allAvailableBeds.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bedNumber} (Room {b.roomNumber} - {b.roomType})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Admitting Department</label>
                  <select
                    value={admitData.departmentId}
                    onChange={(e) => setAdmitData({ ...admitData, departmentId: e.target.value })}
                    className="w-full p-2.5 border rounded-xl bg-white"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Attending Physician</label>
                  <select
                    value={admitData.doctorId}
                    onChange={(e) => setAdmitData({ ...admitData, doctorId: e.target.value })}
                    className="w-full p-2.5 border rounded-xl bg-white"
                  >
                    {doctors.map((d) => (
                      <option key={d.id} value={d.id}>
                        Dr. {d.user?.firstName} {d.user?.lastName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Admission Indication / Reason</label>
                <input
                  type="text"
                  required
                  value={admitData.reason}
                  onChange={(e) => setAdmitData({ ...admitData, reason: e.target.value })}
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>

              <div className="pt-3 border-t flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAdmitModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-semibold shadow-md shadow-sky-600/20"
                >
                  Confirm Inpatient Admission
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Discharge Modal */}
      {showDischargeModal && selectedAdmission && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Discharge Patient & Release Bed</h2>
                <div className="text-xs text-slate-500 font-semibold">
                  {selectedAdmission.patient?.firstName} {selectedAdmission.patient?.lastName} ({selectedAdmission.patient?.mrn})
                </div>
              </div>
              <button onClick={() => setShowDischargeModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleDischarge} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Discharge Summary *</label>
                <textarea
                  required
                  rows={3}
                  value={dischargeData.dischargeSummary}
                  onChange={(e) => setDischargeData({ ...dischargeData, dischargeSummary: e.target.value })}
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Condition at Discharge *</label>
                <input
                  type="text"
                  required
                  value={dischargeData.conditionAtDischarge}
                  onChange={(e) => setDischargeData({ ...dischargeData, conditionAtDischarge: e.target.value })}
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Follow-up Instructions</label>
                <input
                  type="text"
                  value={dischargeData.followUpInstructions}
                  onChange={(e) => setDischargeData({ ...dischargeData, followUpInstructions: e.target.value })}
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>

              <div className="pt-3 border-t flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowDischargeModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-semibold shadow-md shadow-rose-600/20"
                >
                  Complete Discharge & Release Bed
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Transfer Bed Modal */}
      {showTransferModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-base font-bold text-slate-900">Transfer Patient to Another Bed</h2>
              <button onClick={() => setShowTransferModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleTransfer} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Select New Available Bed *</label>
                <select
                  required
                  value={newBedId}
                  onChange={(e) => setNewBedId(e.target.value)}
                  className="w-full p-2.5 border rounded-xl bg-white"
                >
                  <option value="">-- Choose Target Available Bed --</option>
                  {allAvailableBeds.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bedNumber} (Room {b.roomNumber} - {b.roomType})
                    </option>
                  ))}
                </select>
              </div>
              <div className="pt-3 border-t flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowTransferModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-semibold"
                >
                  Transfer Patient
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Bed Confirmation Modal */}
      <ConfirmationModal
        isOpen={deleteBedModalOpen}
        title={`Delete Bed ${bedToDelete?.bedNumber}?`}
        message={`Are you sure you want to delete Bed ${bedToDelete?.bedNumber}? This action is permanent and only allowed for unallocated beds.`}
        confirmText="Confirm Delete Bed"
        isDestructive={true}
        isLoading={deleting}
        onConfirm={confirmDeleteBed}
        onCancel={() => {
          setDeleteBedModalOpen(false);
          setBedToDelete(null);
        }}
      />

      {/* Delete Room Confirmation Modal */}
      <ConfirmationModal
        isOpen={deleteRoomModalOpen}
        title={`Delete Room ${roomToDelete?.roomNumber}?`}
        message={`Are you sure you want to delete Room ${roomToDelete?.roomNumber}? Only rooms without occupied beds can be removed.`}
        confirmText="Confirm Delete Room"
        isDestructive={true}
        isLoading={deleting}
        onConfirm={confirmDeleteRoom}
        onCancel={() => {
          setDeleteRoomModalOpen(false);
          setRoomToDelete(null);
        }}
      />
    </div>
  );
}
