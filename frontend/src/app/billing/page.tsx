'use client';

import React, { useState, useEffect } from 'react';
import { fetchApi } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import {
  CreditCard,
  DollarSign,
  Receipt,
  Plus,
  CheckCircle2,
  Clock,
  RefreshCw,
  Search,
  X,
  FileText,
} from 'lucide-react';

export default function BillingPage() {
  const [bills, setBills] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedBill, setSelectedBill] = useState<any>(null);

  // New Bill State
  const [billData, setBillData] = useState({
    patientId: '',
    items: [
      { description: 'Specialist Outpatient Consultation', amount: 800, category: 'CONSULTATION' },
      { description: 'Complete Blood Count & Biochemistry', amount: 950, category: 'LABORATORY' },
    ],
    discountAmount: 0,
    taxRatePercent: 5,
  });

  // Payment Recording State
  const [paymentData, setPaymentData] = useState({
    billId: '',
    amount: 0,
    paymentMethod: 'UPI',
    transactionRef: '',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [bList, bSumm, pts] = await Promise.all([
        fetchApi('/api/billing'),
        fetchApi('/api/billing/summary'),
        fetchApi('/api/patients?limit=30'),
      ]);
      setBills(bList);
      setSummary(bSumm);
      setPatients(pts.data);

      if (pts.data.length > 0) {
        setBillData((prev) => ({ ...prev, patientId: pts.data[0].id }));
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

  const handleGenerateBill = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const bill = await fetchApi('/api/billing', {
        method: 'POST',
        body: JSON.stringify(billData),
      });
      setShowGenerateModal(false);
      loadData();
      alert(`Invoice ${bill.billNumber} generated successfully!`);
    } catch (err: any) {
      alert(`Generation Error: ${err.message}`);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetchApi('/api/billing/pay', {
        method: 'POST',
        body: JSON.stringify({
          ...paymentData,
          amount: parseFloat(paymentData.amount as any),
        }),
      });
      setShowPaymentModal(false);
      loadData();
      alert('Payment recorded! Ledger updated in PostgreSQL.');
    } catch (err: any) {
      alert(`Payment Error: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <CreditCard className="w-6 h-6 text-teal-600" />
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Billing & Revenue Ledger</h1>
            <span className="text-xs bg-teal-100 text-teal-800 px-2.5 py-0.5 rounded-full font-bold">
              {bills.length} Invoices Audited
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Automated invoice generation, itemized clinical charges, GST taxes, and multi-channel payment reconciliation.
          </p>
        </div>

        <button
          onClick={() => setShowGenerateModal(true)}
          className="flex items-center space-x-2 bg-teal-600 hover:bg-teal-700 text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow-md shadow-teal-600/20 transition"
        >
          <Plus className="w-4 h-4" />
          <span>Generate New Bill</span>
        </button>
      </div>

      {/* Revenue KPI Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Total Billed</div>
          <div className="text-2xl font-black text-slate-900 mt-1 truncate">
            {formatCurrency(summary.totalBilled || 0)}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">{summary.totalInvoices || 0} Total Generated Invoices</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Total Collections</div>
          <div className="text-2xl font-black text-emerald-600 mt-1 truncate">
            {formatCurrency(summary.totalCollected || 0)}
          </div>
          <div className="text-[10px] text-emerald-600 font-semibold mt-1">
            {summary.paidInvoices || 0} Fully Paid Invoices
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Pending Dues</div>
          <div className="text-2xl font-black text-amber-600 mt-1 truncate">
            {formatCurrency(summary.totalPending || 0)}
          </div>
          <div className="text-[10px] text-amber-600 font-semibold mt-1">
            {summary.pendingInvoices || 0} Outstanding Invoices
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Collections Today</div>
          <div className="text-2xl font-black text-teal-600 mt-1 truncate">
            {formatCurrency(summary.collectedToday || 0)}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Real-time settlement</div>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Hospital Invoices & Accounts Receivable</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Patient</th>
                <th className="py-3 px-4">Invoice Date</th>
                <th className="py-3 px-4">Net Amount</th>
                <th className="py-3 px-4">Paid Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-teal-600" />
                    Fetching financial ledger...
                  </td>
                </tr>
              ) : bills.map((b) => {
                const remaining = Number(b.netAmount) - Number(b.paidAmount);
                return (
                  <tr key={b.id} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-4 font-mono font-bold text-teal-700">{b.billNumber}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{b.patient?.firstName} {b.patient?.lastName}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{b.patient?.mrn}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{formatDate(b.generatedAt)}</td>
                    <td className="py-3 px-4 font-bold text-slate-900">{formatCurrency(b.netAmount)}</td>
                    <td className="py-3 px-4 text-emerald-700 font-bold">{formatCurrency(b.paidAmount)}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          b.status === 'PAID'
                            ? 'bg-emerald-100 text-emerald-800'
                            : b.status === 'PARTIALLY_PAID'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {remaining > 0 ? (
                        <button
                          onClick={() => {
                            setSelectedBill(b);
                            setPaymentData({
                              billId: b.id,
                              amount: remaining,
                              paymentMethod: 'UPI',
                              transactionRef: `UPI-${Date.now().toString().slice(-8)}`,
                            });
                            setShowPaymentModal(true);
                          }}
                          className="px-3 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold transition"
                        >
                          Record Payment
                        </button>
                      ) : (
                        <span className="text-emerald-600 text-xs font-bold inline-flex items-center space-x-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Settled</span>
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Payment Modal */}
      {showPaymentModal && selectedBill && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Record Payment</h2>
                <div className="text-xs text-slate-500 font-semibold">{selectedBill.billNumber}</div>
              </div>
              <button onClick={() => setShowPaymentModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordPayment} className="space-y-4 text-xs">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div className="flex justify-between text-slate-600">
                  <span>Net Invoice Amount:</span>
                  <span className="font-bold text-slate-900">{formatCurrency(selectedBill.netAmount)}</span>
                </div>
                <div className="flex justify-between text-emerald-700 mt-1">
                  <span>Already Paid:</span>
                  <span className="font-bold">{formatCurrency(selectedBill.paidAmount)}</span>
                </div>
                <div className="flex justify-between text-rose-700 font-bold pt-2 mt-2 border-t border-slate-200">
                  <span>Remaining Due:</span>
                  <span>{formatCurrency(Number(selectedBill.netAmount) - Number(selectedBill.paidAmount))}</span>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Payment Amount (₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={paymentData.amount}
                  onChange={(e) => setPaymentData({ ...paymentData, amount: parseFloat(e.target.value) })}
                  className="w-full p-2.5 border rounded-lg font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Payment Method</label>
                <select
                  value={paymentData.paymentMethod}
                  onChange={(e) => setPaymentData({ ...paymentData, paymentMethod: e.target.value })}
                  className="w-full p-2.5 border rounded-lg"
                >
                  <option value="UPI">UPI (Google Pay, PhonePe, Paytm)</option>
                  <option value="CREDIT_CARD">Credit Card</option>
                  <option value="DEBIT_CARD">Debit Card</option>
                  <option value="CASH">Cash</option>
                  <option value="INSURANCE">TPA / Health Insurance Direct</option>
                  <option value="NET_BANKING">Net Banking</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Transaction Reference</label>
                <input
                  type="text"
                  value={paymentData.transactionRef}
                  onChange={(e) => setPaymentData({ ...paymentData, transactionRef: e.target.value })}
                  className="w-full p-2.5 border rounded-lg"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowPaymentModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-semibold shadow-md shadow-teal-600/20"
                >
                  Confirm Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Generate Bill Modal */}
      {showGenerateModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-base font-bold text-slate-900">Generate Verified Hospital Invoice</h2>
              <button onClick={() => setShowGenerateModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGenerateBill} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Select Patient *</label>
                <select
                  required
                  value={billData.patientId}
                  onChange={(e) => setBillData({ ...billData, patientId: e.target.value })}
                  className="w-full p-2.5 border rounded-lg"
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.mrn} — {p.firstName} {p.lastName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
                <div className="font-bold text-slate-800">Itemized Charges:</div>
                <div className="flex justify-between text-slate-700">
                  <span>1. Specialist Consultation Fee</span>
                  <span className="font-bold">₹800.00</span>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>2. Pathology & Investigation Panel</span>
                  <span className="font-bold">₹950.00</span>
                </div>
                <div className="flex justify-between text-slate-500 text-[11px] pt-1 border-t border-slate-200">
                  <span>Subtotal + 5% GST</span>
                  <span className="font-bold">₹1,837.50</span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowGenerateModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-semibold shadow-md shadow-teal-600/20"
                >
                  Generate Invoice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
