'use client';

import React, { useState, useEffect } from 'react';
import { fetchApi } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { ConfirmationModal } from '@/components/ui/ConfirmationModal';
import {
  Box,
  Building,
  BedDouble,
  Layers,
  Activity,
  Cpu,
  Truck,
  Flame,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  User,
  Plus,
  Trash2,
  Pencil,
  X,
  Wrench,
} from 'lucide-react';

export default function DigitalTwinPage() {
  const [twinData, setTwinData] = useState<any>(null);
  const [departments, setDepartments] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [selectedFloor, setSelectedFloor] = useState<number>(1);
  const [loading, setLoading] = useState(true);

  // Equipment Modal State
  const [showEquipModal, setShowEquipModal] = useState(false);
  const [isEditingEquip, setIsEditingEquip] = useState(false);
  const [editingEquipId, setEditingEquipId] = useState<string | null>(null);
  const [equipFormData, setEquipFormData] = useState({
    code: '',
    name: '',
    category: 'Diagnostic',
    departmentId: '',
    roomId: '',
    serialNumber: '',
    status: 'OPERATIONAL',
  });

  // Resource Modal State
  const [showResourceModal, setShowResourceModal] = useState(false);
  const [resourceFormData, setResourceFormData] = useState({
    name: '',
    type: 'FACILITY',
    departmentId: '',
    capacity: 100,
    currentUsage: 25,
    status: 'OPERATIONAL',
  });

  // Deletion Modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<{ id: string; type: 'equipment' | 'resource'; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadTwin = async () => {
    setLoading(true);
    try {
      const [data, depts, rms] = await Promise.all([
        fetchApi('/api/digital-twin'),
        fetchApi('/api/departments'),
        fetchApi('/api/beds/rooms'),
      ]);
      setTwinData(data);
      setDepartments(depts);
      setRooms(rms);

      if (depts.length > 0 && !equipFormData.departmentId) {
        setEquipFormData((prev) => ({ ...prev, departmentId: depts[0].id }));
        setResourceFormData((prev) => ({ ...prev, departmentId: depts[0].id }));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTwin();

    try {
      const socket = getSocket();
      socket.on('bed-status-changed', () => loadTwin());
      socket.on('queue-updated', () => loadTwin());
    } catch (e) {}
  }, []);

  const openAddEquipModal = () => {
    setIsEditingEquip(false);
    setEditingEquipId(null);
    setEquipFormData({
      code: '',
      name: '',
      category: 'Diagnostic',
      departmentId: departments[0]?.id || '',
      roomId: '',
      serialNumber: '',
      status: 'OPERATIONAL',
    });
    setShowEquipModal(true);
  };

  const handleEquipSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (isEditingEquip && editingEquipId) {
        await fetchApi(`/api/digital-twin/equipment/${editingEquipId}`, {
          method: 'PUT',
          body: JSON.stringify(equipFormData),
        });
      } else {
        await fetchApi('/api/digital-twin/equipment', {
          method: 'POST',
          body: JSON.stringify(equipFormData),
        });
      }
      setShowEquipModal(false);
      await loadTwin();
    } catch (err: any) {
      alert(`Equipment Error: ${err.message}`);
    }
  };

  const handleResourceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetchApi('/api/digital-twin/resources', {
        method: 'POST',
        body: JSON.stringify(resourceFormData),
      });
      setShowResourceModal(false);
      await loadTwin();
    } catch (err: any) {
      alert(`Resource Error: ${err.message}`);
    }
  };

  const toggleEquipmentStatus = async (eq: any) => {
    const nextStatus =
      eq.status === 'OPERATIONAL'
        ? 'IN_USE'
        : eq.status === 'IN_USE'
        ? 'MAINTENANCE'
        : 'OPERATIONAL';
    try {
      await fetchApi(`/api/digital-twin/equipment/${eq.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      await loadTwin();
    } catch (err: any) {
      alert(`Status update failed: ${err.message}`);
    }
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    try {
      setDeleting(true);
      if (itemToDelete.type === 'equipment') {
        await fetchApi(`/api/digital-twin/equipment/${itemToDelete.id}`, { method: 'DELETE' });
      } else {
        await fetchApi(`/api/digital-twin/resources/${itemToDelete.id}`, { method: 'DELETE' });
      }
      setDeleteModalOpen(false);
      setItemToDelete(null);
      await loadTwin();
    } catch (err: any) {
      alert(`Delete Error: ${err.message}`);
    } finally {
      setDeleting(false);
    }
  };

  const meta = twinData?.metadata || {};
  const currentFloorData = twinData?.floors?.find((f: any) => f.floor === selectedFloor);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <Box className="w-6 h-6 text-sky-600" />
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Hospital Digital Twin & Resources</h1>
            <span className="text-xs bg-indigo-100 text-indigo-700 px-2.5 py-0.5 rounded-full font-bold">
              PostgreSQL Telemetry Replica
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time digital twin reflecting live ward occupancy, biomedical equipment calibrations, and campus resources.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={openAddEquipModal}
            className="flex items-center space-x-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm transition"
          >
            <Cpu className="w-4 h-4" />
            <span>Add Equipment</span>
          </button>
          <button
            onClick={() => setShowResourceModal(true)}
            className="flex items-center space-x-1.5 bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add Campus Resource</span>
          </button>
          <button
            onClick={loadTwin}
            className="flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3.5 py-2 rounded-xl text-xs font-semibold transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* Hospital Overall Digital Twin KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Facility Capacity</div>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {meta.totalHospitalOccupiedBeds || 0} / {meta.totalHospitalBeds || 0}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">
            {meta.hospitalOccupancyRate || 0}% Bed Occupancy
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Clinical Wings</div>
          <div className="text-2xl font-black text-slate-900 mt-1">{meta.totalDepartments || 10}</div>
          <div className="text-[10px] text-slate-400 mt-1">Spread across 5 Building Levels</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Biomedical Equipment</div>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {meta.totalOperationalEquipment || 0} Units
          </div>
          <div className="text-[10px] text-emerald-600 font-semibold mt-1">Operational & Monitored</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">OPD Queue Load</div>
          <div className="text-2xl font-black text-indigo-600 mt-1">{meta.activeOutpatientQueue || 0}</div>
          <div className="text-[10px] text-slate-400 mt-1">Active tokens in outpatient waiting</div>
        </div>
      </div>

      {/* Campus Resources Strip */}
      {twinData?.resources && twinData.resources.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Campus Infrastructure Resources</h2>
            <span className="text-xs text-slate-400 font-semibold">{twinData.resources.length} Monitored Systems</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {twinData.resources.map((res: any) => (
              <div key={res.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-slate-800">{res.name}</span>
                    <button
                      onClick={() => {
                        setItemToDelete({ id: res.id, type: 'resource', name: res.name });
                        setDeleteModalOpen(true);
                      }}
                      className="text-slate-400 hover:text-rose-600 p-0.5"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="text-[10px] text-slate-400 font-medium">{res.type}</div>
                </div>
                <div className="mt-3">
                  <div className="flex items-center justify-between text-[11px] mb-1 font-semibold">
                    <span>Usage</span>
                    <span>{res.currentUsage} / {res.capacity}</span>
                  </div>
                  <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-sky-600 h-full rounded-full transition-all"
                      style={{ width: `${Math.min(100, Math.round((res.currentUsage / (res.capacity || 100)) * 100))}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Interactive Level Navigation */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-slate-100 gap-4">
          <div>
            <h2 className="text-base font-black text-slate-900">
              Interactive Digital Twin Floor Visualizer
            </h2>
            <p className="text-xs text-slate-500">
              Select building floor level to inspect physical rooms, real-time bed allocations, and telemetry.
            </p>
          </div>

          <div className="flex items-center space-x-1.5 bg-slate-100 p-1.5 rounded-xl">
            {[1, 2, 3, 4, 5].map((fl) => (
              <button
                key={fl}
                onClick={() => setSelectedFloor(fl)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  selectedFloor === fl
                    ? 'bg-white text-sky-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Level {fl}
              </button>
            ))}
          </div>
        </div>

        {/* Selected Floor Content */}
        <div className="mt-6 space-y-6">
          <div className="flex items-center justify-between bg-sky-50 border border-sky-100 p-4 rounded-xl text-xs">
            <div className="flex items-center space-x-2 font-bold text-sky-900">
              <Layers className="w-4 h-4 text-sky-600" />
              <span>{currentFloorData?.floorName || `Building Level ${selectedFloor}`}</span>
            </div>
            <div className="flex items-center space-x-4 text-sky-800 font-semibold">
              <span>{currentFloorData?.totalBeds || 0} Beds on Floor</span>
              <span>{currentFloorData?.occupancyRate || 0}% Floor Occupancy</span>
            </div>
          </div>

          {/* Departments on Floor */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentFloorData?.departments?.map((dept: any) => (
              <div key={dept.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <div className="flex items-center justify-between mb-3">
                  <div className="font-bold text-slate-900">{dept.name}</div>
                  <span className="font-mono text-xs font-bold text-slate-500">{dept.code}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-white p-2 rounded-lg border border-slate-100">
                    <div className="text-xs font-bold text-slate-800">{dept.availableDoctors} / {dept.totalDoctors}</div>
                    <div className="text-[10px] text-slate-400">Doctors On Duty</div>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-slate-100">
                    <div className="text-xs font-bold text-slate-800">{dept.availableNurses} / {dept.totalNurses}</div>
                    <div className="text-[10px] text-slate-400">Nurses Available</div>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-slate-100">
                    <div className="text-xs font-bold text-sky-700">{dept.patientQueueLoad}</div>
                    <div className="text-[10px] text-slate-400">Queue Tickets</div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Rooms and Beds Grid */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              Inpatient Rooms & Physical Bed Capacities
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {currentFloorData?.rooms?.map((room: any) => (
                <div key={room.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
                    <div>
                      <div className="font-black text-sm text-slate-900">{room.roomNumber}</div>
                      <div className="text-[10px] text-slate-400 font-semibold">{room.type}</div>
                    </div>
                    <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                      {room.beds.length} Beds
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {room.beds.map((b: any) => {
                      const isOccupied = b.status === 'OCCUPIED';
                      return (
                        <div
                          key={b.id}
                          className={`p-2 rounded-lg border text-center transition ${
                            isOccupied
                              ? 'bg-rose-50 border-rose-200 text-rose-800'
                              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          }`}
                        >
                          <BedDouble
                            className={`w-4 h-4 mx-auto mb-1 ${
                              isOccupied ? 'text-rose-500' : 'text-emerald-500'
                            }`}
                          />
                          <div className="text-xs font-bold">{b.bedNumber}</div>
                          <div className="text-[9px] font-medium truncate mt-0.5">
                            {isOccupied && b.activeAdmission?.patient
                              ? `${b.activeAdmission.patient.firstName} (${b.activeAdmission.patient.mrn})`
                              : 'Available'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Floor Equipment with CRUD */}
          {currentFloorData?.equipment && (
            <div className="pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Installed Biomedical Equipment ({currentFloorData.equipment.length} Units)
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentFloorData.equipment.map((eq: any) => (
                  <div key={eq.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-2.5">
                      <Cpu className="w-4 h-4 text-sky-600 shrink-0" />
                      <div>
                        <div className="font-bold text-slate-800">{eq.name}</div>
                        <div className="text-[10px] text-slate-400">SN: {eq.serialNumber} • {eq.category}</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <button
                        onClick={() => toggleEquipmentStatus(eq)}
                        className={`text-[10px] px-2 py-0.5 rounded font-bold transition cursor-pointer ${
                          eq.status === 'OPERATIONAL'
                            ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                            : eq.status === 'IN_USE'
                            ? 'bg-sky-100 text-sky-700 hover:bg-sky-200'
                            : 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                        }`}
                        title="Click to toggle status"
                      >
                        {eq.status}
                      </button>
                      <button
                        onClick={() => {
                          setItemToDelete({ id: eq.id, type: 'equipment', name: eq.name });
                          setDeleteModalOpen(true);
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600"
                        title="Delete Equipment"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Equipment Modal */}
      {showEquipModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-base font-bold text-slate-900">Register Biomedical Equipment</h2>
              <button onClick={() => setShowEquipModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleEquipSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Equipment Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Philips Ventilator V60"
                  value={equipFormData.name}
                  onChange={(e) => setEquipFormData({ ...equipFormData, name: e.target.value })}
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Category</label>
                  <select
                    value={equipFormData.category}
                    onChange={(e) => setEquipFormData({ ...equipFormData, category: e.target.value })}
                    className="w-full p-2.5 border rounded-xl bg-white"
                  >
                    <option value="Diagnostic">Diagnostic</option>
                    <option value="Life Support">Life Support</option>
                    <option value="Monitoring">Monitoring</option>
                    <option value="Surgical">Surgical</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Serial Number</label>
                  <input
                    type="text"
                    placeholder="SN-2026-XXXX"
                    value={equipFormData.serialNumber}
                    onChange={(e) => setEquipFormData({ ...equipFormData, serialNumber: e.target.value })}
                    className="w-full p-2.5 border rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Department *</label>
                <select
                  required
                  value={equipFormData.departmentId}
                  onChange={(e) => setEquipFormData({ ...equipFormData, departmentId: e.target.value })}
                  className="w-full p-2.5 border rounded-xl bg-white"
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Assigned Room (Optional)</label>
                <select
                  value={equipFormData.roomId}
                  onChange={(e) => setEquipFormData({ ...equipFormData, roomId: e.target.value })}
                  className="w-full p-2.5 border rounded-xl bg-white"
                >
                  <option value="">-- No Specific Room Assignment --</option>
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      Room {r.roomNumber} ({r.department?.name})
                    </option>
                  ))}
                </select>
              </div>
              <div className="pt-3 border-t flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowEquipModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold shadow-md shadow-indigo-600/20"
                >
                  Register Equipment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Resource Modal */}
      {showResourceModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-base font-bold text-slate-900">Add Campus Resource</h2>
              <button onClick={() => setShowResourceModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleResourceSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Resource Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Liquid Medical Oxygen Plant"
                  value={resourceFormData.name}
                  onChange={(e) => setResourceFormData({ ...resourceFormData, name: e.target.value })}
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Type</label>
                  <select
                    value={resourceFormData.type}
                    onChange={(e) => setResourceFormData({ ...resourceFormData, type: e.target.value })}
                    className="w-full p-2.5 border rounded-xl bg-white"
                  >
                    <option value="FACILITY">FACILITY</option>
                    <option value="OXYGEN_PLANT">OXYGEN_PLANT</option>
                    <option value="POWER_BACKUP">POWER_BACKUP</option>
                    <option value="AMBULANCE">AMBULANCE</option>
                    <option value="STAFF">STAFF</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Capacity</label>
                  <input
                    type="number"
                    min={1}
                    value={resourceFormData.capacity}
                    onChange={(e) => setResourceFormData({ ...resourceFormData, capacity: Number(e.target.value) })}
                    className="w-full p-2.5 border rounded-xl"
                  />
                </div>
              </div>
              <div className="pt-3 border-t flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowResourceModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-slate-900 text-white rounded-xl font-semibold"
                >
                  Add Resource
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={deleteModalOpen}
        title={`Delete ${itemToDelete?.name}?`}
        message={`Are you sure you want to remove ${itemToDelete?.name} from the digital twin campus registry?`}
        confirmText="Confirm Delete"
        isDestructive={true}
        isLoading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => {
          setDeleteModalOpen(false);
          setItemToDelete(null);
        }}
      />
    </div>
  );
}
