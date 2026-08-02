-- Scrub legacy plaintext chat previews left from before server-side preview hardening.
-- Safe type labels only; ciphertext is unchanged.
UPDATE "chat_messages"
SET "previewText" = CASE
  WHEN "deletedAt" IS NOT NULL THEN 'This message was deleted'
  WHEN "messageType" = 'IMAGE' THEN 'Photo'
  WHEN "messageType" = 'DOCUMENT' THEN 'Document'
  ELSE 'Message'
END;
