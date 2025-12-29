import { db } from "./db";
import { 
  questions, tests, testItems,
  type Question, type InsertQuestion, type CreateQuestionRequest,
  type Test, type InsertTest, type GenerateTestRequest, type TestWithItems, type SubmitTestRequest,
  type DashboardStats
} from "@shared/schema";
import { eq, and, lte, sql, desc, inArray } from "drizzle-orm";

export interface IStorage {
  // Questions
  getQuestions(filters?: { subject?: string, topic?: string, due?: boolean }): Promise<Question[]>;
  getQuestion(id: number): Promise<Question | undefined>;
  createQuestion(question: InsertQuestion): Promise<Question>;
  updateQuestion(id: number, updates: Partial<InsertQuestion>): Promise<Question>;
  deleteQuestion(id: number): Promise<void>;
  
  // Tests
  generateTest(request: GenerateTestRequest): Promise<TestWithItems>;
  getTest(id: number): Promise<TestWithItems | undefined>;
  submitTest(id: number, request: SubmitTestRequest): Promise<TestWithItems>;
  
  // Stats
  getStats(): Promise<DashboardStats>;
  
  // Util
  seedDatabase(): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  
  // --- QUESTIONS ---

  async getQuestions(filters?: { subject?: string, topic?: string, due?: boolean }): Promise<Question[]> {
    let conditions = [];
    if (filters?.subject) conditions.push(eq(questions.subject, filters.subject));
    if (filters?.topic) conditions.push(eq(questions.topic, filters.topic));
    if (filters?.due) conditions.push(lte(questions.nextReviewAt, new Date()));
    
    return await db.select().from(questions).where(and(...conditions)).orderBy(desc(questions.createdAt));
  }

  async getQuestion(id: number): Promise<Question | undefined> {
    const [q] = await db.select().from(questions).where(eq(questions.id, id));
    return q;
  }

  async createQuestion(insertQuestion: InsertQuestion): Promise<Question> {
    const [q] = await db.insert(questions).values(insertQuestion).returning();
    return q;
  }

  async updateQuestion(id: number, updates: Partial<InsertQuestion>): Promise<Question> {
    const [q] = await db.update(questions).set(updates).where(eq(questions.id, id)).returning();
    return q;
  }

  async deleteQuestion(id: number): Promise<void> {
    // First delete related test items to satisfy FK constraint (if cascade not set, though ideal is DB cascade)
    // For simplicity, we assume soft delete or manual cleanup. Let's delete items first.
    await db.delete(testItems).where(eq(testItems.questionId, id));
    await db.delete(questions).where(eq(questions.id, id));
  }

  // --- TESTS ---

  async generateTest(req: GenerateTestRequest): Promise<TestWithItems> {
    // 1. Select questions based on criteria
    let conditions = [];
    if (req.subject) conditions.push(eq(questions.subject, req.subject));
    if (req.topic) conditions.push(eq(questions.topic, req.topic));
    
    // Mode logic
    if (req.mode === 'due') {
      conditions.push(lte(questions.nextReviewAt, new Date()));
    } else if (req.mode === 'wrong_only') {
      conditions.push(sql`${questions.wrongCount} > 0`);
    }

    // Fetch pool of eligible questions
    const eligibleQuestions = await db.select().from(questions).where(and(...conditions));
    
    // Randomly select 'questionCount' items
    const selectedQuestions = eligibleQuestions
      .sort(() => 0.5 - Math.random())
      .slice(0, req.questionCount);

    if (selectedQuestions.length === 0) {
      throw new Error("No questions found matching criteria");
    }

    // 2. Create Test Record
    const [test] = await db.insert(tests).values({
      timeLimit: req.timeLimit,
      totalQuestions: selectedQuestions.length,
      score: null,
    }).returning();

    // 3. Create Test Items
    const itemsToInsert = selectedQuestions.map(q => ({
      testId: test.id,
      questionId: q.id,
    }));
    
    const insertedItems = await db.insert(testItems).values(itemsToInsert).returning();

    // Return combined
    return {
      ...test,
      items: insertedItems.map(item => ({
        ...item,
        question: selectedQuestions.find(q => q.id === item.questionId)!
      }))
    };
  }

  async getTest(id: number): Promise<TestWithItems | undefined> {
    const [test] = await db.select().from(tests).where(eq(tests.id, id));
    if (!test) return undefined;

    const items = await db.select().from(testItems).where(eq(testItems.testId, id));
    
    // We need question data for each item
    const questionIds = items.map(i => i.questionId);
    const relatedQuestions = questionIds.length > 0 
      ? await db.select().from(questions).where(inArray(questions.id, questionIds))
      : [];
    
    const itemsWithQuestions = items.map(item => ({
      ...item,
      question: relatedQuestions.find(q => q.id === item.questionId)!
    }));

    return { ...test, items: itemsWithQuestions };
  }

  async submitTest(id: number, req: SubmitTestRequest): Promise<TestWithItems> {
    const test = await this.getTest(id);
    if (!test) throw new Error("Test not found");

    // Process each answer
    let correctCount = 0;
    
    for (const ans of req.answers) {
      if (ans.isCorrect) correctCount++;

      // 1. Update TestItem
      await db.update(testItems)
        .set({ isCorrect: ans.isCorrect })
        .where(and(eq(testItems.testId, id), eq(testItems.questionId, ans.questionId)));

      // 2. Update Question Stats & Spaced Repetition
      const q = await this.getQuestion(ans.questionId);
      if (q) {
        let newStreak = q.streak;
        let nextReview = new Date(); // Default tomorrow for wrong

        if (ans.isCorrect) {
          newStreak++;
          // Spaced Repetition Logic
          // Streak 1 -> +3 days, 2 -> +7 days, 3+ -> +14 days
          let daysToAdd = 1;
          if (newStreak === 1) daysToAdd = 3;
          else if (newStreak === 2) daysToAdd = 7;
          else if (newStreak >= 3) daysToAdd = 14;
          
          nextReview.setDate(nextReview.getDate() + daysToAdd);
        } else {
          newStreak = 0;
          nextReview.setDate(nextReview.getDate() + 1); // Review tomorrow
        }

        await db.update(questions).set({
          correctCount: q.correctCount + (ans.isCorrect ? 1 : 0),
          wrongCount: q.wrongCount + (ans.isCorrect ? 0 : 1),
          streak: newStreak,
          lastResult: ans.isCorrect ? 'correct' : 'wrong',
          nextReviewAt: nextReview,
        }).where(eq(questions.id, q.id));
      }
    }

    // 3. Update Test score
    const score = Math.round((correctCount / test.totalQuestions) * 100);
    const [updatedTest] = await db.update(tests)
      .set({ score, completedAt: new Date() })
      .where(eq(tests.id, id))
      .returning();

    // Return fresh state
    return (await this.getTest(id))!;
  }

  async getStats(): Promise<DashboardStats> {
    const allQuestions = await db.select().from(questions);
    const completedTests = await db.select().from(tests).where(sql`${tests.score} IS NOT NULL`);
    
    const totalQuestions = allQuestions.length;
    const dueQuestions = allQuestions.filter(q => q.nextReviewAt <= new Date()).length;
    
    // Mastery: (Total Correct Attempts / Total Attempts) or simplier: % of questions with streak > 0
    // Let's use % of questions where streak > 2 (Mastered)
    const masteredCount = allQuestions.filter(q => q.streak > 2).length;
    const masteryRate = totalQuestions > 0 ? Math.round((masteredCount / totalQuestions) * 100) : 0;

    return {
      totalQuestions,
      dueQuestions,
      totalTestsTaken: completedTests.length,
      masteryRate
    };
  }

  async seedDatabase(): Promise<void> {
    const existing = await this.getQuestions();
    if (existing.length > 0) return;

    const subjects = ["Math", "History", "Science"];
    const topics = {
      "Math": ["Algebra", "Geometry", "Calculus"],
      "History": ["World War II", "Ancient Rome", "Cold War"],
      "Science": ["Biology", "Physics", "Chemistry"]
    };

    const initialQuestions: InsertQuestion[] = [
      { subject: "Math", topic: "Algebra", questionText: "What is x if 2x + 4 = 10?", answerText: "x = 3" },
      { subject: "Math", topic: "Geometry", questionText: "Formula for area of a circle?", answerText: "πr²" },
      { subject: "History", topic: "World War II", questionText: "What year did WWII end?", answerText: "1945" },
      { subject: "Science", topic: "Physics", questionText: "What is Newton's Second Law?", answerText: "F = ma" },
      { subject: "Science", topic: "Biology", questionText: "Powerhouse of the cell?", answerText: "Mitochondria" },
    ];

    for (const q of initialQuestions) {
      await this.createQuestion(q);
    }
    console.log("Database seeded!");
  }
}

export const storage = new DatabaseStorage();
