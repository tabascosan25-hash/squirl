import { DEMO } from '../config';
import { createDemoApi } from './demo';
import { createSupabaseApi } from './supabase';
import type { Api } from './types';

export const api: Api = DEMO ? createDemoApi() : createSupabaseApi();
export * from './types';
