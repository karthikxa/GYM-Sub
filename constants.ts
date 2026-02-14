
import { PlanType, Gender, Member } from './types';

export const PLAN_DURATIONS: Record<PlanType, number> = {
  [PlanType.MONTHLY]: 1,
  [PlanType.SIX_MONTHS]: 6,
  [PlanType.YEARLY]: 12,
};

export const STORAGE_KEY = 'gym_members_data';

export const DEFAULT_MEMBERS: Member[] = [];
