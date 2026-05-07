-- Add support for hidden profiles in interactions.
ALTER TYPE "InteractionType" ADD VALUE IF NOT EXISTS 'SKIP';
