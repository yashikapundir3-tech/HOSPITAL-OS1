'use client';

import React, { useState, useEffect } from 'react';
import { fetchApi } from '@/lib/api';
import { ConfirmationModal } from '@/components/ui/ConfirmationModal';
import {
  Building2,
  Stethoscope,
  Plus,
  Pencil,
  Trash2,
  Search,
  RefreshCw,
  Phone,
  MapPin,
  UserCheck,
  Activity,
  Layers,
  CheckCircle2,
  X,
} from 'lucide-react';

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    floor: 1,
    headDoctorName: '',
    location: '',
    contactPhone: '',
    services: '',
    status: 'ACTIVE',
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Deletion modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deptToDelete, setDeptToDelete] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadDepartments = async () => {
    try {
      setLoading(true);
      const data = await fetchApi('/api/departments');
      setDepartments(data);
    } catch (e: any) {
      console.error('Failed to load departments', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDepartments();
  }, []);

  const openCreateModal = () => {
    setIsEditing(false);
    setEditingId(null);
    setFormData({
      name: '',
      code: '',
      description: '',
      floor: 1,
      headDoctorName: '',
      location: '',
      contactPhone: '',
      services: '',
      status: 'ACTIVE',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (dept: any) => {
    setIsEditing(true);
    setEditingId(dept.id);
    setFormData({
      name: dept.name || '',
      code: dept.code || '',
      description: dept.description || '',
      floor: dept.floor || 1,
      headDoctorName: dept.headDoctorName || '',
      location: dept.location || '',
      contactPhone: dept.contactPhone || '',
      services: dept.services || '',
      status: dept.status || 'ACTIVE',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!formData.name.trim() || !formData.code.trim()) {
      setFormError('Department Name and Code are mandatory.');
      return;
    }

    try {
      setSubmitting(true);
      if (isEditing && editingId) {
        await fetchApi(`/api/departments/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(formData),
        });
      } else {
        await fetchApi('/api/departments', {
          method: 'POST',
          body: JSON.stringify(formData),
        });
      }
      setIsModalOpen(false);
      await loadDepartments();
    } catch (err: any) {
      setFormError(err.message || 'Operation failed. Please check input parameters.');
    } finally {
      setSubmitting(false);
    }
  };

  const triggerDelete = (dept: any) => {
    setDeptToDelete(dept);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!deptToDelete) return;
    try {
      setDeleting(true);
      await fetchApi(`/api/departments/${deptToDelete.id}`, {
        method: 'DELETE',
      });
      setDeleteModalOpen(false);
      setDeptToDelete(null);
      await loadDepartments();
    } catch (err: any) {
      alert(`Deletion notice: ${err.message}`);
    } finally {
      setDeleting(false);
    }
  };

  const filtered = departments.filter((d) => {
    const term = searchTerm.toLowerCase();
    return (
      d.name.toLowerCase().includes(term) ||
      d.code.toLowerCase().includes(term) ||
      (d.description && d.description.toLowerCase().includes(term))
    );
  });

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <Building2 className="w-6 h-6 text-sky-600" />
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Clinical Departments & Facilities</h1>
            <span className="text-xs bg-sky-100 text-sky-700 px-2.5 py-0.5 rounded-full font-bold">
              {departments.length} Departments
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Centrally manage medical departments, assign ward locations, specialty services, and clinical heads.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search departments..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl w-64 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <button
            onClick={openCreateModal}
            className="flex items-center space-x-2 bg-sky-600 hover:bg-sky-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm shadow-sky-200"
          >
            <Plus className="w-4 h-4" />
            <span>Add Department</span>
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {loading ? (
          <div className="col-span-full py-16 text-center text-slate-400">
            <RefreshCw className="w-7 h-7 animate-spin mx-auto mb-2 text-sky-600" />
            Syncing department database...
          </div>
        ) : filtered.length === 0 ? (
          <div className="col-span-full py-16 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
            No departments found matching &quot;{searchTerm}&quot;.
          </div>
        ) : (
          filtered.map((dept) => (
            <div
              key={dept.id}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between hover:border-sky-300 transition-all"
            >
              <div>
                <div className="flex items-start justify-between border-b border-slate-100 pb-3 mb-3">
                  <div>
                    <div className="flex items-center space-x-2">
                      <h3 className="font-bold text-base text-slate-900">{dept.name}</h3>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          dept.status === 'ACTIVE'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {dept.status || 'ACTIVE'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1 line-clamp-2">{dept.description}</div>
                  </div>
                  <span className="px-2.5 py-1 bg-sky-50 border border-sky-200 text-sky-800 font-mono font-bold rounded-lg text-xs">
                    {dept.code}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-slate-600 mb-4">
                  {dept.headDoctorName && (
                    <div className="flex items-center space-x-2">
                      <UserCheck className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                      <span className="truncate">
                        <strong>Head:</strong> {dept.headDoctorName}
                      </span>
                    </div>
                  )}
                  {dept.location && (
                    <div className="flex items-center space-x-2">
                      <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                      <span className="truncate">
                        <strong>Location:</strong> {dept.location}
                      </span>
                    </div>
                  )}
                  {dept.contactPhone && (
                    <div className="flex items-center space-x-2">
                      <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>
                        <strong>Ext:</strong> {dept.contactPhone}
                      </span>
                    </div>
                  )}
                  {dept.services && (
                    <div className="text-[11px] text-slate-500 italic mt-1">
                      <strong>Services:</strong> {dept.services}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="p-2 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="font-black text-slate-900 text-sm">{dept._count?.doctors ?? 0}</div>
                    <div className="text-[10px] text-slate-500 font-semibold">Doctors</div>
                  </div>
                  <div className="p-2 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="font-black text-slate-900 text-sm">{dept._count?.nurses ?? 0}</div>
                    <div className="text-[10px] text-slate-500 font-semibold">Nurses</div>
                  </div>
                  <div className="p-2 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="font-black text-slate-900 text-sm">{dept._count?.rooms ?? 0}</div>
                    <div className="text-[10px] text-slate-500 font-semibold">Wards</div>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 mt-4 flex items-center justify-between text-xs">
                <span className="flex items-center space-x-1 font-medium text-slate-500">
                  <Layers className="w-3.5 h-3.5 text-slate-400" />
                  <span>Floor {dept.floor}</span>
                </span>
                <div className="flex items-center space-x-1.5">
                  <button
                    onClick={() => openEditModal(dept)}
                    className="p-1.5 text-slate-600 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-colors"
                    title="Edit Department"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => triggerDelete(dept)}
                    className="p-1.5 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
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

      {/* Add / Edit Department Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <Building2 className="w-5 h-5 text-sky-600" />
                <h3 className="text-lg font-bold text-slate-900">
                  {isEditing ? 'Edit Clinical Department' : 'Add New Clinical Department'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-3 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Department Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Oncology"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Department Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ONC"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono uppercase focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="Specialty clinical focus and medical unit description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Building Floor (1-5)</label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={formData.floor}
                    onChange={(e) => setFormData({ ...formData, floor: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Department Head</label>
                  <input
                    type="text"
                    placeholder="Dr. Full Name"
                    value={formData.headDoctorName}
                    onChange={(e) => setFormData({ ...formData, headDoctorName: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Wing / Location</label>
                  <input
                    type="text"
                    placeholder="e.g. North Wing, 3rd Floor"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Contact Phone / Ext</label>
                  <input
                    type="text"
                    placeholder="e.g. +91 98765 43210"
                    value={formData.contactPhone}
                    onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Services Offered</label>
                  <input
                    type="text"
                    placeholder="Chemotherapy, Radiation, Consults"
                    value={formData.services}
                    onChange={(e) => setFormData({ ...formData, services: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 font-semibold"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={submitting}
                  className="px-4 py-2 font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center space-x-1.5 px-4 py-2 font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl shadow-sm shadow-sky-200 transition-all disabled:opacity-50"
                >
                  {submitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isEditing ? 'Save Changes' : 'Create Department'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={deleteModalOpen}
        title={`Deactivate or Delete ${deptToDelete?.name}?`}
        message={`Are you sure you want to remove ${deptToDelete?.name} (${deptToDelete?.code})? If this department has linked doctors, nurses, or past encounters, it will be safely deactivated to preserve historical integrity.`}
        confirmText="Confirm Delete / Archive"
        isDestructive={true}
        isLoading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => {
          setDeleteModalOpen(false);
          setDeptToDelete(null);
        }}
      />
    </div>
  );
}
