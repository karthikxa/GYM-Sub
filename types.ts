
export enum PlanType {
  MONTHLY = 'Monthly',
  SIX_MONTHS = '6 Months',
  YEARLY = 'Yearly'
}

export enum Gender {
  MALE = 'Male',
  FEMALE = 'Female',
  OTHER = 'Other'
}

export enum SubscriptionStatus {
  ACTIVE = 'Active',
  EXPIRED = 'Expired'
}

export interface Member {
  id: string;
  name: string;
  phone: string;
  gender: Gender;
  age: number;
  joinDate: string;
}

export interface PaidRecord {
  id: string;
  member_id: string;
  plan_type: PlanType;
  start_date: string;
  expiry_date: string;
  // Joined member data
  member?: Member;
}

export interface ExpiredRecord {
  id: string;
  member_id: string;
  plan_type: PlanType;
  start_date: string;
  expiry_date: string;
  // Joined member data
  member?: Member;
}

export type SidebarTab = 'all' | 'paid' | 'unpaid';
