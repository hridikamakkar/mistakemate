import { Layout } from "@/components/layout";
import { useCreateQuestion } from "@/hooks/use-questions";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertQuestionSchema } from "@shared/schema";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { Loader2, ArrowLeft } from "lucide-react";
import { Link } from "wouter";

export default function AddQuestionPage() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const createMutation = useCreateQuestion();

  const form = useForm<z.infer<typeof insertQuestionSchema>>({
    resolver: zodResolver(insertQuestionSchema),
    defaultValues: {
      subject: "",
      topic: "",
      questionText: "",
      answerText: "",
    },
  });

  const onSubmit = async (data: z.infer<typeof insertQuestionSchema>) => {
    try {
      await createMutation.mutateAsync(data);
      toast({
        title: "Success",
        description: "Question added to your bank!",
      });
      setLocation("/questions");
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Something went wrong",
        variant: "destructive",
      });
    }
  };

  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-4 mb-8">
          <Link href="/questions">
            <Button variant="ghost" size="icon" className="rounded-full">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-display font-bold text-gray-900">Add New Question</h1>
            <p className="text-muted-foreground">Add a difficult question to your spaced repetition queue.</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-xl shadow-gray-200/50 p-6 md:p-8">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid sm:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="subject"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Subject</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Mathematics" {...field} className="bg-gray-50/50" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="topic"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Topic</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Calculus" {...field} className="bg-gray-50/50" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="questionText"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Question</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="What is the derivative of..." 
                        className="min-h-[120px] bg-gray-50/50 resize-y font-medium"
                        {...field} 
                      />
                    </FormControl>
                    <FormDescription>The question you got wrong or want to practice.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="answerText"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Correct Answer</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="The answer is..." 
                        className="min-h-[120px] bg-gray-50/50 resize-y"
                        {...field} 
                      />
                    </FormControl>
                    <FormDescription>Detailed explanation or solution.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="pt-4 flex justify-end gap-3">
                <Link href="/questions">
                  <Button variant="outline" type="button">Cancel</Button>
                </Link>
                <Button 
                  type="submit" 
                  disabled={createMutation.isPending}
                  className="min-w-[120px] shadow-lg shadow-primary/20"
                >
                  {createMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Question"
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </div>
    </Layout>
  );
}
