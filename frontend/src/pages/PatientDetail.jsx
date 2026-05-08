/**
 * Patient Detail Page
 * Full patient profile with medical history, appointments, records, billing
 */

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../utils/api';
import toast from 'react-hot-toast';

function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between py-2.5 border-b border-gray-50 last:border-0">
      <span className="text-xs text-gray-400 font-medium uppercase tracking-wide">{label}</span>
      <span className="text-sm text-gray-800 font-medium text-right max-w-[60%]">{value || '–'}</span>
    </div>
  );
}

function Badge({ text, color = 'gray' }) {
  const colors = {
    red: 'bg-red-100 text-red-700',
    green: 'bg-green-100 text-green-700',
    blue: 'bg-blue-100 text-blue-700',
    yellow: 'bg-yellow-100 text-yellow-700',
    gray: 'bg-gray-100 text-gray-600',
    teal: 'bg-teal-100 text-teal-700',
  };
  return (
    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${colors[color]}`}>{text}</span>
  );
}

function TabButton({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`px-5 py-2.5 text-sm font-semibold rounded-xl transition-all ${
        active ? 'bg-teal-600 text-white shadow-sm' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
      }`}
    >
      {children}
    </button>
  );
}

export default function PatientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    api.get(`/patients/${id}`)
      .then(res => setData(res.data.data))
      .catch(() => toast.error('Failed to load patient.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="p-8 animate-pulse space-y-4">
        <div className="h-8 bg-gray-200 rounded w-48" />
        <div className="h-40 bg-gray-200 rounded-2xl" />
      </div>
    );
  }

  if (!data) return null;

  const { patient, recentRecords, upcomingAppointments } = data;

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Back */}
      <button onClick={() => navigate('/patients')}
        className="flex items-center gap-2 text-gray-400 hover:text-gray-600 text-sm mb-6 transition-colors">
        ← Back to Patients
      </button>

      {/* Profile Header */}
      <div className="bg-gradient-to-r from-teal-700 to-teal-500 rounded-2xl p-6 mb-6 text-white">
        <div className="flex items-start gap-5">
          <div className="w-20 h-20 bg-white/20 rounded-2xl flex items-center justify-center text-3xl font-bold flex-shrink-0">
            {patient.firstName?.charAt(0)}{patient.lastName?.charAt(0)}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold">{patient.firstName} {patient.lastName}</h1>
              <Badge text={patient.patientId} color="teal" />
              {patient.medicalHistory?.allergies?.length > 0 && (
                <Badge text={`⚠️ ${patient.medicalHistory.allergies.length} Allergy`} color="red" />
              )}
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-1 mt-2 text-white/70 text-sm">
              <span>Age {patient.age} • {patient.gender}</span>
              <span>📞 {patient.phone}</span>
              {patient.email && <span>✉️ {patient.email}</span>}
              {patient.bloodGroup !== 'unknown' && <span>🩸 {patient.bloodGroup}</span>}
            </div>
            {patient.assignedDoctor && (
              <p className="text-white/60 text-xs mt-2">
                Assigned to Dr. {patient.assignedDoctor.name} • {patient.assignedDoctor.specialization}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => navigate('/appointments', { state: { patientId: patient._id } })}
              className="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors">
              + Appointment
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 bg-gray-100 p-1 rounded-xl w-fit">
        {['overview', 'records', 'appointments', 'billing'].map(tab => (
          <TabButton key={tab} active={activeTab === tab} onClick={() => setActiveTab(tab)}>
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </TabButton>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Personal Info */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <h3 className="font-bold text-gray-800 mb-4">Personal Information</h3>
            <InfoRow label="Date of Birth" value={patient.dateOfBirth ? new Date(patient.dateOfBirth).toLocaleDateString('en-IN') : null} />
            <InfoRow label="Blood Group" value={patient.bloodGroup} />
            <InfoRow label="Street" value={patient.address?.street} />
            <InfoRow label="City" value={patient.address?.city} />
            <InfoRow label="State" value={patient.address?.state} />
          </div>

          {/* Medical History */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <h3 className="font-bold text-gray-800 mb-4">Medical History</h3>
            <div className="space-y-4">
              <div>
                <p className="text-xs text-gray-400 uppercase font-semibold tracking-wide mb-2">Allergies</p>
                {patient.medicalHistory?.allergies?.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {patient.medicalHistory.allergies.map((a, i) => (
                      <span key={i} className="text-xs bg-red-50 text-red-600 px-2.5 py-1 rounded-full">{a}</span>
                    ))}
                  </div>
                ) : <p className="text-xs text-gray-400">No known allergies</p>}
              </div>
              <div>
                <p className="text-xs text-gray-400 uppercase font-semibold tracking-wide mb-2">Chronic Conditions</p>
                {patient.medicalHistory?.chronicConditions?.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {patient.medicalHistory.chronicConditions.map((c, i) => (
                      <span key={i} className="text-xs bg-orange-50 text-orange-600 px-2.5 py-1 rounded-full">{c}</span>
                    ))}
                  </div>
                ) : <p className="text-xs text-gray-400">None reported</p>}
              </div>
              <div>
                <p className="text-xs text-gray-400 uppercase font-semibold tracking-wide mb-2">Current Medications</p>
                {patient.medicalHistory?.currentMedications?.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {patient.medicalHistory.currentMedications.map((m, i) => (
                      <span key={i} className="text-xs bg-blue-50 text-blue-600 px-2.5 py-1 rounded-full">{m}</span>
                    ))}
                  </div>
                ) : <p className="text-xs text-gray-400">None</p>}
              </div>
              <InfoRow label="Smoking" value={patient.medicalHistory?.smokingStatus} />
            </div>
          </div>

          {/* Emergency Contact + Upcoming */}
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h3 className="font-bold text-gray-800 mb-4">Emergency Contact</h3>
              <InfoRow label="Name" value={patient.emergencyContact?.name} />
              <InfoRow label="Relationship" value={patient.emergencyContact?.relationship} />
              <InfoRow label="Phone" value={patient.emergencyContact?.phone} />
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h3 className="font-bold text-gray-800 mb-4">Upcoming Appointments</h3>
              {upcomingAppointments?.length > 0 ? upcomingAppointments.map(appt => (
                <div key={appt._id} className="py-2.5 border-b border-gray-50 last:border-0">
                  <div className="text-sm font-medium text-gray-800">
                    {new Date(appt.date).toLocaleDateString('en-IN')} at {appt.startTime}
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    {appt.type?.replace('_', ' ')} • Dr. {appt.doctor?.name}
                  </div>
                </div>
              )) : <p className="text-xs text-gray-400">No upcoming appointments</p>}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'records' && (
        <div className="space-y-4">
          {recentRecords?.length > 0 ? recentRecords.map(record => (
            <div key={record._id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-gray-800">{record.diagnosis?.primary}</span>
                    <Badge text={record.recordId} color="gray" />
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    {new Date(record.visitDate).toLocaleDateString('en-IN')} • Dr. {record.doctor?.name}
                  </p>
                </div>
              </div>
              {record.treatmentDone && (
                <div className="text-sm text-gray-600 bg-gray-50 rounded-xl p-3 mb-3">
                  <span className="font-semibold text-gray-500 text-xs">Treatment: </span>
                  {record.treatmentDone}
                </div>
              )}
              {record.prescriptions?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase mb-2">Prescriptions</p>
                  <div className="space-y-1">
                    {record.prescriptions.map((rx, i) => (
                      <div key={i} className="text-xs text-gray-600 bg-blue-50 rounded-lg px-3 py-2">
                        <span className="font-semibold">{rx.medication}</span> — {rx.dosage} {rx.frequency} for {rx.duration}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )) : (
            <div className="bg-white rounded-2xl border border-gray-100 p-16 text-center">
              <div className="text-4xl mb-3">📋</div>
              <p className="text-gray-400">No medical records yet</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'appointments' && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <h3 className="font-bold text-gray-800">Appointment History</h3>
          </div>
          {upcomingAppointments?.length > 0 ? (
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  {['Date', 'Type', 'Doctor', 'Status'].map(h => (
                    <th key={h} className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wide px-6 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {upcomingAppointments.map(appt => (
                  <tr key={appt._id} className="border-b border-gray-50">
                    <td className="px-6 py-3 text-sm">{new Date(appt.date).toLocaleDateString('en-IN')}</td>
                    <td className="px-6 py-3 text-sm capitalize">{appt.type?.replace('_', ' ')}</td>
                    <td className="px-6 py-3 text-sm">Dr. {appt.doctor?.name}</td>
                    <td className="px-6 py-3">
                      <Badge text={appt.status} color={appt.status === 'completed' ? 'green' : appt.status === 'cancelled' ? 'red' : 'blue'} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="p-16 text-center">
              <div className="text-4xl mb-3">📅</div>
              <p className="text-gray-400">No appointments found</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'billing' && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-16 text-center">
          <div className="text-4xl mb-3">💳</div>
          <p className="text-gray-400">Billing history will appear here</p>
          <button onClick={() => navigate('/billing')}
            className="mt-4 text-teal-600 text-sm font-medium hover:underline">
            Go to Billing →
          </button>
        </div>
      )}
    </div>
  );
}
