
import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { PlanType, Gender, Member } from '../types';

interface EditMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (id: string, updates: any) => void;
  member: any | null;
}

const EditMemberModal: React.FC<EditMemberModalProps> = ({ isOpen, onClose, onUpdate, member }) => {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    gender: Gender.MALE,
    age: '',
    planType: PlanType.MONTHLY
  });

  useEffect(() => {
    if (member) {
      setFormData({
        name: member.name || '',
        phone: member.phone || '',
        gender: member.gender || Gender.MALE,
        age: (member.age || '').toString(),
        planType: member.planType || PlanType.MONTHLY
      });
    }
  }, [member]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!member) return;

    onUpdate(member.id, {
      ...formData,
      age: parseInt(formData.age) || 0
    });
  };

  if (!isOpen || !member) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
      <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Edit Member</h2>
            <p className="text-slate-500 text-sm font-medium">Update profile and subscription plan.</p>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-white rounded-full transition-all border border-transparent hover:border-slate-200 shadow-sm">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <div className="grid grid-cols-2 gap-5">
            <div className="col-span-2">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Full Name</label>
              <input
                required
                type="text"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all outline-none font-medium"
              />
            </div>
            
            <div className="col-span-1">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Phone Number</label>
              <input
                required
                type="tel"
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all outline-none font-medium"
              />
            </div>

            <div className="col-span-1">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Age</label>
              <input
                required
                type="number"
                value={formData.age}
                onChange={e => setFormData({ ...formData, age: e.target.value })}
                className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all outline-none font-medium"
              />
            </div>

            <div className="col-span-1">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Gender</label>
              <select
                value={formData.gender}
                onChange={e => setFormData({ ...formData, gender: e.target.value as Gender })}
                className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all outline-none font-bold"
              >
                {Object.values(Gender).map(g => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>

            <div className="col-span-1">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Active Plan</label>
              <select
                value={formData.planType}
                onChange={e => setFormData({ ...formData, planType: e.target.value as PlanType })}
                className="w-full px-5 py-3 bg-indigo-50 border border-indigo-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all outline-none font-bold text-indigo-700"
              >
                {Object.values(PlanType).map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-6 flex gap-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-4 border border-slate-200 text-slate-700 font-bold rounded-2xl hover:bg-slate-50 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-6 py-4 bg-indigo-600 text-white font-bold rounded-2xl hover:bg-indigo-700 shadow-xl shadow-indigo-600/20 transition-all active:scale-95"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditMemberModal;
