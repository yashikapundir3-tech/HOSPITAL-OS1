'use client';

import React, { useState, useEffect } from 'react';
import { fetchApi } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import { ConfirmationModal } from '@/components/ui/ConfirmationModal';
import {
  Users,
  Search,
  Plus,
  UserPlus,
  Phone,
  FileText,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  CheckCircle,
  X,
  RefreshCw,
  ExternalLink,
  Pencil,
  Trash2,
  Building2,
  AlertCircle,
  HeartPulse,
} from 'lucide-react';
import Link from 'next/link';

export default function PatientsPage() {
  const [patients, setPatients] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [meta, setMeta] = useState<any>({ total: 0, page: 1, limit: 15, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedPatient, setSelectedPatient] = useState<any>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingPatientId, setEditingPatientId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Form State
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    dateOfBirth: '1995-05-15',
    gender: 'Male',
    bloodGroup: 'B+',
    phone: '',
    email: '',
    address: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    insuranceProvider: '',
    insuranceNumber: '',
    medicalHistory: '',
    assignedDepartmentId: '',
  });

  // Deletion state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [patientToDelete, setPatientToDelete] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadDepartments = async () => {
    try {
      const data = await fetchApi('/api/departments');
      setDepartments(data);
    } catch (e) {
      console.error('Failed to load departments', e);
    }
  };

  const loadPatients = async (page = 1, searchQuery = search) => {
    setLoading(true);
    try {
      const res = await fetchApi(
        `/api/patients?page=${page}&limit=15${searchQuery ? `&search=${encodeURIComponent(searchQuery)}` : ''}`,
      );
      setPatients(res.data);
      setMeta(res.meta);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPatients(1, search);
    loadDepartments();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadPatients(1, search);
  };

  const openCreateModal = () => {
    setIsEditing(false);
    setEditingPatientId(null);
    setFormData({
      firstName: '',
      lastName: '',
      dateOfBirth: '1995-05-15',
      gender: 'Male',
      bloodGroup: 'B+',
      phone: '',
      email: '',
      address: '',
      emergencyContactName: '',
      emergencyContactPhone: '',
      insuranceProvider: 'Star Health Insurance',
      insuranceNumber: '',
      medicalHistory: '',
      assignedDepartmentId: departments[0]?.id || '',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (p: any) => {
    setIsEditing(true);
    setEditingPatientId(p.id);
    setFormData({
      firstName: p.firstName || '',
      lastName: p.lastName || '',
      dateOfBirth: p.dateOfBirth ? p.dateOfBirth.slice(0, 10) : '1995-05-15',
      gender: p.gender || 'Male',
      bloodGroup: p.bloodGroup || 'B+',
      phone: p.phone || '',
      email: p.email || '',
      address: p.address || '',
      emergencyContactName: p.emergencyContactName || '',
      emergencyContactPhone: p.emergencyContactPhone || '',
      insuranceProvider: p.insuranceProvider || '',
      insuranceNumber: p.insuranceNumber || '',
      medicalHistory: p.medicalHistory || '',
      assignedDepartmentId: p.assignedDepartmentId || '',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!formData.firstName.trim() || !formData.lastName.trim() || !formData.phone.trim()) {
      setFormError('First Name, Last Name, and Phone Number are required.');
      return;
    }

    try {
      setSubmitting(true);
      if (isEditing && editingPatientId) {
        await fetchApi(`/api/patients/${editingPatientId}`, {
          method: 'PUT',
          body: JSON.stringify(formData),
        });
      } else {
        await fetchApi('/api/patients', {
          method: 'POST',
          body: JSON.stringify(formData),
        });
      }
      setIsModalOpen(false);
      await loadPatients(meta.page, search);
    } catch (err: any) {
      setFormError(err.message || 'Operation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const triggerDelete = (p: any) => {
    setPatientToDelete(p);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!patientToDelete) return;
    try {
      setDeleting(true);
      await fetchApi(`/api/patients/${patientToDelete.id}`, {
        method: 'DELETE',
      });
      setDeleteModalOpen(false);
      setPatientToDelete(null);
      await loadPatients(meta.page, search);
    } catch (err: any) {
      alert(`Notice: ${err.message}`);
    } finally {
      setDeleting(false);
    }
  };

  const viewPatientDetails = async (id: string) => {
    try {
      const details = await fetchApi(`/api/patients/${id}`);
      setSelectedPatient(details);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <Users className="w-6 h-6 text-sky-600" />
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Patient Directory & Registry</h1>
            <span className="text-xs bg-sky-100 text-sky-700 px-2.5 py-0.5 rounded-full font-bold">
              {meta.total} Registered Records
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time PostgreSQL patient records, automatic MRN generation, department assignments, and clinical histories.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center space-x-2 bg-sky-600 hover:bg-sky-700 text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow-md shadow-sky-600/20 transition"
        >
          <UserPlus className="w-4 h-4" />
          <span>Register New Patient</span>
        </button>
      </div>

      {/* Search & Filter Bar */}
      <form onSubmit={handleSearch} className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search by patient name, MRN (e.g. MRN-2026-00001), or phone number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-sm"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition"
        >
          Search
        </button>
        {search && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              loadPatients(1, '');
            }}
            className="px-3 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold rounded-xl transition"
          >
            Clear
          </button>
        )}
      </form>

      {/* Patient Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                <th className="py-3.5 px-4">MRN</th>
                <th className="py-3.5 px-4">Patient Name</th>
                <th className="py-3.5 px-4">Department</th>
                <th className="py-3.5 px-4">Gender / DOB</th>
                <th className="py-3.5 px-4">Blood Group</th>
                <th className="py-3.5 px-4">Contact Phone</th>
                <th className="py-3.5 px-4">Insurance</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-sky-600" />
                    Fetching patient records from database...
                  </td>
                </tr>
              ) : patients.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    No matching patient records found.
                  </td>
                </tr>
              ) : (
                patients.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50 transition">
                    <td className="py-3.5 px-4 font-mono font-bold text-sky-700">{p.mrn}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      <div>
                        {p.firstName} {p.lastName}
                        {p.status === 'INACTIVE' && (
                          <span className="ml-2 px-1.5 py-0.5 bg-slate-100 text-slate-500 text-[10px] rounded">
                            Archived
                          </span>
                        )}
                      </div>
                      {p.medicalHistory && (
                        <div className="text-[10px] text-slate-400 font-normal truncate max-w-xs">
                          {p.medicalHistory}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      {p.assignedDepartment ? (
                        <span className="px-2 py-0.5 bg-sky-50 text-sky-700 border border-sky-200 rounded font-semibold text-[10px]">
                          {p.assignedDepartment.name}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[10px]">General</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {p.gender} • {formatDate(p.dateOfBirth)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 bg-rose-50 text-rose-700 rounded font-bold text-[10px] border border-rose-200">
                        {p.bloodGroup || 'N/A'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{p.phone}</td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {p.insuranceProvider ? (
                        <span className="flex items-center space-x-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="truncate max-w-[120px]">{p.insuranceProvider}</span>
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[10px]">Self Pay</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        onClick={() => viewPatientDetails(p.id)}
                        className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-semibold transition"
                      >
                        Profile
                      </button>
                      <button
                        onClick={() => openEditModal(p)}
                        className="p-1 text-slate-600 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition"
                        title="Edit Patient Record"
                      >
                        <Pencil className="w-3.5 h-3.5 inline" />
                      </button>
                      <button
                        onClick={() => triggerDelete(p)}
                        className="p-1 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                        title="Delete / Archive Patient"
                      >
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                      <Link
                        href={`/patient-journey?patientId=${p.id}`}
                        className="px-2 py-1 bg-sky-50 hover:bg-sky-100 text-sky-700 rounded-lg text-[11px] font-semibold transition inline-flex items-center space-x-1"
                      >
                        <span>Journey</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <div>
            Showing Page <span className="font-bold text-slate-900">{meta.page}</span> of{' '}
            <span className="font-bold text-slate-900">{meta.totalPages}</span> ({meta.total} Total Patients)
          </div>
          <div className="flex items-center space-x-2">
            <button
              disabled={meta.page <= 1}
              onClick={() => loadPatients(meta.page - 1)}
              className="p-1.5 bg-white border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-100 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              disabled={meta.page >= meta.totalPages}
              onClick={() => loadPatients(meta.page + 1)}
              className="p-1.5 bg-white border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-100 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Register / Edit Patient Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center space-x-2">
                <UserPlus className="w-5 h-5 text-sky-600" />
                <h2 className="text-base font-bold text-slate-900">
                  {isEditing ? 'Edit Patient Information' : 'Register New Patient (Auto-MRN)'}
                </h2>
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

            <form onSubmit={handleFormSubmit} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">First Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                    placeholder="e.g. Siddharth"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Last Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                    placeholder="e.g. Malhotra"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Date of Birth</label>
                  <input
                    type="date"
                    required
                    value={formData.dateOfBirth}
                    onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Gender</label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Blood Group</label>
                  <select
                    value={formData.bloodGroup}
                    onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Primary Phone *</label>
                  <input
                    type="text"
                    required
                    placeholder="+91 98765 43210"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Email Address</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                    placeholder="patient@example.com"
                  />
                </div>
              </div>

              {/* Dynamic Assigned Department */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Assigned Clinical Department (Dynamic from DB)
                </label>
                <select
                  value={formData.assignedDepartmentId}
                  onChange={(e) => setFormData({ ...formData, assignedDepartmentId: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 font-medium"
                >
                  <option value="">-- No Direct Department Assignment --</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.code}) - Level {d.floor}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Relevant Medical History & Allergies</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Hypertension, Penicillin allergy, Type-2 Diabetes"
                  value={formData.medicalHistory}
                  onChange={(e) => setFormData({ ...formData, medicalHistory: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Residential Address</label>
                <input
                  type="text"
                  placeholder="Street, City, State"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Emergency Contact Person</label>
                  <input
                    type="text"
                    value={formData.emergencyContactName}
                    onChange={(e) => setFormData({ ...formData, emergencyContactName: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Emergency Contact Phone</label>
                  <input
                    type="text"
                    value={formData.emergencyContactPhone}
                    onChange={(e) => setFormData({ ...formData, emergencyContactPhone: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Insurance Provider</label>
                  <input
                    type="text"
                    value={formData.insuranceProvider}
                    onChange={(e) => setFormData({ ...formData, insuranceProvider: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Policy / Card Number</label>
                  <input
                    type="text"
                    value={formData.insuranceNumber}
                    onChange={(e) => setFormData({ ...formData, insuranceNumber: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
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
                  <span>{isEditing ? 'Save Changes' : 'Confirm Registration'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Patient Profile View Drawer / Modal */}
      {selectedPatient && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  {selectedPatient.firstName} {selectedPatient.lastName}
                </h2>
                <div className="text-xs font-mono text-sky-700 font-bold">{selectedPatient.mrn}</div>
              </div>
              <button onClick={() => setSelectedPatient(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3 rounded-xl">
                <div>
                  <span className="text-slate-400 block text-[10px]">DOB / Age</span>
                  <span className="font-semibold text-slate-800">{formatDate(selectedPatient.dateOfBirth)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Gender</span>
                  <span className="font-semibold text-slate-800">{selectedPatient.gender}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Blood Group</span>
                  <span className="font-bold text-rose-600">{selectedPatient.bloodGroup || 'N/A'}</span>
                </div>
              </div>

              {selectedPatient.medicalHistory && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
                  <span className="text-amber-800 font-bold block text-[11px] mb-0.5">Recorded Medical History:</span>
                  <span className="text-amber-900">{selectedPatient.medicalHistory}</span>
                </div>
              )}

              <div>
                <h3 className="font-bold text-slate-800 mb-2">Recent Clinical Encounters</h3>
                {selectedPatient.encounters?.length > 0 ? (
                  <div className="space-y-2">
                    {selectedPatient.encounters.slice(0, 3).map((e: any) => (
                      <div key={e.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                        <div className="flex items-center justify-between font-semibold">
                          <span>{e.department?.name} Consultation</span>
                          <span className="text-slate-400 text-[10px]">{formatDate(e.createdAt)}</span>
                        </div>
                        <div className="text-slate-600 mt-1">Diagnosis: {e.diagnosis}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-slate-400 text-center py-3">No recorded encounters yet</div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <Link
                  href={`/patient-journey?patientId=${selectedPatient.id}`}
                  className="px-4 py-2 bg-sky-600 text-white rounded-xl font-semibold flex items-center space-x-1 shadow-md shadow-sky-600/20"
                >
                  <span>Open Full Patient Journey</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={deleteModalOpen}
        title={`Archive Patient ${patientToDelete?.firstName} ${patientToDelete?.lastName}?`}
        message={`Are you sure you want to delete or archive patient ${patientToDelete?.mrn}? To preserve electronic healthcare compliance, if the patient has appointments, clinical notes, or admissions, the status will be changed to ARCHIVED.`}
        confirmText="Confirm Archive / Delete"
        isDestructive={true}
        isLoading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => {
          setDeleteModalOpen(false);
          setPatientToDelete(null);
        }}
      />
    </div>
  );
}
