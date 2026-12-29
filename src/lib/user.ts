import { SCHOOL_DOMAIN } from '../config';
import type { User } from '../api';

export const userName = (u: User) =>
  u.user_metadata?.full_name || u.user_metadata?.name || (u.email || '').split('@')[0] || 'DePauw student';

export const isSchool = (u: User) => (u.email || '').toLowerCase().endsWith('@' + SCHOOL_DOMAIN.toLowerCase());
