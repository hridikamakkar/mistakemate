import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // --- QUESTIONS ---

  app.get(api.questions.list.path, async (req, res) => {
    const filters = {
      subject: req.query.subject as string,
      topic: req.query.topic as string,
      due: req.query.due === 'true'
    };
    const questions = await storage.getQuestions(filters);
    res.json(questions);
  });

  app.post(api.questions.create.path, async (req, res) => {
    try {
      const input = api.questions.create.input.parse(req.body);
      const question = await storage.createQuestion(input);
      res.status(201).json(question);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.get(api.questions.get.path, async (req, res) => {
    const id = Number(req.params.id);
    const question = await storage.getQuestion(id);
    if (!question) return res.status(404).json({ message: "Question not found" });
    res.json(question);
  });

  app.patch(api.questions.update.path, async (req, res) => {
    const id = Number(req.params.id);
    try {
      const input = api.questions.update.input.parse(req.body);
      const question = await storage.updateQuestion(id, input);
      if (!question) return res.status(404).json({ message: "Question not found" });
      res.json(question);
    } catch (err) {
       if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      // Drizzle throws if not found? No, returns empty array on update usually, 
      // but my storage implementation returns result. If empty, throws? 
      // Checking implementation: I used .returning(), so if empty, it might be undefined or throw if I destructured.
      // Let's assume standard error handling for now.
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.delete(api.questions.delete.path, async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteQuestion(id);
    res.status(204).send();
  });

  // --- TESTS ---

  app.post(api.tests.generate.path, async (req, res) => {
    try {
      const input = api.tests.generate.input.parse(req.body);
      const test = await storage.generateTest(input);
      res.status(201).json(test);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      if (err instanceof Error && err.message.includes("No questions")) {
        return res.status(400).json({ message: err.message });
      }
      throw err;
    }
  });

  app.get(api.tests.get.path, async (req, res) => {
    const id = Number(req.params.id);
    const test = await storage.getTest(id);
    if (!test) return res.status(404).json({ message: "Test not found" });
    res.json(test);
  });

  app.post(api.tests.submit.path, async (req, res) => {
    const id = Number(req.params.id);
    try {
      const input = api.tests.submit.input.parse(req.body);
      const test = await storage.submitTest(id, input);
      res.json(test);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  // --- STATS ---

  app.get(api.stats.get.path, async (req, res) => {
    const stats = await storage.getStats();
    res.json(stats);
  });

  // Seed data on startup
  await storage.seedDatabase();

  return httpServer;
}
