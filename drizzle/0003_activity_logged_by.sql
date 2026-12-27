ALTER TABLE "ActivityLog" ADD COLUMN IF NOT EXISTS "loggedBy" text DEFAULT 'parent' NOT NULL;
