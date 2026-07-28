DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'chat_messages' AND column_name = 'reply_to_message_id'
  ) AND NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'chat_messages' AND column_name = 'replyToMessageId'
  ) THEN
    ALTER TABLE "chat_messages" RENAME COLUMN "reply_to_message_id" TO "replyToMessageId";
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'chat_message_reactions' AND column_name = 'message_id'
  ) THEN
    ALTER TABLE "chat_message_reactions" RENAME COLUMN "message_id" TO "messageId";
  END IF;
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'chat_message_reactions' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE "chat_message_reactions" RENAME COLUMN "user_id" TO "userId";
  END IF;
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'chat_message_reactions' AND column_name = 'reaction_key'
  ) THEN
    ALTER TABLE "chat_message_reactions" RENAME COLUMN "reaction_key" TO "reactionKey";
  END IF;
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'chat_message_reactions' AND column_name = 'created_at'
  ) THEN
    ALTER TABLE "chat_message_reactions" RENAME COLUMN "created_at" TO "createdAt";
  END IF;
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'chat_message_reactions' AND column_name = 'updated_at'
  ) THEN
    ALTER TABLE "chat_message_reactions" RENAME COLUMN "updated_at" TO "updatedAt";
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'chat_message_user_states' AND column_name = 'message_id'
  ) THEN
    ALTER TABLE "chat_message_user_states" RENAME COLUMN "message_id" TO "messageId";
  END IF;
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'chat_message_user_states' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE "chat_message_user_states" RENAME COLUMN "user_id" TO "userId";
  END IF;
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'chat_message_user_states' AND column_name = 'deleted_for_me_at'
  ) THEN
    ALTER TABLE "chat_message_user_states" RENAME COLUMN "deleted_for_me_at" TO "deletedForMeAt";
  END IF;
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'chat_message_user_states' AND column_name = 'created_at'
  ) THEN
    ALTER TABLE "chat_message_user_states" RENAME COLUMN "created_at" TO "createdAt";
  END IF;
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'chat_message_user_states' AND column_name = 'updated_at'
  ) THEN
    ALTER TABLE "chat_message_user_states" RENAME COLUMN "updated_at" TO "updatedAt";
  END IF;
END $$;

ALTER TABLE "chat_messages"
ADD COLUMN IF NOT EXISTS "replyToMessageId" TEXT;
