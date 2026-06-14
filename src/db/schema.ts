import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

// ─────────────────────────────────────────────
// USERS
// ─────────────────────────────────────────────
export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  clerkId: text("clerk_id").notNull().unique(),
  email: text("email").notNull(),
  username: text("username"),
  // ENUM: 'strategy_philosophy' | 'aerospace_engineering' | 'analytical_logic'
  selectedDiscipline: text("selected_discipline"),
  prestigeTitle: text("prestige_title").default("Initiate"),
  forgeScore: integer("forge_score").default(0),
  currentStreak: integer("current_streak").default(0),
  lastActiveAt: integer("last_active_at"), // Unix timestamp ms
  createdAt: integer("created_at").notNull(),
});

// ─────────────────────────────────────────────
// TARGETS (Goal / Priority Matrix)
// ─────────────────────────────────────────────
export const targets = sqliteTable("targets", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  // ENUM: 'high' | 'medium' | 'low'
  priority: text("priority").notNull().default("medium"),
  // ENUM: 'active' | 'achieved'
  status: text("status").notNull().default("active"),
  deadline: integer("deadline"), // Unix timestamp ms
  metadata: text("metadata"), // JSON string for AI ingestion
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

// ─────────────────────────────────────────────
// HABITS
// ─────────────────────────────────────────────
export const habits = sqliteTable("habits", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  frequency: text("frequency").notNull().default("daily"), // daily | weekly
  aiMonitored: integer("ai_monitored", { mode: "boolean" }).default(false),
  createdAt: integer("created_at").notNull(),
});

// ─────────────────────────────────────────────
// HABIT LOGS
// ─────────────────────────────────────────────
export const habitLogs = sqliteTable("habit_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  habitId: integer("habit_id").notNull().references(() => habits.id),
  // ENUM: 'completed' | 'failed'
  status: text("status").notNull().default("completed"),
  loggedAt: integer("logged_at").notNull(), // Unix timestamp ms
});

// ─────────────────────────────────────────────
// PATHWAYS (Curated Discipline Learning Tree)
// ─────────────────────────────────────────────
export const pathways = sqliteTable("pathways", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  // ENUM: 'strategy_philosophy' | 'aerospace_engineering' | 'analytical_logic'
  discipline: text("discipline").notNull(),
  stepNumber: integer("step_number").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  // ENUM: 'book' | 'article' | 'film' | 'quiz'
  taskType: text("task_type").notNull(),
  contentSource: text("content_source"), // URL or vault reference
  verificationCriteria: text("verification_criteria"), // Instructions for AI to verify
  createdAt: integer("created_at").notNull(),
});

// ─────────────────────────────────────────────
// USER PATHWAYS (Progress through learning tree)
// ─────────────────────────────────────────────
export const userPathways = sqliteTable("user_pathways", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().references(() => users.id),
  pathwayId: integer("pathway_id").notNull().references(() => pathways.id),
  // ENUM: 'locked' | 'active' | 'completed'
  status: text("status").notNull().default("locked"),
  proofOfWorkSubmission: text("proof_of_work_submission"), // User's typed synthesis
  aiEvaluationScore: real("ai_evaluation_score"), // 0.0-1.0 confidence
  updatedAt: integer("updated_at").notNull(),
});

// ─────────────────────────────────────────────
// WIKI ARTICLES (Knowledge Base)
// ─────────────────────────────────────────────
export const wikiArticles = sqliteTable("wiki_articles", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  content: text("content").notNull(),
  // ENUM: 'private' | 'public'
  visibility: text("visibility").notNull().default("private"),
  // ENUM: 'draft' | 'pending_admin' | 'approved'
  status: text("status").notNull().default("draft"),
  upvotes: integer("upvotes").default(0),
  tags: text("tags"), // JSON array of strings
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

// ─────────────────────────────────────────────
// POSTS (Sanctum Feed)
// ─────────────────────────────────────────────
export const posts = sqliteTable("posts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().references(() => users.id),
  // ENUM: 'user_text' | 'system_milestone'
  type: text("type").notNull().default("user_text"),
  content: text("content").notNull(),
  createdAt: integer("created_at").notNull(),
});

// ─────────────────────────────────────────────
// VAULT ITEMS (Curated Media Repository)
// ─────────────────────────────────────────────
export const vaultItems = sqliteTable("vault_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  author: text("author"),
  // ENUM: 'book' | 'article' | 'film' | 'podcast'
  type: text("type").notNull(),
  discipline: text("discipline"), // Which pathway this belongs to
  description: text("description"),
  contentUrl: text("content_url"),
  coverUrl: text("cover_url"),
  featured: integer("featured", { mode: "boolean" }).default(false),
  createdAt: integer("created_at").notNull(),
});

// ─────────────────────────────────────────────
// Type Exports
// ─────────────────────────────────────────────
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Target = typeof targets.$inferSelect;
export type NewTarget = typeof targets.$inferInsert;
export type Habit = typeof habits.$inferSelect;
export type NewHabit = typeof habits.$inferInsert;
export type HabitLog = typeof habitLogs.$inferSelect;
export type Pathway = typeof pathways.$inferSelect;
export type UserPathway = typeof userPathways.$inferSelect;
export type WikiArticle = typeof wikiArticles.$inferSelect;
export type NewWikiArticle = typeof wikiArticles.$inferInsert;
export type Post = typeof posts.$inferSelect;
export type NewPost = typeof posts.$inferInsert;
export type VaultItem = typeof vaultItems.$inferSelect;
