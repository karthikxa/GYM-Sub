
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Users, 
  CheckCircle, 
  AlertCircle, 
  Plus, 
  Search,
  Dumbbell,
  ExternalLink
} from 'lucide-react';
import { Member, PaidRecord, ExpiredRecord, SidebarTab } from './types';
import { 
  fetchAllMembers,
  fetchPaidRecords,
  fetchExpiredRecords,
  syncExpirations,
  addMemberWithPaidRecord,
  renewSubscription,
  deleteMemberCompletely,
  deleteFromPaid,
  deleteFromExpired,
  updateMemberAndSubscription
} from './services/memberService';
import MemberTable from './components/MemberTable';
import AddMemberModal from './components/AddMemberModal';
import EditMemberModal from './components/EditMemberModal';

const App: React.FC = () => {
  const [members, setMembers] = useState<Member[]>([]);
  const [paidRecords, setPaidRecords] = useState<PaidRecord[]>([]);
  const [expiredRecords, setExpiredRecords] = useState<ExpiredRecord[]>([]);
  
  const [activeTab, setActiveTab] = useState<SidebarTab>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      await syncExpirations();
      const [m, p, e] = await Promise.all([
        fetchAllMembers(),
        fetchPaidRecords(),
        fetchExpiredRecords()
      ]);
      setMembers(m);
      setPaidRecords(p);
      setExpiredRecords(e);
    } catch (err) {
      console.error("Failed to sync with Supabase:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredData = useMemo(() => {
    const term = searchTerm.toLowerCase();
    if (activeTab === 'all') {
      return members.filter(m => m.name.toLowerCase().includes(term) || m.phone.includes(term));
    }
    if (activeTab === 'paid') {
      return paidRecords.filter(r => r.member?.name.toLowerCase().includes(term) || r.member?.phone.includes(term));
    }
    return expiredRecords.filter(r => r.member?.name.toLowerCase().includes(term) || r.member?.phone.includes(term));
  }, [members, paidRecords, expiredRecords, activeTab, searchTerm]);

  const handleAddMember = async (formData: any) => {
    setIsLoading(true);
    try {
      const memberPayload = {
        name: formData.name,
        phone: formData.phone,
        gender: formData.gender,
        age: formData.age,
        joinDate: new Date().toISOString().split('T')[0]
      };
      await addMemberWithPaidRecord(memberPayload, formData.planType, formData.startDate);
      await loadData();
      setIsModalOpen(false);
    } catch (err) {
      alert("Error adding member. Ensure Supabase tables are set up.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditClick = (member: Member, record?: any) => {
    setSelectedMember({
      ...member,
      planType: record?.plan_type || 'Monthly',
      startDate: record?.start_date || '',
      expiryDate: record?.expiry_date || ''
    });
    setIsEditModalOpen(true);
  };

  const handleUpdateMember = async (id: string, updates: any) => {
    setIsLoading(true);
    try {
      await updateMemberAndSubscription(id, updates);
      await loadData();
      setIsEditModalOpen(false);
    } catch (err) {
      console.error(err);
      alert("Update failed.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRenew = async (record: ExpiredRecord) => {
    setIsLoading(true);
    try {
      await renewSubscription(record);
      await loadData();
    } catch (err) {
      alert("Renewal failed.");
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Deletes a member record from Supabase using their primary key (UUID).
   */
  const handleDeleteMember = async (id: string) => {
    if (!id) {
      console.error("Deletion aborted: No member ID provided.");
      return;
    }

    if (confirm("Are you sure? This will permanently delete the member and all their records from Zodzy.")) {
      setIsLoading(true);
      try {
        console.log("Processing deletion for Member ID:", id);
        await deleteMemberCompletely(id);
        console.log("Deletion complete. Refreshing local data.");
        await loadData();
      } catch (err) {
        console.error("Deletion process encountered an error:", err);
        alert("Failed to delete member. Please verify database connection.");
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleDeleteRecord = async (recordId: string, table: "paid" | "expired") => {
    let memberId: string | undefined;

    if (table === "paid") {
      const record = paidRecords.find((r) => r.id === recordId);
      memberId = record?.member_id || record?.member?.id;
    } else {
      const record = expiredRecords.find((r) => r.id === recordId);
      memberId = record?.member_id || record?.member?.id;
    }

    if (!memberId) {
      console.error("Could not find member_id for record:", recordId);
      alert("Error: Could not find member ID. Check console.");
      return;
    }

    if (confirm("Remove this subscription record? (Member profile will remain)")) {
      setIsLoading(true);
      try {
        if (table === "paid") {
          await deleteFromPaid(memberId);
        } else {
          await deleteFromExpired(memberId);
        }
        await loadData();
      } catch (err) {
        console.error("Delete failed:", err);
        alert("Delete failed. Check console for details.");
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col fixed inset-y-0 left-0 z-40 hidden md:flex border-r border-slate-800">
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-600/20">
            <Dumbbell size={24} className="text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight">Zodzy</span>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2">
          <button
            onClick={() => setActiveTab('all')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              activeTab === 'all' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <Users size={18} />
            <span className="font-semibold text-sm">Members Directory</span>
          </button>
          <button
            onClick={() => setActiveTab('paid')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              activeTab === 'paid' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <CheckCircle size={18} />
            <span className="font-semibold text-sm">Paid Subscriptions</span>
          </button>
          <button
            onClick={() => setActiveTab('unpaid')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              activeTab === 'unpaid' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <AlertCircle size={18} />
            <span className="font-semibold text-sm">Expired Members</span>
          </button>
        </nav>

        {/* Custom Footer */}
        <div className="p-6 mt-auto border-t border-slate-800/50">
          <a 
            href="https://zodzy.in" 
            target="_blank" 
            rel="noopener noreferrer"
            className="group block mb-4"
          >
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1 group-hover:text-indigo-400 transition-colors">Developer</p>
            <div className="flex items-center gap-2 text-slate-300 font-bold text-sm">
              <span>Made by Zodzy</span>
              <ExternalLink size={12} className="opacity-0 group-hover:opacity-100 transition-all text-indigo-400" />
            </div>
          </a>
          <p className="text-[11px] text-slate-500 font-medium">
            © 2026 Zodzy. <br />
            All rights reserved.
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 p-4 md:p-8">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div className="flex items-start gap-4">
             <div className="p-3 bg-indigo-50 rounded-2xl md:hidden">
                <Dumbbell size={24} className="text-indigo-600" />
             </div>
             <div>
                <h1 className="text-3xl font-black text-slate-900 tracking-tight">
                  {activeTab === 'all' ? 'Directory' : activeTab === 'paid' ? 'Paid List' : 'Expired List'}
                </h1>
                <p className="text-slate-500 font-medium">Manage members and track subscription lifecycles.</p>
             </div>
          </div>
          
          <div className="flex gap-3">
            <button
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-6 py-3 rounded-xl font-bold hover:from-indigo-700 hover:to-violet-700 shadow-sm transition-all active:scale-95"
            >
              <Plus size={20} />
              Add Member
            </button>
          </div>
        </header>

        {/* Search */}
        <div className="relative mb-8 group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={20} />
          <input
            type="text"
            placeholder="Search by name, phone, or gender..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-6 py-4 bg-white border border-slate-200 rounded-2xl shadow-sm focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all outline-none text-slate-700 font-medium placeholder:text-slate-400"
          />
        </div>

        {/* Dynamic Table */}
        <div className={isLoading ? 'opacity-50 pointer-events-none' : ''}>
          <MemberTable 
            activeTab={activeTab}
            data={filteredData}
            onEdit={handleEditClick}
            onRenew={handleRenew}
            onDeleteMember={handleDeleteMember}
            onDeleteRecord={handleDeleteRecord}
          />
        </div>

        {/* Tablet/Mobile Footer */}
        <div className="mt-12 py-8 border-t border-slate-200 md:hidden text-center">
          <a 
            href="https://zodzy.in" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-sm font-bold text-slate-400 hover:text-indigo-600 transition-colors"
          >
            Made by Zodzy
          </a>
          <p className="text-xs text-slate-400 mt-1">© 2026 Zodzy</p>
        </div>
      </main>

      <AddMemberModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onAdd={handleAddMember}
      />

      <EditMemberModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onUpdate={handleUpdateMember}
        member={selectedMember}
      />
    </div>
  );
};

export default App;
