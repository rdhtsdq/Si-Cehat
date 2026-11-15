CREATE TABLE "ActivityLog" (
	"id" text PRIMARY KEY NOT NULL,
	"childId" text NOT NULL,
	"date" timestamp NOT NULL,
	"title" text NOT NULL,
	"category" text DEFAULT 'Aktivitas Fisik' NOT NULL,
	"durationMinutes" integer DEFAULT 0 NOT NULL,
	"intensity" text DEFAULT 'Sedang',
	"notes" text,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "AssessmentAttempt" (
	"id" text PRIMARY KEY NOT NULL,
	"guardianId" text,
	"childId" text,
	"studyId" text DEFAULT 'si-cehat-playlab-eval-2026' NOT NULL,
	"participantCode" text,
	"assessmentType" text DEFAULT 'PRE_TEST' NOT NULL,
	"instrumentVersion" text DEFAULT '1.0.0' NOT NULL,
	"score" integer DEFAULT 0 NOT NULL,
	"maxScore" integer DEFAULT 100 NOT NULL,
	"answers" text DEFAULT '[]' NOT NULL,
	"completedAt" timestamp DEFAULT now() NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "BotConfig" (
	"id" text PRIMARY KEY DEFAULT 'default' NOT NULL,
	"provider" text DEFAULT 'openai' NOT NULL,
	"model" text DEFAULT 'gpt-4o-mini' NOT NULL,
	"baseUrl" text,
	"apiKey" text,
	"systemPrompt" text NOT NULL,
	"temperature" double precision DEFAULT 0.5 NOT NULL,
	"maxTokens" integer DEFAULT 300 NOT NULL,
	"updatedAt" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "Challenge" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"xp" integer DEFAULT 30 NOT NULL,
	"isActive" boolean DEFAULT true NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ChatMessage" (
	"id" text PRIMARY KEY NOT NULL,
	"sessionId" text NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ChatSession" (
	"id" text PRIMARY KEY NOT NULL,
	"childId" text NOT NULL,
	"startedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "Child" (
	"id" text PRIMARY KEY NOT NULL,
	"posyanduId" text,
	"guardianId" text NOT NULL,
	"name" text NOT NULL,
	"birthDate" timestamp,
	"gender" text,
	"healthHistory" text,
	"avatarPreference" text,
	"avatarUrl" text,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "Consultation" (
	"id" text PRIMARY KEY NOT NULL,
	"guardianId" text NOT NULL,
	"topic" text NOT NULL,
	"scheduledDate" text NOT NULL,
	"notes" text,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "DailyProgress" (
	"id" text PRIMARY KEY NOT NULL,
	"childId" text NOT NULL,
	"date" timestamp NOT NULL,
	"waterGlasses" integer DEFAULT 0 NOT NULL,
	"activityMinutes" integer DEFAULT 0 NOT NULL,
	"xpEarned" integer DEFAULT 0 NOT NULL,
	"streak" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "DetailedFoodLog" (
	"id" text PRIMARY KEY NOT NULL,
	"childId" text NOT NULL,
	"date" timestamp NOT NULL,
	"mealSlot" text NOT NULL,
	"foodName" text NOT NULL,
	"portion" text DEFAULT '1 porsi sedang' NOT NULL,
	"foodItemId" text,
	"caloriesKkal" integer,
	"carbsGram" double precision,
	"proteinGram" double precision,
	"fatGram" double precision,
	"sugarGram" double precision,
	"fiberGram" double precision,
	"imageUrl" text,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "DeviceToken" (
	"id" text PRIMARY KEY NOT NULL,
	"guardianId" text NOT NULL,
	"token" text NOT NULL,
	"platform" text DEFAULT 'android' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"lastSeenAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "DeviceToken_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "EducationArticle" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"category" text DEFAULT 'artikel' NOT NULL,
	"readTimeMinutes" integer DEFAULT 3 NOT NULL,
	"summary" text NOT NULL,
	"content" text NOT NULL,
	"mediaType" text DEFAULT 'none' NOT NULL,
	"videoUrl" text,
	"audioUrl" text,
	"speakerOrSource" text DEFAULT 'Kemenkes RI & IDAI',
	"imageUrl" text,
	"publishedAt" timestamp DEFAULT now() NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "EducationArticle_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "FoodItem" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"aliases" text,
	"category" text DEFAULT 'makanan_pokok' NOT NULL,
	"caloriesKkal" integer DEFAULT 0 NOT NULL,
	"carbsGram" double precision DEFAULT 0 NOT NULL,
	"proteinGram" double precision DEFAULT 0 NOT NULL,
	"fatGram" double precision DEFAULT 0 NOT NULL,
	"sugarGram" double precision DEFAULT 0 NOT NULL,
	"fiberGram" double precision DEFAULT 0 NOT NULL,
	"portionDescription" text DEFAULT '100 g' NOT NULL,
	"isActive" boolean DEFAULT true NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "FoodLog" (
	"id" text PRIMARY KEY NOT NULL,
	"childId" text NOT NULL,
	"date" timestamp NOT NULL,
	"name" text NOT NULL,
	"tone" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "GameDefinition" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"competency" text NOT NULL,
	"currentVersion" text DEFAULT '1.0.0' NOT NULL,
	"targetAgeRange" text DEFAULT '6-12' NOT NULL,
	"isPublished" boolean DEFAULT true NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp NOT NULL,
	CONSTRAINT "GameDefinition_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "GameEvent" (
	"id" text PRIMARY KEY NOT NULL,
	"sessionId" text NOT NULL,
	"eventType" text NOT NULL,
	"sequence" bigint DEFAULT 0 NOT NULL,
	"payload" text DEFAULT '{}' NOT NULL,
	"occurredAt" timestamp DEFAULT now() NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "GameResult" (
	"id" text PRIMARY KEY NOT NULL,
	"sessionId" text NOT NULL,
	"gameplayScore" integer DEFAULT 0 NOT NULL,
	"knowledgeScore" integer DEFAULT 0 NOT NULL,
	"totalScore" integer DEFAULT 0 NOT NULL,
	"starsEarned" integer DEFAULT 1 NOT NULL,
	"plateComposition" text DEFAULT '{}' NOT NULL,
	"feedbackSummary" text DEFAULT '' NOT NULL,
	"rulesVersion" text DEFAULT '1.0.0' NOT NULL,
	"xpAwarded" integer DEFAULT 50 NOT NULL,
	"finalizedAt" timestamp DEFAULT now() NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "GameResult_sessionId_unique" UNIQUE("sessionId")
);
--> statement-breakpoint
CREATE TABLE "GameSession" (
	"id" text PRIMARY KEY NOT NULL,
	"gameId" text,
	"gameSlug" text DEFAULT 'piring-sehat-nimbo' NOT NULL,
	"gameVersion" text DEFAULT '1.0.0' NOT NULL,
	"guardianId" text,
	"childId" text,
	"studyId" text DEFAULT 'si-cehat-playlab-eval-2026',
	"participantCode" text,
	"status" text DEFAULT 'IN_PROGRESS' NOT NULL,
	"startedAt" timestamp DEFAULT now() NOT NULL,
	"completedAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "GrowthMeasurement" (
	"id" text PRIMARY KEY NOT NULL,
	"childId" text NOT NULL,
	"date" timestamp NOT NULL,
	"weightKg" double precision NOT NULL,
	"heightCm" double precision NOT NULL,
	"bmi" double precision,
	"nutritionalStatus" text,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "Guardian" (
	"id" text PRIMARY KEY NOT NULL,
	"posyanduId" text,
	"email" text NOT NULL,
	"passwordHash" text NOT NULL,
	"name" text,
	"phone" text,
	"education" text,
	"occupation" text,
	"address" text,
	"role" text DEFAULT 'GUARDIAN' NOT NULL,
	"avatarUrl" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "Guardian_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "Notification" (
	"id" text PRIMARY KEY NOT NULL,
	"guardianId" text NOT NULL,
	"title" text NOT NULL,
	"message" text NOT NULL,
	"type" text DEFAULT 'SYSTEM' NOT NULL,
	"referenceId" text,
	"isRead" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "NutritionTarget" (
	"id" text PRIMARY KEY NOT NULL,
	"childId" text NOT NULL,
	"caloriesKkal" integer NOT NULL,
	"carbsGram" double precision NOT NULL,
	"proteinGram" double precision NOT NULL,
	"fatGram" double precision NOT NULL,
	"sugarGram" double precision NOT NULL,
	"fiberGram" double precision NOT NULL,
	"source" text DEFAULT 'AKG' NOT NULL,
	"updatedAt" timestamp NOT NULL,
	CONSTRAINT "NutritionTarget_childId_unique" UNIQUE("childId")
);
--> statement-breakpoint
CREATE TABLE "Posyandu" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"code" text NOT NULL,
	"rw" text,
	"rt" text,
	"kelurahan" text,
	"kecamatan" text,
	"city" text DEFAULT 'Jakarta Selatan',
	"address" text,
	"contactPhone" text,
	"leaderName" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp NOT NULL,
	CONSTRAINT "Posyandu_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "Quiz" (
	"id" text PRIMARY KEY NOT NULL,
	"question" text NOT NULL,
	"options" text NOT NULL,
	"answer" text NOT NULL,
	"xp" integer DEFAULT 20 NOT NULL,
	"isActive" boolean DEFAULT true NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "Recipe" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"category" text DEFAULT 'makanan' NOT NULL,
	"description" text NOT NULL,
	"caloriesKkal" integer DEFAULT 150 NOT NULL,
	"carbsGram" double precision DEFAULT 20 NOT NULL,
	"proteinGram" double precision DEFAULT 8 NOT NULL,
	"fatGram" double precision DEFAULT 4 NOT NULL,
	"fiberGram" double precision DEFAULT 4 NOT NULL,
	"sugarGram" double precision DEFAULT 2 NOT NULL,
	"ingredients" text NOT NULL,
	"instructions" text NOT NULL,
	"imageUrl" text,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "RecommendedMenu" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"note" text NOT NULL,
	"orderIndex" integer DEFAULT 0 NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "Reminder" (
	"id" text PRIMARY KEY NOT NULL,
	"guardianId" text NOT NULL,
	"childId" text,
	"title" text NOT NULL,
	"time" text NOT NULL,
	"category" text DEFAULT 'umum' NOT NULL,
	"isEnabled" boolean DEFAULT true NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ScreeningRecord" (
	"id" text PRIMARY KEY NOT NULL,
	"childId" text NOT NULL,
	"guardianId" text NOT NULL,
	"date" timestamp DEFAULT now() NOT NULL,
	"ageYears" integer NOT NULL,
	"weightKg" double precision NOT NULL,
	"heightCm" double precision NOT NULL,
	"familyHistory" boolean DEFAULT false NOT NULL,
	"sweetDrinkFrequency" text DEFAULT 'kadang' NOT NULL,
	"physicalActivityHours" double precision DEFAULT 1 NOT NULL,
	"riskScore" integer NOT NULL,
	"riskCategory" text NOT NULL,
	"recommendations" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ActivityLog" ADD CONSTRAINT "ActivityLog_childId_Child_id_fk" FOREIGN KEY ("childId") REFERENCES "public"."Child"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "AssessmentAttempt" ADD CONSTRAINT "AssessmentAttempt_guardianId_Guardian_id_fk" FOREIGN KEY ("guardianId") REFERENCES "public"."Guardian"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "AssessmentAttempt" ADD CONSTRAINT "AssessmentAttempt_childId_Child_id_fk" FOREIGN KEY ("childId") REFERENCES "public"."Child"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "ChatMessage" ADD CONSTRAINT "ChatMessage_sessionId_ChatSession_id_fk" FOREIGN KEY ("sessionId") REFERENCES "public"."ChatSession"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "ChatSession" ADD CONSTRAINT "ChatSession_childId_Child_id_fk" FOREIGN KEY ("childId") REFERENCES "public"."Child"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "Child" ADD CONSTRAINT "Child_posyanduId_Posyandu_id_fk" FOREIGN KEY ("posyanduId") REFERENCES "public"."Posyandu"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "Child" ADD CONSTRAINT "Child_guardianId_Guardian_id_fk" FOREIGN KEY ("guardianId") REFERENCES "public"."Guardian"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "Consultation" ADD CONSTRAINT "Consultation_guardianId_Guardian_id_fk" FOREIGN KEY ("guardianId") REFERENCES "public"."Guardian"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "DailyProgress" ADD CONSTRAINT "DailyProgress_childId_Child_id_fk" FOREIGN KEY ("childId") REFERENCES "public"."Child"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "DetailedFoodLog" ADD CONSTRAINT "DetailedFoodLog_childId_Child_id_fk" FOREIGN KEY ("childId") REFERENCES "public"."Child"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "DeviceToken" ADD CONSTRAINT "DeviceToken_guardianId_Guardian_id_fk" FOREIGN KEY ("guardianId") REFERENCES "public"."Guardian"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "FoodLog" ADD CONSTRAINT "FoodLog_childId_Child_id_fk" FOREIGN KEY ("childId") REFERENCES "public"."Child"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "GameEvent" ADD CONSTRAINT "GameEvent_sessionId_GameSession_id_fk" FOREIGN KEY ("sessionId") REFERENCES "public"."GameSession"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "GameResult" ADD CONSTRAINT "GameResult_sessionId_GameSession_id_fk" FOREIGN KEY ("sessionId") REFERENCES "public"."GameSession"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "GameSession" ADD CONSTRAINT "GameSession_gameId_GameDefinition_id_fk" FOREIGN KEY ("gameId") REFERENCES "public"."GameDefinition"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "GameSession" ADD CONSTRAINT "GameSession_guardianId_Guardian_id_fk" FOREIGN KEY ("guardianId") REFERENCES "public"."Guardian"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "GameSession" ADD CONSTRAINT "GameSession_childId_Child_id_fk" FOREIGN KEY ("childId") REFERENCES "public"."Child"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "GrowthMeasurement" ADD CONSTRAINT "GrowthMeasurement_childId_Child_id_fk" FOREIGN KEY ("childId") REFERENCES "public"."Child"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "Guardian" ADD CONSTRAINT "Guardian_posyanduId_Posyandu_id_fk" FOREIGN KEY ("posyanduId") REFERENCES "public"."Posyandu"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_guardianId_Guardian_id_fk" FOREIGN KEY ("guardianId") REFERENCES "public"."Guardian"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "NutritionTarget" ADD CONSTRAINT "NutritionTarget_childId_Child_id_fk" FOREIGN KEY ("childId") REFERENCES "public"."Child"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "Reminder" ADD CONSTRAINT "Reminder_guardianId_Guardian_id_fk" FOREIGN KEY ("guardianId") REFERENCES "public"."Guardian"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "Reminder" ADD CONSTRAINT "Reminder_childId_Child_id_fk" FOREIGN KEY ("childId") REFERENCES "public"."Child"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "ScreeningRecord" ADD CONSTRAINT "ScreeningRecord_childId_Child_id_fk" FOREIGN KEY ("childId") REFERENCES "public"."Child"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "ScreeningRecord" ADD CONSTRAINT "ScreeningRecord_guardianId_Guardian_id_fk" FOREIGN KEY ("guardianId") REFERENCES "public"."Guardian"("id") ON DELETE restrict ON UPDATE cascade;