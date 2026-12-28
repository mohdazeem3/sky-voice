export const PROFILE_OPTIONS = [
  'Student',
  'Working Professional',
  'Teacher / Educator',
  'Freelancer',
  'Entrepreneur / Business Owner',
  'Job Seeker',
  'Other',
] as const;

export const CHALLENGE_OPTIONS = [
  'I know what I want to say, but struggle to put my thoughts into words.',
  'I find it difficult to think directly in English.',
  'I struggle to find the right words while speaking.',
  'I know English, but cannot express my ideas clearly and spontaneously.',
  'I find it difficult to maintain a natural flow during conversations.',
  'I struggle to explain my opinions, ideas and complex thoughts.',
  'I want to improve my pronunciation, pace and speech clarity.',
  'I can communicate, but want to become a more effective and confident speaker.',
] as const;

export type CustomerLead = {
  id: string;
  name: string;
  mobile: string;
  city: string;
  profile: string;
  challenge: string;
  mother_tongue: string | null;
  age_group: string | null;
  investment_readiness: string | null;
  created_at: string;
};

export type AdminUser = {
  user_id: string;
  email: string;
  full_name: string | null;
  created_at: string;
};

export type SortOrder = 'newest' | 'oldest';

export interface LeadsQueryParams {
  search: string;
  city: string;
  profile: string;
  sortOrder: SortOrder;
  page: number;
  pageSize: number;
}
