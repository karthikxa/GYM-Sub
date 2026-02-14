
import React from 'react';
import { Member, PlanType, PaidRecord, ExpiredRecord, SidebarTab } from '../types';
import { 
  User, 
  Phone, 
  CreditCard, 
  Trash2,
  Clock,
  RotateCcw,
  UserX,
  Edit2,
  VenetianMask,
  CalendarDays
} from 'lucide-react';

interface MemberTableProps {
  activeTab: SidebarTab;
  data: any[]; 
  onEdit: (member: Member, record?: any) => void;
  onRenew?: (record: ExpiredRecord) => void;
  onDeleteMember: (id: string) => void;
  onDeleteRecord?: (id: string, table: 'paid' | 'expired') => void;
}

const MemberTable: React.FC<MemberTableProps> = ({ 
  activeTab, 
  data, 
  onEdit,
  onRenew, 
  onDeleteMember, 
  onDeleteRecord 
}) => {
  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-400 bg-white rounded-xl border border-dashed border-slate-300">
        <User size={48} className="mb-4 opacity-20" />
        <p className="text-lg font-medium">No records found in {activeTab === 'all' ? 'Directory' : activeTab === 'paid' ? 'Paid' : 'Expired'}.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto bg-white rounded-xl shadow-sm border border-slate-200">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-slate-50/50 border-b border-slate-200">
            <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Member Details</th>
            <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Gender</th>
            <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Age</th>
            <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Plan Type</th>
            {activeTab !== 'all' ? (
              <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Period</th>
            ) : (
              <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Joined Date</th>
            )}
            <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {data.map((item) => {
            // Robust member identification
            const isMemberObject = activeTab === 'all';
            const member = isMemberObject ? (item as Member) : (item.member as Member);
            
            // The UUID of the member record in the 'members' table
            const memberId = member?.id || (item as any).member_id || '';
            const recordId = item.id;
            
            const planType = isMemberObject ? (item as any).plan_type : item.plan_type;
            const status = isMemberObject ? (item as any).status : (activeTab === 'paid' ? 'Active' : 'Expired');

            return (
              <tr key={recordId} className="hover:bg-slate-50/30 transition-colors group">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold border border-indigo-100 text-[13px]">
                      {member?.name?.charAt(0) || '?'}
                    </div>
                    <div>
                      <p className="font-bold text-slate-800 text-sm leading-tight mb-0.5">{member?.name || 'Unknown'}</p>
                      <p className="text-[11px] text-slate-500 font-medium flex items-center gap-1">
                        <Phone size={10} className="text-slate-400" /> {member?.phone}
                      </p>
                    </div>
                  </div>
                </td>

                <td className="px-6 py-4">
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 font-medium">
                    <VenetianMask size={13} className="text-slate-400" /> {member?.gender}
                  </span>
                </td>

                <td className="px-6 py-4">
                  <span className="text-xs font-semibold text-slate-600">
                    {member?.age} yrs
                  </span>
                </td>

                <td className="px-6 py-4">
                  <div className="flex flex-col items-start gap-1">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
                      <CreditCard size={13} className="text-indigo-400" /> {planType}
                    </span>
                    {status !== 'None' && (
                      <span className={`px-1.5 py-0.5 rounded-[4px] text-[9px] font-black uppercase tracking-widest ${
                        status === 'Active' ? 'bg-emerald-100 text-emerald-600' : 
                        status === 'Expired' ? 'bg-rose-100 text-rose-600' : 'bg-slate-100 text-slate-500'
                      }`}>
                        {status}
                      </span>
                    )}
                  </div>
                </td>

                {activeTab !== 'all' ? (
                  <td className="px-6 py-4">
                    <div className="text-[11px] text-slate-600 flex flex-col gap-0.5">
                      <p className="flex items-center gap-1.5 font-bold text-slate-700">
                        <CalendarDays size={12} className="text-slate-400" /> {item.start_date}
                      </p>
                      <p className="text-slate-400 ml-[16px]">
                        to {item.expiry_date}
                      </p>
                    </div>
                  </td>
                ) : (
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                      <CalendarDays size={13} className="text-slate-400" /> {member?.joinDate}
                    </span>
                  </td>
                )}

                <td className="px-6 py-4 text-right">
                  <div className="flex justify-end items-center gap-1.5">
                    {activeTab === 'unpaid' && onRenew && (
                      <button 
                        onClick={() => onRenew(item as ExpiredRecord)}
                        className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all flex items-center gap-1 text-[10px] font-black uppercase"
                      >
                        <RotateCcw size={14} /> Renew
                      </button>
                    )}

                    <button 
                      onClick={() => onEdit(member, activeTab !== 'all' ? item : undefined)}
                      className="p-2 text-slate-300 hover:text-indigo-600 transition-all rounded-lg hover:bg-indigo-50"
                      title="Edit Profile"
                    >
                      <Edit2 size={16} />
                    </button>
                    
                    {activeTab !== 'all' && onDeleteRecord && (
                      <button 
                        onClick={() => onDeleteRecord(recordId, activeTab === 'paid' ? 'paid' : 'expired')}
                        className="p-2 text-slate-300 hover:text-orange-600 transition-all rounded-lg hover:bg-orange-50"
                        title="Remove Record Only"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}

                    <button 
                      onClick={() => onDeleteMember(memberId)}
                      className="p-2 text-slate-300 hover:text-rose-500 transition-all rounded-lg hover:bg-rose-50"
                      title="Delete Member Completely"
                    >
                      <UserX size={17} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default MemberTable;
