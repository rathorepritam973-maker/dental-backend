/**
 * Users / Staff Management Page
 * Admin-only: Add, deactivate, and manage clinic staff accounts
 */

import React, { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const ROLE_STYLES = {
  admin:        'bg-purple-100 text-purple-700',
  doctor:       'bg-teal-100 text-teal-700',
  receptionist: 'bg-blue-100 text-blue-700',
};

function UserModal({ user, onClose, onSaved }) {
  const [form, setForm] = useState(user || {
    name: '', email: '', password: '', role: 'receptionist', specialization: '', phone: ''
  });
  const [loading, setLoading] = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (user?._id) {
        await api.put(`/users/${user._id}`, form);
        toast.success('Staff member updated.');
      } else {
        await api.post('/users', form);
        toast.success('Staff account created.');
      }
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-gray-800">{user?._id ? 'Edit Staff' : 'Add Staff Member'}</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Full Name *</label>
            <input value={form.name} onChange={e => set('name', e.target.value)} className="input" placeholder="Dr. Ravi Kapoor" required />
          </div>
          <div>
            <label className="label">Email *</label>
            <input type="email" value={form.email} onChange={e => set('email', e.target.value)} className="input" placeholder="dr@clinic.com" required />
          </div>
          {!user?._id && (
            <div>
              <label className="label">Password *</label>
              <input type="password" value={form.password} onChange={e => set('password', e.target.value)}
                className="input" placeholder="Min. 8 characters" required minLength={8} />
            </div>
          )}
          <div>
            <label className="label">Role *</label>
            <select value={form.role} onChange={e => set('role', e.target.value)} className="input" required>
              <option value="admin">Admin</option>
              <option value="doctor">Doctor</option>
              <option value="receptionist">Receptionist</option>
            </select>
          </div>
          {form.role === 'doctor' && (
            <div>
              <label className="label">Specialization</label>
              <input value={form.specialization || ''} onChange={e => set('specialization', e.target.value)}
                className="input" placeholder="e.g. Orthodontist, Endodontist" />
            </div>
          )}
          <div>
            <label className="label">Phone</label>
            <input value={form.phone || ''} onChange={e => set('phone', e.target.value)} className="input" placeholder="+91 98765 43210" />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 py-3 border border-gray-200 rounded-xl text-sm font-medium text-gray-600">Cancel</button>
            <button type="submit" disabled={loading}
              className="flex-1 py-3 bg-teal-600 text-white rounded-xl text-sm font-semibold hover:bg-teal-700 disabled:opacity-60">
              {loading ? 'Saving...' : (user?._id ? 'Update' : 'Create Account')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Users() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/users');
      setUsers(res.data.data);
    } catch {
      toast.error('Failed to load staff.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleDeactivate = async (id, name) => {
    if (!window.confirm(`Deactivate ${name}'s account?`)) return;
    try {
      await api.delete(`/users/${id}`);
      toast.success('Account deactivated.');
      fetchUsers();
    } catch {
      toast.error('Failed to deactivate.');
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Staff Management</h1>
          <p className="text-gray-400 text-sm">{users.length} staff members</p>
        </div>
        <button onClick={() => setModal('new')}
          className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all hover:scale-[1.02]">
          + Add Staff
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          [...Array(6)].map((_, i) => <div key={i} className="h-40 bg-gray-100 rounded-2xl animate-pulse" />)
        ) : users.map(u => (
          <div key={u._id} className={`bg-white rounded-2xl border shadow-sm p-5 transition-all ${!u.isActive ? 'opacity-50 border-gray-200' : 'border-gray-100 hover:shadow-md'}`}>
            <div className="flex items-start justify-between mb-3">
              <div className="w-12 h-12 bg-teal-100 rounded-xl flex items-center justify-center text-lg font-bold text-teal-600">
                {u.name?.charAt(0)}
              </div>
              <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${ROLE_STYLES[u.role] || 'bg-gray-100 text-gray-600'}`}>
                {u.role}
              </span>
            </div>
            <div className="font-bold text-gray-800">
              {u.role === 'doctor' ? `Dr. ${u.name}` : u.name}
            </div>
            {u.specialization && (
              <p className="text-xs text-teal-600 font-medium mt-0.5">{u.specialization}</p>
            )}
            <p className="text-xs text-gray-400 mt-1 truncate">{u.email}</p>
            {u.phone && <p className="text-xs text-gray-400">{u.phone}</p>}
            {u.lastLogin && (
              <p className="text-xs text-gray-300 mt-1">
                Last login: {new Date(u.lastLogin).toLocaleDateString('en-IN')}
              </p>
            )}
            {!u.isActive && (
              <span className="text-xs bg-red-100 text-red-500 px-2 py-0.5 rounded-full mt-1 inline-block">Deactivated</span>
            )}
            <div className="flex gap-2 mt-4 pt-3 border-t border-gray-100">
              <button onClick={() => setModal(u)}
                className="flex-1 text-xs bg-gray-50 text-gray-600 hover:bg-gray-100 py-2 rounded-lg font-medium transition-colors">
                Edit
              </button>
              {u.isActive && (
                <button onClick={() => handleDeactivate(u._id, u.name)}
                  className="flex-1 text-xs bg-red-50 text-red-500 hover:bg-red-100 py-2 rounded-lg font-medium transition-colors">
                  Deactivate
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {modal && (
        <UserModal
          user={modal === 'new' ? null : modal}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); fetchUsers(); }}
        />
      )}
    </div>
  );
}
