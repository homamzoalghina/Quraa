import {supabase} from './supabase';

// يجيب كل بيانات المستخدم من السحابة
export async function pullAll() {
  const {data: {session}} = await supabase.auth.getSession(); const user = session && session.user;
  if (!user) return null;
  const [d, rl, bk, st, kh] = await Promise.all([
    supabase.from('reading_days').select('day'),
    supabase.from('read_log').select('day,from_page,to_page,t'),
    supabase.from('bookmarks').select('page,surah,ayah,label,created_at'),
    supabase.from('user_state').select('last_page,settings').maybeSingle(),
    supabase.from('khatmas').select('id,name,created_ms,start_day,duration,prayers,schedule,status,end_day'),
  ]);
  const err = d.error || rl.error || bk.error || st.error || kh.error;
  if (err) throw err;

  const readLog = {};
  (rl.data || []).forEach(x => {
    (readLog[x.day] = readLog[x.day] || []).push({from: x.from_page, to: x.to_page, t: x.t || undefined});
  });

  return {
    days: (d.data || []).map(x => x.day),
    readLog,
    marks: (bk.data || []).map(x => ({
      page: x.page, s: x.surah, a: x.ayah, t: x.label || '',
      time: Date.parse(x.created_at) || Date.now(),
    })),
    last: st.data?.last_page ?? null,
    settings: st.data?.settings || {},
    khatmas: (kh.data || []).map(x => ({
      id: x.id, name: x.name || undefined, createdAt: x.created_ms ? Number(x.created_ms) : undefined, start: x.start_day, days: x.duration, prayers: x.prayers || {}, schedule: x.schedule || {},
      status: x.status, endDay: x.end_day || undefined,
    })),
  };
}

// يرفع كل بيانات الجهاز للسحابة (بعد ما تكون مدموجة مع السحابة)
export async function pushAll(snap) {
  const {data: {session}} = await supabase.auth.getSession(); const user = session && session.user;
  if (!user) return;
  const uid = user.id;

  const rlRows = [];
  Object.entries(snap.readLog || {}).forEach(([day, arr]) =>
    arr.forEach(r => rlRows.push({user_id: uid, day, from_page: r.from, to_page: r.to, t: r.t || null})));

  const khRows = (snap.khatmas || []).map(k => ({
    user_id: uid, id: String(k.id), name: k.name || null, created_ms: k.createdAt || null, start_day: k.start, duration: k.days,
    prayers: k.prayers || {}, schedule: k.schedule || {}, status: k.status, end_day: k.endDay || null,
  }));

  const jobs = [];
  if (snap.days?.length) jobs.push(
    supabase.from('reading_days').upsert(
      snap.days.map(day => ({user_id: uid, day})),
      {onConflict: 'user_id,day', ignoreDuplicates: true}));
  if (rlRows.length) jobs.push(
    supabase.from('read_log').upsert(rlRows,
      {onConflict: 'user_id,day,from_page,to_page', ignoreDuplicates: true}));
  if (khRows.length) jobs.push(
    supabase.from('khatmas').upsert(khRows, {onConflict: 'user_id,id'}));

  // العلامات: نحذف القديمة ونرفع الحالية (الجهاز هو المرجع بعد الدمج)
  jobs.push(supabase.from('bookmarks').delete().eq('user_id', uid));
  if (snap.marks?.length) jobs.push(
    supabase.from('bookmarks').insert(snap.marks.map(m => ({
      user_id: uid, page: m.page, surah: m.s ?? null, ayah: m.a ?? null, label: m.t || null,
    }))));

  jobs.push(supabase.from('user_state').upsert({
    user_id: uid, last_page: snap.last ?? null, settings: snap.settings || {},
    updated_at: new Date().toISOString(),
  }));

  const res = await Promise.all(jobs);
  const bad = res.find(r => r.error);
  if (bad) throw bad.error;
}

// ---- خطة الحفظ والمراجعة ----
export async function pullMemo() {
  const {data: {session}} = await supabase.auth.getSession(); const user = session && session.user;
  if (!user) return null;
  const {data, error} = await supabase.from('memo_state').select('data').maybeSingle();
  if (error) throw error;
  return data?.data || null;
}
export async function pushMemo(memo) {
  const {data: {session}} = await supabase.auth.getSession(); const user = session && session.user;
  if (!user) return;
  const {error} = await supabase.from('memo_state').upsert({user_id: user.id, data: memo, updated_at: new Date().toISOString()});
  if (error) throw error;
}

// ---- الاسم وتاريخ الميلاد (الاسم فريد لكل حساب) ----
export async function getProfile() {
  const {data: {session}} = await supabase.auth.getSession(); const user = session && session.user;
  if (!user) return {username: null, birth: null};
  const {data} = await supabase.from('profiles').select('username,birth_date').eq('id', user.id).maybeSingle();
  return {username: data?.username || null, birth: data?.birth_date || null};
}
export async function setUsername(name, birth) {
  const {error} = await supabase.rpc('set_username', {p_name: name, p_birth: birth});
  if (error) throw error;
}

// ---- نسبة القرآن المسجّلة صوتياً (من السيرفر) ----
export async function getRecordingRatio() {
  const {data, error} = await supabase.rpc('my_recording_ratio');
  if (error) return 0;
  return Number(data) || 0;
}

// ---- نشر تسجيل (بيانات فقط بدون الملف) ----
export async function publishRecording(rec) {
  // getSession يقرأ الجلسة المحفوظة على الجهاز (أسرع من getUser اللي يكلّم السيرفر)
  const {data: {session}} = await supabase.auth.getSession();
  const user = session && session.user;
  if (!user) throw new Error('سجّل دخول أولاً');
  const same = await supabase.from('recordings').select('id').eq('owner_id', user.id).eq('surah', rec.surah)
    .eq('from_ayah', rec.fromAyah).eq('to_ayah', rec.toAyah).eq('reader_name', rec.reader || 'أنا').eq('published', true).limit(1);
  if (!same.error && same.data && same.data.length) return same.data[0].id;
  const {data, error} = await supabase.from('recordings').insert({
    owner_id: user.id,
    surah: rec.surah,
    from_ayah: rec.fromAyah,
    to_ayah: rec.toAyah,
    reader_name: rec.reader || 'أنا',
    name: rec.name || '',
    duration_ms: Math.round(rec.durationMs || rec.duration || 0),
    storage_path: '',
    is_main: false,
    published: true,
  }).select('id').single();
  if (error) throw error;
  return data.id;
}
export async function unpublishRecording(remoteId, rec) {
  const {error} = await supabase.from('recordings').delete().eq('id', remoteId);
  if (error) throw error;
  if (rec) {
    const {data: {session}} = await supabase.auth.getSession();
    const me = session && session.user ? session.user.id : null;
    if (me) {
      await supabase.from('recordings').delete().eq('owner_id', me).eq('surah', rec.surah)
        .eq('from_ayah', rec.fromAyah).eq('to_ayah', rec.toAyah).eq('reader_name', rec.reader || 'أنا').eq('published', true);
    }
  }
}

// ---- الصفحة العامة للشخص: تسجيلاته المنشورة ----
export async function fetchPublicRecordings(ownerId) {
  const {data, error} = await supabase.from('recordings')
    .select('id,surah,from_ayah,to_ayah,reader_name,name,duration_ms,owner_id')
    .eq('owner_id', ownerId).eq('published', true).order('surah', {ascending: true}).order('from_ayah', {ascending: true});
  if (error) throw error;
  return data || [];
}
async function currentUserId() {
  const {data: {session}} = await supabase.auth.getSession();
  return session && session.user ? session.user.id : null;
}
export async function requestRecording(recordingId) {
  const me = await currentUserId();
  if (!me) throw new Error('سجّل دخول أولاً');
  const {error} = await supabase.from('recording_requests').insert({recording_id: recordingId, requester_id: me, status: 'pending'});
  if (error) throw error;
}

// ---- طلباتي: المرسلة والواردة ----
export async function fetchMyRequests() {
  const me = await currentUserId();
  if (!me) return {sent: [], received: []};
  const sel = 'id,status,created_at,requester_id,recording_id,recordings!inner(id,name,surah,from_ayah,to_ayah,reader_name,duration_ms,owner_id)';
  const {data: sent, error: e1} = await supabase.from('recording_requests').select(sel).eq('requester_id', me).order('created_at', {ascending: false});
  if (e1) throw e1;
  const {data: received, error: e2} = await supabase.from('recording_requests').select(sel).eq('recordings.owner_id', me).order('created_at', {ascending: false});
  if (e2) throw e2;
  return {sent: sent || [], received: received || []};
}
export async function decideRequest(requestId, decision) {
  const {error} = await supabase.rpc('decide_request', {p_request: requestId, p_decision: decision});
  if (error) throw error;
}

// ---- تسجيلاتي المنشورة (لصفحة الحساب) ----
export async function fetchMyPublished() {
  const me = await currentUserId();
  if (!me) return [];
  const {data, error} = await supabase.from('recordings')
    .select('id,surah,from_ayah,to_ayah,reader_name,name,duration_ms')
    .eq('owner_id', me).eq('published', true).order('surah', {ascending: true}).order('from_ayah', {ascending: true});
  if (error) throw error;
  return data || [];
}
