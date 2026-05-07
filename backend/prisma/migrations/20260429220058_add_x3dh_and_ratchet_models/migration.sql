-- AlterTable
ALTER TABLE "chat_conversations" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- CreateTable
CREATE TABLE "user_identity_keys" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "publicKeyDH" TEXT NOT NULL,
    "privateKeyDH" TEXT NOT NULL,
    "publicKeySig" TEXT NOT NULL,
    "privateKeySig" TEXT NOT NULL,
    "fingerprint" TEXT NOT NULL,
    "keyVersion" INTEGER NOT NULL DEFAULT 1,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_identity_keys_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_signed_prekeys" (
    "id" TEXT NOT NULL,
    "identityKeyId" TEXT NOT NULL,
    "publicKey" TEXT NOT NULL,
    "privateKey" TEXT NOT NULL,
    "signature" TEXT NOT NULL,
    "signatureVersion" INTEGER NOT NULL DEFAULT 1,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_signed_prekeys_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_one_time_prekeys" (
    "id" TEXT NOT NULL,
    "identityKeyId" TEXT NOT NULL,
    "signedPrekeyId" TEXT NOT NULL,
    "publicKey" TEXT NOT NULL,
    "privateKey" TEXT NOT NULL,
    "sequenceNumber" INTEGER NOT NULL,
    "isConsumed" BOOLEAN NOT NULL DEFAULT false,
    "consumedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_one_time_prekeys_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chat_ratchet_states" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "rootKey" TEXT NOT NULL,
    "sendingChainKey" TEXT NOT NULL,
    "sendingMessageNum" INTEGER NOT NULL DEFAULT 0,
    "receivingChainKey" TEXT NOT NULL,
    "receivingMessageNum" INTEGER NOT NULL DEFAULT 0,
    "dhRatchetPublic" TEXT NOT NULL,
    "dhRatchetPrivate" TEXT NOT NULL,
    "dhRatchetRemote" TEXT,
    "skippedKeysJson" JSONB NOT NULL DEFAULT '{}',
    "ratchetStep" INTEGER NOT NULL DEFAULT 0,
    "phase" TEXT NOT NULL DEFAULT 'initialized',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "chat_ratchet_states_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_identity_keys_userId_key" ON "user_identity_keys"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "user_identity_keys_fingerprint_key" ON "user_identity_keys"("fingerprint");

-- CreateIndex
CREATE INDEX "user_signed_prekeys_identityKeyId_isActive_idx" ON "user_signed_prekeys"("identityKeyId", "isActive");

-- CreateIndex
CREATE INDEX "user_one_time_prekeys_identityKeyId_isConsumed_idx" ON "user_one_time_prekeys"("identityKeyId", "isConsumed");

-- CreateIndex
CREATE INDEX "user_one_time_prekeys_signedPrekeyId_isConsumed_idx" ON "user_one_time_prekeys"("signedPrekeyId", "isConsumed");

-- CreateIndex
CREATE UNIQUE INDEX "user_one_time_prekeys_signedPrekeyId_sequenceNumber_key" ON "user_one_time_prekeys"("signedPrekeyId", "sequenceNumber");

-- CreateIndex
CREATE UNIQUE INDEX "chat_ratchet_states_conversationId_key" ON "chat_ratchet_states"("conversationId");

-- CreateIndex
CREATE INDEX "chat_ratchet_states_conversationId_idx" ON "chat_ratchet_states"("conversationId");

-- AddForeignKey
ALTER TABLE "user_identity_keys" ADD CONSTRAINT "user_identity_keys_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_signed_prekeys" ADD CONSTRAINT "user_signed_prekeys_identityKeyId_fkey" FOREIGN KEY ("identityKeyId") REFERENCES "user_identity_keys"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_one_time_prekeys" ADD CONSTRAINT "user_one_time_prekeys_identityKeyId_fkey" FOREIGN KEY ("identityKeyId") REFERENCES "user_identity_keys"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_one_time_prekeys" ADD CONSTRAINT "user_one_time_prekeys_signedPrekeyId_fkey" FOREIGN KEY ("signedPrekeyId") REFERENCES "user_signed_prekeys"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_ratchet_states" ADD CONSTRAINT "chat_ratchet_states_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "chat_conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- RenameIndex
ALTER INDEX "kundali_matches_boyProfileId_girlProfileId_inputHash_ruleVersio" RENAME TO "kundali_matches_boyProfileId_girlProfileId_inputHash_ruleVe_key";
