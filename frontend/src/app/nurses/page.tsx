'use client';

import React, { useState, useEffect } from 'react';
import { fetchApi } from '@/lib/api';
import { ConfirmationModal } from '@/components/ui/ConfirmationModal';
import {
  HeartPulse,
  Building,
  Clock,
  Search,
  RefreshCw,
  Sun,
  Sunset,
  Moon,
  Plus,
  Pencil,
  Trash2,
  Mail,
  Phone,
  BedDouble,
  X,
  Award,
} from 'lucide-react';

export default function NursesPage() {
  const [nurses, setNurses] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [selectedDept, setSelectedDept] = useState<string>('');
  const [selectedShift, setSelectedShift] = useState<string>('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Form State
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    departmentId: '',
    qualification: 'B.Sc Nursing, Critical Care Certified',
    assignedWard: 'General Ward Floor 1',
    shift: 'MORNING',
  });

  // Deletion Modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [nurseToDelete, setNurseToDelete] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async (deptId = selectedDept, shift = selectedShift) => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (deptId) q.append('departmentId', deptId);
      if (shift) q.append('shift', shift);

      const [nurs, depts] = await Promise.all([
        fetchApi(`/api/nurses?${q.toString()}`),
        fetchApi('/api/departments'),
      ]);
      setNurses(nurs);
      setDepartments(depts);
      if (!formData.departmentId && depts.length > 0) {
        setFormData((prev) => ({ ...prev, departmentId: depts[0].id }));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData('', '');
  }, []);

  const openCreateModal = () => {
    setIsEditing(false);
    setEditingId(null);
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
      departmentId: departments[0]?.id || '',
      qualification: 'B.Sc Nursing, Critical Care Certified',
      assignedWard: 'General Ward Floor 1',
      shift: 'MORNING',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (n: any) => {
    setIsEditing(true);
    setEditingId(n.id);
    setFormData({
      firstName: n.user?.firstName || '',
      lastName: n.user?.lastName || '',
      email: n.user?.email || '',
      phone: n.user?.phone || '',
      password: '',
      departmentId: n.departmentId || '',
      qualification: n.qualification || '',
      assignedWard: n.assignedWard || '',
      shift: n.shift || 'MORNING',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!formData.firstName.trim() || !formData.lastName.trim() || !formData.email.trim()) {
      setFormError('First Name, Last Name, and Email are mandatory.');
      return;
    }
    if (!formData.departmentId) {
      setFormError('Please select a clinical department.');
      return;
    }

    try {
      setSubmitting(true);
      if (isEditing && editingId) {
        await fetchApi(`/api/nurses/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(formData),
        });
      } else {
        await fetchApi('/api/nurses', {
          method: 'POST',
          body: JSON.stringify(formData),
        });
      }
      setIsModalOpen(false);
      await loadData(selectedDept, selectedShift);
    } catch (err: any) {
      setFormError(err.message || 'Operation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const updateShift = async (id: string, shift: string) => {
    try {
      await fetchApi(`/api/nurses/${id}/shift`, {
        method: 'PATCH',
        body: JSON.stringify({ shift }),
      });
      setNurses((prev) => prev.map((n) => (n.id === id ? { ...n, shift } : n)));
    } catch (err: any) {
      alert(`Shift update error: ${err.message}`);
    }
  };

  const triggerDelete = (n: any) => {
    setNurseToDelete(n);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!nurseToDelete) return;
    try {
      setDeleting(true);
      await fetchApi(`/api/nurses/${nurseToDelete.id}`, {
        method: 'DELETE',
      });
      setDeleteModalOpen(false);
      setNurseToDelete(null);
      await loadData(selectedDept, selectedShift);
    } catch (err: any) {
      alert(`Delete error: ${err.message}`);
    } finally {
      setDeleting(false);
    }
  };

  const filteredNurses = nurses.filter((n) => {
    if (!search) return true;
    const q = search.toLowerCase();
    const name = `${n.user?.firstName} ${n.user?.lastName}`.toLowerCase();
    const emp = (n.employeeId || '').toLowerCase();
    const ward = (n.assignedWard || '').toLowerCase();
    return name.includes(q) || emp.includes(q) || ward.includes(q);
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <HeartPulse className="w-6 h-6 text-emerald-600" />
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Nursing Staff & Duty Roster</h1>
            <span className="text-xs bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full font-bold">
              {nurses.length} Registered Nurses
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Ward assignments, certifications, and multi-shift roster allocation (Morning, Evening, Night).
          </p>
        </div>

        {/* Filters & Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedDept}
            onChange={(e) => {
              setSelectedDept(e.target.value);
              loadData(e.target.value, selectedShift);
            }}
            className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            value={selectedShift}
            onChange={(e) => {
              setSelectedShift(e.target.value);
              loadData(selectedDept, e.target.value);
            }}
            className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="">All Shifts</option>
            <option value="MORNING">Morning Shift</option>
            <option value="EVENING">Evening Shift</option>
            <option value="NIGHT">Night Shift</option>
          </select>

          <button
            onClick={openCreateModal}
            className="flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Register Nurse</span>
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          type="text"
          placeholder="Search nurses by name, employee ID (NUR-001), or assigned ward..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
        />
      </div>

      {/* Nurses Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {loading ? (
          <div className="col-span-full py-16 text-center text-slate-400">
            <RefreshCw className="w-7 h-7 animate-spin mx-auto mb-2 text-emerald-600" />
            Loading nursing roster from database...
          </div>
        ) : filteredNurses.length === 0 ? (
          <div className="col-span-full py-16 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
            No nursing staff records match selected criteria.
          </div>
        ) : (
          filteredNurses.map((nurse) => (
            <div
              key={nurse.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:border-emerald-300 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between border-b border-slate-100 pb-3 mb-3">
                  <div>
                    <h3 className="font-bold text-base text-slate-900">
                      {nurse.user?.firstName} {nurse.user?.lastName}
                    </h3>
                    <div className="text-[11px] text-slate-500">{nurse.qualification}</div>
                  </div>
                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-slate-100 text-slate-700 rounded border border-slate-200">
                    {nurse.employeeId}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-slate-600 mb-4">
                  <div className="flex items-center space-x-2">
                    <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Department: {nurse.department?.name}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <BedDouble className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Assigned Ward: {nurse.assignedWard || 'General Ward Floor 1'}</span>
                  </div>
                  {nurse.user?.email && (
                    <div className="flex items-center space-x-2 truncate">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{nurse.user.email}</span>
                    </div>
                  )}
                  {nurse.user?.phone && (
                    <div className="flex items-center space-x-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{nurse.user.phone}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                {/* Shift Selector */}
                <div className="flex items-center space-x-1">
                  {(['MORNING', 'EVENING', 'NIGHT'] as const).map((s) => (
                    <button
                      key={s}
                      onClick={() => updateShift(nurse.id, s)}
                      className={`px-2 py-1 text-[10px] font-bold rounded-lg transition ${
                        nurse.shift === s
                          ? s === 'MORNING'
                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                            : s === 'EVENING'
                            ? 'bg-orange-100 text-orange-800 border border-orange-300'
                            : 'bg-indigo-100 text-indigo-800 border border-indigo-300'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      {s.slice(0, 1)}
                    </button>
                  ))}
                  <span className="text-[10px] font-semibold text-slate-400 ml-1">
                    {nurse.shift}
                  </span>
                </div>

                <div className="flex items-center space-x-1">
                  <button
                    onClick={() => openEditModal(nurse)}
                    className="p-1.5 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
                    title="Edit Nurse"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => triggerDelete(nurse)}
                    className="p-1.5 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                    title="Delete Nurse"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add / Edit Nurse Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center space-x-2">
                <HeartPulse className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-bold text-slate-900">
                  {isEditing ? 'Edit Nurse Profile' : 'Register New Nursing Staff'}
                </h3>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl">
                {formError}
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">First Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Pooja"
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Last Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Verma"
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Email (Login Account) *</label>
                  <input
                    type="email"
                    required
                    placeholder="pooja.verma@hospital.org"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    {isEditing ? 'New Password (Optional)' : 'Password Setup *'}
                  </label>
                  <input
                    type="password"
                    placeholder={isEditing ? 'Leave blank to keep' : 'Minimum 6 characters'}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Contact Phone</label>
                  <input
                    type="text"
                    placeholder="+91 98765 22334"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Department (Dynamic from DB) *
                  </label>
                  <select
                    required
                    value={formData.departmentId}
                    onChange={(e) => setFormData({ ...formData, departmentId: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                  >
                    <option value="">-- Select Department --</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Qualification *</label>
                  <input
                    type="text"
                    required
                    placeholder="B.Sc Nursing, Critical Care"
                    value={formData.qualification}
                    onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Assigned Ward</label>
                  <input
                    type="text"
                    placeholder="e.g. ICU Wing - 2nd Floor"
                    value={formData.assignedWard}
                    onChange={(e) => setFormData({ ...formData, assignedWard: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Assigned Shift</label>
                <select
                  value={formData.shift}
                  onChange={(e) => setFormData({ ...formData, shift: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="MORNING">MORNING (08:00 AM - 04:00 PM)</option>
                  <option value="EVENING">EVENING (04:00 PM - 12:00 AM)</option>
                  <option value="NIGHT">NIGHT (12:00 AM - 08:00 AM)</option>
                </select>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={submitting}
                  className="px-4 py-2 border rounded-xl font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center space-x-1.5 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold shadow-md shadow-emerald-600/20 disabled:opacity-50"
                >
                  {submitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isEditing ? 'Save Changes' : 'Register Nurse'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={deleteModalOpen}
        title={`Remove Nurse ${nurseToDelete?.user?.firstName} ${nurseToDelete?.user?.lastName}?`}
        message={`Are you sure you want to remove nurse ${nurseToDelete?.user?.firstName} ${nurseToDelete?.user?.lastName} (${nurseToDelete?.employeeId})? This will deactivate the associated user account and ward roster records.`}
        confirmText="Confirm Delete"
        isDestructive={true}
        isLoading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => {
          setDeleteModalOpen(false);
          setNurseToDelete(null);
        }}
      />
    </div>
  );
}
