import 'react-native-url-polyfill/auto';
import {createClient} from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

// مفتاح publishable عام وآمن للاستخدام داخل التطبيق
export const SUPABASE_URL = 'https://eeyimrwqgweydiwzujzu.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_6khD0USbqmhDA2A9EkKJ_g_5A3fTWBg';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
