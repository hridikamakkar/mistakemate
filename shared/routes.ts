import { z } from 'zod';
import { insertQuestionSchema } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  questions: {
    list: {
      method: 'GET' as const,
      path: '/api/questions',
      input: z.object({
        subject: z.string().optional(),
        topic: z.string().optional(),
        due: z.boolean().optional(), // Filter by nextReviewAt <= now
      }).optional(),
      responses: {
        200: z.array(z.any()), // Frontend will infer type from schema.ts
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/questions',
      input: insertQuestionSchema,
      responses: {
        201: z.any(), // Returns created Question
        400: errorSchemas.validation,
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/questions/:id',
      responses: {
        200: z.any(),
        404: errorSchemas.notFound,
      },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/questions/:id',
      input: insertQuestionSchema.partial(),
      responses: {
        200: z.any(),
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/questions/:id',
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  tests: {
    generate: {
      method: 'POST' as const,
      path: '/api/tests/generate',
      input: z.object({
        subject: z.string().optional(),
        topic: z.string().optional(),
        questionCount: z.number().min(1).max(50),
        timeLimit: z.number().min(60), // minimum 1 minute
        mode: z.enum(["all", "due", "wrong_only"]).default("all"),
      }),
      responses: {
        201: z.any(), // Returns TestWithItems
        400: errorSchemas.validation,
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/tests/:id',
      responses: {
        200: z.any(), // Returns TestWithItems
        404: errorSchemas.notFound,
      },
    },
    submit: {
      method: 'POST' as const,
      path: '/api/tests/:id/submit',
      input: z.object({
        answers: z.array(z.object({
          questionId: z.number(),
          isCorrect: z.boolean(),
        })),
      }),
      responses: {
        200: z.any(), // Returns updated Test
        404: errorSchemas.notFound,
      },
    },
  },
  stats: {
    get: {
      method: 'GET' as const,
      path: '/api/stats',
      responses: {
        200: z.object({
          totalQuestions: z.number(),
          dueQuestions: z.number(),
          totalTestsTaken: z.number(),
          masteryRate: z.number(),
        }),
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
