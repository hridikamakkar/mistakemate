import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// === TABLE DEFINITIONS ===

export const questions = pgTable("questions", {
  id: serial("id").primaryKey(),
  subject: text("subject").notNull(),
  topic: text("topic").notNull(),
  questionText: text("question_text").notNull(),
  answerText: text("answer_text").notNull(),
  
  // Stats & Spaced Repetition
  correctCount: integer("correct_count").default(0).notNull(),
  wrongCount: integer("wrong_count").default(0).notNull(),
  streak: integer("streak").default(0).notNull(), // Current streak of correct answers
  lastResult: text("last_result", { enum: ["correct", "wrong"] }), // 'correct' or 'wrong'
  nextReviewAt: timestamp("next_review_at").defaultNow().notNull(),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const tests = pgTable("tests", {
  id: serial("id").primaryKey(),
  timeLimit: integer("time_limit").notNull(), // in seconds
  score: integer("score"), // Nullable until completed
  totalQuestions: integer("total_questions").notNull(),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const testItems = pgTable("test_items", {
  id: serial("id").primaryKey(),
  testId: integer("test_id").notNull(),
  questionId: integer("question_id").notNull(),
  
  isCorrect: boolean("is_correct"), // Nullable until answered
  isFlagged: boolean("is_flagged").default(false).notNull(),
  userAnswer: text("user_answer"), // Optional: if we want to store text input later
});

// === RELATIONS ===

export const questionsRelations = relations(questions, ({ many }) => ({
  testItems: many(testItems),
}));

export const testsRelations = relations(tests, ({ many }) => ({
  items: many(testItems),
}));

export const testItemsRelations = relations(testItems, ({ one }) => ({
  test: one(tests, {
    fields: [testItems.testId],
    references: [tests.id],
  }),
  question: one(questions, {
    fields: [testItems.questionId],
    references: [questions.id],
  }),
}));

// === ZOD SCHEMAS ===

export const insertQuestionSchema = createInsertSchema(questions).omit({ 
  id: true, 
  createdAt: true,
  correctCount: true,
  wrongCount: true,
  streak: true,
  lastResult: true,
  nextReviewAt: true
});

export const insertTestSchema = createInsertSchema(tests).omit({ 
  id: true, 
  createdAt: true, 
  completedAt: true,
  score: true 
});

// === TYPES ===

export type Question = typeof questions.$inferSelect;
export type InsertQuestion = z.infer<typeof insertQuestionSchema>;

export type Test = typeof tests.$inferSelect;
export type InsertTest = z.infer<typeof insertTestSchema>;

export type TestItem = typeof testItems.$inferSelect;

// API Types
export type CreateQuestionRequest = InsertQuestion;

export type GenerateTestRequest = {
  subject?: string;
  topic?: string;
  questionCount: number;
  timeLimit: number; // in seconds
  mode: "all" | "due" | "wrong_only"; // 'all' questions, 'due' for review, or 'wrong_only' (previously wrong)
};

export type SubmitTestRequest = {
  answers: {
    questionId: number;
    isCorrect: boolean;
  }[];
};

export type TestWithItems = Test & {
  items: (TestItem & { question: Question })[];
};

export type DashboardStats = {
  totalQuestions: number;
  dueQuestions: number;
  totalTestsTaken: number;
  masteryRate: number; // percentage
};
