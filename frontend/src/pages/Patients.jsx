/**
 * Patients Page
 * Search, filter, add, and manage patients
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import toast from 'react-hot-toast';

// ─── Patient Modal Form ───────────────────────────────────────────────────────
function PatientModal({ patient, onClose, onSaved }) {
  const [form, setForm] = useState(patient || {
    firstName: '', lastName: '', dateOfBirth: '', gender: 'male',
    phone: '', email: '', bloodGroup: 'unknown',
    address: { street: '', city: '', state: '' },
    medicalHistory: { allergies: [], chronicConditions: [], currentMedications: [] }
  });
  const [loading, setLoading] = useState(false);
  const [allergyInput, setAllergyInput] = useState('');

  const set = (field, value) => setForm(f => ({ ...f, [field]: value }));
  const setAddr = (field, value) => setForm(f => ({ ...f, address: { ...f.address, [field]: value } }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (patient?._id) {
        await api.put(`/patients/${patient._id}`, form);
        toast.success('Patient updated successfully.');
      } else {
        await api.post('/patients', form);
        toast.success('Patient registered successfully.');
      }
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save patient.');
    } finally {
      setLoading(false);
    }
  };

  const addAllergy = () => {
    if (allergyInput.trim()) {
      setForm(f => ({
        ...f,
        medicalHistory: {
          ...f.medicalHistory,
          allergies: [...(f.medicalHistory?.allergies || []), allergyInput.trim()]
        }
      }));
      setAllergyInput('');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white">
          <h2 className="text-lg font-bold text-gray-800">
            {patient?._id ? 'Edit Patient' : 'Register New Patient'}
          </h2>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Name */}
          <div className="grid grid-cols-2 gap-4">
            <Field label="First Name" required>
              <input value={form.firstName} onChange={e => set('firstName', e.target.value)}
                className="input" placeholder="Arjun" required />
            </Field>
            <Field label="Last Name" required>
              <input value={form.lastName} onChange={e => set('lastName', e.target.value)}
                className="input" placeholder="Mehta" required />
            </Field>
          </div>

          {/* DOB + Gender */}
          <div className="grid grid-cols-2 gap-4">
            <Field label="Date of Birth" required>
              <input type="date" value={form.dateOfBirth?.split('T')[0] || ''} onChange={e => set('dateOfBirth', e.target.value)}
                className="input" required />
            </Field>
            <Field label="Gender" required>
              <select value={form.gender} onChange={e => set('gender', e.target.value)} className="input">
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
                <option value="prefer_not_to_say">Prefer not to say</option>
              </select>
            </Field>
          </div>

          {/* Contact */}
          <div className="grid grid-cols-2 gap-4">
            <Field label="Phone" required>
              <input value={form.phone} onChange={e => set('phone', e.target.value)}
                className="input" placeholder="+91 98765 43210" required />
            </Field>
            <Field label="Email">
              <input type="email" value={form.email || ''} onChange={e => set('email', e.target.value)}
                className="input" placeholder="patient@email.com" />
            </Field>
          </div>

          {/* Blood Group */}
          <Field label="Blood Group">
            <select value={form.bloodGroup || 'unknown'} onChange={e => set('bloodGroup', e.target.value)} className="input">
              {['A+','A-','B+','B-','AB+','AB-','O+','O-','unknown'].map(bg => (
                <option key={bg} value={bg}>{bg === 'unknown' ? 'Unknown' : bg}</option>
              ))}
            </select>
          </Field>

          {/* Address */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Address</p>
            <div className="grid grid-cols-1 gap-3">
              <input value={form.address?.street || ''} onChange={e => setAddr('street', e.target.value)}
                className="input" placeholder="Street address" />
              <div className="grid grid-cols-2 gap-3">
                <input value={form.address?.city || ''} onChange={e => setAddr('city', e.target.value)}
                  className="input" placeholder="City" />
                <input value={form.address?.state || ''} onChange={e => setAddr('state', e.target.value)}
                  className="input" placeholder="State" />
              </div>
            </div>
          </div>

          {/* Allergies */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Allergies</p>
            <div className="flex gap-2">
              <input value={allergyInput} onChange={e => setAllergyInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addAllergy())}
                className="input flex-1" placeholder="Type allergy and press Enter" />
              <button type="button" onClick={addAllergy}
                className="px-4 py-2 bg-teal-50 text-teal-600 rounded-xl text-sm font-medium hover:bg-teal-100 transition-colors">
                Add
              </button>
            </div>
            {form.medicalHistory?.allergies?.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {form.medicalHistory.allergies.map((a, i) => (
                  <span key={i} className="bg-red-50 text-red-600 text-xs px-3 py-1 rounded-full flex items-center gap-1">
                    {a}
                    <button type="button" onClick={() => setForm(f => ({
                      ...f,
                      medicalHistory: { ...f.medicalHistory, allergies: f.medicalHistory.allergies.filter((_, idx) => idx !== i) }
                    }))} className="hover:text-red-800">×</button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-4 border-t border-gray-100">
            <button type="button" onClick={onClose}
              className="flex-1 py-3 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 py-3 bg-teal-600 text-white rounded-xl text-sm font-semibold hover:bg-teal-700 disabled:opacity-60 transition-colors">
              {loading ? 'Saving...' : (patient?._id ? 'Update Patient' : 'Register Patient')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({ label, children, required }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

// ─── Main Patients Page ───────────────────────────────────────────────────────
export default function Patients() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null); // null | 'add' | patient object
  const [pagination, setPagination] = useState({ page: 1, total: 0, pages: 1 });

  const fetchPatients = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/patients', { params: { search, page: pagination.page } });
      setPatients(res.data.data);
      setPagination(p => ({ ...p, total: res.data.total, pages: res.data.pages }));
    } catch {
      toast.error('Failed to load patients.');
    } finally {
      setLoading(false);
    }
  }, [search, pagination.page]);

  useEffect(() => { fetchPatients(); }, [fetchPatients]);

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Archive ${name}? They won't appear in active patient list.`)) return;
    try {
      await api.delete(`/patients/${id}`);
      toast.success('Patient archived.');
      fetchPatients();
    } catch {
      toast.error('Failed to archive patient.');
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Patients</h1>
          <p className="text-gray-400 text-sm">{pagination.total} total records</p>
        </div>
        <button onClick={() => setModal('add')}
          className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all hover:scale-[1.02]">
          <span>+</span> New Patient
        </button>
      </div>

      {/* Search */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-6">
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by name, phone, email, or patient ID..."
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center"><div className="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto" /></div>
        ) : patients.length === 0 ? (
          <div className="p-16 text-center">
            <div className="text-5xl mb-4">👥</div>
            <p className="text-gray-400 font-medium">No patients found</p>
            <button onClick={() => setModal('add')} className="mt-4 text-teal-600 text-sm font-medium hover:underline">Register your first patient →</button>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wide px-6 py-4">Patient</th>
                <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wide px-4 py-4">Contact</th>
                <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wide px-4 py-4">Doctor</th>
                <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wide px-4 py-4">Registered</th>
                <th className="px-6 py-4"></th>
              </tr>
            </thead>
            <tbody>
              {patients.map(p => (
                <tr key={p._id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-teal-100 rounded-xl flex items-center justify-center font-bold text-teal-600">
                        {p.firstName?.charAt(0)}
                      </div>
                      <div>
                        <div className="font-semibold text-gray-800 text-sm">{p.firstName} {p.lastName}</div>
                        <div className="text-xs text-gray-400">{p.patientId} • Age {p.age}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="text-sm text-gray-700">{p.phone}</div>
                    <div className="text-xs text-gray-400">{p.email || '–'}</div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="text-sm text-gray-700">{p.assignedDoctor ? `Dr. ${p.assignedDoctor.name}` : '–'}</div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="text-xs text-gray-400">
                      {new Date(p.createdAt).toLocaleDateString('en-IN')}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <button onClick={() => navigate(`/patients/${p._id}`)}
                        className="text-xs bg-teal-50 text-teal-600 hover:bg-teal-100 px-3 py-1.5 rounded-lg font-medium transition-colors">
                        View
                      </button>
                      <button onClick={() => setModal(p)}
                        className="text-xs bg-gray-50 text-gray-600 hover:bg-gray-100 px-3 py-1.5 rounded-lg font-medium transition-colors">
                        Edit
                      </button>
                      <button onClick={() => handleDelete(p._id, `${p.firstName} ${p.lastName}`)}
                        className="text-xs bg-red-50 text-red-600 hover:bg-red-100 px-3 py-1.5 rounded-lg font-medium transition-colors">
                        Archive
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">
            <p className="text-xs text-gray-400">Page {pagination.page} of {pagination.pages}</p>
            <div className="flex gap-2">
              <button disabled={pagination.page === 1}
                onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}
                className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs font-medium disabled:opacity-40 hover:bg-gray-50">← Prev</button>
              <button disabled={pagination.page === pagination.pages}
                onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}
                className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs font-medium disabled:opacity-40 hover:bg-gray-50">Next →</button>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {modal && (
        <PatientModal
          patient={modal === 'add' ? null : modal}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); fetchPatients(); }}
        />
      )}
    </div>
  );
}
