import * as FileSystem from 'expo-file-system/legacy';
import {supabase} from './supabase';

async function uid() {
  const {data: {session}} = await supabase.auth.getSession(); const user = session && session.user;
  return user?.id || null;
}
export async function canCreateCommunity() {
  const {data, error} = await supabase.rpc('can_create_community');
  return !error && data === true;
}
export async function createCommunity(name, description, visibility) {
  const {error} = await supabase.rpc('create_community', {p_name: name, p_desc: description || null, p_vis: visibility || 'public'});
  if (error) throw error;
}
export async function updateCommunity(id, name, description, visibility) {
  const {error} = await supabase.rpc('update_community', {p_id: id, p_name: name, p_desc: description || null, p_vis: visibility});
  if (error) throw error;
}
export async function deleteCommunity(id) {
  const {error} = await supabase.rpc('delete_community', {p_id: id});
  if (error) throw error;
}
export async function reviewCommunity(id, approve, reason) {
  const {error} = await supabase.rpc('review_community', {p_id: id, p_approve: approve, p_reason: reason || null});
  if (error) throw error;
}
export async function listApproved() {
  const {data, error} = await supabase.from('communities').select('id,name,description,visibility,avatar_url')
    .eq('status', 'approved').eq('visibility', 'public').order('created_at', {ascending: false});
  if (error) throw error;
  return data || [];
}
export async function searchCommunities(q) {
  const {data, error} = await supabase.from('communities').select('id,name,description,visibility,avatar_url')
    .eq('status', 'approved').eq('visibility', 'public').ilike('name', '%' + q + '%').limit(30);
  if (error) throw error;
  return data || [];
}
export async function listPending() {
  const {data, error} = await supabase.from('communities').select('id,name,description').eq('status', 'pending').order('created_at', {ascending: true});
  if (error) throw error;
  return data || [];
}
export async function myCommunities() {
  const u = await uid();
  if (!u) return [];
  const {data, error} = await supabase.from('community_members').select('role, communities(id,name,description,visibility,status,avatar_url)').eq('user_id', u);
  if (error) throw error;
  return (data || []).filter(r => r.communities).map(r => ({...r.communities, role: r.role}));
}
export async function requestJoin(id) {
  const {data, error} = await supabase.rpc('request_join', {p_id: id});
  if (error) throw error;
  return data;
}
export async function myJoinStatus(communityId) {
  const u = await uid();
  if (!u) return null;
  const {data} = await supabase.from('community_join_requests').select('status').eq('community_id', communityId).eq('user_id', u).maybeSingle();
  return data?.status || null;
}
export async function listRequests(communityId) {
  const {data, error} = await supabase.from('community_join_requests').select('user_id,status,created_at,display_name')
    .eq('community_id', communityId).eq('status', 'pending').order('created_at', {ascending: true});
  if (error) throw error;
  return data || [];
}
export async function reviewJoin(communityId, userId, approve) {
  const {error} = await supabase.rpc('review_join', {p_community: communityId, p_user: userId, p_approve: approve});
  if (error) throw error;
}
export async function leaveCommunity(id) {
  const {error} = await supabase.rpc('leave_community', {p_id: id});
  if (error) throw error;
}
export async function myRole(communityId) {
  const {data} = await supabase.rpc('my_community_role', {c: communityId});
  return data || null;
}
export async function listGroups(communityId) {
  const {data, error} = await supabase.from('groups').select('id,name,description').eq('community_id', communityId).order('created_at', {ascending: true});
  if (error) throw error;
  return data || [];
}
export async function createGroup(communityId, name, description) {
  const {error} = await supabase.rpc('create_group', {p_community: communityId, p_name: name, p_desc: description || null});
  if (error) throw error;
}
export async function joinGroup(id) {
  const {error} = await supabase.rpc('join_group', {p_group: id});
  if (error) throw error;
}
export async function isGroupMember(groupId) {
  const {data} = await supabase.rpc('is_group_member', {g: groupId});
  return data === true;
}
export async function listPosts(communityId, groupId) {
  let q = supabase.from('posts').select('id,body,author_id,author_name,created_at,group_id').eq('community_id', communityId);
  q = groupId ? q.eq('group_id', groupId) : q.is('group_id', null);
  const {data, error} = await q.order('created_at', {ascending: false}).limit(100);
  if (error) throw error;
  return data || [];
}
export async function createPost(communityId, groupId, body, authorName) {
  const u = await uid();
  const {error} = await supabase.from('posts').insert({community_id: communityId, group_id: groupId || null, author_id: u, body, author_name: authorName || null});
  if (error) throw error;
}
export async function listComments(postId) {
  const {data, error} = await supabase.from('comments').select('id,body,author_name,created_at').eq('post_id', postId).order('created_at', {ascending: true});
  if (error) throw error;
  return data || [];
}
export async function addComment(postId, body, authorName) {
  const u = await uid();
  const {error} = await supabase.from('comments').insert({post_id: postId, author_id: u, body, author_name: authorName || null});
  if (error) throw error;
}
export async function deletePost(id) {
  const {error} = await supabase.from('posts').delete().eq('id', id);
  if (error) throw error;
}
export async function reportPost(postId, reason) {
  const u = await uid();
  const {error} = await supabase.from('reports').insert({post_id: postId, reporter_id: u, reason: reason || null});
  if (error) throw error;
}
export async function listOpenReports() {
  const {data, error} = await supabase.from('reports')
    .select('id,reason,created_at,post_id,posts(id,body,community_id,author_id)')
    .eq('status', 'open').order('created_at', {ascending: false});
  if (error) throw error;
  return data || [];
}
export async function closeReport(id) {
  const {error} = await supabase.from('reports').update({status: 'closed'}).eq('id', id);
  if (error) throw error;
}

export async function listNotifications() {
  const {data, error} = await supabase.from('notifications').select('id,kind,title,body,read,created_at')
    .order('created_at', {ascending: false}).limit(50);
  if (error) throw error;
  return data || [];
}
export async function markNotificationRead(id) {
  const {error} = await supabase.from('notifications').update({read: true}).eq('id', id);
  if (error) throw error;
}

// ---- الدعوات والأعضاء (batch v1) ----
export async function createInvite(communityId, email, maxUses) {
  const {data, error} = await supabase.rpc('create_invite', {p_community: communityId, p_email: email || null, p_max: maxUses || 1});
  if (error) throw error;
  return data;
}
export async function redeemInvite(codeOrId) {
  const {data, error} = await supabase.rpc('redeem_invite', {p_code: codeOrId});
  if (error) throw error;
  return data;
}
export async function revokeInvite(id) {
  const {error} = await supabase.rpc('revoke_invite', {p_id: id});
  if (error) throw error;
}
export async function listInvites(communityId) {
  const {data, error} = await supabase.from('community_invites').select('id,code,email,uses,max_uses,status,expires_at')
    .eq('community_id', communityId).eq('status', 'active').order('created_at', {ascending: false});
  if (error) throw error;
  return data || [];
}
export async function listMyInvites() {
  const {data, error} = await supabase.from('community_invites').select('id,email,community_id,status,communities(name)')
    .eq('status', 'active').gt('expires_at', new Date().toISOString());
  if (error) throw error;
  const {data: {session}} = await supabase.auth.getSession(); const user = session && session.user;
  return (data || []).filter(x => x.email && user && x.email.toLowerCase() === (user.email || '').toLowerCase());
}
export async function listMembers(communityId) {
  const {data, error} = await supabase.from('community_members').select('user_id,role,display_name')
    .eq('community_id', communityId).order('joined_at', {ascending: true});
  if (error) throw error;
  return data || [];
}
export async function manageMember(communityId, userId, action) {
  const {error} = await supabase.rpc('manage_member', {p_community: communityId, p_user: userId, p_action: action});
  if (error) throw error;
}

// رمز الدعوة: المدة بالأيام، وعدد من يستخدمه
export async function createInviteCode(communityId, days, maxUses) {
  const {data, error} = await supabase.rpc('create_invite2', {p_community: communityId, p_days: days, p_max: maxUses});
  if (error) throw error;
  return data;
}

// ---- المجموعات (groups v1) ----
export async function requestGroupJoin(groupId) {
  const {data, error} = await supabase.rpc('request_group_join', {p_group: groupId});
  if (error) throw error;
  return data;
}
export async function myGroupStatus(groupId) {
  const u = await uid();
  if (!u) return null;
  const {data} = await supabase.from('group_join_requests').select('status').eq('group_id', groupId).eq('user_id', u).maybeSingle();
  return data?.status || null;
}
export async function listGroupRequests(groupId) {
  const {data, error} = await supabase.from('group_join_requests').select('user_id,display_name,status,created_at')
    .eq('group_id', groupId).eq('status', 'pending').order('created_at', {ascending: true});
  if (error) throw error;
  return data || [];
}
export async function reviewGroupJoin(groupId, userId, approve) {
  const {error} = await supabase.rpc('review_group_join', {p_group: groupId, p_user: userId, p_approve: approve});
  if (error) throw error;
}
export async function listGroupMessages(groupId) {
  const {data, error} = await supabase.from('group_messages').select('id,body,author_id,author_name,created_at')
    .eq('group_id', groupId).order('created_at', {ascending: true}).limit(200);
  if (error) throw error;
  return data || [];
}
export async function sendGroupMessage(groupId, body, authorName) {
  const u = await uid();
  const {error} = await supabase.from('group_messages').insert({group_id: groupId, author_id: u, body, author_name: authorName || null});
  if (error) throw error;
}
export async function deleteGroupMessage(id) {
  const {error} = await supabase.from('group_messages').delete().eq('id', id);
  if (error) throw error;
}

// ---- صورة المجتمع ----
function base64ToBytes(b64) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const lookup = {};
  for (let i = 0; i < chars.length; i++) lookup[chars[i]] = i;
  const clean = b64.replace(/[^A-Za-z0-9+/]/g, '');
  const out = new Uint8Array(Math.floor(clean.length * 3 / 4));
  let p = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const e1 = lookup[clean[i]], e2 = lookup[clean[i + 1]], e3 = lookup[clean[i + 2]], e4 = lookup[clean[i + 3]];
    out[p++] = (e1 << 2) | (e2 >> 4);
    if (i + 2 < clean.length) out[p++] = ((e2 & 15) << 4) | (e3 >> 2);
    if (i + 3 < clean.length) out[p++] = ((e3 & 3) << 6) | e4;
  }
  return out.subarray(0, p);
}
export async function uploadCommunityAvatar(communityId, uri) {
  const b64 = await FileSystem.readAsStringAsync(uri, {encoding: 'base64'});
  const bytes = base64ToBytes(b64);
  const path = communityId + '/avatar.jpg';
  const {error: upErr} = await supabase.storage.from('community-avatars').upload(path, bytes, {contentType: 'image/jpeg', upsert: true});
  if (upErr) throw upErr;
  const {data} = supabase.storage.from('community-avatars').getPublicUrl(path);
  const url = data.publicUrl + '?v=' + Date.now();
  const {error} = await supabase.rpc('set_community_avatar', {p_community: communityId, p_url: url});
  if (error) throw error;
  return url;
}
