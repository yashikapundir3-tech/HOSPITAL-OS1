'use client';

import React, { useState, useEffect } from 'react';
import { fetchApi } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { ConfirmationModal } from '@/components/ui/ConfirmationModal';
import {
  Stethoscope,
  Building,
  Award,
  DollarSign,
  DoorOpen,
  Search,
  CheckCircle,
  XCircle,
  RefreshCw,
  Plus,
  Pencil,
  Trash2,
  Mail,
  Phone,
  Clock,
  Briefcase,
  X,
} from 'lucide-react';

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [selectedDept, setSelectedDept] = useState<string>('');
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
    specialization: '',
    qualification: '',
    consultationFee: 500,
    roomNumber: 'OPD-101',
    experienceYears: 5,
    shift: 'MORNING',
  });

  // Deletion Modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [doctorToDelete, setDoctorToDelete] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async (deptId = selectedDept) => {
    setLoading(true);
    try {
      const [docs, depts] = await Promise.all([
        fetchApi(`/api/doctors${deptId ? `?departmentId=${deptId}` : ''}`),
        fetchApi('/api/departments'),
      ]);
      setDoctors(docs);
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
    loadData('');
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
      specialization: 'Cardiology Specialist',
      qualification: 'MBBS, MD',
      consultationFee: 600,
      roomNumber: 'OPD-101',
      experienceYears: 7,
      shift: 'MORNING',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (d: any) => {
    setIsEditing(true);
    setEditingId(d.id);
    setFormData({
      firstName: d.user?.firstName || '',
      lastName: d.user?.lastName || '',
      email: d.user?.email || '',
      phone: d.user?.phone || '',
      password: '',
      departmentId: d.departmentId || '',
      specialization: d.specialization || '',
      qualification: d.qualification || '',
      consultationFee: Number(d.consultationFee) || 500,
      roomNumber: d.roomNumber || '',
      experienceYears: d.experienceYears || 5,
      shift: d.shift || 'MORNING',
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
        await fetchApi(`/api/doctors/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(formData),
        });
      } else {
        await fetchApi('/api/doctors', {
          method: 'POST',
          body: JSON.stringify(formData),
        });
      }
      setIsModalOpen(false);
      await loadData(selectedDept);
    } catch (err: any) {
      setFormError(err.message || 'Operation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleAvailability = async (id: string, current: boolean) => {
    try {
      await fetchApi(`/api/doctors/${id}/availability`, {
        method: 'PATCH',
        body: JSON.stringify({ isAvailable: !current }),
      });
      setDoctors((prev) =>
        prev.map((d) => (d.id === id ? { ...d, isAvailable: !current } : d)),
      );
    } catch (err: any) {
      alert(`Error updating availability: ${err.message}`);
    }
  };

  const triggerDelete = (d: any) => {
    setDoctorToDelete(d);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!doctorToDelete) return;
    try {
      setDeleting(true);
      await fetchApi(`/api/doctors/${doctorToDelete.id}`, {
        method: 'DELETE',
      });
      setDeleteModalOpen(false);
      setDoctorToDelete(null);
      await loadData(selectedDept);
    } catch (err: any) {
      alert(`Delete error: ${err.message}`);
    } finally {
      setDeleting(false);
    }
  };

  const filteredDoctors = doctors.filter((d) => {
    if (!search) return true;
    const q = search.toLowerCase();
    const name = `${d.user?.firstName} ${d.user?.lastName}`.toLowerCase();
    const lic = (d.licenseNumber || '').toLowerCase();
    const emp = (d.employeeId || '').toLowerCase();
    const spec = (d.specialization || '').toLowerCase();
    return name.includes(q) || lic.includes(q) || emp.includes(q) || spec.includes(q);
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <Stethoscope className="w-6 h-6 text-indigo-600" />
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Physician & Specialist Staff</h1>
            <span className="text-xs bg-indigo-100 text-indigo-700 px-2.5 py-0.5 rounded-full font-bold">
              {doctors.length} Registered Consultants
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Clinical specialties, departmental assignments, consultation fees, shift schedules, and credentials.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <select
            value={selectedDept}
            onChange={(e) => {
              setSelectedDept(e.target.value);
              loadData(e.target.value);
            }}
            className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Clinical Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.code})
              </option>
            ))}
          </select>

          <button
            onClick={openCreateModal}
            className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-md shadow-indigo-600/20 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Register Doctor</span>
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          type="text"
          placeholder="Search by physician name, employee ID (DOC-001), license, or specialty..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
        />
      </div>

      {/* Doctors Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {loading ? (
          <div className="col-span-full py-16 text-center text-slate-400">
            <RefreshCw className="w-7 h-7 animate-spin mx-auto mb-2 text-indigo-600" />
            Loading physicians from database...
          </div>
        ) : filteredDoctors.length === 0 ? (
          <div className="col-span-full py-16 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
            No physicians found matching filter criteria.
          </div>
        ) : (
          filteredDoctors.map((doc) => (
            <div
              key={doc.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:border-indigo-300 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between border-b border-slate-100 pb-3 mb-3">
                  <div>
                    <h3 className="font-bold text-base text-slate-900">
                      Dr. {doc.user?.firstName} {doc.user?.lastName}
                    </h3>
                    <div className="text-xs font-semibold text-indigo-700">{doc.specialization}</div>
                    <div className="text-[11px] text-slate-500">{doc.qualification}</div>
                  </div>
                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-slate-100 text-slate-700 rounded border border-slate-200">
                    {doc.employeeId}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-slate-600 mb-4">
                  <div className="flex items-center space-x-2">
                    <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>
                      {doc.department?.name} (Floor {doc.department?.floor})
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <DoorOpen className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Chamber: {doc.roomNumber}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Experience: {doc.experienceYears ?? 5} Years</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Shift: {doc.shift || 'MORNING'}</span>
                  </div>
                  {doc.user?.email && (
                    <div className="flex items-center space-x-2 truncate">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{doc.user.email}</span>
                    </div>
                  )}
                  {doc.user?.phone && (
                    <div className="flex items-center space-x-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{doc.user.phone}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Fee</div>
                  <div className="font-bold text-slate-900 text-sm">{formatCurrency(doc.consultationFee)}</div>
                </div>

                <div className="flex items-center space-x-1.5">
                  <button
                    onClick={() => toggleAvailability(doc.id, doc.isAvailable)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-lg flex items-center space-x-1 transition ${
                      doc.isAvailable
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                        : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                    }`}
                  >
                    {doc.isAvailable ? <CheckCircle className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                    <span>{doc.isAvailable ? 'On Duty' : 'Off Duty'}</span>
                  </button>

                  <button
                    onClick={() => openEditModal(doc)}
                    className="p-1.5 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                    title="Edit Doctor"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => triggerDelete(doc)}
                    className="p-1.5 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                    title="Delete / Deactivate"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add / Edit Doctor Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center space-x-2">
                <Stethoscope className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">
                  {isEditing ? 'Edit Physician Details' : 'Register New Medical Doctor'}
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
                    placeholder="Dr. Rajesh"
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Last Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Sharma"
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Email (Login Username) *</label>
                  <input
                    type="email"
                    required
                    placeholder="rajesh.sharma@hospital.org"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Contact Phone</label>
                  <input
                    type="text"
                    placeholder="+91 98765 00112"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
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
                  <label className="font-semibold text-slate-700 block mb-1">Specialization *</label>
                  <input
                    type="text"
                    required
                    placeholder="Interventional Cardiology"
                    value={formData.specialization}
                    onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Qualification *</label>
                  <input
                    type="text"
                    required
                    placeholder="MBBS, MD, DM"
                    value={formData.qualification}
                    onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Fee (INR)</label>
                  <input
                    type="number"
                    min={100}
                    value={formData.consultationFee}
                    onChange={(e) => setFormData({ ...formData, consultationFee: Number(e.target.value) })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Room / Chamber</label>
                  <input
                    type="text"
                    placeholder="OPD-102"
                    value={formData.roomNumber}
                    onChange={(e) => setFormData({ ...formData, roomNumber: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Experience (Yrs)</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.experienceYears}
                    onChange={(e) => setFormData({ ...formData, experienceYears: Number(e.target.value) })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Assigned Shift</label>
                <select
                  value={formData.shift}
                  onChange={(e) => setFormData({ ...formData, shift: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                  className="flex items-center space-x-1.5 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold shadow-md shadow-indigo-600/20 disabled:opacity-50"
                >
                  {submitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isEditing ? 'Save Changes' : 'Register Doctor'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={deleteModalOpen}
        title={`Archive or Delete Dr. ${doctorToDelete?.user?.firstName} ${doctorToDelete?.user?.lastName}?`}
        message={`Are you sure you want to remove Dr. ${doctorToDelete?.user?.firstName} ${doctorToDelete?.user?.lastName} (${doctorToDelete?.employeeId})? If the doctor has past encounters or patient bookings, duty status will be disabled and login deactivated.`}
        confirmText="Confirm Delete / Deactivate"
        isDestructive={true}
        isLoading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => {
          setDeleteModalOpen(false);
          setDoctorToDelete(null);
        }}
      />
    </div>
  );
}
