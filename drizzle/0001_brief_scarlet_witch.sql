CREATE TABLE "CommunityComment" (
	"id" text PRIMARY KEY NOT NULL,
	"postId" text NOT NULL,
	"guardianId" text NOT NULL,
	"content" text NOT NULL,
	"status" text DEFAULT 'PUBLISHED' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "CommunityLike" (
	"postId" text NOT NULL,
	"guardianId" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "CommunityLike_postId_guardianId_pk" PRIMARY KEY("postId","guardianId")
);
--> statement-breakpoint
CREATE TABLE "CommunityPost" (
	"id" text PRIMARY KEY NOT NULL,
	"guardianId" text NOT NULL,
	"title" text NOT NULL,
	"content" text NOT NULL,
	"status" text DEFAULT 'PUBLISHED' NOT NULL,
	"likeCount" integer DEFAULT 0 NOT NULL,
	"commentCount" integer DEFAULT 0 NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp NOT NULL
);
--> statement-breakpoint
ALTER TABLE "CommunityComment" ADD CONSTRAINT "CommunityComment_postId_CommunityPost_id_fk" FOREIGN KEY ("postId") REFERENCES "public"."CommunityPost"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "CommunityComment" ADD CONSTRAINT "CommunityComment_guardianId_Guardian_id_fk" FOREIGN KEY ("guardianId") REFERENCES "public"."Guardian"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "CommunityLike" ADD CONSTRAINT "CommunityLike_postId_CommunityPost_id_fk" FOREIGN KEY ("postId") REFERENCES "public"."CommunityPost"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "CommunityLike" ADD CONSTRAINT "CommunityLike_guardianId_Guardian_id_fk" FOREIGN KEY ("guardianId") REFERENCES "public"."Guardian"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "CommunityPost" ADD CONSTRAINT "CommunityPost_guardianId_Guardian_id_fk" FOREIGN KEY ("guardianId") REFERENCES "public"."Guardian"("id") ON DELETE cascade ON UPDATE cascade;