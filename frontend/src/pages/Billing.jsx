/**
 * Billing Page
 * Create invoices, record payments, and track outstanding balances
 */

import React, { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const STATUS_STYLES = {
  pending:  'bg-yellow-100 text-yellow-700',
  partial:  'bg-blue-100 text-blue-700',
  paid:     'bg-green-100 text-green-700',
  overdue:  'bg-red-100 text-red-700',
  waived:   'bg-gray-100 text-gray-500',
  refunded: 'bg-purple-100 text-purple-700',
};

// ─── Invoice Modal ─────────────────────────────────────────────────────────────
function InvoiceModal({ onClose, onSaved }) {
  const [form, setForm] = useState({ patient: '', items: [], notes: '', dueDate: '' });
  const [patients, setPatients] = useState([]);
  const [patientSearch, setPatientSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [itemForm, setItemForm] = useState({ description: '', unitPrice: '', quantity: 1, discount: 0 });

  useEffect(() => {
    if (patientSearch.length < 2) return;
    api.get('/patients', { params: { search: patientSearch, limit: 6 } })
      .then(r => setPatients(r.data.data)).catch(() => {});
  }, [patientSearch]);

  const addItem = () => {
    if (!itemForm.description || !itemForm.unitPrice) return;
    const qty = parseFloat(itemForm.quantity) || 1;
    const price = parseFloat(itemForm.unitPrice) || 0;
    const disc = parseFloat(itemForm.discount) || 0;
    const total = price * qty * (1 - disc / 100);
    setForm(f => ({
      ...f,
      items: [...f.items, { ...itemForm, quantity: qty, unitPrice: price, discount: disc, total }]
    }));
    setItemForm({ description: '', unitPrice: '', quantity: 1, discount: 0 });
  };

  const subtotal = form.items.reduce((s, i) => s + i.total, 0);
  const tax = subtotal * 0.00; // Dental services typically GST-exempt in India
  const total = subtotal + tax;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.patient) return toast.error('Please select a patient.');
    if (form.items.length === 0) return toast.error('Add at least one item.');
    setLoading(true);
    try {
      await api.post('/billing', {
        ...form,
        subtotal,
        taxAmount: tax,
        discountAmount: 0,
        totalAmount: total,
        patientOwes: total,
      });
      toast.success('Invoice created.');
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create invoice.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white">
          <h2 className="text-lg font-bold text-gray-800">Create Invoice</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Patient */}
          <div>
            <label className="label">Patient *</label>
            <input placeholder="Search patient..." value={patientSearch}
              onChange={e => setPatientSearch(e.target.value)} className="input mb-1" />
            {patients.length > 0 && (
              <div className="border border-gray-200 rounded-xl overflow-hidden">
                {patients.map(p => (
                  <button key={p._id} type="button"
                    onClick={() => { setForm(f => ({ ...f, patient: p._id })); setPatientSearch(`${p.firstName} ${p.lastName} (${p.patientId})`); setPatients([]); }}
                    className="w-full text-left px-4 py-2 hover:bg-gray-50 text-sm border-b border-gray-100 last:border-0">
                    <span className="font-medium">{p.firstName} {p.lastName}</span>
                    <span className="text-gray-400 ml-2 text-xs">{p.patientId}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Due Date */}
          <div>
            <label className="label">Due Date</label>
            <input type="date" value={form.dueDate} onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))} className="input" />
          </div>

          {/* Line Items */}
          <div>
            <label className="label">Services / Items</label>
            <div className="bg-gray-50 rounded-xl p-4 space-y-3">
              <div className="grid grid-cols-4 gap-2">
                <input value={itemForm.description} onChange={e => setItemForm(f => ({ ...f, description: e.target.value }))}
                  className="input text-xs col-span-2" placeholder="Description *" />
                <input type="number" value={itemForm.unitPrice} onChange={e => setItemForm(f => ({ ...f, unitPrice: e.target.value }))}
                  className="input text-xs" placeholder="Price (₹) *" />
                <input type="number" value={itemForm.quantity} onChange={e => setItemForm(f => ({ ...f, quantity: e.target.value }))}
                  className="input text-xs" placeholder="Qty" min="1" />
              </div>
              <button type="button" onClick={addItem}
                className="w-full py-2 bg-teal-50 text-teal-600 rounded-lg text-xs font-semibold hover:bg-teal-100 transition-colors">
                + Add Item
              </button>

              {form.items.length > 0 && (
                <div className="space-y-1">
                  <div className="grid grid-cols-4 text-xs font-semibold text-gray-400 px-2">
                    <span className="col-span-2">Description</span><span>Qty</span><span className="text-right">Total</span>
                  </div>
                  {form.items.map((item, i) => (
                    <div key={i} className="grid grid-cols-4 items-center bg-white rounded-lg px-3 py-2 border border-gray-200">
                      <span className="text-xs text-gray-700 col-span-2 truncate">{item.description}</span>
                      <span className="text-xs text-gray-500">{item.quantity}</span>
                      <div className="flex items-center justify-end gap-2">
                        <span className="text-xs font-semibold text-gray-800">₹{item.total.toFixed(2)}</span>
                        <button type="button" onClick={() => setForm(f => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }))}
                          className="text-red-400 hover:text-red-600 text-xs">✕</button>
                      </div>
                    </div>
                  ))}

                  {/* Totals */}
                  <div className="border-t border-gray-200 pt-2 mt-2 space-y-1">
                    <div className="flex justify-between text-xs text-gray-500 px-2">
                      <span>Subtotal</span><span>₹{subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm font-bold text-gray-800 px-2">
                      <span>Total</span><span>₹{total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="label">Notes</label>
            <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              className="input resize-none h-16" placeholder="Additional billing notes..." />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 py-3 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50">Cancel</button>
            <button type="submit" disabled={loading}
              className="flex-1 py-3 bg-teal-600 text-white rounded-xl text-sm font-semibold hover:bg-teal-700 disabled:opacity-60">
              {loading ? 'Creating...' : 'Create Invoice'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Payment Modal ────────────────────────────────────────────────────────────
function PaymentModal({ invoice, onClose, onSaved }) {
  const [amount, setAmount] = useState(invoice.patientOwes - invoice.amountPaid);
  const [method, setMethod] = useState('cash');
  const [loading, setLoading] = useState(false);

  const handlePay = async () => {
    setLoading(true);
    try {
      await api.patch(`/billing/${invoice._id}/payment`, { amountPaid: parseFloat(amount), paymentMethod: method });
      toast.success('Payment recorded!');
      onSaved();
    } catch {
      toast.error('Failed to record payment.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl p-6">
        <h2 className="text-lg font-bold text-gray-800 mb-4">Record Payment</h2>
        <div className="space-y-4">
          <div className="bg-gray-50 rounded-xl p-4">
            <div className="flex justify-between text-sm"><span className="text-gray-500">Invoice Total</span><span className="font-semibold">₹{invoice.totalAmount?.toFixed(2)}</span></div>
            <div className="flex justify-between text-sm mt-1"><span className="text-gray-500">Already Paid</span><span className="font-semibold text-green-600">₹{invoice.amountPaid?.toFixed(2)}</span></div>
            <div className="flex justify-between text-sm font-bold mt-2 pt-2 border-t border-gray-200">
              <span>Balance Due</span><span className="text-red-600">₹{(invoice.patientOwes - invoice.amountPaid).toFixed(2)}</span>
            </div>
          </div>
          <div>
            <label className="label">Amount Paying (₹)</label>
            <input type="number" value={amount} onChange={e => setAmount(e.target.value)} className="input" min="0" step="0.01" />
          </div>
          <div>
            <label className="label">Payment Method</label>
            <select value={method} onChange={e => setMethod(e.target.value)} className="input">
              {['cash','card','upi','insurance','bank_transfer','other'].map(m => (
                <option key={m} value={m}>{m.charAt(0).toUpperCase() + m.slice(1).replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-3">
            <button onClick={onClose} className="flex-1 py-3 border border-gray-200 rounded-xl text-sm font-medium text-gray-600">Cancel</button>
            <button onClick={handlePay} disabled={loading}
              className="flex-1 py-3 bg-teal-600 text-white rounded-xl text-sm font-semibold hover:bg-teal-700 disabled:opacity-60">
              {loading ? 'Processing...' : 'Record Payment'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function Billing() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // 'new' | invoice | { type: 'payment', invoice }
  const [filterStatus, setFilterStatus] = useState('');

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const params = filterStatus ? { status: filterStatus } : {};
      const res = await api.get('/billing', { params });
      setInvoices(res.data.data);
    } catch {
      toast.error('Failed to load invoices.');
    } finally {
      setLoading(false);
    }
  }, [filterStatus]);

  useEffect(() => { fetchInvoices(); }, [fetchInvoices]);

  const downloadPDF = async (id) => {
    try {
      const res = await api.get(`/billing/${id}/pdf`, { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a'); a.href = url; a.download = `invoice-${id}.pdf`; a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download PDF.');
    }
  };

  // Summary stats
  const totalRevenue = invoices.filter(i => i.paymentStatus === 'paid').reduce((s, i) => s + i.amountPaid, 0);
  const totalPending = invoices.filter(i => ['pending','partial','overdue'].includes(i.paymentStatus)).reduce((s, i) => s + (i.patientOwes - i.amountPaid), 0);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Billing</h1>
          <p className="text-gray-400 text-sm">{invoices.length} invoices</p>
        </div>
        <button onClick={() => setModal('new')}
          className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all hover:scale-[1.02]">
          + Create Invoice
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Invoices', value: invoices.length, icon: '📑', color: 'text-gray-700' },
          { label: 'Collected', value: `₹${(totalRevenue/1000).toFixed(1)}k`, icon: '💰', color: 'text-green-600' },
          { label: 'Outstanding', value: `₹${(totalPending/1000).toFixed(1)}k`, icon: '⏳', color: 'text-orange-500' },
          { label: 'Paid', value: invoices.filter(i => i.paymentStatus === 'paid').length, icon: '✅', color: 'text-teal-600' },
        ].map(stat => (
          <div key={stat.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center gap-3">
              <span className="text-2xl">{stat.icon}</span>
              <div>
                <p className={`text-xl font-bold ${stat.color}`}>{stat.value}</p>
                <p className="text-xs text-gray-400">{stat.label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-6 flex gap-2 flex-wrap">
        {['', 'pending', 'partial', 'paid', 'overdue', 'waived'].map(s => (
          <button key={s} onClick={() => setFilterStatus(s)}
            className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition-all ${filterStatus === s ? 'bg-teal-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
            {s === '' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>

      {/* Invoices Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center"><div className="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto" /></div>
        ) : invoices.length === 0 ? (
          <div className="p-16 text-center">
            <div className="text-5xl mb-4">💳</div>
            <p className="text-gray-400 font-medium">No invoices found</p>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                {['Invoice #', 'Patient', 'Amount', 'Paid', 'Balance', 'Status', 'Date', ''].map(h => (
                  <th key={h} className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wide px-5 py-4">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {invoices.map(inv => (
                <tr key={inv._id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                  <td className="px-5 py-3 text-xs font-mono text-gray-500">{inv.invoiceNumber}</td>
                  <td className="px-5 py-3">
                    <div className="text-sm font-medium text-gray-800">{inv.patient?.firstName} {inv.patient?.lastName}</div>
                    <div className="text-xs text-gray-400">{inv.patient?.patientId}</div>
                  </td>
                  <td className="px-5 py-3 text-sm font-semibold text-gray-800">₹{inv.totalAmount?.toFixed(2)}</td>
                  <td className="px-5 py-3 text-sm text-green-600 font-medium">₹{inv.amountPaid?.toFixed(2)}</td>
                  <td className="px-5 py-3 text-sm text-orange-600 font-medium">₹{(inv.patientOwes - inv.amountPaid).toFixed(2)}</td>
                  <td className="px-5 py-3">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium capitalize ${STATUS_STYLES[inv.paymentStatus]}`}>
                      {inv.paymentStatus}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-xs text-gray-400">{new Date(inv.createdAt).toLocaleDateString('en-IN')}</td>
                  <td className="px-5 py-3">
                    <div className="flex gap-1">
                      {['pending','partial','overdue'].includes(inv.paymentStatus) && (
                        <button onClick={() => setModal({ type: 'payment', invoice: inv })}
                          className="text-xs bg-teal-50 text-teal-600 hover:bg-teal-100 px-2.5 py-1.5 rounded-lg font-medium transition-colors">
                          Pay
                        </button>
                      )}
                      <button onClick={() => downloadPDF(inv._id)}
                        className="text-xs bg-gray-50 text-gray-600 hover:bg-gray-100 px-2.5 py-1.5 rounded-lg font-medium transition-colors">
                        PDF
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modal === 'new' && (
        <InvoiceModal onClose={() => setModal(null)} onSaved={() => { setModal(null); fetchInvoices(); }} />
      )}
      {modal?.type === 'payment' && (
        <PaymentModal invoice={modal.invoice} onClose={() => setModal(null)} onSaved={() => { setModal(null); fetchInvoices(); }} />
      )}
    </div>
  );
}
