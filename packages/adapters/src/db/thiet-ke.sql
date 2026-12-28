-- Piochio, trang web chinh. PostgreSQL 18. Ban thiet ke, da chay thu 28/12/2026.
-- Drizzle schema phai sinh ra dung cau truc nay. Giai thich: 2026-12-28-co-so-du-lieu.md
-- Bang cua pg-boss nam o schema rieng "pgboss", do pg-boss tu tao.

-- ========== Tai khoan (Better Auth, doi ten bang) ==========
create table users (
  id uuid primary key default uuidv7(),
  name text not null,
  email text not null unique check (email = lower(email)),
  email_verified boolean not null default false,
  image text check (image is null),                       -- khong luu anh dai dien
  terms_version text not null,
  terms_accepted_at timestamptz not null,
  teacher_confirmed_at timestamptz,                       -- trong: chua duoc goi AI, tru thanh vien nhom
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table sessions (
  id uuid primary key default uuidv7(),
  user_id uuid not null references users on delete cascade,
  token text not null unique,
  expires_at timestamptz not null,
  ip_address text check (ip_address is null),             -- co cot vi thu vien can, cam ghi
  user_agent text check (user_agent is null),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index sessions_user_idx on sessions (user_id);
create table accounts (
  id uuid primary key default uuidv7(),
  user_id uuid not null references users on delete cascade,
  provider_id text not null,
  account_id text not null,
  access_token text check (access_token is null),
  refresh_token text check (refresh_token is null),
  id_token text check (id_token is null),
  access_token_expires_at timestamptz,
  refresh_token_expires_at timestamptz,
  scope text,
  password text check (password is null),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider_id, account_id)
);
create index accounts_user_idx on accounts (user_id);
create table verifications (
  id uuid primary key default uuidv7(),
  identifier text not null,
  value text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index verifications_identifier_idx on verifications (identifier);

-- Danh sach thanh vien nhom. Khong noi khoa ngoai voi users: them email truoc khi nguoi do dang nhap lan dau.
create table members (
  email text primary key check (email = lower(email)),
  name text not null unique,                              -- nguoi xem lai luu bang ten, nen ten khong duoc trung
  created_at timestamptz not null default now()
);
create table duty_weeks (
  week_start date primary key check (extract(isodow from week_start) = 1),
  member_email text not null references members on update cascade
);

-- ========== File ==========
create table files (
  id uuid primary key default uuidv7(),
  storage_key text not null unique,
  kind text not null check (kind in ('image','document','app_html','video','subtitle')),
  original_name text not null,
  mime text not null,
  size_bytes bigint not null check (size_bytes > 0),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now()
);

-- ========== Cho ==========
create table items (
  id uuid primary key default uuidv7(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  type text not null check (type in ('app','material','livestream')),
  app_group text check (app_group in ('game','lab','ai_tool')),
  ai_tool_key text check (ai_tool_key in ('lesson','exam','game-workshop','video','demo')), -- so dang ky cong cu trong code
  title text not null default '' check (char_length(title) <= 80), -- Nhap duoc de trong
  summary text not null default '' check (char_length(summary) <= 160),
  description text not null default '' check (char_length(description) <= 2000),
  grades text[] not null default '{}' check (grades <@ array['mam-non','tieu-hoc','thcs','thpt']),
  subjects text[] not null default '{}',
  areas text[] not null default '{}',
  purposes text[] not null default '{}',
  launch_kind text check (launch_kind in ('link','file','builtin')),
  launch_url text check (launch_url ~ '^https://'),
  file_id uuid references files on delete restrict,
  guide_post_id uuid,                                     -- khoa ngoai them sau khi co bang posts
  guide_url text check (guide_url ~ '^https://'),
  has_ai_content boolean not null default false,
  calls_ai boolean not null default false,
  ai_gateway_confirmed boolean not null default false,
  author_name text not null default 'Nhóm Piochio',
  source_license text,
  status text not null default 'draft' check (status in ('draft','published','hidden')),
  use_count integer not null default 0 check (use_count >= 0),
  search_text text not null default '',                   -- khong dau, chu thuong
  version integer not null default 1,                     -- chong ghi de khi hai nguoi cung sua
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint items_group_only_app check (app_group is null or type = 'app'),
  constraint items_ai_key check (ai_tool_key is null or calls_ai),
  constraint items_calls_ai check (case app_group when 'ai_tool' then calls_ai when 'lab' then not calls_ai else true end),
  constraint items_material_no_ai_call check (type <> 'material' or not calls_ai),
  constraint items_published check (                      -- Nhap thieu gi cung luu duoc, dang thi phai du
    status <> 'published' or (
      title <> '' and summary <> '' and published_at is not null and launch_kind is not null and
      (type <> 'app' or app_group is not null) and
      (launch_kind <> 'link' or launch_url is not null) and
      (launch_kind <> 'file' or file_id is not null) and
      (not calls_ai or (ai_gateway_confirmed and ai_tool_key is not null))))
);
create unique index items_title_idx on items (title) where title <> '';
create index items_popular_idx on items (use_count desc, published_at desc) where status = 'published';
create index items_newest_idx on items (published_at desc) where status = 'published';
create table item_images (
  item_id uuid not null references items on delete cascade,
  position smallint not null check (position between 1 and 5),
  file_id uuid not null references files on delete restrict,
  alt text not null default '',
  primary key (item_id, position)
);
create table experiments (
  id uuid primary key default uuidv7(),
  item_id uuid not null references items on delete cascade,
  slug text not null,
  name text not null,
  subject text not null,
  question text not null,
  adjustable text not null,
  image_file_id uuid references files on delete restrict,
  position smallint not null,
  unique (item_id, slug),
  unique (item_id, position) deferrable initially deferred
);
create index experiments_subject_idx on experiments (subject);

-- ========== Blog ==========
create table posts (
  id uuid primary key default uuidv7(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null default '' check (char_length(title) <= 100),
  summary text not null default '' check (char_length(summary) <= 160),
  category text check (category in ('huong-dan','day-hoc-voi-ai','tin-piochio')),
  cover_file_id uuid references files on delete restrict,
  body jsonb not null default '{"type":"doc","content":[]}',
  has_ai_content boolean not null default false,
  author_name text not null default 'Nhóm Piochio',
  status text not null default 'draft' check (status in ('draft','published','hidden')),
  version integer not null default 1,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint posts_published check (status <> 'published' or (title <> '' and category is not null and published_at is not null))
);
create index posts_newest_idx on posts (published_at desc) where status = 'published';
alter table items add constraint items_guide_post_fk foreign key (guide_post_id) references posts on delete set null;
create table post_items (
  post_id uuid not null references posts on delete cascade,
  item_id uuid not null references items on delete cascade,
  position smallint not null default 1,
  primary key (post_id, item_id)
);
-- Anh chen trong noi dung bai. Cap nhat moi lan luu bai, de viec don file khong xoa nham.
create table post_files (
  post_id uuid not null references posts on delete cascade,
  file_id uuid not null references files on delete restrict,
  primary key (post_id, file_id)
);
create index post_items_item_idx on post_items (item_id);

-- Ai dang, ai xem lai, ai xac nhan quyen. Chi them dong, khong sua. Luu ten, khong luu email.
create table publications (
  id uuid primary key default uuidv7(),
  item_id uuid references items on delete cascade,
  post_id uuid references posts on delete cascade,
  published_by_name text not null,
  reviewer_name text not null,
  rights_confirmed_by_name text not null,
  rights_confirmed_at timestamptz not null,
  published_at timestamptz not null default now(),
  constraint publications_one_target check (num_nonnulls(item_id, post_id) = 1),
  constraint publications_other_reviewer check (reviewer_name <> published_by_name)
);
create index publications_item_idx on publications (item_id, published_at desc);
create index publications_post_idx on publications (post_id, published_at desc);
create table review_tokens (
  token_hash text primary key,
  publication_id uuid not null references publications on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz
);

-- ========== Luot dung, nhu cau ==========
create table usage_events (
  item_id uuid not null references items on delete cascade,
  browser_id uuid not null,
  day date not null,                                      -- ngay theo gio Viet Nam
  created_at timestamptz not null default now(),
  primary key (item_id, browser_id, day)
);
create index usage_events_day_idx on usage_events (day);
-- Tai khoan nao da dung muc nao: dieu kien de cham sao. Tach rieng vi hai nguoi co the chung mot may.
create table item_users (
  item_id uuid not null references items on delete cascade,
  user_id uuid not null references users on delete cascade,
  first_used_at timestamptz not null default now(),
  primary key (item_id, user_id)
);
create index item_users_user_idx on item_users (user_id);
create table needs (
  id uuid primary key default uuidv7(),
  grade text not null check (grade in ('mam-non','tieu-hoc','thcs','thpt')),
  subject text,
  area text,
  content text not null check (char_length(content) between 1 and 2000),
  email text,
  browser_id uuid not null,
  created_at timestamptz not null default now(),
  seen_at timestamptz,
  seen_by_name text,
  constraint needs_subject_or_area check (num_nonnulls(subject, area) = 1)
);
create index needs_browser_idx on needs (browser_id, created_at);
create index needs_unseen_idx on needs (created_at desc) where seen_at is null;

-- ========== Cong dong ==========
create table comments (
  id uuid primary key default uuidv7(),
  post_id uuid not null references posts on delete cascade,
  user_id uuid references users on delete set null,       -- trong: "Nguoi dung da xoa tai khoan"
  content text not null check (char_length(content) between 1 and 1000),
  status text not null default 'visible' check (status in ('visible','hidden','deleted')), -- deleted: nguoi viet xoa khi da co bao cao
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index comments_post_idx on comments (post_id, created_at) where status = 'visible';
create table reports (
  id uuid primary key default uuidv7(),
  user_id uuid references users on delete set null,
  item_id uuid references items on delete cascade,
  comment_id uuid references comments on delete cascade,
  reason text not null check (reason in ('copyright','wrong_knowledge','not_for_children','broken')),
  note text not null default '' check (char_length(note) <= 1000),
  created_at timestamptz not null default now(),
  decision text check (decision in ('hidden','kept')),
  decision_note text,
  decided_by_name text,
  decided_at timestamptz,
  reminded_at timestamptz,
  constraint reports_one_target check (num_nonnulls(item_id, comment_id) = 1),
  constraint reports_decided check (
    (decision is null and decided_at is null) or
    (decision is not null and decided_at is not null and decided_by_name is not null and coalesce(decision_note,'') <> '')),
  unique (user_id, item_id),
  unique (user_id, comment_id)
);
create index reports_open_idx on reports (created_at) where decision is null;
create table ratings (
  id uuid primary key default uuidv7(),
  item_id uuid not null references items on delete cascade,
  user_id uuid references users on delete set null,
  stars smallint not null check (stars between 1 and 5),
  content text not null default '' check (char_length(content) <= 500),
  updated_at timestamptz not null default now(),
  unique (item_id, user_id)
);

-- ========== AI ==========
create table ai_requests (
  id uuid primary key default uuidv7(),
  user_id uuid references users on delete set null,
  idempotency_key uuid not null,                          -- bam hai lan khong goi hai lan
  tool_key text not null,
  uses_credit boolean not null default true,              -- phim: false, co gioi han rieng
  video_job_id uuid,
  status text not null check (status in ('reserved','succeeded','failed','expired')),
  week_start date not null,
  day date not null,
  reserved_vnd integer not null check (reserved_vnd >= 0),
  actual_vnd integer check (actual_vnd >= 0),
  provider_model text,
  error_code text,
  created_at timestamptz not null default now(),
  settled_at timestamptz,
  constraint ai_requests_settled check ((status = 'reserved') = (settled_at is null)),
  constraint ai_requests_cost check (status = 'reserved' or actual_vnd is not null),
  unique (user_id, idempotency_key)
);
create index ai_requests_credit_idx on ai_requests (user_id, week_start) where uses_credit and status in ('reserved','succeeded');
create index ai_requests_day_idx on ai_requests (day) include (reserved_vnd, actual_vnd, status);
create index ai_requests_open_idx on ai_requests (created_at) where status = 'reserved';
create table video_jobs (
  id uuid primary key default uuidv7(),
  user_id uuid not null references users on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  brief text not null check (char_length(brief) between 1 and 4000),
  options jsonb not null,                                 -- kieu hinh, khung hinh, thoi luong, giong doc
  storyboard jsonb,
  skip_review boolean not null default false,
  status text not null default 'storyboarding' check (status in
    ('storyboarding','waiting_review','rendering','revising','done','failed','cancelled')),
  week_start date not null,
  revision_note text,
  revision_count smallint not null default 0 check (revision_count between 0 and 1),
  output_file_id uuid references files on delete restrict,   -- xoa video_jobs truoc, files sau
  subtitle_file_id uuid references files on delete restrict,
  error_code text,
  created_at timestamptz not null default now(),
  finished_at timestamptz,
  expires_at timestamptz,
  constraint video_jobs_done check (status <> 'done' or (output_file_id is not null and expires_at is not null))
);
-- Moi tai khoan chi mot phim dang lam: de database giu, khong chi kiem trong code.
create unique index video_jobs_one_active_idx on video_jobs (user_id)
  where status in ('storyboarding','waiting_review','rendering','revising');
create index video_jobs_week_idx on video_jobs (user_id, week_start);
create index video_jobs_expire_idx on video_jobs (expires_at) where status = 'done';
alter table ai_requests add constraint ai_requests_video_fk foreign key (video_job_id) references video_jobs on delete set null;

-- ========== Gioi han tan suat ==========
create unlogged table rate_counters (
  key text not null,
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (key, window_start)
);

-- ========== Dich vu Rust phuc vu file game: chi doc duoc view nay ==========
create view app_host_files as
  select f.id as file_id, i.id as item_id, f.storage_key, f.sha256, f.size_bytes, i.status
  from items i join files f on f.id = i.file_id
  where i.type = 'app' and i.launch_kind = 'file' and f.kind = 'app_html';
-- Tai khoan va quyen: chay 2026-12-28-quyen.sql sau file nay.
