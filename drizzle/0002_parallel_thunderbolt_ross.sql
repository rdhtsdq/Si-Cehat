CREATE TABLE "VisionConfig" (
	"id" text PRIMARY KEY DEFAULT 'default' NOT NULL,
	"provider" text DEFAULT 'openai' NOT NULL,
	"model" text DEFAULT 'gpt-4o-mini' NOT NULL,
	"baseUrl" text,
	"apiKey" text,
	"systemPrompt" text NOT NULL,
	"temperature" double precision DEFAULT 0.1 NOT NULL,
	"maxTokens" integer DEFAULT 400 NOT NULL,
	"updatedAt" timestamp NOT NULL
);
