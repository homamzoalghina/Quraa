import * as WebBrowser from 'expo-web-browser';
import {supabase} from './supabase';

const REDIRECT = 'qurraa://auth-callback';

// يفتح صفحة Google داخل المتصفح، ويرجع للتطبيق بعد الموافقة
export async function signInWithGoogle() {
  const {data, error} = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {redirectTo: REDIRECT, skipBrowserRedirect: true},
  });
  if (error) throw error;

  const result = await WebBrowser.openAuthSessionAsync(data.url, REDIRECT);
  if (result.type !== 'success') return null; // المستخدم ألغى

  const returned = result.url || '';
  const query = returned.split('?')[1]?.split('#')[0] || '';
  const hash = returned.split('#')[1] || '';
  const params = new URLSearchParams(hash || query);

  const errMsg = params.get('error_description') || params.get('error');
  if (errMsg) throw new Error(errMsg);

  // PKCE (الافتراضي الحالي): يرجع code
  const code = params.get('code') || new URLSearchParams(query).get('code');
  if (code) {
    const {data: s, error: e1} = await supabase.auth.exchangeCodeForSession(code);
    if (e1) throw e1;
    return s.session;
  }

  // احتياط: يرجع access_token و refresh_token مباشرة
  const access_token = params.get('access_token');
  const refresh_token = params.get('refresh_token');
  if (!access_token || !refresh_token) throw new Error('لم يصل رمز الدخول من Google');
  const {data: s2, error: e2} = await supabase.auth.setSession({access_token, refresh_token});
  if (e2) throw e2;
  return s2.session;
}

export async function signOut() {
  const {error} = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getCurrentUser() {
  const {data} = await supabase.auth.getSession();
  return data.session?.user ?? null;
}

// يستدعي الدالة كل ما تتغير حالة تسجيل الدخول، ويرجّع دالة لإلغاء الاشتراك
export function onAuthChange(callback) {
  const {data} = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session?.user ?? null);
  });
  return () => data.subscription.unsubscribe();
}

// يرجّع بيانات العضوية: الدور، ونوع الاشتراك، وهل هو من أول عشرة أعضاء
export async function getMembership() {
  const {data, error} = await supabase.rpc('my_membership');
  if (error) return null;
  return data;
}
