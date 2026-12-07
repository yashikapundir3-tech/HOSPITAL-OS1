'use client';

import React, { useState, useEffect } from 'react';
import { fetchApi } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import { ConfirmationModal } from '@/components/ui/ConfirmationModal';
import {
  CalendarCheck,
  Calendar,
  Clock,
  Plus,
  CheckCircle,
  XCircle,
  UserCheck,
  RefreshCw,
  X,
  Stethoscope,
  Building,
  Pencil,
  Trash2,
  Ticket,
} from 'lucide-react';

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedDeptFilter, setSelectedDeptFilter] = useState('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('');

  // Booking / Edit Modal
  const [showBookModal, setShowBookModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [bookData, setBookData] = useState({
    patientId: '',
    departmentId: '',
    doctorId: '',
    appointmentDate: new Date().toISOString().split('T')[0],
    timeSlot: '10:00 AM',
    reason: 'Follow-up health review',
    notes: '',
  });

  // Deletion Modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [apptToDelete, setApptToDelete] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (selectedDeptFilter) q.append('departmentId', selectedDeptFilter);
      if (selectedStatusFilter) q.append('status', selectedStatusFilter);

      const [appts, depts, docs, pts] = await Promise.all([
        fetchApi(`/api/appointments?${q.toString()}`),
        fetchApi('/api/departments'),
        fetchApi('/api/doctors'),
        fetchApi('/api/patients?limit=100'),
      ]);
      setAppointments(appts);
      setDepartments(depts);
      setDoctors(docs);
      setPatients(pts.data);

      if (depts.length > 0 && docs.length > 0 && pts.data.length > 0 && !bookData.patientId) {
        setBookData((prev) => ({
          ...prev,
          departmentId: depts[0].id,
          doctorId: docs[0].id,
          patientId: pts.data[0].id,
        }));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedDeptFilter, selectedStatusFilter]);

  const openBookModal = () => {
    setIsEditing(false);
    setEditingId(null);
    setBookData({
      patientId: patients[0]?.id || '',
      departmentId: departments[0]?.id || '',
      doctorId: doctors[0]?.id || '',
      appointmentDate: new Date().toISOString().split('T')[0],
      timeSlot: '10:00 AM',
      reason: 'Regular consultation and health review',
      notes: '',
    });
    setFormError('');
    setShowBookModal(true);
  };

  const openEditModal = (a: any) => {
    setIsEditing(true);
    setEditingId(a.id);
    setBookData({
      patientId: a.patientId,
      departmentId: a.departmentId,
      doctorId: a.doctorId,
      appointmentDate: a.appointmentDate ? a.appointmentDate.slice(0, 10) : new Date().toISOString().split('T')[0],
      timeSlot: a.timeSlot || '10:00 AM',
      reason: a.reason || '',
      notes: a.notes || '',
    });
    setFormError('');
    setShowBookModal(true);
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!bookData.patientId || !bookData.doctorId || !bookData.departmentId) {
      setFormError('Patient, Department, and Doctor must be selected.');
      return;
    }

    try {
      setSubmitting(true);
      if (isEditing && editingId) {
        await fetchApi(`/api/appointments/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(bookData),
        });
      } else {
        await fetchApi('/api/appointments', {
          method: 'POST',
          body: JSON.stringify(bookData),
        });
      }
      setShowBookModal(false);
      await loadData();
    } catch (err: any) {
      setFormError(err.message || 'Operation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckIn = async (id: string) => {
    try {
      const res = await fetchApi(`/api/appointments/${id}/check-in`, { method: 'POST' });
      alert(`Patient checked in! Token issued: #${res.ticket.tokenNumber} (${res.ticket.ticketNumber})`);
      await loadData();
    } catch (err: any) {
      alert(`Check-in Error: ${err.message}`);
    }
  };

  const triggerDelete = (a: any) => {
    setApptToDelete(a);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!apptToDelete) return;
    try {
      setDeleting(true);
      await fetchApi(`/api/appointments/${apptToDelete.id}`, { method: 'DELETE' });
      setDeleteModalOpen(false);
      setApptToDelete(null);
      await loadData();
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    } finally {
      setDeleting(false);
    }
  };

  // Filter doctors by selected department in booking form
  const availableDoctorsForDept = doctors.filter((d) =>
    bookData.departmentId ? d.departmentId === bookData.departmentId : true,
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <CalendarCheck className="w-6 h-6 text-sky-600" />
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Appointment Scheduling & OPD Triage</h1>
            <span className="text-xs bg-sky-100 text-sky-700 px-2.5 py-0.5 rounded-full font-bold">
              {appointments.length} Appointments
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Dynamic patient booking, physician time-slot conflict validation, and automatic queue token check-in.
          </p>
        </div>

        <button
          onClick={openBookModal}
          className="flex items-center space-x-2 bg-sky-600 hover:bg-sky-700 text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow-md shadow-sky-600/20 transition"
        >
          <Plus className="w-4 h-4" />
          <span>Book Appointment</span>
        </button>
      </div>

      {/* Filter Row */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={selectedDeptFilter}
          onChange={(e) => setSelectedDeptFilter(e.target.value)}
          className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-sm"
        >
          <option value="">All Clinical Departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name} ({d.code})
            </option>
          ))}
        </select>

        <select
          value={selectedStatusFilter}
          onChange={(e) => setSelectedStatusFilter(e.target.value)}
          className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-sm"
        >
          <option value="">All Statuses</option>
          <option value="SCHEDULED">SCHEDULED</option>
          <option value="CHECKED_IN">CHECKED_IN</option>
          <option value="IN_CONSULTATION">IN_CONSULTATION</option>
          <option value="COMPLETED">COMPLETED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>
      </div>

      {/* Appointment Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                <th className="py-3.5 px-4">Booking #</th>
                <th className="py-3.5 px-4">Patient Details</th>
                <th className="py-3.5 px-4">Consultant Physician</th>
                <th className="py-3.5 px-4">Department & Room</th>
                <th className="py-3.5 px-4">Date & Slot</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-sky-600" />
                    Fetching appointments from database...
                  </td>
                </tr>
              ) : appointments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No matching appointments found.
                  </td>
                </tr>
              ) : (
                appointments.map((a) => {
                  const isScheduled = a.status === 'SCHEDULED';
                  return (
                    <tr key={a.id} className="hover:bg-slate-50 transition">
                      <td className="py-3.5 px-4 font-mono font-bold text-sky-700">{a.appointmentNumber}</td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">
                          {a.patient?.firstName} {a.patient?.lastName}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">{a.patient?.mrn}</div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">
                        Dr. {a.doctor?.user?.firstName} {a.doctor?.user?.lastName}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        <div>{a.department?.name}</div>
                        <div className="text-[10px] text-slate-400 font-semibold">Chamber: {a.doctor?.roomNumber}</div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        <div className="flex items-center space-x-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          <span>{formatDate(a.appointmentDate)}</span>
                        </div>
                        <div className="flex items-center space-x-1 text-[11px] text-sky-700 font-bold">
                          <Clock className="w-3 h-3 text-sky-500" />
                          <span>{a.timeSlot}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                            a.status === 'COMPLETED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : a.status === 'CHECKED_IN'
                              ? 'bg-indigo-100 text-indigo-800'
                              : a.status === 'IN_CONSULTATION'
                              ? 'bg-amber-100 text-amber-800'
                              : a.status === 'CANCELLED'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-sky-100 text-sky-800'
                          }`}
                        >
                          {a.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-1 whitespace-nowrap">
                        {isScheduled && (
                          <button
                            onClick={() => handleCheckIn(a.id)}
                            className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-semibold transition inline-flex items-center space-x-1 shadow-sm"
                          >
                            <Ticket className="w-3 h-3" />
                            <span>Check-in</span>
                          </button>
                        )}
                        <button
                          onClick={() => openEditModal(a)}
                          className="p-1 text-slate-600 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition"
                          title="Edit / Reschedule"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => triggerDelete(a)}
                          className="p-1 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                          title="Cancel / Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Book / Edit Modal */}
      {showBookModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center space-x-2">
                <CalendarCheck className="w-5 h-5 text-sky-600" />
                <h2 className="text-base font-bold text-slate-900">
                  {isEditing ? 'Reschedule / Edit Appointment' : 'Book OPD Doctor Appointment'}
                </h2>
              </div>
              <button onClick={() => setShowBookModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl">
                {formError}
              </div>
            )}

            <form onSubmit={handleBookingSubmit} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Select Patient (Dynamic from DB) *</label>
                <select
                  required
                  value={bookData.patientId}
                  onChange={(e) => setBookData({ ...bookData, patientId: e.target.value })}
                  className="w-full p-2.5 border rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.mrn} — {p.firstName} {p.lastName} ({p.phone})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Department *</label>
                  <select
                    required
                    value={bookData.departmentId}
                    onChange={(e) => {
                      const deptId = e.target.value;
                      const deptDocs = doctors.filter((d) => d.departmentId === deptId);
                      setBookData({
                        ...bookData,
                        departmentId: deptId,
                        doctorId: deptDocs[0]?.id || bookData.doctorId,
                      });
                    }}
                    className="w-full p-2.5 border rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Attending Physician *</label>
                  <select
                    required
                    value={bookData.doctorId}
                    onChange={(e) => setBookData({ ...bookData, doctorId: e.target.value })}
                    className="w-full p-2.5 border rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    {availableDoctorsForDept.map((d) => (
                      <option key={d.id} value={d.id}>
                        Dr. {d.user?.firstName} {d.user?.lastName} ({d.specialization})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Appointment Date *</label>
                  <input
                    type="date"
                    required
                    value={bookData.appointmentDate}
                    onChange={(e) => setBookData({ ...bookData, appointmentDate: e.target.value })}
                    className="w-full p-2.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Time Slot *</label>
                  <select
                    value={bookData.timeSlot}
                    onChange={(e) => setBookData({ ...bookData, timeSlot: e.target.value })}
                    className="w-full p-2.5 border rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 font-semibold text-sky-800"
                  >
                    {[
                      '09:00 AM',
                      '09:30 AM',
                      '10:00 AM',
                      '10:30 AM',
                      '11:00 AM',
                      '11:30 AM',
                      '02:00 PM',
                      '02:30 PM',
                      '03:00 PM',
                      '03:30 PM',
                      '04:00 PM',
                      '04:30 PM',
                    ].map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Clinical Indication / Reason</label>
                <input
                  type="text"
                  placeholder="e.g. Chest pain follow-up, routine check"
                  value={bookData.reason}
                  onChange={(e) => setBookData({ ...bookData, reason: e.target.value })}
                  className="w-full p-2.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowBookModal(false)}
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
                  <span>{isEditing ? 'Update Appointment' : 'Confirm Booking'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete / Cancel Confirmation Modal */}
      <ConfirmationModal
        isOpen={deleteModalOpen}
        title={`Cancel or Delete Appointment ${apptToDelete?.appointmentNumber}?`}
        message={`Are you sure you want to cancel or remove appointment ${apptToDelete?.appointmentNumber} for patient ${apptToDelete?.patient?.firstName} ${apptToDelete?.patient?.lastName}?`}
        confirmText="Confirm Delete / Cancel"
        isDestructive={true}
        isLoading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => {
          setDeleteModalOpen(false);
          setApptToDelete(null);
        }}
      />
    </div>
  );
}
