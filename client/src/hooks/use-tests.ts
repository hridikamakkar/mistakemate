import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { type GenerateTestRequest, type SubmitTestRequest } from "@shared/schema";

// Generate a new test
export function useGenerateTest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: GenerateTestRequest) => {
      const validated = api.tests.generate.input.parse(data);
      const res = await fetch(api.tests.generate.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to generate test");
      }
      return await res.json();
    },
    onSuccess: (data) => {
      // Pre-populate cache with the new test
      queryClient.setQueryData([api.tests.get.path, data.id], data);
    },
  });
}

// Fetch a specific test (for runner/results)
export function useTest(id: number) {
  return useQuery({
    queryKey: [api.tests.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.tests.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch test");
      return await res.json();
    },
    enabled: !!id && !isNaN(id),
  });
}

// Submit test results
export function useSubmitTest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, answers }: { id: number } & SubmitTestRequest) => {
      const url = buildUrl(api.tests.submit.path, { id });
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
        credentials: "include",
      });

      if (!res.ok) throw new Error("Failed to submit test");
      return await res.json();
    },
    onSuccess: (data, variables) => {
      // Invalidate the test so we get fresh data with results
      queryClient.invalidateQueries({ queryKey: [api.tests.get.path, variables.id] });
      queryClient.invalidateQueries({ queryKey: [api.stats.get.path] });
      queryClient.invalidateQueries({ queryKey: [api.questions.list.path] });
    },
  });
}
