import React, { useState } from 'react';
import { 
  ClipboardList, 
  UserPlus, 
  Settings, 
  Search, 
  Save, 
  User, 
  Calendar, 
  FileText, 
  Activity, 
  CheckCircle,
  AlertCircle,
  ArrowLeft,
  Archive,
  Eye,
  EyeOff,
  Plus,
  Clock
} from 'lucide-react';

export default function App() {
  // Views: 'list', 'form_patient', 'detail', 'form_soap', 'settings'
  const [activeView, setActiveView] = useState('list');
  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState('');
  
  // Modal State
  const [modal, setModal] = useState({ isOpen: false, title: '', message: '', type: 'info' });
  const showModal = (title, message, type = 'info') => setModal({ isOpen: true, title, message, type });
  const closeModal = () => setModal({ ...modal, isOpen: false });

  // Forms State
  const initPatientForm = { id: '', rm: '', name: '', age: '', gender: 'L' };
  const initSoapForm = { id: '', date: new Date().toISOString().split('T')[0], subjective: '', objective: '', assessment: '', plan: '' };
  
  const [patientForm, setPatientForm] = useState(initPatientForm);
  const [soapForm, setSoapForm] = useState(initSoapForm);

  // --- LOGIC: PASIEN ---
  const savePatient = () => {
    if (!patientForm.name || !patientForm.rm) {
      showModal('Peringatan', 'Nama Pasien dan No. RM wajib diisi.', 'warning');
      return;
    }

    if (patientForm.id) {
      // Edit
      setPatients(patients.map(p => p.id === patientForm.id ? { ...p, ...patientForm } : p));
      showModal('Sukses', 'Identitas pasien diperbarui.', 'success');
      setActiveView('detail');
    } else {
      // New
      const newPatient = { ...patientForm, id: Date.now().toString(), status: 'active', records: [] };
      setPatients([newPatient, ...patients]);
      setSelectedPatientId(newPatient.id);
      showModal('Sukses', 'Pasien ditambahkan. Silakan isi SOAP pertama.', 'success');
      setActiveView('detail');
    }
    setPatientForm(initPatientForm);
  };

  const toggleStatus = (id) => {
    setPatients(patients.map(p => {
      if (p.id === id) {
        const newStatus = p.status === 'active' ? 'discharged' : 'active';
        showModal('Status Diperbarui', p.status === 'active' ? 'Pasien ditandai sebagai Pulang dan diarsipkan.' : 'Pasien dikembalikan ke daftar aktif.', 'success');
        return { ...p, status: newStatus };
      }
      return p;
    }));
    setActiveView('list');
  };

  // --- LOGIC: SOAP (FOLLOW UP) ---
  const saveSoap = async () => {
    const patient = patients.find(p => p.id === selectedPatientId);
    if (!patient) return;

    const newRecord = { ...soapForm, id: soapForm.id || Date.now().toString() };
    
    // Update local state
    const updatedPatients = patients.map(p => {
      if (p.id === selectedPatientId) {
        const exists = p.records.find(r => r.id === newRecord.id);
        const newRecords = exists 
          ? p.records.map(r => r.id === newRecord.id ? newRecord : r)
          : [newRecord, ...p.records]; // terbaru di atas
        
        // Sort descending by date
        newRecords.sort((a, b) => new Date(b.date) - new Date(a.date));
        return { ...p, records: newRecords };
      }
      return p;
    });

    setPatients(updatedPatients);
    showModal('Sukses', 'Follow up SOAP berhasil disimpan.', 'success');
    
    // Webhook Sync (Flattened data for Spreadsheet)
    if (webhookUrl && !soapForm.id) { // Hanya sync saat tambah baru (bukan edit)
      const payload = {
        rm: patient.rm,
        name: patient.name,
        age: patient.age,
        gender: patient.gender,
        date: newRecord.date,
        subjective: newRecord.subjective,
        objective: newRecord.objective,
        assessment: newRecord.assessment,
        plan: newRecord.plan
      };

      try {
        await fetch(webhookUrl, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      } catch (error) {
        console.error('Sync error:', error);
      }
    }

    setSoapForm(initSoapForm);
    setActiveView('detail');
  };

  // --- GETTERS ---
  const selectedPatient = patients.find(p => p.id === selectedPatientId);
  const filteredPatients = patients.filter(p => {
    const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.rm.includes(searchQuery);
    const matchStatus = showArchived ? p.status === 'discharged' : p.status === 'active';
    return matchSearch && matchStatus;
  });

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans">
      {/* Header */}
      <header className="bg-blue-700 text-white p-4 shadow-md sticky top-0 z-10">
        <div className="max-w-3xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            {(activeView === 'detail' || activeView === 'form_patient' || activeView === 'form_soap') && activeView !== 'list' && (
              <button onClick={() => {
                if (activeView === 'form_soap' || activeView === 'form_patient') setActiveView(selectedPatientId ? 'detail' : 'list');
                else setActiveView('list');
              }} className="mr-2 p-1 bg-blue-600 rounded-full hover:bg-blue-500 transition">
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <Activity className="w-6 h-6" />
            <h1 className="text-lg font-bold">Rekam Medis Pribadi Yoga</h1>
          </div>
          <span className="text-[10px] uppercase font-bold tracking-wider bg-blue-800 px-2 py-1 rounded border border-blue-600">
            {webhookUrl ? 'Synced' : 'Local'}
          </span>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto pb-24 p-4">
        <div className="max-w-3xl mx-auto">
          
          {/* VIEW: DAFTAR PASIEN */}
          {activeView === 'list' && (
            <div className="space-y-4 animate-in fade-in">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
                  <input 
                    type="text" 
                    placeholder="Cari Nama / RM..." 
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 shadow-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <button 
                  onClick={() => setShowArchived(!showArchived)}
                  className={`px-4 rounded-xl border font-medium text-sm flex items-center gap-2 transition-all ${showArchived ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-600 border-slate-200 shadow-sm'}`}
                >
                  {showArchived ? <EyeOff className="w-4 h-4"/> : <Archive className="w-4 h-4"/>}
                  {showArchived ? 'Arsip' : 'Aktif'}
                </button>
              </div>

              {filteredPatients.length === 0 ? (
                <div className="text-center py-12 px-4 bg-white rounded-xl border border-dashed border-slate-300">
                  <Archive className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                  <h3 className="text-base font-medium text-slate-700">Tidak ada pasien {showArchived ? 'pulang' : 'aktif'}</h3>
                  {!showArchived && (
                    <button onClick={() => { setPatientForm(initPatientForm); setSelectedPatientId(null); setActiveView('form_patient'); }} className="mt-4 text-blue-600 font-medium text-sm">
                      + Tambah Pasien Baru
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid gap-3">
                  {filteredPatients.map(patient => (
                    <div 
                      key={patient.id} 
                      onClick={() => { setSelectedPatientId(patient.id); setActiveView('detail'); }}
                      className={`p-4 rounded-xl shadow-sm border cursor-pointer transition-all active:scale-[0.98] ${patient.status === 'discharged' ? 'bg-slate-50 border-slate-200 opacity-75' : 'bg-white border-slate-100 hover:border-blue-300'}`}
                    >
                      <div className="flex justify-between items-start mb-1">
                        <h3 className="font-bold text-slate-800 text-base">{patient.name}</h3>
                        <span className="text-xs font-bold bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded">RM: {patient.rm}</span>
                      </div>
                      <div className="flex gap-3 text-xs text-slate-500 mb-3">
                        <span className="flex items-center gap-1"><User className="w-3.5 h-3.5"/> {patient.gender === 'L' ? 'L' : 'P'}, {patient.age}th</span>
                        <span className="flex items-center gap-1"><FileText className="w-3.5 h-3.5"/> {patient.records.length} Follow-up</span>
                      </div>
                      
                      {patient.records.length > 0 ? (
                        <div className="text-xs text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100 line-clamp-2">
                          <span className="font-bold text-blue-700">A Terakhir: </span> 
                          {patient.records[0].assessment || '-'}
                        </div>
                      ) : (
                        <div className="text-xs text-amber-600 bg-amber-50 p-2 rounded-lg border border-amber-100">
                          Belum ada catatan SOAP.
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* VIEW: DETAIL PASIEN & LIST FOLLOW UP */}
          {activeView === 'detail' && selectedPatient && (
            <div className="space-y-4 animate-in slide-in-from-right-4">
              {/* Patient Card */}
              <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 relative overflow-hidden">
                {selectedPatient.status === 'discharged' && (
                  <div className="absolute top-0 left-0 w-full h-1 bg-amber-500"></div>
                )}
                <div className="flex justify-between items-start">
                  <div>
                    <h2 className="text-xl font-bold text-slate-800">{selectedPatient.name}</h2>
                    <p className="text-sm text-slate-500 mt-1">RM: {selectedPatient.rm} • {selectedPatient.gender === 'L' ? 'Laki-laki' : 'Perempuan'} • {selectedPatient.age} Tahun</p>
                  </div>
                  <button 
                    onClick={() => { setPatientForm(selectedPatient); setActiveView('form_patient'); }}
                    className="p-2 text-blue-600 bg-blue-50 rounded-lg text-xs font-medium"
                  >
                    Edit
                  </button>
                </div>
                
                <div className="mt-4 pt-4 border-t border-slate-100 flex gap-2">
                  <button 
                    onClick={() => toggleStatus(selectedPatient.id)}
                    className={`flex-1 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors ${selectedPatient.status === 'active' ? 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100' : 'bg-green-50 text-green-700 border border-green-200 hover:bg-green-100'}`}
                  >
                    <Archive className="w-4 h-4"/> 
                    {selectedPatient.status === 'active' ? 'Tandai Pulang' : 'Batalkan Pulang'}
                  </button>
                </div>
              </div>

              {/* Follow Up List */}
              <div className="flex justify-between items-end mb-2 mt-6">
                <h3 className="font-bold text-slate-700 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-blue-600"/> Riwayat Follow Up
                </h3>
              </div>

              {selectedPatient.records.length === 0 ? (
                <div className="text-center py-8 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="text-slate-500 text-sm">Belum ada catatan SOAP.</p>
                </div>
              ) : (
                <div className="space-y-4 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-300 before:to-transparent">
                  {selectedPatient.records.map((record, index) => (
                    <div key={record.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                      <div className="flex items-center justify-center w-10 h-10 rounded-full border border-white bg-blue-100 text-blue-600 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10 relative left-0 md:left-1/2 -ml-5 md:ml-0">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-white p-4 rounded-xl border border-slate-200 shadow-sm relative">
                        <div className="flex justify-between items-center mb-3">
                          <span className="font-bold text-blue-800 text-sm">{record.date}</span>
                          <button 
                            onClick={() => { setSoapForm(record); setActiveView('form_soap'); }}
                            className="text-[10px] text-slate-500 bg-slate-100 px-2 py-1 rounded hover:bg-slate-200"
                          >
                            Edit
                          </button>
                        </div>
                        <div className="space-y-2 text-sm text-slate-700">
                          <div><span className="font-bold text-slate-900">S:</span> {record.subjective || '-'}</div>
                          <hr className="border-slate-100"/>
                          <div><span className="font-bold text-slate-900">O:</span> {record.objective || '-'}</div>
                          <hr className="border-slate-100"/>
                          <div><span className="font-bold text-slate-900">A:</span> {record.assessment || '-'}</div>
                          <hr className="border-slate-100"/>
                          <div><span className="font-bold text-slate-900">P:</span> {record.plan || '-'}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Floating Action Button for New SOAP */}
              {selectedPatient.status === 'active' && (
                <div className="fixed bottom-24 right-4 z-20">
                  <button 
                    onClick={() => { setSoapForm(initSoapForm); setActiveView('form_soap'); }}
                    className="flex items-center gap-2 bg-blue-600 text-white p-4 rounded-full shadow-lg hover:bg-blue-700 active:scale-95 transition-all"
                  >
                    <Plus className="w-6 h-6"/>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* VIEW: FORM IDENTITAS PASIEN */}
          {activeView === 'form_patient' && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden animate-in slide-in-from-bottom-4">
              <div className="bg-slate-50 px-4 py-3 border-b border-slate-200">
                <h2 className="font-bold text-slate-800 flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-blue-600"/> 
                  {patientForm.id ? 'Edit Identitas Pasien' : 'Identitas Pasien Baru'}
                </h2>
              </div>
              <div className="p-4 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">No. Rekam Medis *</label>
                  <input type="text" value={patientForm.rm} onChange={e => setPatientForm({...patientForm, rm: e.target.value})} placeholder="Contoh: 123456" className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" required />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Nama Lengkap *</label>
                  <input type="text" value={patientForm.name} onChange={e => setPatientForm({...patientForm, name: e.target.value})} placeholder="Nama Pasien" className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" required />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Umur (Thn)</label>
                    <input type="number" value={patientForm.age} onChange={e => setPatientForm({...patientForm, age: e.target.value})} placeholder="Misal: 45" className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Gender</label>
                    <select value={patientForm.gender} onChange={e => setPatientForm({...patientForm, gender: e.target.value})} className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                      <option value="L">Laki-laki</option>
                      <option value="P">Perempuan</option>
                    </select>
                  </div>
                </div>
                <button onClick={savePatient} className="w-full mt-4 py-3 bg-blue-600 text-white rounded-xl font-bold shadow-md active:bg-blue-700">
                  Simpan Identitas
                </button>
              </div>
            </div>
          )}

          {/* VIEW: FORM SOAP */}
          {activeView === 'form_soap' && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden animate-in slide-in-from-bottom-4">
              <div className="bg-blue-50 px-4 py-3 border-b border-blue-100 flex justify-between items-center">
                <h2 className="font-bold text-blue-900 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-blue-600"/> 
                  {soapForm.id ? 'Edit Catatan SOAP' : 'Follow Up SOAP Baru'}
                </h2>
              </div>
              <div className="p-4 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Tanggal Follow Up</label>
                  <input type="date" value={soapForm.date} onChange={e => setSoapForm({...soapForm, date: e.target.value})} className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-1">S - Subjective</label>
                  <textarea value={soapForm.subjective} onChange={e => setSoapForm({...soapForm, subjective: e.target.value})} rows="2" placeholder="Keluhan pasien saat di-visite..." className="w-full p-3 bg-slate-50 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none"></textarea>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-1">O - Objective</label>
                  <textarea value={soapForm.objective} onChange={e => setSoapForm({...soapForm, objective: e.target.value})} rows="3" placeholder="KU, Kes, TTV, Status Lokalis..." className="w-full p-3 bg-slate-50 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none"></textarea>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-1">A - Assessment</label>
                  <textarea value={soapForm.assessment} onChange={e => setSoapForm({...soapForm, assessment: e.target.value})} rows="2" placeholder="Diagnosis..." className="w-full p-3 bg-slate-50 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none"></textarea>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-1">P - Plan</label>
                  <textarea value={soapForm.plan} onChange={e => setSoapForm({...soapForm, plan: e.target.value})} rows="3" placeholder="Terapi, cek lab, edukasi..." className="w-full p-3 bg-slate-50 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none"></textarea>
                </div>
                <button onClick={saveSoap} className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold shadow-md active:bg-blue-700 flex justify-center items-center gap-2">
                  <Save className="w-5 h-5"/> Simpan SOAP
                </button>
              </div>
            </div>
          )}

          {/* VIEW: SETTINGS */}
          {activeView === 'settings' && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden animate-in fade-in">
              <div className="bg-slate-50 px-4 py-3 border-b border-slate-200">
                <h2 className="font-bold text-slate-800 flex items-center gap-2">
                  <Settings className="w-5 h-5 text-slate-600"/> Pengaturan
                </h2>
              </div>
              <div className="p-4 space-y-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">URL Webhook Spreadsheet</label>
                  <input 
                    type="url" 
                    value={webhookUrl} 
                    onChange={(e) => setWebhookUrl(e.target.value)} 
                    placeholder="https://script.google.com/macros/s/..." 
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none mb-2" 
                  />
                  <p className="text-xs text-slate-500">Setiap SOAP baru yang disimpan akan otomatis ditambahkan sebagai baris baru di Google Sheets Anda.</p>
                </div>
                <button 
                  onClick={() => showModal('Tersimpan', 'Pengaturan berhasil diperbarui.', 'success')}
                  className="w-full py-3 bg-slate-800 text-white rounded-xl font-bold shadow-md active:bg-slate-900"
                >
                  Simpan Pengaturan
                </button>
              </div>
            </div>
          )}

        </div>
      </main>

      {/* Bottom Navigation */}
      <nav className="bg-white border-t border-slate-200 pb-safe fixed bottom-0 w-full z-30 shadow-[0_-10px_15px_-3px_rgba(0,0,0,0.05)]">
        <div className="max-w-3xl mx-auto flex justify-around p-2">
          <button 
            onClick={() => setActiveView('list')}
            className={`flex flex-col items-center p-2 min-w-[4.5rem] transition-colors ${activeView === 'list' || activeView === 'detail' ? 'text-blue-600' : 'text-slate-400'}`}
          >
            <ClipboardList className="w-6 h-6 mb-1" />
            <span className="text-[10px] font-bold">Pasien</span>
          </button>
          
          <button 
            onClick={() => { setPatientForm(initPatientForm); setSelectedPatientId(null); setActiveView('form_patient'); }}
            className={`flex flex-col items-center p-2 min-w-[4.5rem] transition-colors ${activeView === 'form_patient' && !selectedPatientId ? 'text-blue-600' : 'text-slate-400'}`}
          >
            <UserPlus className="w-6 h-6 mb-1" />
            <span className="text-[10px] font-bold">Pasien Baru</span>
          </button>

          <button 
            onClick={() => setActiveView('settings')}
            className={`flex flex-col items-center p-2 min-w-[4.5rem] transition-colors ${activeView === 'settings' ? 'text-blue-600' : 'text-slate-400'}`}
          >
            <Settings className="w-6 h-6 mb-1" />
            <span className="text-[10px] font-bold">Pengaturan</span>
          </button>
        </div>
      </nav>

      {/* Custom Modal */}
      {modal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 flex flex-col items-center text-center">
              {modal.type === 'success' && <CheckCircle className="w-14 h-14 text-green-500 mb-4" />}
              {modal.type === 'error' && <AlertCircle className="w-14 h-14 text-red-500 mb-4" />}
              {modal.type === 'warning' && <AlertCircle className="w-14 h-14 text-amber-500 mb-4" />}
              
              <h3 className="text-lg font-bold text-slate-800 mb-2">{modal.title}</h3>
              <p className="text-sm text-slate-600">{modal.message}</p>
              
              <button onClick={closeModal} className="mt-6 w-full py-3 bg-blue-600 text-white rounded-xl font-bold active:bg-blue-700">
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 
