'use client';

import React, { useState, useEffect } from 'react';
import { fetchApi } from '@/lib/api';
import { ConfirmationModal } from '@/components/ui/ConfirmationModal';
import {
  UserCog,
  Building,
  BadgeCheck,
  RefreshCw,
  Plus,
  Pencil,
  Trash2,
  Search,
  Mail,
  Phone,
  Clock,
  Shield,
  X,
} from 'lucide-react';

export default function StaffPage() {
  const [staff, setStaff] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [staffType, setStaffType] = useState<string>('');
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
    staffType: 'RECEPTION',
    designation: 'Senior Front Desk Officer',
    shift: 'MORNING',
  });

  // Deletion Modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [staffToDelete, setStaffToDelete] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async (type = staffType) => {
    setLoading(true);
    try {
      const [staffData, depts] = await Promise.all([
        fetchApi(`/api/staff${type ? `?staffType=${type}` : ''}`),
        fetchApi('/api/departments'),
      ]);
      setStaff(staffData);
      setDepartments(depts);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData('');
  }, []);

  const types = [
    { label: 'All Operations Staff', value: '' },
    { label: 'Laboratory Technical Staff', value: 'LAB' },
    { label: 'Pharmacy Dispensary Staff', value: 'PHARMACY' },
    { label: 'Billing & Cashier Officers', value: 'BILLING' },
    { label: 'Reception & Triage Staff', value: 'RECEPTION' },
    { label: 'General / Operations Staff', value: 'GENERAL' },
  ];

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
      staffType: 'RECEPTION',
      designation: 'Senior Front Desk Executive',
      shift: 'MORNING',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (s: any) => {
    setIsEditing(true);
    setEditingId(s.id);
    setFormData({
      firstName: s.user?.firstName || '',
      lastName: s.user?.lastName || '',
      email: s.user?.email || '',
      phone: s.user?.phone || '',
      password: '',
      departmentId: s.departmentId || '',
      staffType: s.staffType || 'RECEPTION',
      designation: s.designation || '',
      shift: s.shift || 'MORNING',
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

    try {
      setSubmitting(true);
      if (isEditing && editingId) {
        await fetchApi(`/api/staff/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(formData),
        });
      } else {
        await fetchApi('/api/staff', {
          method: 'POST',
          body: JSON.stringify(formData),
        });
      }
      setIsModalOpen(false);
      await loadData(staffType);
    } catch (err: any) {
      setFormError(err.message || 'Operation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const triggerDelete = (s: any) => {
    setStaffToDelete(s);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!staffToDelete) return;
    try {
      setDeleting(true);
      await fetchApi(`/api/staff/${staffToDelete.id}`, {
        method: 'DELETE',
      });
      setDeleteModalOpen(false);
      setStaffToDelete(null);
      await loadData(staffType);
    } catch (err: any) {
      alert(`Delete error: ${err.message}`);
    } finally {
      setDeleting(false);
    }
  };

  const filteredStaff = staff.filter((s) => {
    if (!search) return true;
    const q = search.toLowerCase();
    const name = `${s.user?.firstName} ${s.user?.lastName}`.toLowerCase();
    const emp = (s.employeeId || '').toLowerCase();
    const des = (s.designation || '').toLowerCase();
    const type = (s.staffType || '').toLowerCase();
    return name.includes(q) || emp.includes(q) || des.includes(q) || type.includes(q);
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <UserCog className="w-6 h-6 text-sky-600" />
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Hospital Support & Operations Staff</h1>
            <span className="text-xs bg-sky-100 text-sky-700 px-2.5 py-0.5 rounded-full font-bold">
              {staff.length} Active Personnel
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Receptionists, laboratory technicians, pharmacy dispensers, billing officers, and administrative personnel.
          </p>
        </div>

        {/* Filter & Add Button */}
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={staffType}
            onChange={(e) => {
              setStaffType(e.target.value);
              loadData(e.target.value);
            }}
            className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            {types.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>

          <button
            onClick={openCreateModal}
            className="flex items-center space-x-2 bg-sky-600 hover:bg-sky-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-md shadow-sky-600/20 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Register Staff / Receptionist</span>
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          type="text"
          placeholder="Search by staff member name, employee ID (STF-001), designation, or department..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-sm"
        />
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {loading ? (
          <div className="col-span-full py-16 text-center text-slate-400">
            <RefreshCw className="w-7 h-7 animate-spin mx-auto mb-2 text-sky-600" />
            Loading staff directory...
          </div>
        ) : filteredStaff.length === 0 ? (
          <div className="col-span-full py-16 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
            No personnel found matching filter criteria.
          </div>
        ) : (
          filteredStaff.map((s) => (
            <div
              key={s.id}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between hover:border-sky-300 transition-all"
            >
              <div>
                <div className="flex items-start justify-between border-b border-slate-100 pb-3 mb-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center font-bold text-sm">
                      {s.user?.firstName ? s.user.firstName[0] : 'S'}
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-slate-900">
                        {s.user?.firstName} {s.user?.lastName}
                      </h3>
                      <div className="text-[10px] text-slate-400 font-mono">{s.employeeId}</div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                    {s.staffType}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-slate-600 mb-4">
                  <div className="flex items-center space-x-2">
                    <BadgeCheck className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span className="font-semibold text-slate-800">{s.designation}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Department: {s.department?.name || 'General Operations'}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Shift: {s.shift || 'MORNING'}</span>
                  </div>
                  {s.user?.role && (
                    <div className="flex items-center space-x-2">
                      <Shield className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="text-[11px] font-mono font-semibold text-sky-700">Role: {s.user.role}</span>
                    </div>
                  )}
                  {s.user?.email && (
                    <div className="flex items-center space-x-2 truncate">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{s.user.email}</span>
                    </div>
                  )}
                  {s.user?.phone && (
                    <div className="flex items-center space-x-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{s.user.phone}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-[11px] text-slate-400 font-medium">Status: Active</span>

                <div className="flex items-center space-x-1.5">
                  <button
                    onClick={() => openEditModal(s)}
                    className="p-1.5 text-slate-600 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition"
                    title="Edit Staff Record"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => triggerDelete(s)}
                    className="p-1.5 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                    title="Delete Staff Member"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add / Edit Staff Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center space-x-2">
                <UserCog className="w-5 h-5 text-sky-600" />
                <h3 className="text-base font-bold text-slate-900">
                  {isEditing ? 'Edit Staff Profile' : 'Register Support Staff / Receptionist'}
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
                    placeholder="Ankit"
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Last Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Kapoor"
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Email (System Login) *</label>
                  <input
                    type="email"
                    required
                    placeholder="ankit.kapoor@hospital.org"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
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
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Operational Staff Type *</label>
                  <select
                    value={formData.staffType}
                    onChange={(e) => {
                      const type = e.target.value;
                      let des = 'Staff Executive';
                      if (type === 'RECEPTION') des = 'Front Desk & Triage Officer';
                      else if (type === 'LAB') des = 'Medical Laboratory Technician';
                      else if (type === 'PHARMACY') des = 'Licensed Pharmacist';
                      else if (type === 'BILLING') des = 'Patient Billing & Accounts Officer';
                      else if (type === 'GENERAL') des = 'Hospital Operations Administrator';
                      setFormData({ ...formData, staffType: type, designation: des });
                    }}
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 font-semibold text-sky-800"
                  >
                    <option value="RECEPTION">RECEPTION (Role: RECEPTIONIST)</option>
                    <option value="LAB">LAB (Role: LAB_STAFF)</option>
                    <option value="PHARMACY">PHARMACY (Role: PHARMACY_STAFF)</option>
                    <option value="BILLING">BILLING (Role: BILLING_STAFF)</option>
                    <option value="GENERAL">GENERAL (Role: ADMIN)</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Designation Title *</label>
                  <input
                    type="text"
                    required
                    value={formData.designation}
                    onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Department</label>
                  <select
                    value={formData.departmentId}
                    onChange={(e) => setFormData({ ...formData, departmentId: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 font-medium"
                  >
                    <option value="">-- General / Hospital-wide --</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Contact Phone</label>
                  <input
                    type="text"
                    placeholder="+91 98765 33445"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Assigned Shift</label>
                <select
                  value={formData.shift}
                  onChange={(e) => setFormData({ ...formData, shift: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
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
                  className="flex items-center space-x-1.5 px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-semibold shadow-md shadow-sky-600/20 disabled:opacity-50"
                >
                  {submitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isEditing ? 'Save Changes' : 'Register Staff Account'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={deleteModalOpen}
        title={`Remove Staff Member ${staffToDelete?.user?.firstName} ${staffToDelete?.user?.lastName}?`}
        message={`Are you sure you want to remove ${staffToDelete?.user?.firstName} ${staffToDelete?.user?.lastName} (${staffToDelete?.employeeId} - ${staffToDelete?.staffType})? The login account and staff profile will be removed.`}
        confirmText="Confirm Delete"
        isDestructive={true}
        isLoading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => {
          setDeleteModalOpen(false);
          setStaffToDelete(null);
        }}
      />
    </div>
  );
}
