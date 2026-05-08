/**
 * Dashboard Page
 * Analytics overview with KPI cards, charts, and today's schedule
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../utils/api';

// ─── Stat Card ───────────────────────────────────────────────────────────────
function StatCard({ label, value, sub, icon, color, onClick }) {
  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-all ${onClick ? 'cursor-pointer hover:-translate-y-0.5' : ''}`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{label}</p>
          <p className={`text-3xl font-bold mt-1 ${color}`}>{value}</p>
          {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
        </div>
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl bg-opacity-10 ${color.replace('text', 'bg')}/10`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

// ─── Appointment Row ──────────────────────────────────────────────────────────
function AppointmentRow({ appt }) {
  const statusColors = {
    scheduled: 'bg-blue-100 text-blue-700',
    confirmed: 'bg-green-100 text-green-700',
    in_progress: 'bg-yellow-100 text-yellow-700',
    completed: 'bg-gray-100 text-gray-600',
    cancelled: 'bg-red-100 text-red-600',
    no_show: 'bg-orange-100 text-orange-700',
  };

  return (
    <div className="flex items-center gap-4 py-3 border-b border-gray-50 last:border-0">
      <div className="w-2 h-10 bg-teal-500 rounded-full flex-shrink-0" />
      <div className="w-16 text-center">
        <div className="text-sm font-bold text-teal-700">{appt.startTime}</div>
        <div className="text-xs text-gray-400">{appt.duration}min</div>
      </div>
      <div className="flex-1">
        <div className="text-sm font-semibold text-gray-800">
          {appt.patient?.firstName} {appt.patient?.lastName}
        </div>
        <div className="text-xs text-gray-400">{appt.patient?.patientId} • {appt.type?.replace('_', ' ')}</div>
      </div>
      <div className="text-right">
        <div className="text-xs font-medium text-gray-600">{appt.doctor?.name}</div>
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[appt.status] || 'bg-gray-100 text-gray-600'}`}>
          {appt.status?.replace('_', ' ')}
        </span>
      </div>
    </div>
  );
}

// ─── Mini Bar Chart ───────────────────────────────────────────────────────────
function RevenueBar({ data }) {
  if (!data.length) return <p className="text-gray-400 text-sm text-center py-8">No revenue data yet</p>;
  const max = Math.max(...data.map(d => d.revenue));
  const months = ['', 'Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  return (
    <div className="flex items-end gap-2 h-32">
      {data.map((d, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-1">
          <div className="text-xs text-gray-400">₹{(d.revenue/1000).toFixed(0)}k</div>
          <div
            className="w-full bg-teal-500 rounded-t-md transition-all hover:bg-teal-400"
            style={{ height: `${Math.max(4, (d.revenue / max) * 80)}px` }}
          />
          <div className="text-xs text-gray-400">{months[d._id.month]}</div>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard')
      .then(res => setData(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  if (loading) {
    return (
      <div className="p-8 animate-pulse space-y-4">
        <div className="h-8 bg-gray-200 rounded w-64" />
        <div className="grid grid-cols-3 gap-4">
          {[1,2,3,4,5,6].map(i => <div key={i} className="h-28 bg-gray-200 rounded-2xl" />)}
        </div>
      </div>
    );
  }

  const kpis = data?.kpis || {};

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-800">
          {greeting()}, {user?.role === 'doctor' ? `Dr. ${user?.name?.split(' ')[0]}` : user?.name?.split(' ')[0]} 👋
        </h1>
        <p className="text-gray-400 text-sm mt-1">
          {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        <StatCard label="Total Patients" value={kpis.totalPatients?.toLocaleString() || '–'} sub={`+${kpis.newPatientsThisMonth || 0} this month`} icon="👥" color="text-teal-600" onClick={() => navigate('/patients')} />
        <StatCard label="Today's Appointments" value={kpis.todayAppointments || '–'} sub={`${kpis.pendingAppointments || 0} pending`} icon="📅" color="text-blue-600" onClick={() => navigate('/appointments')} />
        <StatCard label="Monthly Revenue" value={`₹${((kpis.monthlyRevenue || 0)/1000).toFixed(1)}k`} sub="This month" icon="💰" color="text-green-600" />
        <StatCard label="Pending Payments" value={`₹${((kpis.pendingPayments || 0)/1000).toFixed(1)}k`} sub="Outstanding" icon="⏳" color="text-orange-500" onClick={() => navigate('/billing')} />
        <StatCard label="New Patients" value={kpis.newPatientsThisMonth || '–'} sub="This month" icon="✨" color="text-purple-600" />
        <StatCard label="Satisfaction" value="98%" sub="Based on reviews" icon="⭐" color="text-yellow-500" />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Today's Schedule */}
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-gray-800">Today's Schedule</h2>
            <button onClick={() => navigate('/appointments')} className="text-xs text-teal-600 hover:text-teal-700 font-medium">
              View All →
            </button>
          </div>
          {data?.todayAppointmentList?.length > 0 ? (
            data.todayAppointmentList.map(appt => <AppointmentRow key={appt._id} appt={appt} />)
          ) : (
            <div className="text-center py-12">
              <div className="text-4xl mb-3">📅</div>
              <p className="text-gray-400 text-sm">No appointments scheduled today</p>
              <button onClick={() => navigate('/appointments')}
                className="mt-3 text-xs text-teal-600 hover:text-teal-700 font-medium">
                Schedule one →
              </button>
            </div>
          )}
        </div>

        {/* Revenue Chart + Recent Patients */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="font-bold text-gray-800 mb-4">Revenue (6 months)</h2>
            <RevenueBar data={data?.revenueChart || []} />
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-gray-800">Recent Patients</h2>
              <button onClick={() => navigate('/patients')} className="text-xs text-teal-600 font-medium">View All →</button>
            </div>
            {data?.recentPatients?.map(p => (
              <div key={p._id} onClick={() => navigate(`/patients/${p._id}`)}
                className="flex items-center gap-3 py-2.5 border-b border-gray-50 last:border-0 cursor-pointer hover:bg-gray-50 rounded-lg px-2 -mx-2 transition-colors">
                <div className="w-9 h-9 bg-teal-100 rounded-xl flex items-center justify-center text-sm font-bold text-teal-600">
                  {p.firstName?.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-800 truncate">{p.firstName} {p.lastName}</div>
                  <div className="text-xs text-gray-400">{p.patientId}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
