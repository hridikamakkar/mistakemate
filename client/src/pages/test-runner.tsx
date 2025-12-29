import { useEffect, useState } from "react";
import { useTest, useSubmitTest } from "@/hooks/use-tests";
import { useRoute, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card } from "@/components/ui/card";
import { 
  CheckCircle2, 
  XCircle, 
  Flag, 
  Clock, 
  ChevronRight,
  AlertTriangle,
  Eye
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

export default function TestRunnerPage() {
  const [, params] = useRoute("/test/run/:id");
  const [, setLocation] = useLocation();
  const testId = Number(params?.id);
  
  const { data: test, isLoading, error } = useTest(testId);
  const submitMutation = useSubmitTest();

  // Local state for the test session
  const [currentIdx, setCurrentIdx] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [answers, setAnswers] = useState<Record<number, boolean>>({}); // questionId -> isCorrect
  const [completed, setCompleted] = useState(false);

  // Initialize timer when test loads
  useEffect(() => {
    if (test && !timeLeft) {
      setTimeLeft(test.timeLimit);
    }
  }, [test]);

  // Timer countdown
  useEffect(() => {
    if (timeLeft > 0 && !completed) {
      const timer = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
      return () => clearInterval(timer);
    } else if (timeLeft === 0 && test && !completed) {
      // Auto-submit logic or alert could go here
    }
  }, [timeLeft, completed, test]);

  // Handle errors or missing test
  if (error) return <div className="p-8 text-center">Test not found</div>;
  if (isLoading || !test) return (
    <div className="flex h-screen items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-muted-foreground font-medium">Preparing your test...</p>
      </div>
    </div>
  );

  const currentItem = test.items[currentIdx];
  const totalQuestions = test.items.length;
  const progress = ((currentIdx) / totalQuestions) * 100;

  // Format time MM:SS
  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleAnswer = (isCorrect: boolean) => {
    setAnswers(prev => ({ ...prev, [currentItem.questionId]: isCorrect }));
    
    // Slight delay before moving next for better UX
    setTimeout(() => {
      if (currentIdx < totalQuestions - 1) {
        setCurrentIdx(prev => prev + 1);
        setShowAnswer(false);
      } else {
        finishTest({ ...answers, [currentItem.questionId]: isCorrect });
      }
    }, 300);
  };

  const finishTest = async (finalAnswers: Record<number, boolean>) => {
    setCompleted(true);
    const formattedAnswers = Object.entries(finalAnswers).map(([qId, isCorrect]) => ({
      questionId: Number(qId),
      isCorrect
    }));

    try {
      await submitMutation.mutateAsync({ 
        id: testId, 
        answers: formattedAnswers 
      });
      setLocation(`/test/results/${testId}`);
    } catch (err) {
      console.error("Failed to submit", err);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header with Timer and Progress */}
      <div className="sticky top-0 z-10 bg-white border-b shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="font-display font-bold text-lg text-primary">MistakeMate</span>
            <div className="h-6 w-px bg-gray-200" />
            <span className="text-sm font-medium text-muted-foreground">
              Question {currentIdx + 1} of {totalQuestions}
            </span>
          </div>
          
          <div className={cn(
            "flex items-center gap-2 px-3 py-1.5 rounded-full font-mono font-medium",
            timeLeft < 60 ? "bg-red-100 text-red-600" : "bg-gray-100 text-gray-700"
          )}>
            <Clock className="w-4 h-4" />
            {formatTime(timeLeft)}
          </div>
        </div>
        <Progress value={progress} className="h-1" />
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-3xl mx-auto w-full p-4 md:p-8 flex flex-col justify-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentItem.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="w-full"
          >
            {/* Question Card */}
            <Card className="p-6 md:p-10 shadow-xl shadow-black/5 border-gray-100 bg-white mb-6">
              <div className="flex items-center gap-2 mb-6">
                <span className="px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 text-xs font-bold uppercase tracking-wider">
                  {currentItem.question.subject}
                </span>
                <span className="text-xs text-muted-foreground">
                  {currentItem.question.topic}
                </span>
              </div>
              
              <h2 className="text-xl md:text-2xl font-medium leading-relaxed text-gray-900 mb-8">
                {currentItem.question.questionText}
              </h2>

              {!showAnswer ? (
                <div className="flex justify-center py-8">
                  <Button 
                    size="lg" 
                    variant="outline"
                    className="gap-2 border-primary/20 text-primary hover:text-primary hover:bg-primary/5"
                    onClick={() => setShowAnswer(true)}
                  >
                    <Eye className="w-5 h-5" />
                    Reveal Answer
                  </Button>
                </div>
              ) : (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="bg-gray-50 rounded-xl p-6 border border-gray-100"
                >
                  <p className="font-semibold text-sm text-muted-foreground mb-2">ANSWER:</p>
                  <p className="text-gray-900 leading-relaxed whitespace-pre-wrap">
                    {currentItem.question.answerText}
                  </p>
                </motion.div>
              )}
            </Card>

            {/* Controls */}
            {showAnswer && (
              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center animate-in fade-in slide-in-from-bottom-4 duration-500">
                <Button 
                  size="lg" 
                  className="w-full sm:w-auto min-w-[160px] gap-2 bg-red-100 text-red-700 hover:bg-red-200 border-red-200"
                  variant="outline"
                  onClick={() => handleAnswer(false)}
                >
                  <XCircle className="w-5 h-5" />
                  Got it Wrong
                </Button>
                
                <Button 
                  size="lg" 
                  className="w-full sm:w-auto min-w-[160px] gap-2 bg-green-100 text-green-700 hover:bg-green-200 border-green-200"
                  variant="outline"
                  onClick={() => handleAnswer(true)}
                >
                  <CheckCircle2 className="w-5 h-5" />
                  Got it Right
                </Button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer Tools */}
      <div className="p-4 text-center">
        <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-orange-500">
          <Flag className="w-4 h-4 mr-2" />
          Flag this question
        </Button>
      </div>
    </div>
  );
}
