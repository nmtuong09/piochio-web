CREATE TABLE "ai_requests" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"user_id" uuid,
	"idempotency_key" uuid NOT NULL,
	"tool_key" text NOT NULL,
	"uses_credit" boolean DEFAULT true NOT NULL,
	"video_job_id" uuid,
	"status" text NOT NULL,
	"week_start" date NOT NULL,
	"day" date NOT NULL,
	"reserved_vnd" integer NOT NULL,
	"actual_vnd" integer,
	"provider_model" text,
	"error_code" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"settled_at" timestamp with time zone,
	CONSTRAINT "ai_requests_user_id_idempotency_key_key" UNIQUE("user_id","idempotency_key"),
	CONSTRAINT "ai_requests_status_check" CHECK ("ai_requests"."status" in ('reserved', 'succeeded', 'failed', 'expired')),
	CONSTRAINT "ai_requests_reserved_vnd_check" CHECK ("ai_requests"."reserved_vnd" >= 0),
	CONSTRAINT "ai_requests_actual_vnd_check" CHECK ("ai_requests"."actual_vnd" >= 0),
	CONSTRAINT "ai_requests_settled" CHECK (("ai_requests"."status" = 'reserved') = ("ai_requests"."settled_at" is null)),
	CONSTRAINT "ai_requests_cost" CHECK ("ai_requests"."status" = 'reserved' or "ai_requests"."actual_vnd" is not null)
);
--> statement-breakpoint
CREATE TABLE "video_jobs" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"brief" text NOT NULL,
	"options" jsonb NOT NULL,
	"storyboard" jsonb,
	"skip_review" boolean DEFAULT false NOT NULL,
	"status" text DEFAULT 'storyboarding' NOT NULL,
	"week_start" date NOT NULL,
	"revision_note" text,
	"revision_count" smallint DEFAULT 0 NOT NULL,
	"output_file_id" uuid,
	"subtitle_file_id" uuid,
	"error_code" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"expires_at" timestamp with time zone,
	CONSTRAINT "video_jobs_title_check" CHECK (char_length("video_jobs"."title") between 1 and 100),
	CONSTRAINT "video_jobs_brief_check" CHECK (char_length("video_jobs"."brief") between 1 and 4000),
	CONSTRAINT "video_jobs_status_check" CHECK ("video_jobs"."status" in ('storyboarding', 'waiting_review', 'rendering', 'revising', 'done', 'failed', 'cancelled')),
	CONSTRAINT "video_jobs_revision_count_check" CHECK ("video_jobs"."revision_count" between 0 and 1),
	CONSTRAINT "video_jobs_done" CHECK ("video_jobs"."status" <> 'done' or ("video_jobs"."output_file_id" is not null and "video_jobs"."expires_at" is not null))
);
--> statement-breakpoint
CREATE TABLE "posts" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"slug" text NOT NULL,
	"title" text DEFAULT '' NOT NULL,
	"summary" text DEFAULT '' NOT NULL,
	"category" text,
	"cover_file_id" uuid,
	"body" jsonb DEFAULT '{"type":"doc","content":[]}' NOT NULL,
	"has_ai_content" boolean DEFAULT false NOT NULL,
	"author_name" text DEFAULT 'Nhóm Piochio' NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "posts_slug_key" UNIQUE("slug"),
	CONSTRAINT "posts_slug_check" CHECK ("posts"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
	CONSTRAINT "posts_title_check" CHECK (char_length("posts"."title") <= 100),
	CONSTRAINT "posts_summary_check" CHECK (char_length("posts"."summary") <= 160),
	CONSTRAINT "posts_category_check" CHECK ("posts"."category" in ('huong-dan', 'day-hoc-voi-ai', 'tin-piochio')),
	CONSTRAINT "posts_status_check" CHECK ("posts"."status" in ('draft', 'published', 'hidden')),
	CONSTRAINT "posts_published" CHECK ("posts"."status" <> 'published' or ("posts"."title" <> '' and "posts"."category" is not null and "posts"."published_at" is not null))
);
--> statement-breakpoint
CREATE TABLE "experiments" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"item_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"subject" text NOT NULL,
	"question" text NOT NULL,
	"adjustable" text NOT NULL,
	"image_file_id" uuid,
	"position" smallint NOT NULL,
	CONSTRAINT "experiments_item_id_slug_key" UNIQUE("item_id","slug"),
	CONSTRAINT "experiments_item_id_position_key" UNIQUE("item_id","position") DEFERRABLE INITIALLY DEFERRED
);
--> statement-breakpoint
CREATE TABLE "item_images" (
	"item_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	"file_id" uuid NOT NULL,
	"alt" text DEFAULT '' NOT NULL,
	CONSTRAINT "item_images_pkey" PRIMARY KEY("item_id","position"),
	CONSTRAINT "item_images_position_check" CHECK ("item_images"."position" between 1 and 5)
);
--> statement-breakpoint
CREATE TABLE "items" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"slug" text NOT NULL,
	"type" text NOT NULL,
	"app_group" text,
	"ai_tool_key" text,
	"title" text DEFAULT '' NOT NULL,
	"summary" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"grades" text[] DEFAULT '{}' NOT NULL,
	"subjects" text[] DEFAULT '{}' NOT NULL,
	"areas" text[] DEFAULT '{}' NOT NULL,
	"purposes" text[] DEFAULT '{}' NOT NULL,
	"launch_kind" text,
	"launch_url" text,
	"file_id" uuid,
	"guide_post_id" uuid,
	"guide_url" text,
	"has_ai_content" boolean DEFAULT false NOT NULL,
	"calls_ai" boolean DEFAULT false NOT NULL,
	"ai_gateway_confirmed" boolean DEFAULT false NOT NULL,
	"author_name" text DEFAULT 'Nhóm Piochio' NOT NULL,
	"source_license" text,
	"status" text DEFAULT 'draft' NOT NULL,
	"use_count" integer DEFAULT 0 NOT NULL,
	"search_text" text DEFAULT '' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"beta_subject" text,
	CONSTRAINT "items_slug_key" UNIQUE("slug"),
	CONSTRAINT "items_slug_check" CHECK ("items"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
	CONSTRAINT "items_type_check" CHECK ("items"."type" in ('app', 'material', 'livestream')),
	CONSTRAINT "items_app_group_check" CHECK ("items"."app_group" in ('game', 'lab', 'ai_tool')),
	CONSTRAINT "items_ai_tool_key_check" CHECK ("items"."ai_tool_key" in ('lesson', 'exam', 'game-workshop', 'video', 'demo')),
	CONSTRAINT "items_title_check" CHECK (char_length("items"."title") <= 80),
	CONSTRAINT "items_summary_check" CHECK (char_length("items"."summary") <= 160),
	CONSTRAINT "items_description_check" CHECK (char_length("items"."description") <= 2000),
	CONSTRAINT "items_grades_check" CHECK ("items"."grades" <@ array['mam-non','tieu-hoc','thcs','thpt']),
	CONSTRAINT "items_launch_kind_check" CHECK ("items"."launch_kind" in ('link', 'file', 'builtin')),
	CONSTRAINT "items_launch_url_check" CHECK ("items"."launch_url" ~ '^https://'),
	CONSTRAINT "items_guide_url_check" CHECK ("items"."guide_url" ~ '^https://'),
	CONSTRAINT "items_status_check" CHECK ("items"."status" in ('draft', 'published', 'hidden')),
	CONSTRAINT "items_use_count_check" CHECK ("items"."use_count" >= 0),
	CONSTRAINT "items_group_only_app" CHECK ("items"."app_group" is null or "items"."type" = 'app'),
	CONSTRAINT "items_ai_key" CHECK ("items"."ai_tool_key" is null or "items"."calls_ai"),
	CONSTRAINT "items_calls_ai" CHECK (case "items"."app_group" when 'ai_tool' then "items"."calls_ai" when 'lab' then not "items"."calls_ai" else true end),
	CONSTRAINT "items_material_no_ai_call" CHECK ("items"."type" <> 'material' or not "items"."calls_ai"),
	CONSTRAINT "items_published" CHECK ("items"."status" <> 'published' or (
        "items"."title" <> '' and "items"."summary" <> '' and "items"."published_at" is not null and "items"."launch_kind" is not null and
        ("items"."type" <> 'app' or "items"."app_group" is not null) and
        ("items"."launch_kind" <> 'link' or "items"."launch_url" is not null) and
        ("items"."launch_kind" <> 'file' or "items"."file_id" is not null) and
        (not "items"."calls_ai" or ("items"."ai_gateway_confirmed" and "items"."ai_tool_key" is not null))))
);
--> statement-breakpoint
CREATE TABLE "comments" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"post_id" uuid NOT NULL,
	"user_id" uuid,
	"content" text NOT NULL,
	"status" text DEFAULT 'visible' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "comments_content_check" CHECK (char_length("comments"."content") between 1 and 1000),
	CONSTRAINT "comments_status_check" CHECK ("comments"."status" in ('visible', 'hidden', 'deleted'))
);
--> statement-breakpoint
CREATE TABLE "ratings" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"item_id" uuid NOT NULL,
	"user_id" uuid,
	"stars" smallint NOT NULL,
	"content" text DEFAULT '' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ratings_item_id_user_id_key" UNIQUE("item_id","user_id"),
	CONSTRAINT "ratings_stars_check" CHECK ("ratings"."stars" between 1 and 5),
	CONSTRAINT "ratings_content_check" CHECK (char_length("ratings"."content") <= 500)
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"user_id" uuid,
	"item_id" uuid,
	"comment_id" uuid,
	"reason" text NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"decision" text,
	"decision_note" text,
	"decided_by_name" text,
	"decided_at" timestamp with time zone,
	"reminded_at" timestamp with time zone,
	CONSTRAINT "reports_user_id_item_id_key" UNIQUE("user_id","item_id"),
	CONSTRAINT "reports_user_id_comment_id_key" UNIQUE("user_id","comment_id"),
	CONSTRAINT "reports_reason_check" CHECK ("reports"."reason" in ('copyright', 'wrong_knowledge', 'not_for_children', 'broken')),
	CONSTRAINT "reports_note_check" CHECK (char_length("reports"."note") <= 1000),
	CONSTRAINT "reports_decision_check" CHECK ("reports"."decision" in ('hidden', 'kept')),
	CONSTRAINT "reports_one_target" CHECK (num_nonnulls("reports"."item_id", "reports"."comment_id") = 1),
	CONSTRAINT "reports_decided" CHECK (("reports"."decision" is null and "reports"."decided_at" is null) or
          ("reports"."decision" is not null and "reports"."decided_at" is not null and "reports"."decided_by_name" is not null and coalesce("reports"."decision_note",'') <> ''))
);
--> statement-breakpoint
CREATE TABLE "files" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"storage_key" text NOT NULL,
	"kind" text NOT NULL,
	"original_name" text NOT NULL,
	"mime" text NOT NULL,
	"size_bytes" bigint NOT NULL,
	"sha256" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "files_storage_key_key" UNIQUE("storage_key"),
	CONSTRAINT "files_kind_check" CHECK ("files"."kind" in ('image', 'document', 'app_html', 'video', 'subtitle')),
	CONSTRAINT "files_size_bytes_check" CHECK ("files"."size_bytes" > 0),
	CONSTRAINT "files_sha256_check" CHECK ("files"."sha256" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
CREATE TABLE "accounts" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"user_id" uuid NOT NULL,
	"provider_id" text NOT NULL,
	"account_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "accounts_provider_id_account_id_key" UNIQUE("provider_id","account_id"),
	CONSTRAINT "accounts_access_token_check" CHECK ("accounts"."access_token" is null),
	CONSTRAINT "accounts_refresh_token_check" CHECK ("accounts"."refresh_token" is null),
	CONSTRAINT "accounts_id_token_check" CHECK ("accounts"."id_token" is null),
	CONSTRAINT "accounts_password_check" CHECK ("accounts"."password" is null)
);
--> statement-breakpoint
CREATE TABLE "duty_weeks" (
	"week_start" date PRIMARY KEY NOT NULL,
	"member_email" text NOT NULL,
	CONSTRAINT "duty_weeks_week_start_check" CHECK (extract(isodow from "duty_weeks"."week_start") = 1)
);
--> statement-breakpoint
CREATE TABLE "members" (
	"email" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "members_name_key" UNIQUE("name"),
	CONSTRAINT "members_email_check" CHECK ("members"."email" = lower("members"."email"))
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"user_id" uuid NOT NULL,
	"token" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sessions_token_key" UNIQUE("token"),
	CONSTRAINT "sessions_ip_address_check" CHECK ("sessions"."ip_address" is null),
	CONSTRAINT "sessions_user_agent_check" CHECK ("sessions"."user_agent" is null)
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"terms_version" text NOT NULL,
	"terms_accepted_at" timestamp with time zone NOT NULL,
	"teacher_confirmed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_key" UNIQUE("email"),
	CONSTRAINT "users_email_check" CHECK ("users"."email" = lower("users"."email")),
	CONSTRAINT "users_image_check" CHECK ("users"."image" is null)
);
--> statement-breakpoint
CREATE TABLE "verifications" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "post_files" (
	"post_id" uuid NOT NULL,
	"file_id" uuid NOT NULL,
	CONSTRAINT "post_files_pkey" PRIMARY KEY("post_id","file_id")
);
--> statement-breakpoint
CREATE TABLE "post_items" (
	"post_id" uuid NOT NULL,
	"item_id" uuid NOT NULL,
	"position" smallint DEFAULT 1 NOT NULL,
	CONSTRAINT "post_items_pkey" PRIMARY KEY("post_id","item_id")
);
--> statement-breakpoint
CREATE TABLE "publications" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"item_id" uuid,
	"post_id" uuid,
	"published_by_name" text NOT NULL,
	"reviewer_name" text NOT NULL,
	"rights_confirmed_by_name" text NOT NULL,
	"rights_confirmed_at" timestamp with time zone NOT NULL,
	"published_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "publications_one_target" CHECK (num_nonnulls("publications"."item_id", "publications"."post_id") = 1),
	CONSTRAINT "publications_other_reviewer" CHECK ("publications"."reviewer_name" <> "publications"."published_by_name")
);
--> statement-breakpoint
CREATE TABLE "review_tokens" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"publication_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone
);
--> statement-breakpoint
CREATE UNLOGGED TABLE "rate_counters" (
	"key" text NOT NULL,
	"window_start" timestamp with time zone NOT NULL,
	"hits" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "rate_counters_pkey" PRIMARY KEY("key","window_start")
);
--> statement-breakpoint
CREATE TABLE "item_users" (
	"item_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"first_used_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "item_users_pkey" PRIMARY KEY("item_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "needs" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"grade" text NOT NULL,
	"subject" text,
	"area" text,
	"content" text NOT NULL,
	"email" text,
	"browser_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"seen_at" timestamp with time zone,
	"seen_by_name" text,
	CONSTRAINT "needs_grade_check" CHECK ("needs"."grade" in ('mam-non', 'tieu-hoc', 'thcs', 'thpt')),
	CONSTRAINT "needs_content_check" CHECK (char_length("needs"."content") between 1 and 2000),
	CONSTRAINT "needs_subject_or_area" CHECK (num_nonnulls("needs"."subject", "needs"."area") = 1)
);
--> statement-breakpoint
CREATE TABLE "usage_events" (
	"item_id" uuid NOT NULL,
	"browser_id" uuid NOT NULL,
	"day" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "usage_events_pkey" PRIMARY KEY("item_id","browser_id","day")
);
--> statement-breakpoint
ALTER TABLE "ai_requests" ADD CONSTRAINT "ai_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_requests" ADD CONSTRAINT "ai_requests_video_fk" FOREIGN KEY ("video_job_id") REFERENCES "public"."video_jobs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_jobs" ADD CONSTRAINT "video_jobs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_jobs" ADD CONSTRAINT "video_jobs_output_file_id_fkey" FOREIGN KEY ("output_file_id") REFERENCES "public"."files"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_jobs" ADD CONSTRAINT "video_jobs_subtitle_file_id_fkey" FOREIGN KEY ("subtitle_file_id") REFERENCES "public"."files"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "posts" ADD CONSTRAINT "posts_cover_file_id_fkey" FOREIGN KEY ("cover_file_id") REFERENCES "public"."files"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiments" ADD CONSTRAINT "experiments_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiments" ADD CONSTRAINT "experiments_image_file_id_fkey" FOREIGN KEY ("image_file_id") REFERENCES "public"."files"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_images" ADD CONSTRAINT "item_images_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_images" ADD CONSTRAINT "item_images_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "public"."files"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "public"."files"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_guide_post_fk" FOREIGN KEY ("guide_post_id") REFERENCES "public"."posts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ratings" ADD CONSTRAINT "ratings_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ratings" ADD CONSTRAINT "ratings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_comment_id_fkey" FOREIGN KEY ("comment_id") REFERENCES "public"."comments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duty_weeks" ADD CONSTRAINT "duty_weeks_member_email_fkey" FOREIGN KEY ("member_email") REFERENCES "public"."members"("email") ON DELETE no action ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_files" ADD CONSTRAINT "post_files_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_files" ADD CONSTRAINT "post_files_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "public"."files"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_items" ADD CONSTRAINT "post_items_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_items" ADD CONSTRAINT "post_items_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "publications" ADD CONSTRAINT "publications_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "publications" ADD CONSTRAINT "publications_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_tokens" ADD CONSTRAINT "review_tokens_publication_id_fkey" FOREIGN KEY ("publication_id") REFERENCES "public"."publications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_users" ADD CONSTRAINT "item_users_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_users" ADD CONSTRAINT "item_users_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usage_events" ADD CONSTRAINT "usage_events_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ai_requests_credit_idx" ON "ai_requests" USING btree ("user_id","week_start") WHERE "ai_requests"."uses_credit" and "ai_requests"."status" in ('reserved','succeeded');--> statement-breakpoint
CREATE INDEX "ai_requests_day_idx" ON "ai_requests" USING btree ("day") INCLUDE ("reserved_vnd","actual_vnd","status");--> statement-breakpoint
CREATE INDEX "ai_requests_open_idx" ON "ai_requests" USING btree ("created_at") WHERE "ai_requests"."status" = 'reserved';--> statement-breakpoint
CREATE UNIQUE INDEX "video_jobs_one_active_idx" ON "video_jobs" USING btree ("user_id") WHERE "video_jobs"."status" in ('storyboarding','waiting_review','rendering','revising');--> statement-breakpoint
CREATE INDEX "video_jobs_week_idx" ON "video_jobs" USING btree ("user_id","week_start");--> statement-breakpoint
CREATE INDEX "video_jobs_expire_idx" ON "video_jobs" USING btree ("expires_at") WHERE "video_jobs"."status" = 'done';--> statement-breakpoint
CREATE INDEX "posts_newest_idx" ON "posts" USING btree ("published_at" DESC NULLS FIRST) WHERE "posts"."status" = 'published';--> statement-breakpoint
CREATE INDEX "experiments_subject_idx" ON "experiments" USING btree ("subject");--> statement-breakpoint
CREATE UNIQUE INDEX "items_title_idx" ON "items" USING btree ("title") WHERE "items"."title" <> '';--> statement-breakpoint
CREATE INDEX "items_popular_idx" ON "items" USING btree ("use_count" DESC NULLS FIRST,"published_at" DESC NULLS FIRST) WHERE "items"."status" = 'published';--> statement-breakpoint
CREATE INDEX "items_newest_idx" ON "items" USING btree ("published_at" DESC NULLS FIRST) WHERE "items"."status" = 'published';--> statement-breakpoint
CREATE INDEX "comments_post_idx" ON "comments" USING btree ("post_id","created_at") WHERE "comments"."status" = 'visible';--> statement-breakpoint
CREATE INDEX "reports_open_idx" ON "reports" USING btree ("created_at") WHERE "reports"."decision" is null;--> statement-breakpoint
CREATE INDEX "accounts_user_idx" ON "accounts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "sessions_user_idx" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verifications_identifier_idx" ON "verifications" USING btree ("identifier");--> statement-breakpoint
CREATE INDEX "post_items_item_idx" ON "post_items" USING btree ("item_id");--> statement-breakpoint
CREATE INDEX "publications_item_idx" ON "publications" USING btree ("item_id","published_at" DESC NULLS FIRST);--> statement-breakpoint
CREATE INDEX "publications_post_idx" ON "publications" USING btree ("post_id","published_at" DESC NULLS FIRST);--> statement-breakpoint
CREATE INDEX "item_users_user_idx" ON "item_users" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "needs_browser_idx" ON "needs" USING btree ("browser_id","created_at");--> statement-breakpoint
CREATE INDEX "needs_unseen_idx" ON "needs" USING btree ("created_at" DESC NULLS FIRST) WHERE "needs"."seen_at" is null;--> statement-breakpoint
CREATE INDEX "usage_events_day_idx" ON "usage_events" USING btree ("day");--> statement-breakpoint
-- Viết tay: view cho dịch vụ app-host, và quyền của tài khoản đó (quyen.sql).
CREATE VIEW "app_host_files" AS
  SELECT f.id AS file_id, i.id AS item_id, f.storage_key, f.sha256, f.size_bytes, i.status
  FROM items i JOIN files f ON f.id = i.file_id
  WHERE i.type = 'app' AND i.launch_kind = 'file' AND f.kind = 'app_html';--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'piochio_app_host') THEN
    GRANT SELECT ON app_host_files TO piochio_app_host;
  END IF;
END $$;
