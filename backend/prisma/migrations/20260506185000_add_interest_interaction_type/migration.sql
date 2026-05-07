-- Add explicit INTEREST interaction so notifications can be limited to interest only.
ALTER TYPE "InteractionType" ADD VALUE IF NOT EXISTS 'INTEREST';
