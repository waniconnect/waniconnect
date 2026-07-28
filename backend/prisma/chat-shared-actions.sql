ALTER TABLE "chat_messages"
ADD COLUMN IF NOT EXISTS "replyToMessageId" TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chat_messages_reply_to_message_id_fkey'
  ) THEN
    ALTER TABLE "chat_messages"
    ADD CONSTRAINT "chat_messages_reply_to_message_id_fkey"
    FOREIGN KEY ("replyToMessageId") REFERENCES "chat_messages"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "chat_messages_reply_to_message_id_idx"
ON "chat_messages"("replyToMessageId");

CREATE TABLE IF NOT EXISTS "chat_message_reactions" (
  "id" TEXT PRIMARY KEY,
  "messageId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "reactionKey" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "chat_message_reactions_message_id_fkey"
    FOREIGN KEY ("messageId") REFERENCES "chat_messages"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "chat_message_reactions_user_id_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "chat_message_reactions_message_id_user_id_key"
ON "chat_message_reactions"("messageId", "userId");

CREATE INDEX IF NOT EXISTS "chat_message_reactions_user_id_created_at_idx"
ON "chat_message_reactions"("userId", "createdAt");

CREATE TABLE IF NOT EXISTS "chat_message_user_states" (
  "id" TEXT PRIMARY KEY,
  "messageId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "deletedForMeAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "chat_message_user_states_message_id_fkey"
    FOREIGN KEY ("messageId") REFERENCES "chat_messages"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "chat_message_user_states_user_id_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "chat_message_user_states_message_id_user_id_key"
ON "chat_message_user_states"("messageId", "userId");

CREATE INDEX IF NOT EXISTS "chat_message_user_states_user_id_deleted_for_me_at_idx"
ON "chat_message_user_states"("userId", "deletedForMeAt");
