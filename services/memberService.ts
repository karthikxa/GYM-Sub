
import { supabase } from "../supabase";
import {
  Member,
  PlanType,
  SubscriptionStatus,
  Gender,
  PaidRecord,
  ExpiredRecord,
} from "../types";
import { PLAN_DURATIONS } from "../constants";

const MEMBERS_TABLE = "members";
const PAID_TABLE = "paid";
const EXPIRED_TABLE = "expired";

// ============================================
// UTILITY
// ============================================
export const calculateExpiry = (
  startDateStr: string,
  plan: PlanType
): string => {
  const startDate = new Date(startDateStr);
  const monthsToAdd = PLAN_DURATIONS[plan];
  const expiryDate = new Date(startDate);
  expiryDate.setMonth(expiryDate.getMonth() + monthsToAdd);
  return expiryDate.toISOString().split("T")[0];
};

// ============================================
// SYNC
// ============================================
export const syncExpirations = async () => {
  const { error } = await supabase.rpc("sync_member_expirations");
  if (error) {
    console.error("Sync Error:", error);
  }
};

// ============================================
// FETCH ALL MEMBERS
// ============================================
export const fetchAllMembers = async (): Promise<any[]> => {
  const { data, error } = await supabase
    .from(MEMBERS_TABLE)
    .select(
      `
      *,
      active_sub:paid(plan_type, expiry_date),
      expired_sub:expired(plan_type, expiry_date)
    `
    )
    .order("name");

  if (error) throw error;

  return (data || []).map((m) => {
    const active = m.active_sub?.[0];
    const expired = m.expired_sub?.[0];
    return {
      id: m.id,
      name: m.name,
      phone: m.phone,
      gender: m.gender as Gender,
      age: m.age,
      joinDate: m.join_date,
      plan_type: active?.plan_type || expired?.plan_type || "No Plan",
      status: active ? "Active" : expired ? "Expired" : "None",
    };
  });
};

// ============================================
// FETCH PAID RECORDS
// ============================================
export const fetchPaidRecords = async (): Promise<PaidRecord[]> => {
  const { data, error } = await supabase
    .from(PAID_TABLE)
    .select(`*, member:members(*)`)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return (data || []).map((r) => ({
    ...r,
    member: r.member
      ? {
          id: r.member.id,
          name: r.member.name,
          phone: r.member.phone,
          gender: r.member.gender as Gender,
          age: r.member.age,
          joinDate: r.member.join_date,
        }
      : undefined,
  }));
};

// ============================================
// FETCH EXPIRED RECORDS
// ============================================
export const fetchExpiredRecords = async (): Promise<ExpiredRecord[]> => {
  const { data, error } = await supabase
    .from(EXPIRED_TABLE)
    .select(`*, member:members(*)`)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return (data || []).map((r) => ({
    ...r,
    member: r.member
      ? {
          id: r.member.id,
          name: r.member.name,
          phone: r.member.phone,
          gender: r.member.gender as Gender,
          age: r.member.age,
          joinDate: r.member.join_date,
        }
      : undefined,
  }));
};

// ============================================
// ADD MEMBER
// ============================================
export const addMemberWithPaidRecord = async (
  memberData: Omit<Member, "id">,
  planType: PlanType,
  startDate: string
) => {
  const expiryDate = calculateExpiry(startDate, planType);

  const { data: newMember, error: memberError } = await supabase
    .from(MEMBERS_TABLE)
    .insert([
      {
        name: memberData.name,
        phone: memberData.phone,
        gender: memberData.gender,
        age: memberData.age,
        join_date: memberData.joinDate,
      },
    ])
    .select()
    .single();

  if (memberError) throw memberError;

  const { error: paidError } = await supabase.from(PAID_TABLE).insert([
    {
      member_id: newMember.id,
      plan_type: planType,
      start_date: startDate,
      expiry_date: expiryDate,
    },
  ]);

  if (paidError) throw paidError;
};

// ============================================
// UPDATE MEMBER
// ============================================
export const updateMemberAndSubscription = async (
  memberId: string,
  updates: any
) => {
  const { error: memberError } = await supabase
    .from(MEMBERS_TABLE)
    .update({
      name: updates.name,
      phone: updates.phone,
      gender: updates.gender,
      age: updates.age,
    })
    .eq("id", memberId);

  if (memberError) throw memberError;

  if (updates.planType) {
    const { data: activePaid } = await supabase
      .from(PAID_TABLE)
      .select("id, start_date")
      .eq("member_id", memberId)
      .maybeSingle();

    if (activePaid) {
      const newExpiry = calculateExpiry(activePaid.start_date, updates.planType);
      await supabase
        .from(PAID_TABLE)
        .update({ plan_type: updates.planType, expiry_date: newExpiry })
        .eq("id", activePaid.id);
    } else {
      const { data: activeExpired } = await supabase
        .from(EXPIRED_TABLE)
        .select("id, start_date")
        .eq("member_id", memberId)
        .maybeSingle();

      if (activeExpired) {
        const newExpiry = calculateExpiry(
          activeExpired.start_date,
          updates.planType
        );
        await supabase
          .from(EXPIRED_TABLE)
          .update({ plan_type: updates.planType, expiry_date: newExpiry })
          .eq("id", activeExpired.id);
      }
    }
  }
};

// ============================================
// RENEW
// ============================================
export const renewSubscription = async (expiredRecord: ExpiredRecord) => {
  const months = PLAN_DURATIONS[expiredRecord.plan_type];
  const { error } = await supabase.rpc("renew_member_subscription", {
    record_id: expiredRecord.id,
    months_to_add: months,
  });
  if (error) throw error;
};

// ============================================
// DELETE FUNCTIONS
// ============================================

/**
 * DELETE MEMBER: removes from the members table by ID.
 * Postgres ON DELETE CASCADE handles paid and expired records automatically.
 */
export const deleteMemberCompletely = async (memberId: string) => {
  if (!memberId) throw new Error("Member ID is required for deletion");
  
  console.log("Purging member from database:", memberId);

  // Attempt RPC first for atomicity
  const { error: rpcError } = await supabase.rpc("delete_member", {
    p_member_id: memberId,
  });

  if (rpcError) {
    console.warn("RPC delete_member failed or was missing, falling back to direct delete:", rpcError);

    // Fallback: Delete directly from members table. 
    // Foreign key constraints with ON DELETE CASCADE will handle the rest.
    const { error: deleteError } = await supabase
      .from(MEMBERS_TABLE)
      .delete()
      .eq("id", memberId);

    if (deleteError) {
      console.error("Direct member deletion failed:", deleteError);
      throw deleteError;
    }
  }

  console.log("Member and associated records deleted successfully.");
};

// DELETE PAID: removes subscription record from paid table
export const deleteFromPaid = async (memberId: string) => {
  const { error: rpcError } = await supabase.rpc("delete_paid", {
    p_member_id: memberId,
  });

  if (rpcError) {
    const { error: e1 } = await supabase.from(EXPIRED_TABLE).delete().eq("member_id", memberId);
    const { error: e2 } = await supabase.from(PAID_TABLE).delete().eq("member_id", memberId);
    if (e2) throw e2;
  }
};

// DELETE EXPIRED: removes history record from expired table
export const deleteFromExpired = async (memberId: string) => {
  const { error: rpcError } = await supabase.rpc("delete_expired", {
    p_member_id: memberId,
  });

  if (rpcError) {
    const { error: e1 } = await supabase.from(EXPIRED_TABLE).delete().eq("member_id", memberId);
    if (e1) throw e1;
  }
};
