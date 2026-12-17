import React, { useState, useEffect, useMemo } from 'react';
import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp
} from 'firebase/firestore';
import {
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  Loader2,
  Lock,
  MessageCircle,
  Save,
  Search,
  Sparkles,
  Trash2,
  Users
} from 'lucide-react';
import { db } from '../../../firebaseConfig';

const DEFAULT_PUBLIC = {
  isOpen: true,
  cohortName: 'StartRight 2027 Cohort',
  startDateLabel: 'February 2027',
  priceGhs: 1200,
  durationWeeks: 8,
  spotsTotal: 30
};

const StartRightPanel = ({ showNotification }) => {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'paid' | 'interested' | 'pending_payment'
  const [goalFilter, setGoalFilter] = useState('all'); // 'all' | 'Weight Loss' | 'Weight Gain'
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedEmails, setCopiedEmails] = useState(false);

  // Cohort settings state
  const [settings, setSettings] = useState(DEFAULT_PUBLIC);
  const [weightLossWhatsappUrl, setWeightLossWhatsappUrl] = useState('');
  const [weightGainWhatsappUrl, setWeightGainWhatsappUrl] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  // Load settings (public + admin-only privateSettings/startright)
  useEffect(() => {
    let active = true;
    const loadSettings = async () => {
      try {
        const [pubSnap, privSnap] = await Promise.all([
          getDoc(doc(db, 'settings', 'startright')),
          getDoc(doc(db, 'privateSettings', 'startright'))
        ]);
        if (!active) return;
        if (pubSnap.exists()) {
          setSettings((prev) => ({ ...prev, ...pubSnap.data() }));
        }
        if (privSnap.exists()) {
          const priv = privSnap.data() || {};
          setWeightLossWhatsappUrl(priv.weightLossWhatsappUrl || priv.whatsappGroupUrl || '');
          setWeightGainWhatsappUrl(priv.weightGainWhatsappUrl || '');
        }
      } catch (err) {
        console.error('Error loading StartRight settings:', err);
      }
    };
    loadSettings();
    return () => {
      active = false;
    };
  }, []);

  // Real-time listener for StartRight registrations
  useEffect(() => {
    const q = query(collection(db, 'startRightRegistrations'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setRegistrations(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      (err) => {
        console.error('Error listening to StartRight registrations:', err);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await Promise.all([
        setDoc(
          doc(db, 'settings', 'startright'),
          {
            isOpen: Boolean(settings.isOpen),
            cohortName: String(settings.cohortName || DEFAULT_PUBLIC.cohortName).trim(),
            startDateLabel: String(settings.startDateLabel || DEFAULT_PUBLIC.startDateLabel).trim(),
            priceGhs: Number(settings.priceGhs) || 1200,
            durationWeeks: Number(settings.durationWeeks) || 8,
            spotsTotal: Number(settings.spotsTotal) || 30,
            updatedAt: serverTimestamp()
          },
          { merge: true }
        ),
        setDoc(
          doc(db, 'privateSettings', 'startright'),
          {
            weightLossWhatsappUrl: weightLossWhatsappUrl.trim(),
            weightGainWhatsappUrl: weightGainWhatsappUrl.trim(),
            updatedAt: serverTimestamp()
          },
          { merge: true }
        )
      ]);
      showNotification?.('success', 'StartRight settings & private WhatsApp group links saved!');
    } catch (err) {
      console.error('Failed saving StartRight settings:', err);
      showNotification?.('error', 'Failed to save StartRight settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleMarkPaid = async (reg) => {
    try {
      await updateDoc(doc(db, 'startRightRegistrations', reg.id), {
        status: 'paid',
        amount: reg.amount || settings.priceGhs || 1200,
        paidAt: new Date().toISOString(),
        updatedAt: serverTimestamp()
      });
      showNotification?.('success', `${reg.name} marked as Paid.`);
    } catch (err) {
      console.error('Error updating StartRight status:', err);
      showNotification?.('error', 'Could not update status.');
    }
  };

  const handleDelete = async (reg) => {
    if (!window.confirm(`Remove ${reg.name || reg.email} from StartRight registrations?`)) return;
    try {
      await deleteDoc(doc(db, 'startRightRegistrations', reg.id));
      showNotification?.('success', 'Entry removed.');
    } catch (err) {
      console.error('Error deleting StartRight entry:', err);
      showNotification?.('error', 'Could not remove entry.');
    }
  };

  const stats = useMemo(() => {
    const paid = registrations.filter((r) => r.status === 'paid');
    const interested = registrations.filter((r) => r.status === 'interested');
    const pending = registrations.filter((r) => r.status === 'pending_payment');
    const revenue = paid.reduce((sum, r) => sum + (Number(r.amount) || 1200), 0);
    const weightLoss = paid.filter((r) => r.goal === 'Weight Loss').length;
    const weightGain = paid.filter((r) => r.goal === 'Weight Gain').length;
    return { paidCount: paid.length, interestedCount: interested.length, pendingCount: pending.length, revenue, weightLoss, weightGain };
  }, [registrations]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return registrations.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (goalFilter !== 'all' && r.goal !== goalFilter) return false;
      if (!q) return true;
      return (
        (r.name || '').toLowerCase().includes(q) ||
        (r.email || '').toLowerCase().includes(q) ||
        (r.phone || '').toLowerCase().includes(q) ||
        (r.paystackReference || '').toLowerCase().includes(q)
      );
    });
  }, [registrations, statusFilter, goalFilter, searchTerm]);

  const handleCopyFilteredEmails = async () => {
    const list = filtered.map((r) => r.email).filter(Boolean).join(', ');
    if (!list) {
      showNotification?.('error', 'No emails in current filter.');
      return;
    }
    try {
      await navigator.clipboard.writeText(list);
      setCopiedEmails(true);
      showNotification?.('success', `Copied ${filtered.length} email(s)!`);
      setTimeout(() => setCopiedEmails(false), 2000);
    } catch {
      showNotification?.('error', 'Copy failed.');
    }
  };

  const formatPhoneForWa = (phone) => {
    const digits = String(phone || '').replace(/\D/g, '');
    if (digits.startsWith('0') && digits.length === 10) return `233${digits.slice(1)}`;
    return digits;
  };

  return (
    <div className="space-y-6 font-montserrat">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-stone-200 p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">Paid Members</p>
          <p className="text-2xl sm:text-3xl font-black text-emerald-700 mt-1">{stats.paidCount}</p>
          <p className="text-xs text-stone-500 mt-1">
            {stats.weightLoss} Loss · {stats.weightGain} Gain
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">Cohort Revenue</p>
          <p className="text-2xl sm:text-3xl font-black text-stone-900 mt-1">
            GH₵ {stats.revenue.toLocaleString()}
          </p>
          <p className="text-xs text-stone-500 mt-1">GH₵ {settings.priceGhs} per member</p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">Interested Leads</p>
          <p className="text-2xl sm:text-3xl font-black text-[#e07312] mt-1">{stats.interestedCount}</p>
          <p className="text-xs text-stone-500 mt-1">{stats.pendingCount} pending Paystack</p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-col justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">Live Page</p>
            <p className="text-sm font-bold text-stone-900 mt-1">/startright</p>
          </div>
          <a
            href="/startright"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-900"
          >
            <span>Open StartRight Page</span>
            <ExternalLink size={12} />
          </a>
        </div>
      </div>

      {/* Cohort Settings + Private WhatsApp Group Invite URL */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2">
            <Sparkles size={17} className="text-[#F6841F]" />
            <h2 className="text-base font-bold text-stone-900">StartRight Cohort Settings</h2>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-bold text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(settings.isOpen)}
              onChange={(e) => setSettings((prev) => ({ ...prev, isOpen: e.target.checked }))}
              className="rounded border-stone-300 text-emerald-700 focus:ring-emerald-600"
            />
            <span>{settings.isOpen ? 'Enrollment Open' : 'Enrollment Paused (Waitlist Only)'}</span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-stone-600 mb-1">Cohort Name</label>
            <input
              type="text"
              value={settings.cohortName}
              onChange={(e) => setSettings((prev) => ({ ...prev, cohortName: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm text-stone-900"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-stone-600 mb-1">Start Date Label</label>
            <input
              type="text"
              value={settings.startDateLabel}
              onChange={(e) => setSettings((prev) => ({ ...prev, startDateLabel: e.target.value }))}
              placeholder="February 2027"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm text-stone-900"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-stone-600 mb-1">Spots Cap</label>
            <input
              type="number"
              value={settings.spotsTotal}
              onChange={(e) => setSettings((prev) => ({ ...prev, spotsTotal: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm text-stone-900"
            />
          </div>
        </div>

        <div className="space-y-3 pt-1">
          <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
            <Lock size={13} className="text-emerald-700" />
            <span>Private WhatsApp Group Invite Links (Unlocked ONLY After Verified Payment)</span>
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Weight Loss Cohort Group Link
              </label>
              <input
                type="url"
                value={weightLossWhatsappUrl}
                onChange={(e) => setWeightLossWhatsappUrl(e.target.value)}
                placeholder="https://chat.whatsapp.com/..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50/30 focus:bg-white text-sm text-stone-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Weight Gain Cohort Group Link
              </label>
              <input
                type="url"
                value={weightGainWhatsappUrl}
                onChange={(e) => setWeightGainWhatsappUrl(e.target.value)}
                placeholder="https://chat.whatsapp.com/..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-orange-200 bg-orange-50/30 focus:bg-white text-sm text-stone-900"
              />
            </div>
          </div>

          <p className="text-[11px] text-stone-500">
            Stored in Admin-only <code>privateSettings/startright</code>. Members automatically receive the exact group link matching their selected goal (Weight Loss or Weight Gain) right after Paystack verifies their GH₵ 1,200 Early Bird payment.
          </p>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingSettings}
            className="px-5 py-2.5 rounded-xl bg-[#1F4E36] hover:bg-[#173c29] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer border-none disabled:opacity-60"
          >
            {savingSettings ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            <span>{savingSettings ? 'Saving...' : 'Save StartRight Settings'}</span>
          </button>
        </div>
      </form>

      {/* Registrations Table */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: `All (${registrations.length})` },
              { id: 'paid', label: `Paid (${stats.paidCount})` },
              { id: 'interested', label: `Interested (${stats.interestedCount})` },
              { id: 'pending_payment', label: `Pending (${stats.pendingCount})` }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-stone-900 text-white'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                {tab.label}
              </button>
            ))}

            <select
              value={goalFilter}
              onChange={(e) => setGoalFilter(e.target.value)}
              className="px-3 py-1.5 rounded-full border border-stone-200 text-xs font-semibold text-stone-700 bg-white"
            >
              <option value="all">All Goals</option>
              <option value="Weight Loss">Weight Loss</option>
              <option value="Weight Gain">Weight Gain</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-56">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search name, email, ref..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-stone-200 text-xs"
              />
            </div>

            <button
              type="button"
              onClick={handleCopyFilteredEmails}
              className="px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border-none shrink-0"
            >
              {copiedEmails ? <Check size={13} className="text-emerald-700" /> : <Copy size={13} />}
              <span>Copy Emails</span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-stone-500 text-sm flex items-center justify-center gap-2">
            <Loader2 size={18} className="animate-spin text-emerald-700" />
            <span>Loading StartRight registrations...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-stone-500 text-sm space-y-2">
            <Users size={24} className="mx-auto text-stone-300" />
            <p>No StartRight registrations match this filter yet.</p>
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            {filtered.map((reg) => {
              const isPaid = reg.status === 'paid';
              const waNum = formatPhoneForWa(reg.phone);
              return (
                <div
                  key={reg.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-stone-900">{reg.name || 'Unnamed'}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          isPaid
                            ? 'bg-emerald-100 text-emerald-800'
                            : reg.status === 'pending_payment'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-stone-100 text-stone-700'
                        }`}
                      >
                        {isPaid ? `Paid · GH₵ ${(reg.amount || 1200).toLocaleString()}` : reg.status?.replace('_', ' ') || 'Interested'}
                      </span>
                      {reg.goal && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-orange-50 text-[#e07312] border border-orange-200/70">
                          {reg.goal}
                        </span>
                      )}
                      {!isPaid && reg.followUpSent && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-50 text-sky-800 border border-sky-200/70">
                          48h Follow-Up Sent
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-stone-600">
                      {reg.email} · {reg.phone || 'No phone'}
                      {reg.paystackReference && (
                        <span className="ml-2 font-mono text-[11px] text-stone-400">
                          Ref: {reg.paystackReference}
                        </span>
                      )}
                    </p>
                    {reg.notes && (
                      <p className="text-xs text-stone-500 italic">&ldquo;{reg.notes}&rdquo;</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!isPaid && (
                      <button
                        type="button"
                        onClick={() => handleMarkPaid(reg)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer border-none"
                      >
                        <CheckCircle2 size={13} />
                        <span>Mark Paid</span>
                      </button>
                    )}
                    {waNum && (
                      <a
                        href={`https://wa.me/${waNum}?text=${encodeURIComponent(
                          `Hi ${reg.name || ''}! This is Nana Ama from DietWithDee regarding StartRight 2027.`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-[#1F4E36] hover:bg-[#173c29] text-white text-xs font-bold inline-flex items-center gap-1"
                      >
                        <MessageCircle size={13} />
                        <span>WhatsApp</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(reg)}
                      aria-label="Delete entry"
                      className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer bg-transparent border-none"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default StartRightPanel;
