/**
 * Appointments Page
 * Schedule, view, and manage appointments with status tracking
 */

import React, { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';

const STATUS_COLORS = {
  scheduled:   'bg-blue-100 text-blue-700 border-blue-200',
  confirmed:   'bg-green-100 text-green-700 border-green-200',
  in_progress: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  completed:   'bg-gray-100 text-gray-600 border-gray-200',
  cancelled:   'bg-red-100 text-red-600 border-red-200',
  no_show:     'bg-orange-100 text-orange-700 border-orange-200',
};

const APPOINTMENT_TYPES = [
  'consultation','cleaning','filling','extraction',
  'root_canal','crown','implant','whitening','orthodontics','emergency','follow_up','other'
];

// ─── Booking Modal ────────────────────────────────────────────────────────────
function AppointmentModal({ appointment, onClose, onSaved }) {
  const [form, setForm] = useState(appointment || {
    patient: '', doctor: '', date: '', startTime: '', endTime: '',
    type: 'consultation', chiefComplaint: '', notes: '', duration: 30
  });
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [patientSearch, setPatientSearch] = useState('');

  useEffect(() => {
    api.get('/users').then(r => setDoctors(r.data.data.filter(u => u.role === 'doctor'))).catch(() => {});
  }, []);

  useEffect(() => {
    if (patientSearch.length < 2) return;
    api.get('/patients', { params: { search: patientSearch, limit: 8 } })
      .then(r => setPatients(r.data.data)).catch(() => {});
  }, [patientSearch]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (appointment?._id) {
        await api.put(`/appointments/${appointment._id}`, form);
        toast.success('Appointment updated.');
      } else {
        await api.post('/appointments', form);
        toast.success('Appointment scheduled!');
      }
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save appointment.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white">
          <h2 className="text-lg font-bold text-gray-800">
            {appointment?._id ? 'Edit Appointment' : 'Schedule Appointment'}
          </h2>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Patient Search */}
          <div>
            <label className="label">Patient *</label>
            <input
              placeholder="Search patient name or ID..."
              value={patientSearch}
              onChange={e => setPatientSearch(e.target.value)}
              className="input mb-2"
            />
            {patients.length > 0 && (
              <div className="border border-gray-200 rounded-xl overflow-hidden">
                {patients.map(p => (
                  <button key={p._id} type="button"
                    onClick={() => { set('patient', p._id); setPatientSearch(`${p.firstName} ${p.lastName} (${p.patientId})`); setPatients([]); }}
                    className="w-full text-left px-4 py-2.5 hover:bg-gray-50 text-sm border-b border-gray-100 last:border-0 transition-colors">
                    <span className="font-medium">{p.firstName} {p.lastName}</span>
                    <span className="text-gray-400 ml-2 text-xs">{p.patientId} • {p.phone}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Doctor */}
          <div>
            <label className="label">Doctor *</label>
            <select value={form.doctor} onChange={e => set('doctor', e.target.value)} className="input" required>
              <option value="">Select doctor</option>
              {doctors.map(d => (
                <option key={d._id} value={d._id}>Dr. {d.name} — {d.specialization}</option>
              ))}
            </select>
          </div>

          {/* Date + Time */}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-3 sm:col-span-1">
              <label className="label">Date *</label>
              <input type="date" value={form.date} onChange={e => set('date', e.target.value)} className="input" required />
            </div>
            <div>
              <label className="label">Start *</label>
              <input type="time" value={form.startTime} onChange={e => set('startTime', e.target.value)} className="input" required />
            </div>
            <div>
              <label className="label">End *</label>
              <input type="time" value={form.endTime} onChange={e => set('endTime', e.target.value)} className="input" required />
            </div>
          </div>

          {/* Type */}
          <div>
            <label className="label">Appointment Type *</label>
            <select value={form.type} onChange={e => set('type', e.target.value)} className="input" required>
              {APPOINTMENT_TYPES.map(t => (
                <option key={t} value={t}>{t.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>
              ))}
            </select>
          </div>

          {/* Chief Complaint */}
          <div>
            <label className="label">Chief Complaint *</label>
            <textarea value={form.chiefComplaint} onChange={e => set('chiefComplaint', e.target.value)}
              className="input resize-none h-20" placeholder="Patient's primary complaint..." required />
          </div>

          {/* Notes */}
          <div>
            <label className="label">Notes</label>
            <textarea value={form.notes || ''} onChange={e => set('notes', e.target.value)}
              className="input resize-none h-16" placeholder="Additional notes..." />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 py-3 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 py-3 bg-teal-600 text-white rounded-xl text-sm font-semibold hover:bg-teal-700 disabled:opacity-60">
              {loading ? 'Saving...' : (appointment?._id ? 'Update' : 'Schedule')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function Appointments() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [filter, setFilter] = useState({
    date: new Date().toISOString().split('T')[0],
    status: ''
  });

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filter.date) params.date = filter.date;
      if (filter.status) params.status = filter.status;
      const res = await api.get('/appointments', { params });
      setAppointments(res.data.data);
    } catch {
      toast.error('Failed to load appointments.');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { fetchAppointments(); }, [fetchAppointments]);

  const handleStatusChange = async (id, status) => {
    try {
      await api.put(`/appointments/${id}`, { status });
      toast.success(`Status updated to ${status.replace('_', ' ')}`);
      fetchAppointments();
    } catch {
      toast.error('Failed to update status.');
    }
  };

  const handleCancel = async (id) => {
    const reason = prompt('Reason for cancellation:');
    if (!reason) return;
    try {
      await api.patch(`/appointments/${id}/cancel`, { reason });
      toast.success('Appointment cancelled.');
      fetchAppointments();
    } catch {
      toast.error('Failed to cancel.');
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Appointments</h1>
          <p className="text-gray-400 text-sm">{appointments.length} appointments found</p>
        </div>
        <button onClick={() => setModal('new')}
          className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all hover:scale-[1.02]">
          + Schedule Appointment
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-6 flex flex-wrap gap-3">
        <div>
          <label className="label mb-1">Date</label>
          <input type="date" value={filter.date}
            onChange={e => setFilter(f => ({ ...f, date: e.target.value }))}
            className="input !py-2 text-sm" />
        </div>
        <div>
          <label className="label mb-1">Status</label>
          <select value={filter.status}
            onChange={e => setFilter(f => ({ ...f, status: e.target.value }))}
            className="input !py-2 text-sm">
            <option value="">All statuses</option>
            {Object.keys(STATUS_COLORS).map(s => (
              <option key={s} value={s}>{s.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <button onClick={() => setFilter({ date: '', status: '' })}
            className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors">
            Clear filters
          </button>
        </div>
      </div>

      {/* Appointments List */}
      <div className="space-y-3">
        {loading ? (
          [...Array(5)].map((_, i) => (
            <div key={i} className="h-24 bg-gray-100 rounded-2xl animate-pulse" />
          ))
        ) : appointments.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 p-16 text-center">
            <div className="text-5xl mb-4">📅</div>
            <p className="text-gray-400 font-medium">No appointments found</p>
            <button onClick={() => setModal('new')} className="mt-4 text-teal-600 text-sm font-medium hover:underline">
              Schedule one →
            </button>
          </div>
        ) : appointments.map(appt => (
          <div key={appt._id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-center gap-5 hover:shadow-md transition-all">
            {/* Time */}
            <div className="text-center w-20 flex-shrink-0">
              <div className="text-lg font-bold text-teal-700">{appt.startTime}</div>
              <div className="text-xs text-gray-400">to {appt.endTime}</div>
              <div className="text-xs text-gray-400 mt-0.5">{appt.duration}min</div>
            </div>

            {/* Divider */}
            <div className="w-px h-14 bg-gray-100" />

            {/* Patient Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-teal-100 rounded-lg flex items-center justify-center text-xs font-bold text-teal-600">
                  {appt.patient?.firstName?.charAt(0)}
                </div>
                <div>
                  <div className="font-semibold text-gray-800 text-sm">
                    {appt.patient?.firstName} {appt.patient?.lastName}
                  </div>
                  <div className="text-xs text-gray-400">{appt.patient?.patientId} • {appt.patient?.phone}</div>
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-2 truncate">{appt.chiefComplaint}</p>
            </div>

            {/* Type + Doctor */}
            <div className="hidden md:block text-center px-4">
              <div className="text-xs font-medium text-gray-700 capitalize">
                {appt.type?.replace('_', ' ')}
              </div>
              <div className="text-xs text-gray-400 mt-0.5">Dr. {appt.doctor?.name}</div>
            </div>

            {/* Status + Actions */}
            <div className="flex flex-col items-end gap-2 flex-shrink-0">
              <span className={`text-xs px-3 py-1 rounded-full font-medium border capitalize ${STATUS_COLORS[appt.status]}`}>
                {appt.status?.replace('_', ' ')}
              </span>
              <div className="flex gap-1">
                {appt.status === 'scheduled' && (
                  <button onClick={() => handleStatusChange(appt._id, 'confirmed')}
                    className="text-xs bg-green-50 text-green-600 hover:bg-green-100 px-2.5 py-1 rounded-lg font-medium transition-colors">
                    Confirm
                  </button>
                )}
                {appt.status === 'confirmed' && (
                  <button onClick={() => handleStatusChange(appt._id, 'in_progress')}
                    className="text-xs bg-yellow-50 text-yellow-700 hover:bg-yellow-100 px-2.5 py-1 rounded-lg font-medium transition-colors">
                    Start
                  </button>
                )}
                {appt.status === 'in_progress' && (
                  <button onClick={() => handleStatusChange(appt._id, 'completed')}
                    className="text-xs bg-teal-50 text-teal-600 hover:bg-teal-100 px-2.5 py-1 rounded-lg font-medium transition-colors">
                    Complete
                  </button>
                )}
                {!['completed','cancelled','no_show'].includes(appt.status) && (
                  <button onClick={() => handleCancel(appt._id)}
                    className="text-xs bg-red-50 text-red-500 hover:bg-red-100 px-2.5 py-1 rounded-lg font-medium transition-colors">
                    Cancel
                  </button>
                )}
                <button onClick={() => setModal(appt)}
                  className="text-xs bg-gray-50 text-gray-600 hover:bg-gray-100 px-2.5 py-1 rounded-lg font-medium transition-colors">
                  Edit
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {modal && (
        <AppointmentModal
          appointment={modal === 'new' ? null : modal}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); fetchAppointments(); }}
        />
      )}
    </div>
  );
}
