import api from './api';

export async function getChatConversations() {
  const res = await api.get('/chat/conversations');
  return res.data;
}

export async function getChatMessages(conversationId) {
  const res = await api.get(`/chat/conversations/${conversationId}/messages`);
  return res.data;
}

export async function ensureConversationForProfile(profileId) {
  const res = await api.get(`/chat/profiles/${profileId}/conversation`);
  return res.data;
}

export async function markConversationRead(conversationId) {
  const res = await api.patch(`/chat/conversations/${conversationId}/read`);
  return res.data;
}

export async function sendChatMessage({ toProfileId, content, files = [] }) {
  const form = new FormData();
  form.append('toProfileId', toProfileId);
  if (content) {
    form.append('content', content);
  }
  files.forEach((file) => form.append('files', file));

  const res = await api.post('/chat/messages', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

export async function flagChatMessage(messageId, reason) {
  const res = await api.post(`/chat/messages/${messageId}/flag`, { reason });
  return res.data;
}
