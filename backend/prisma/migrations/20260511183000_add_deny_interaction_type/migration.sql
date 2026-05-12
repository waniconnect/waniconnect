-- Add support for denying incoming interest requests without marking as not interested.
ALTER TYPE "InteractionType" ADD VALUE IF NOT EXISTS 'DENY';
