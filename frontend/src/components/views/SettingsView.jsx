import React, { useState } from 'react';
import {
  UserRound, IdCard,
  BriefcaseBusiness, ShieldCheck, CreditCard, Save,
  Bell, LockKeyhole
} from 'lucide-react';

export default function SettingsView({ currentUser }) {
  const [saved, setSaved] = useState(false);
  const user = currentUser || {};
  const fullName = user.name || [user.firstName, user.lastName].filter(Boolean).join(' ') || 'User';
  const show = (value) => value || 'Not provided';

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2200);
  };

  return (
    <div className="page-full-width min-h-full pb-8">
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden card-shadow">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-7 py-7 text-white">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center text-2xl font-extrabold">
                {(fullName.match(/\b\w/g) || []).slice(0, 2).join('').toUpperCase() || 'U'}
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest font-bold text-blue-100">Personal Profile</p>
                <h1 className="text-2xl font-extrabold mt-1">{fullName}</h1>
                <p className="text-sm text-blue-100 mt-1">Network Operations Director</p>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-white/10 border border-white/20 rounded-xl px-3 py-2">
              <ShieldCheck className="w-4 h-4" />
              <span className="text-xs font-bold">Signed in</span>
            </div>
          </div>
        </div>

        <div className="p-6 lg:p-7">
          {saved && (
            <div className="mb-5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 text-sm font-semibold">
              Profile preferences saved.
            </div>
          )}

          <section>
            <h2 className="text-lg font-extrabold text-slate-900">Personal Information</h2>
            <p className="text-xs text-slate-500 mt-1 mb-4">
              Information collected from the user during login.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              <InfoCard icon={UserRound} label="First name" value={show(user.firstName)} />
              <InfoCard icon={UserRound} label="Last name" value={show(user.lastName)} />
              <InfoCard icon={IdCard} label="Employee ID" value={show(user.employeeId)} />
              <InfoCard icon={BriefcaseBusiness} label="Role" value="Network Operations Director" />
              <InfoCard icon={CreditCard} label="Network plan" value="HealthPlus 2024" />
            </div>
          </section>

          <section className="mt-7 pt-6 border-t border-slate-100">
            <h2 className="text-lg font-extrabold text-slate-900">Account Information</h2>
            <p className="text-xs text-slate-500 mt-1 mb-4">Basic account and workspace preferences.</p>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              <InfoCard icon={LockKeyhole} label="Authentication" value="Password protected" />
              <InfoCard icon={ShieldCheck} label="Account status" value="Active" valueClass="text-emerald-700" />
              <InfoCard icon={Bell} label="Network alerts" value="Enabled" valueClass="text-emerald-700" />
              <InfoCard icon={BriefcaseBusiness} label="Workspace" value="Provider Network Optimizer" />
            </div>
          </section>

          <section className="mt-7 pt-6 border-t border-slate-100">
            <h2 className="text-lg font-extrabold text-slate-900">Preferences</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <Preference title="Profile visibility" text="Your personal details are available from your account page." />
              <Preference title="Network notifications" text="Important network notifications are enabled." />
            </div>
          </section>

          <div className="mt-7 flex justify-end">
            <button
              onClick={handleSave}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm py-3 px-5 rounded-xl shadow-md flex items-center gap-2"
            >
              <Save className="w-4 h-4" /> Save profile preferences
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoCard({ icon: Icon, label, value, valueClass = 'text-slate-800' }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 hover:border-blue-200 transition-colors">
      <div className="flex items-center gap-2 text-slate-400 mb-2">
        <Icon className="w-4 h-4 text-blue-600" />
        <span className="text-[11px] font-bold uppercase tracking-wider">{label}</span>
      </div>
      <p className={`text-sm font-bold ${valueClass} break-words`}>{value}</p>
    </div>
  );
}

function Preference({ title, text }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
      <h3 className="font-extrabold text-slate-900">{title}</h3>
      <p className="text-xs text-slate-500 mt-1">{text}</p>
      <div className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        Enabled
      </div>
    </div>
  );
}
