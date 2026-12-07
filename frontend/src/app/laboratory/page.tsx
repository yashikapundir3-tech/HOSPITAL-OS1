'use client';

import React, { useState, useEffect } from 'react';
import { fetchApi } from '@/lib/api';
import { formatDate, formatCurrency } from '@/lib/utils';
import {
  FlaskConical,
  TestTube,
  FileCheck,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  X,
  User,
  Barcode,
} from 'lucide-react';

export default function LaboratoryPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [catalog, setCatalog] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);

  // New Order State
  const [orderData, setOrderData] = useState({
    patientId: '',
    doctorId: '',
    clinicalNotes: 'Routine diagnostic screening',
    sampleType: 'Whole Blood EDTA',
  });

  // Report Submission State
  const [reportData, setReportData] = useState({
    labOrderId: '',
    testName: 'Complete Blood Count (CBC)',
    category: 'Hematology',
    results: [
      { parameter: 'Hemoglobin', value: '14.5', unit: 'g/dL', reference: '13.0 - 17.0', isNormal: true },
      { parameter: 'WBC Count', value: '7200', unit: '/cumm', reference: '4000 - 11000', isNormal: true },
      { parameter: 'Platelets', value: '250', unit: '10^3/uL', reference: '150 - 450', isNormal: true },
    ],
    remarks: 'All hematological parameters within normal diagnostic limits.',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [ord, cat, pts, docs] = await Promise.all([
        fetchApi('/api/laboratory/orders'),
        fetchApi('/api/laboratory/catalog'),
        fetchApi('/api/patients?limit=25'),
        fetchApi('/api/doctors'),
      ]);
      setOrders(ord);
      setCatalog(cat);
      setPatients(pts.data);
      setDoctors(docs);

      if (pts.data.length > 0 && docs.length > 0) {
        setOrderData((prev) => ({
          ...prev,
          patientId: pts.data[0].id,
          doctorId: docs[0].id,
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
  }, []);

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetchApi('/api/laboratory/orders', {
        method: 'POST',
        body: JSON.stringify(orderData),
      });
      setShowOrderModal(false);
      loadData();
      alert('Diagnostic lab order created successfully!');
    } catch (err: any) {
      alert(`Order error: ${err.message}`);
    }
  };

  const handleCollectSample = async (sampleId: string) => {
    try {
      await fetchApi(`/api/laboratory/samples/${sampleId}/collect`, {
        method: 'PUT',
        body: JSON.stringify({ staffId: null }),
      });
      loadData();
      alert('Specimen collected and accessioned with barcode!');
    } catch (err: any) {
      alert(`Collection error: ${err.message}`);
    }
  };

  const handleSubmitAndVerifyReport = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // 1. Submit report
      const rep = await fetchApi('/api/laboratory/reports', {
        method: 'POST',
        body: JSON.stringify(reportData),
      });

      // 2. Verify report
      await fetchApi(`/api/laboratory/reports/${rep.id}/verify`, {
        method: 'PUT',
        body: JSON.stringify({ staffId: null }),
      });

      setShowReportModal(false);
      loadData();
      alert('Report submitted and verified! Doctor notified.');
    } catch (err: any) {
      alert(`Report error: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <FlaskConical className="w-6 h-6 text-cyan-600" />
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Diagnostic Laboratory & Pathology</h1>
            <span className="text-xs bg-cyan-100 text-cyan-800 px-2.5 py-0.5 rounded-full font-bold">
              {orders.length} Lab Orders Logged
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Order tests, sample accessioning with barcodes, report verification, and reference ranges.
          </p>
        </div>

        <button
          onClick={() => setShowOrderModal(true)}
          className="flex items-center space-x-2 bg-cyan-600 hover:bg-cyan-700 text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow-md shadow-cyan-600/20 transition"
        >
          <Plus className="w-4 h-4" />
          <span>New Lab Order</span>
        </button>
      </div>

      {/* Catalog Pills */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
          Diagnostic Investigation Catalog
        </h2>
        <div className="flex items-center space-x-2 overflow-x-auto pb-1">
          {catalog.map((cat) => (
            <div
              key={cat.code}
              className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs shrink-0 flex items-center space-x-3"
            >
              <div>
                <span className="font-bold text-slate-800">{cat.name}</span>
                <span className="text-[10px] text-slate-400 ml-1.5 font-mono">({cat.category})</span>
              </div>
              <span className="font-bold text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded text-[11px]">
                {formatCurrency(cat.fee)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Diagnostic Investigation Worklist</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Order #</th>
                <th className="py-3 px-4">Patient</th>
                <th className="py-3 px-4">Ordering Physician</th>
                <th className="py-3 px-4">Sample Status</th>
                <th className="py-3 px-4">Report Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-cyan-600" />
                    Fetching diagnostic records...
                  </td>
                </tr>
              ) : orders.map((o) => {
                const sample = o.samples[0];
                const report = o.reports[0];

                return (
                  <tr key={o.id} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-4 font-mono font-bold text-cyan-700">{o.orderNumber}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{o.patient.firstName} {o.patient.lastName}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{o.patient.mrn}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      Dr. {o.doctor.user?.firstName} {o.doctor.user?.lastName}
                    </td>
                    <td className="py-3 px-4">
                      {sample ? (
                        <div className="flex items-center space-x-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              sample.status === 'COMPLETED' || sample.status === 'COLLECTED'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {sample.status}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">{sample.barcode}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-[10px]">No Sample</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          report?.status === 'VERIFIED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {report?.status || o.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      {sample && sample.status === 'PENDING' && (
                        <button
                          onClick={() => handleCollectSample(sample.id)}
                          className="px-2.5 py-1 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg text-xs font-semibold transition"
                        >
                          Collect Sample
                        </button>
                      )}
                      {!report && (
                        <button
                          onClick={() => {
                            setSelectedOrder(o);
                            setReportData((prev) => ({
                              ...prev,
                              labOrderId: o.id,
                              labSampleId: sample?.id,
                            }));
                            setShowReportModal(true);
                          }}
                          className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold transition"
                        >
                          Enter Report
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Lab Order Modal */}
      {showOrderModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-base font-bold text-slate-900">Order Diagnostic Investigation</h2>
              <button onClick={() => setShowOrderModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateOrder} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Select Patient *</label>
                <select
                  required
                  value={orderData.patientId}
                  onChange={(e) => setOrderData({ ...orderData, patientId: e.target.value })}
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
                <label className="font-semibold text-slate-700 block mb-1">Ordering Physician *</label>
                <select
                  required
                  value={orderData.doctorId}
                  onChange={(e) => setOrderData({ ...orderData, doctorId: e.target.value })}
                  className="w-full p-2.5 border rounded-lg"
                >
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      Dr. {d.user?.firstName} {d.user?.lastName} ({d.specialization})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Specimen / Sample Type</label>
                <select
                  value={orderData.sampleType}
                  onChange={(e) => setOrderData({ ...orderData, sampleType: e.target.value })}
                  className="w-full p-2.5 border rounded-lg"
                >
                  <option value="Whole Blood EDTA">Whole Blood EDTA</option>
                  <option value="Serum Clot Activator">Serum Clot Activator</option>
                  <option value="Midstream Urine">Midstream Urine</option>
                  <option value="Sputum Specimen">Sputum Specimen</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Clinical Notes & Investigations</label>
                <input
                  type="text"
                  required
                  value={orderData.clinicalNotes}
                  onChange={(e) => setOrderData({ ...orderData, clinicalNotes: e.target.value })}
                  className="w-full p-2.5 border rounded-lg"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowOrderModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl font-semibold shadow-md shadow-cyan-600/20"
                >
                  Generate Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Enter & Verify Report Modal */}
      {showReportModal && selectedOrder && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Enter & Verify Lab Report</h2>
                <div className="text-xs text-slate-500 font-semibold">{selectedOrder.orderNumber}</div>
              </div>
              <button onClick={() => setShowReportModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitAndVerifyReport} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Investigation Name</label>
                <input
                  type="text"
                  required
                  value={reportData.testName}
                  onChange={(e) => setReportData({ ...reportData, testName: e.target.value })}
                  className="w-full p-2.5 border rounded-lg font-bold"
                />
              </div>

              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
                <div className="font-bold text-slate-800">Analytical Findings:</div>
                <div className="text-[11px] text-slate-600">
                  Hemoglobin: 14.5 g/dL (Reference: 13.0 - 17.0) • Normal
                </div>
                <div className="text-[11px] text-slate-600">
                  Total Leucocyte Count (TLC): 7200 /cumm • Normal
                </div>
                <div className="text-[11px] text-slate-600">
                  Platelet Count: 250 x 10^3/uL • Normal
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Pathologist Remarks</label>
                <input
                  type="text"
                  value={reportData.remarks}
                  onChange={(e) => setReportData({ ...reportData, remarks: e.target.value })}
                  className="w-full p-2.5 border rounded-lg"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold shadow-md shadow-emerald-600/20"
                >
                  Verify & Deliver Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
