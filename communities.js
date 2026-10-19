import {supabase} from './supabase';

export async function canCreateCommunity() {
  const {data, error} = await supabase.rpc('can_create_community');
  return !error && data === true;
}
export async function createCommunity(name, description) {
  const {error} = await supabase.rpc('create_community', {p_name: name, p_desc: description || null});
  if (error) throw error;
}
export async function reviewCommunity(id, approve, reason) {
  const {error} = await supabase.rpc('review_community', {p_id: id, p_approve: approve, p_reason: reason || null});
  if (error) throw error;
}
export async function listApproved() {
  const {data, error} = await supabase.from('communities').select('id,name,description').eq('status', 'approved').order('created_at', {ascending: false});
  if (error) throw error;
  return data || [];
}
export async function listPending() {
  const {data, error} = await supabase.from('communities').select('id,name,description').eq('status', 'pending').order('created_at', {ascending: true});
  if (error) throw error;
  return data || [];
}
export async function myCommunities() {
  const {data, error} = await supabase.from('community_members').select('role, communities(id,name,description,status)');
  if (error) throw error;
  return (data || []).filter(r => r.communities).map(r => ({...r.communities, role: r.role}));
}
export async function joinCommunity(id) {
  const {error} = await supabase.rpc('join_community', {p_id: id});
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
// منشورات المجتمع (groupId = null) أو منشورات مجموعة
export async function listPosts(communityId, groupId) {
  let q = supabase.from('posts').select('id,body,author_id,created_at,group_id').eq('community_id', communityId);
  q = groupId ? q.eq('group_id', groupId) : q.is('group_id', null);
  const {data, error} = await q.order('created_at', {ascending: false}).limit(100);
  if (error) throw error;
  return data || [];
}
export async function createPost(communityId, groupId, body) {
  const {data: {user}} = await supabase.auth.getUser();
  const {error} = await supabase.from('posts').insert({community_id: communityId, group_id: groupId || null, author_id: user.id, body});
  if (error) throw error;
}
export async function deletePost(id) {
  const {error} = await supabase.from('posts').delete().eq('id', id);
  if (error) throw error;
}
export async function reportPost(postId, reason) {
  const {data: {user}} = await supabase.auth.getUser();
  const {error} = await supabase.from('reports').insert({post_id: postId, reporter_id: user.id, reason: reason || null});
  if (error) throw error;
}

// البلاغات المفتوحة (للمدير العام)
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
