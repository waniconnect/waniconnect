import api from './api';

export async function getChatConversations() {
  const res = await api.get('/chat/conversations');
  return res.data;
}

export async function getChatIdentityAccess() {
  const res = await api.get('/chat/identity-access');
  return res.data;
}

export async function getChatMessages(conversationId, { before, limit } = {}) {
  const params = {};
  if (before) params.before = before;
  if (limit) params.limit = limit;
  const res = await api.get(`/chat/conversations/${conversationId}/messages`, {
    params: Object.keys(params).length ? params : undefined,
  });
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

export async function pinChatConversation(conversationId, pinned = true) {
  const res = await api.patch(`/chat/conversations/${conversationId}/pin`, { pinned });
  return res.data;
}

export async function muteChatConversation(conversationId, muted = true, mutedUntil = null) {
  const res = await api.patch(`/chat/conversations/${conversationId}/mute`, {
    muted,
    mutedUntil,
  });
  return res.data;
}

export async function hideChatConversation(conversationId, hidden = true) {
  const res = await api.patch(`/chat/conversations/${conversationId}/hide`, { hidden });
  return res.data;
}

/** Delete chat for the current user (messages stay for the other person). */
export async function deleteChatConversation(conversationId) {
  const res = await api.patch(`/chat/conversations/${conversationId}/delete`);
  return res.data;
}

export async function sendChatMessage({ toProfileId, content, files = [], replyToMessageId }) {
  const form = new FormData();
  form.append('toProfileId', toProfileId);
  if (content) {
    form.append('content', content);
  }
  if (replyToMessageId) {
    form.append('replyToMessageId', replyToMessageId);
  }
  files.forEach((file) => form.append('files', file));

  const res = await api.post('/chat/messages', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

/** Pre-mutual: one text message (max 300 chars) that also sends INTEREST. */
export async function sendFirstMessageWithInterest({ toProfileId, content }) {
  const res = await api.post('/chat/messages/first', {
    toProfileId,
    content,
  });
  return res.data;
}

export async function flagChatMessage(messageId, reason) {
  const res = await api.post(`/chat/messages/${messageId}/flag`, { reason });
  return res.data;
}

export async function toggleChatMessageReaction(messageId, reactionKey) {
  const res = await api.post(`/chat/messages/${messageId}/reaction`, { reactionKey });
  return res.data;
}

export async function deleteChatMessageForMe(messageId) {
  const res = await api.patch(`/chat/messages/${messageId}/delete-for-me`);
  return res.data;
}

export async function deleteChatMessageForEveryone(messageId) {
  const res = await api.patch(`/chat/messages/${messageId}/delete-for-everyone`);
  return res.data;
}

/** Authenticated download — Bearer token is required (plain <a href> cannot send it). */
export async function openChatAttachment(attachment) {
  const res = await api.get(`/chat/attachments/${attachment.id}/file`, {
    responseType: 'blob',
  });
  const blob = res.data;
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = attachment.fileName || 'attachment';
  link.rel = 'noreferrer';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 30_000);
}
