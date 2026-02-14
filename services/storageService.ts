
import { Member } from '../types';
import { STORAGE_KEY, DEFAULT_MEMBERS } from '../constants';

export const storageService = {
  saveMembers: (members: Member[]) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(members));
  },
  
  getMembers: (): Member[] => {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return DEFAULT_MEMBERS;
    try {
      const parsed = JSON.parse(data);
      // If parsed is empty or not an array, return empty list
      return Array.isArray(parsed) ? parsed : DEFAULT_MEMBERS;
    } catch (e) {
      return DEFAULT_MEMBERS;
    }
  }
};
