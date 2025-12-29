import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { type InsertQuestion } from "@shared/schema";
import { z } from "zod";

// Fetch list of questions with optional filters
export function useQuestions(filters?: { subject?: string; topic?: string; due?: boolean }) {
  return useQuery({
    queryKey: [api.questions.list.path, filters],
    queryFn: async () => {
      // Build query params
      const params: Record<string, string> = {};
      if (filters?.subject) params.subject = filters.subject;
      if (filters?.topic) params.topic = filters.topic;
      if (filters?.due) params.due = "true";

      const queryString = new URLSearchParams(params).toString();
      const url = `${api.questions.list.path}?${queryString}`;
      
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch questions");
      
      // We manually parse here because the schema is array of any in manifest 
      // but we know it matches the db schema
      return await res.json();
    },
  });
}

// Fetch single question
export function useQuestion(id: number) {
  return useQuery({
    queryKey: [api.questions.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.questions.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch question");
      return await res.json();
    },
    enabled: !!id,
  });
}

// Create new question
export function useCreateQuestion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertQuestion) => {
      const validated = api.questions.create.input.parse(data);
      const res = await fetch(api.questions.create.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      
      if (!res.ok) {
        if (res.status === 400) {
          const error = api.questions.create.responses[400].parse(await res.json());
          throw new Error(error.message);
        }
        throw new Error("Failed to create question");
      }
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.questions.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.stats.get.path] });
    },
  });
}

// Update question
export function useUpdateQuestion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: number } & Partial<InsertQuestion>) => {
      const url = buildUrl(api.questions.update.path, { id });
      const res = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
        credentials: "include",
      });

      if (!res.ok) throw new Error("Failed to update question");
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.questions.list.path] });
    },
  });
}

// Delete question
export function useDeleteQuestion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.questions.delete.path, { id });
      const res = await fetch(url, { method: "DELETE", credentials: "include" });
      if (!res.ok) throw new Error("Failed to delete question");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.questions.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.stats.get.path] });
    },
  });
}
