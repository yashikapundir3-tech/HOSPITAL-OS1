'use client';

import React, { useState, useEffect } from 'react';
import { fetchApi } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { ConfirmationModal } from '@/components/ui/ConfirmationModal';
import {
  Pill,
  Package,
  AlertTriangle,
  Plus,
  MinusCircle,
  RefreshCw,
  Search,
  CheckCircle,
  X,
  History,
  Pencil,
  Trash2,
} from 'lucide-react';

export default function PharmacyPage() {
  const [medicines, setMedicines] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any>({ lowStockAlerts: [], expiringBatches: [] });
  const [transactions, setTransactions] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modals
  const [showDispenseModal, setShowDispenseModal] = useState(false);
  const [showRestockModal, setShowRestockModal] = useState(false);

  // Add / Edit Medicine Modal
  const [showMedModal, setShowMedModal] = useState(false);
  const [isEditingMed, setIsEditingMed] = useState(false);
  const [editingMedId, setEditingMedId] = useState<string | null>(null);
  const [medFormData, setMedFormData] = useState({
    code: '',
    name: '',
    genericName: '',
    category: 'Antibiotics',
    dosageForm: 'Tablet',
    strength: '500mg',
    unitPrice: 50,
    reorderLevel: 25,
    manufacturer: 'Sun Pharma',
    initialStock: 100,
  });

  // Delete Medicine Modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [medToDelete, setMedToDelete] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [dispenseData, setDispenseData] = useState({
    medicineId: '',
    quantity: 10,
    patientId: '',
  });

  const [restockData, setRestockData] = useState({
    medicineId: '',
    batchNumber: `BAT-${Math.floor(1000 + Math.random() * 9000)}`,
    quantity: 100,
    unitCost: 35.0,
    location: 'Central Pharmacy - Shelf A',
    expiryDate: '2027-12-31',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [meds, alts, txs, pts] = await Promise.all([
        fetchApi('/api/pharmacy/medicines'),
        fetchApi('/api/pharmacy/alerts'),
        fetchApi('/api/pharmacy/transactions'),
        fetchApi('/api/patients?limit=50'),
      ]);
      setMedicines(meds);
      setAlerts(alts);
      setTransactions(txs);
      setPatients(pts.data);

      if (meds.length > 0 && pts.data.length > 0) {
        setDispenseData((prev) => ({
          ...prev,
          medicineId: prev.medicineId || meds[0].id,
          patientId: prev.patientId || pts.data[0].id,
        }));
        setRestockData((prev) => ({
          ...prev,
          medicineId: prev.medicineId || meds[0].id,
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

  const openAddMedModal = () => {
    setIsEditingMed(false);
    setEditingMedId(null);
    setMedFormData({
      code: '',
      name: '',
      genericName: '',
      category: 'Antibiotics',
      dosageForm: 'Tablet',
      strength: '500mg',
      unitPrice: 50,
      reorderLevel: 25,
      manufacturer: 'Sun Pharma',
      initialStock: 100,
    });
    setShowMedModal(true);
  };

  const openEditMedModal = (m: any) => {
    setIsEditingMed(true);
    setEditingMedId(m.id);
    setMedFormData({
      code: m.code || '',
      name: m.name || '',
      genericName: m.genericName || '',
      category: m.category || 'Antibiotics',
      dosageForm: m.dosageForm || 'Tablet',
      strength: m.strength || '500mg',
      unitPrice: Number(m.unitPrice) || 50,
      reorderLevel: m.reorderLevel || 25,
      manufacturer: m.manufacturer || '',
      initialStock: 0,
    });
    setShowMedModal(true);
  };

  const handleMedSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (isEditingMed && editingMedId) {
        await fetchApi(`/api/pharmacy/medicines/${editingMedId}`, {
          method: 'PUT',
          body: JSON.stringify(medFormData),
        });
      } else {
        await fetchApi('/api/pharmacy/medicines', {
          method: 'POST',
          body: JSON.stringify(medFormData),
        });
      }
      setShowMedModal(false);
      await loadData();
    } catch (err: any) {
      alert(`Drug Formulary Error: ${err.message}`);
    }
  };

  const confirmDeleteMed = async () => {
    if (!medToDelete) return;
    try {
      setDeleting(true);
      await fetchApi(`/api/pharmacy/medicines/${medToDelete.id}`, { method: 'DELETE' });
      setDeleteModalOpen(false);
      setMedToDelete(null);
      await loadData();
    } catch (err: any) {
      alert(`Delete Error: ${err.message}`);
    } finally {
      setDeleting(false);
    }
  };

  const handleDispense = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetchApi('/api/pharmacy/dispense', {
        method: 'POST',
        body: JSON.stringify({
          medicineId: dispenseData.medicineId,
          quantity: Number(dispenseData.quantity),
          patientId: dispenseData.patientId,
        }),
      });
      setShowDispenseModal(false);
      await loadData();
      alert('Medication dispensed! Stock balance deducted in PostgreSQL.');
    } catch (err: any) {
      alert(`Dispense Error: ${err.message}`);
    }
  };

  const handleRestock = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetchApi('/api/pharmacy/restock', {
        method: 'POST',
        body: JSON.stringify({
          ...restockData,
          quantity: Number(restockData.quantity),
          unitCost: Number(restockData.unitCost),
        }),
      });
      setShowRestockModal(false);
      await loadData();
      alert('Inventory batch restocked successfully!');
    } catch (err: any) {
      alert(`Restock Error: ${err.message}`);
    }
  };

  const filteredMedicines = medicines.filter((m) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      m.name.toLowerCase().includes(q) ||
      m.genericName.toLowerCase().includes(q) ||
      m.code.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <Pill className="w-6 h-6 text-amber-600" />
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Pharmacy Formulary & Inventory</h1>
            <span className="text-xs bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full font-bold">
              {medicines.length} Registered Medications
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Formulary drug management, live batch balances, FIFO dispensing against prescriptions, and restocking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={openAddMedModal}
            className="flex items-center space-x-1.5 bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-2.5 rounded-xl text-xs font-semibold shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Drug</span>
          </button>
          <button
            onClick={() => setShowRestockModal(true)}
            className="flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition"
          >
            <Package className="w-4 h-4" />
            <span>Restock Batch</span>
          </button>
          <button
            onClick={() => setShowDispenseModal(true)}
            className="flex items-center space-x-1.5 bg-amber-600 hover:bg-amber-700 text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow-md shadow-amber-600/20 transition"
          >
            <MinusCircle className="w-4 h-4" />
            <span>Dispense Medicine</span>
          </button>
        </div>
      </div>

      {/* Stock Alerts Strip */}
      {alerts?.lowStockAlerts?.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl flex items-center justify-between text-xs text-amber-900">
          <div className="flex items-center space-x-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <span className="font-bold">Low Stock Warning: </span>
              {alerts.lowStockAlerts.map((m: any) => `${m.name} (${m.totalStock} left)`).join(', ')}
            </div>
          </div>
          <span className="text-[10px] font-bold bg-amber-200 text-amber-800 px-2 py-0.5 rounded-full">
            Action Required
          </span>
        </div>
      )}

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          type="text"
          placeholder="Search drug by brand name, generic formulation, or medicine code (MED-0001)..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm"
        />
      </div>

      {/* Medicines Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Pharmaceutical Master Catalog & Stock Balances</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Medicine Name</th>
                <th className="py-3 px-4">Generic Composition</th>
                <th className="py-3 px-4">Dosage Form</th>
                <th className="py-3 px-4">Unit Price</th>
                <th className="py-3 px-4">Current Stock</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-amber-600" />
                    Loading pharmacy formulary...
                  </td>
                </tr>
              ) : filteredMedicines.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50 transition">
                  <td className="py-3 px-4 font-mono font-bold text-amber-700">{m.code}</td>
                  <td className="py-3 px-4 font-bold text-slate-900">{m.name}</td>
                  <td className="py-3 px-4 text-slate-600">{m.genericName}</td>
                  <td className="py-3 px-4 text-slate-600">
                    {m.dosageForm} ({m.strength})
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-900">{formatCurrency(m.unitPrice)}</td>
                  <td className="py-3 px-4 font-bold text-slate-900">{m.totalStock} units</td>
                  <td className="py-3 px-4">
                    {m.isLowStock ? (
                      <span className="px-2 py-0.5 bg-rose-100 text-rose-700 font-bold rounded-full text-[10px]">
                        Low Stock (≤{m.reorderLevel})
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold rounded-full text-[10px]">
                        In Stock
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                    <button
                      onClick={() => openEditMedModal(m)}
                      className="p-1 text-slate-600 hover:text-amber-600 hover:bg-amber-50 rounded"
                      title="Edit Medicine"
                    >
                      <Pencil className="w-3.5 h-3.5 inline" />
                    </button>
                    <button
                      onClick={() => {
                        setMedToDelete(m);
                        setDeleteModalOpen(true);
                      }}
                      className="p-1 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded"
                      title="Delete Medicine"
                    >
                      <Trash2 className="w-3.5 h-3.5 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Medicine Modal */}
      {showMedModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-base font-bold text-slate-900">
                {isEditingMed ? 'Edit Medication Details' : 'Add New Drug to Formulary'}
              </h2>
              <button onClick={() => setShowMedModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleMedSubmit} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Brand Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Augmentin 625"
                    value={medFormData.name}
                    onChange={(e) => setMedFormData({ ...medFormData, name: e.target.value })}
                    className="w-full p-2.5 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Generic Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Amoxicillin + Clavulanic Acid"
                    value={medFormData.genericName}
                    onChange={(e) => setMedFormData({ ...medFormData, genericName: e.target.value })}
                    className="w-full p-2.5 border rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Dosage Form</label>
                  <select
                    value={medFormData.dosageForm}
                    onChange={(e) => setMedFormData({ ...medFormData, dosageForm: e.target.value })}
                    className="w-full p-2.5 border rounded-xl bg-white"
                  >
                    <option value="Tablet">Tablet</option>
                    <option value="Capsule">Capsule</option>
                    <option value="Syrup">Syrup</option>
                    <option value="Injection">Injection</option>
                    <option value="Ointment">Ointment</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Strength</label>
                  <input
                    type="text"
                    placeholder="e.g. 625mg"
                    value={medFormData.strength}
                    onChange={(e) => setMedFormData({ ...medFormData, strength: e.target.value })}
                    className="w-full p-2.5 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Unit Price (INR)</label>
                  <input
                    type="number"
                    min={1}
                    value={medFormData.unitPrice}
                    onChange={(e) => setMedFormData({ ...medFormData, unitPrice: Number(e.target.value) })}
                    className="w-full p-2.5 border rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Manufacturer</label>
                  <input
                    type="text"
                    placeholder="e.g. GSK / Cipla"
                    value={medFormData.manufacturer}
                    onChange={(e) => setMedFormData({ ...medFormData, manufacturer: e.target.value })}
                    className="w-full p-2.5 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Reorder Level Threshold</label>
                  <input
                    type="number"
                    min={5}
                    value={medFormData.reorderLevel}
                    onChange={(e) => setMedFormData({ ...medFormData, reorderLevel: Number(e.target.value) })}
                    className="w-full p-2.5 border rounded-xl"
                  />
                </div>
              </div>

              {!isEditingMed && (
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Initial Stock Units</label>
                  <input
                    type="number"
                    min={0}
                    value={medFormData.initialStock}
                    onChange={(e) => setMedFormData({ ...medFormData, initialStock: Number(e.target.value) })}
                    className="w-full p-2.5 border rounded-xl"
                  />
                </div>
              )}

              <div className="pt-3 border-t flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowMedModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold shadow-md shadow-amber-600/20"
                >
                  {isEditingMed ? 'Save Drug' : 'Add to Catalog'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dispense Modal */}
      {showDispenseModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-base font-bold text-slate-900">Dispense Medicine to Patient</h2>
              <button onClick={() => setShowDispenseModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleDispense} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Select Patient *</label>
                <select
                  required
                  value={dispenseData.patientId}
                  onChange={(e) => setDispenseData({ ...dispenseData, patientId: e.target.value })}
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
                <label className="font-semibold text-slate-700 block mb-1">Select Medicine *</label>
                <select
                  required
                  value={dispenseData.medicineId}
                  onChange={(e) => setDispenseData({ ...dispenseData, medicineId: e.target.value })}
                  className="w-full p-2.5 border rounded-xl bg-white"
                >
                  {medicines.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.totalStock} available)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Quantity to Dispense *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={dispenseData.quantity}
                  onChange={(e) => setDispenseData({ ...dispenseData, quantity: Number(e.target.value) })}
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>

              <div className="pt-3 border-t flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowDispenseModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold shadow-md shadow-amber-600/20"
                >
                  Confirm Dispense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Restock Modal */}
      {showRestockModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-base font-bold text-slate-900">Restock Medicine Batch</h2>
              <button onClick={() => setShowRestockModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleRestock} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Select Medicine *</label>
                <select
                  required
                  value={restockData.medicineId}
                  onChange={(e) => setRestockData({ ...restockData, medicineId: e.target.value })}
                  className="w-full p-2.5 border rounded-xl bg-white"
                >
                  {medicines.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Batch Number *</label>
                  <input
                    type="text"
                    required
                    value={restockData.batchNumber}
                    onChange={(e) => setRestockData({ ...restockData, batchNumber: e.target.value })}
                    className="w-full p-2.5 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Quantity Received *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={restockData.quantity}
                    onChange={(e) => setRestockData({ ...restockData, quantity: Number(e.target.value) })}
                    className="w-full p-2.5 border rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Unit Cost (INR)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={restockData.unitCost}
                    onChange={(e) => setRestockData({ ...restockData, unitCost: Number(e.target.value) })}
                    className="w-full p-2.5 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Expiry Date *</label>
                  <input
                    type="date"
                    required
                    value={restockData.expiryDate}
                    onChange={(e) => setRestockData({ ...restockData, expiryDate: e.target.value })}
                    className="w-full p-2.5 border rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Shelf / Storage Location</label>
                <input
                  type="text"
                  value={restockData.location}
                  onChange={(e) => setRestockData({ ...restockData, location: e.target.value })}
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>

              <div className="pt-3 border-t flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowRestockModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-slate-900 text-white rounded-xl font-semibold"
                >
                  Confirm Restock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={deleteModalOpen}
        title={`Delete Medicine ${medToDelete?.name}?`}
        message={`Are you sure you want to delete ${medToDelete?.name} (${medToDelete?.code})? If this medicine has historical dispense records, it cannot be deleted to preserve financial ledgers.`}
        confirmText="Confirm Delete"
        isDestructive={true}
        isLoading={deleting}
        onConfirm={confirmDeleteMed}
        onCancel={() => {
          setDeleteModalOpen(false);
          setMedToDelete(null);
        }}
      />
    </div>
  );
}
