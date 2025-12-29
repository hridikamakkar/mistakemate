import { useTest } from "@/hooks/use-tests";
import { useRoute, Link } from "wouter";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CheckCircle2, XCircle, Home, RefreshCw, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

export default function TestResultsPage() {
  const [, params] = useRoute("/test/results/:id");
  const testId = Number(params?.id);
  const { data: test, isLoading } = useTest(testId);

  if (isLoading || !test) return (
    <div className="flex h-screen items-center justify-center">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const correctCount = test.items.filter((i: any) => i.isCorrect).length;
  const score = Math.round((correctCount / test.totalQuestions) * 100);
  
  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Score Header */}
        <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-xl shadow-gray-200/50 text-center">
          <p className="text-muted-foreground font-medium mb-2">Session Complete</p>
          <h1 className="text-5xl md:text-7xl font-display font-bold text-gray-900 mb-4">
            {score}%
          </h1>
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 rounded-full text-sm font-medium text-gray-700">
            <span>{correctCount} Correct</span>
            <span className="w-1 h-1 bg-gray-400 rounded-full" />
            <span>{test.totalQuestions - correctCount} Wrong</span>
          </div>

          <div className="flex justify-center gap-4 mt-8">
            <Link href="/">
              <Button variant="outline" className="gap-2">
                <Home className="w-4 h-4" />
                Dashboard
              </Button>
            </Link>
            <Link href="/test/create?mode=wrong_only">
              <Button className="gap-2 shadow-lg shadow-primary/20">
                <RefreshCw className="w-4 h-4" />
                Retry Wrong Only
              </Button>
            </Link>
          </div>
        </div>

        {/* Detailed Breakdown */}
        <div>
          <h2 className="text-lg font-bold mb-4 px-2">Question Breakdown</h2>
          <div className="grid gap-4">
            {test.items.map((item: any, idx: number) => (
              <div 
                key={item.id}
                className={cn(
                  "p-4 rounded-xl border flex items-start gap-4 transition-all",
                  item.isCorrect ? "bg-white border-gray-100" : "bg-red-50/30 border-red-100"
                )}
              >
                <div className={cn(
                  "mt-1 w-6 h-6 rounded-full flex items-center justify-center shrink-0",
                  item.isCorrect ? "text-green-600 bg-green-100" : "text-red-600 bg-red-100"
                )}>
                  {item.isCorrect ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                      Question {idx + 1}
                    </span>
                    <span className="text-xs text-gray-300">•</span>
                    <span className="text-xs text-gray-500">{item.question.subject}</span>
                  </div>
                  <p className="text-gray-900 font-medium mb-2">{item.question.questionText}</p>
                  
                  {!item.isCorrect && (
                    <div className="mt-3 p-3 bg-white rounded-lg border border-gray-100 text-sm text-gray-600">
                      <span className="font-semibold text-gray-900 mr-2">Answer:</span>
                      {item.question.answerText}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
