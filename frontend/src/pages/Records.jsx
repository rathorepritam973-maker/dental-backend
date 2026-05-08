/**
 * Medical Records Page
 * Create, view, and export medical records and prescriptions to PDF
 */

import React, { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// ─── PDF Export ───────────────────────────────────────────────────────────────
function exportPrescriptionPDF(record) {
  const doc = new jsPDF();
  const patient = record.patient;
  const doctor = record.doctor;

  // Header
  doc.setFillColor(30, 90, 100);
  doc.rect(0, 0, 210, 40, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('SAPRA DENTAL CLINIC', 105, 18, { align: 'center' });
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text('Electronic Medical Records System', 105, 26, { align: 'center' });
  doc.text('PRESCRIPTION', 105, 34, { align: 'center' });

  // Patient info
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('PATIENT DETAILS', 14, 52);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Name: ${patient?.firstName} ${patient?.lastName}`, 14, 60);
  doc.text(`Patient ID: ${patient?.patientId}`, 14, 67);
  doc.text(`Date: ${new Date(record.visitDate).toLocaleDateString('en-IN')}`, 120, 60);
  doc.text(`Record ID: ${record.recordId}`, 120, 67);

  // Diagnosis
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('DIAGNOSIS', 14, 82);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(record.diagnosis?.primary || '–', 14, 90);

  // Prescriptions table
  if (record.prescriptions?.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('MEDICATIONS', 14, 105);

    autoTable(doc, {
      startY: 110,
      head: [['Medication', 'Dosage', 'Frequency', 'Duration', 'Instructions']],
      body: record.prescriptions.map(rx => [
        rx.medication, rx.dosage, rx.frequency, rx.duration, rx.instructions || '–'
      ]),
      styles: { fontSize: 8, cellPadding: 3 },
      headStyles: { fillColor: [30, 90, 100], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [245, 250, 251] },
    });
  }

  // Instructions
  const yAfterTable = doc.lastAutoTable?.finalY || 130;
  if (record.instructions) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('PATIENT INSTRUCTIONS', 14, yAfterTable + 15);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(record.instructions, 14, yAfterTable + 23, { maxWidth: 180 });
  }

  // Footer
  doc.setFillColor(245, 250, 251);
  doc.rect(0, 260, 210, 37, 'F');
  doc.setTextColor(80, 80, 80);
  doc.setFontSize(9);
  doc.text(`Dr. ${doctor?.name}`, 14, 275);
  doc.text(doctor?.specialization || 'Dental Surgeon', 14, 282);
  doc.text('Signature: __________________', 140, 282);
  doc.setFontSize(7);
  doc.setTextColor(150, 150, 150);
  doc.text('This prescription is generated electronically by Sapra Dental EMR System', 105, 293, { align: 'center' });

  doc.save(`prescription-${record.recordId}.pdf`);
  toast.success('Prescription PDF downloaded!');
}

// ─── Record Modal ─────────────────────────────────────────────────────────────
function RecordModal({ record, onClose, onSaved }) {
  const [form, setForm] = useState(record || {
    patient: '', appointment: '', chiefComplaint: '',
    diagnosis: { primary: '', secondary: [] },
    treatmentDone: '', treatmentPlan: '', instructions: '',
    prescriptions: [], followUpRequired: false, followUpDate: ''
  });
  const [patients, setPatients] = useState([]);
  const [patientSearch, setPatientSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [rxForm, setRxForm] = useState({ medication: '', dosage: '', frequency: '', duration: '', instructions: '' });

  useEffect(() => {
    if (patientSearch.length < 2) return;
    api.get('/patients', { params: { search: patientSearch, limit: 6 } })
      .then(r => setPatients(r.data.data)).catch(() => {});
  }, [patientSearch]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const addPrescription = () => {
    if (!rxForm.medication || !rxForm.dosage) return;
    setForm(f => ({ ...f, prescriptions: [...f.prescriptions, { ...rxForm }] }));
    setRxForm({ medication: '', dosage: '', frequency: '', duration: '', instructions: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (record?._id) {
        await api.put(`/records/${record._id}`, form);
        toast.success('Record updated.');
      } else {
        await api.post('/records', form);
        toast.success('Medical record created.');
      }
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save record.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white">
          <h2 className="text-lg font-bold text-gray-800">
            {record?._id ? 'Edit Record' : 'New Medical Record'}
          </h2>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Patient Search */}
          {!record?._id && (
            <div>
              <label className="label">Patient *</label>
              <input placeholder="Search patient..." value={patientSearch}
                onChange={e => setPatientSearch(e.target.value)} className="input mb-1" />
              {patients.length > 0 && (
                <div className="border border-gray-200 rounded-xl overflow-hidden">
                  {patients.map(p => (
                    <button key={p._id} type="button"
                      onClick={() => { set('patient', p._id); setPatientSearch(`${p.firstName} ${p.lastName}`); setPatients([]); }}
                      className="w-full text-left px-4 py-2 hover:bg-gray-50 text-sm border-b border-gray-100 last:border-0">
                      <span className="font-medium">{p.firstName} {p.lastName}</span>
                      <span className="text-gray-400 ml-2 text-xs">{p.patientId}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Visit date */}
          <div>
            <label className="label">Visit Date *</label>
            <input type="date" value={form.visitDate?.split('T')[0] || new Date().toISOString().split('T')[0]}
              onChange={e => set('visitDate', e.target.value)} className="input" />
          </div>

          {/* Chief Complaint */}
          <div>
            <label className="label">Chief Complaint *</label>
            <textarea value={form.chiefComplaint} onChange={e => set('chiefComplaint', e.target.value)}
              className="input resize-none h-20" placeholder="Patient's primary complaint..." required />
          </div>

          {/* Diagnosis */}
          <div>
            <label className="label">Primary Diagnosis *</label>
            <input value={form.diagnosis?.primary || ''} onChange={e => set('diagnosis', { ...form.diagnosis, primary: e.target.value })}
              className="input" placeholder="e.g. Dental caries (tooth #14)" required />
          </div>

          {/* Treatment */}
          <div>
            <label className="label">Treatment Done</label>
            <textarea value={form.treatmentDone || ''} onChange={e => set('treatmentDone', e.target.value)}
              className="input resize-none h-20" placeholder="Procedures performed during this visit..." />
          </div>

          {/* Prescriptions */}
          <div>
            <label className="label">Prescriptions</label>
            <div className="bg-gray-50 rounded-xl p-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <input value={rxForm.medication} onChange={e => setRxForm(f => ({ ...f, medication: e.target.value }))}
                  className="input text-xs" placeholder="Medication *" />
                <input value={rxForm.dosage} onChange={e => setRxForm(f => ({ ...f, dosage: e.target.value }))}
                  className="input text-xs" placeholder="Dosage (e.g. 500mg) *" />
                <input value={rxForm.frequency} onChange={e => setRxForm(f => ({ ...f, frequency: e.target.value }))}
                  className="input text-xs" placeholder="Frequency (e.g. Twice daily)" />
                <input value={rxForm.duration} onChange={e => setRxForm(f => ({ ...f, duration: e.target.value }))}
                  className="input text-xs" placeholder="Duration (e.g. 5 days)" />
              </div>
              <button type="button" onClick={addPrescription}
                className="w-full py-2 bg-teal-50 text-teal-600 rounded-lg text-xs font-semibold hover:bg-teal-100 transition-colors">
                + Add Medication
              </button>
              {form.prescriptions?.length > 0 && (
                <div className="space-y-1.5">
                  {form.prescriptions.map((rx, i) => (
                    <div key={i} className="flex items-center justify-between bg-white rounded-lg px-3 py-2 border border-gray-200">
                      <span className="text-xs text-gray-700">
                        <strong>{rx.medication}</strong> — {rx.dosage} {rx.frequency} for {rx.duration}
                      </span>
                      <button type="button" onClick={() => setForm(f => ({ ...f, prescriptions: f.prescriptions.filter((_, idx) => idx !== i) }))}
                        className="text-red-400 hover:text-red-600 text-xs ml-2">✕</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Patient Instructions */}
          <div>
            <label className="label">Patient Instructions</label>
            <textarea value={form.instructions || ''} onChange={e => set('instructions', e.target.value)}
              className="input resize-none h-16" placeholder="Post-treatment care instructions..." />
          </div>

          {/* Follow-up */}
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.followUpRequired}
                onChange={e => set('followUpRequired', e.target.checked)}
                className="w-4 h-4 accent-teal-600" />
              <span className="text-sm text-gray-700 font-medium">Follow-up Required</span>
            </label>
            {form.followUpRequired && (
              <input type="date" value={form.followUpDate?.split('T')[0] || ''}
                onChange={e => set('followUpDate', e.target.value)}
                className="input flex-1" />
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 py-3 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50">Cancel</button>
            <button type="submit" disabled={loading}
              className="flex-1 py-3 bg-teal-600 text-white rounded-xl text-sm font-semibold hover:bg-teal-700 disabled:opacity-60">
              {loading ? 'Saving...' : 'Save Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function Records() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/records');
      setRecords(res.data.data);
    } catch {
      toast.error('Failed to load records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchRecords(); }, [fetchRecords]);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Medical Records</h1>
          <p className="text-gray-400 text-sm">{records.length} records</p>
        </div>
        <button onClick={() => setModal('new')}
          className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all hover:scale-[1.02]">
          + New Record
        </button>
      </div>

      <div className="space-y-4">
        {loading ? (
          [...Array(4)].map((_, i) => <div key={i} className="h-32 bg-gray-100 rounded-2xl animate-pulse" />)
        ) : records.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 p-16 text-center">
            <div className="text-5xl mb-4">📋</div>
            <p className="text-gray-400 font-medium">No medical records yet</p>
          </div>
        ) : records.map(record => (
          <div key={record._id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 bg-teal-100 rounded-xl flex items-center justify-center text-sm font-bold text-teal-600 flex-shrink-0">
                  {record.patient?.firstName?.charAt(0)}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-gray-800">
                      {record.patient?.firstName} {record.patient?.lastName}
                    </span>
                    <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">{record.recordId}</span>
                    {record.followUpRequired && (
                      <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">Follow-up needed</span>
                    )}
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {new Date(record.visitDate).toLocaleDateString('en-IN')} • Dr. {record.doctor?.name}
                  </p>
                  <p className="text-sm text-gray-700 mt-2 font-medium">{record.diagnosis?.primary}</p>
                  {record.treatmentDone && (
                    <p className="text-xs text-gray-500 mt-1 line-clamp-2">{record.treatmentDone}</p>
                  )}
                  {record.prescriptions?.length > 0 && (
                    <p className="text-xs text-blue-500 mt-1">💊 {record.prescriptions.length} medication(s) prescribed</p>
                  )}
                </div>
              </div>
              <div className="flex gap-2 flex-shrink-0 ml-4">
                {record.prescriptions?.length > 0 && (
                  <button onClick={() => exportPrescriptionPDF(record)}
                    className="text-xs bg-blue-50 text-blue-600 hover:bg-blue-100 px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap">
                    📄 Export PDF
                  </button>
                )}
                <button onClick={() => setModal(record)}
                  className="text-xs bg-gray-50 text-gray-600 hover:bg-gray-100 px-3 py-1.5 rounded-lg font-medium transition-colors">
                  Edit
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {modal && (
        <RecordModal
          record={modal === 'new' ? null : modal}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); fetchRecords(); }}
        />
      )}
    </div>
  );
}
