import { Layout } from "@/components/layout";
import { useGenerateTest } from "@/hooks/use-tests";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormDescription,
  FormMessage
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import { Card } from "@/components/ui/card";
import { Loader2, Play, Settings2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";

// Schema for the form (similar to API input but adapted for UI)
const createTestSchema = z.object({
  mode: z.enum(["all", "due", "wrong_only"]),
  subject: z.string().optional(),
  questionCount: z.number().min(1).max(50),
  timeLimit: z.number().min(1).max(60), // In minutes for UI, converted to seconds for API
});

type FormValues = z.infer<typeof createTestSchema>;

export default function CreateTestPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const generateMutation = useGenerateTest();

  // Parse query params for default mode
  const searchParams = new URLSearchParams(window.location.search);
  const defaultMode = (searchParams.get("mode") as "all" | "due" | "wrong_only") || "all";

  const form = useForm<FormValues>({
    resolver: zodResolver(createTestSchema),
    defaultValues: {
      mode: defaultMode,
      subject: "",
      questionCount: 10,
      timeLimit: 15, // minutes
    },
  });

  // Effect to update form if URL param changes (e.g. navigation)
  useEffect(() => {
    form.setValue("mode", defaultMode);
  }, [defaultMode, form]);

  const onSubmit = async (data: FormValues) => {
    try {
      const result = await generateMutation.mutateAsync({
        ...data,
        timeLimit: data.timeLimit * 60, // convert minutes to seconds
      });
      setLocation(`/test/run/${result.id}`);
    } catch (error: any) {
      toast({
        title: "Error creating test",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-gray-900">Start New Session</h1>
          <p className="text-muted-foreground mt-1">Configure your practice test settings.</p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-xl shadow-gray-200/50 p-6 md:p-8">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              
              <FormField
                control={form.control}
                name="mode"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormLabel className="text-base font-semibold">Study Mode</FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        className="grid grid-cols-1 md:grid-cols-3 gap-4"
                      >
                        <FormItem>
                          <FormControl>
                            <RadioGroupItem value="all" className="peer sr-only" />
                          </FormControl>
                          <FormLabel className="flex flex-col items-center justify-between rounded-xl border-2 border-muted bg-transparent p-4 hover:bg-gray-50 peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 cursor-pointer transition-all">
                            <Settings2 className="mb-3 h-6 w-6 text-gray-500 peer-data-[state=checked]:text-primary" />
                            <span className="text-sm font-semibold">Everything</span>
                            <span className="text-xs text-center text-muted-foreground mt-1">Random mix of all questions</span>
                          </FormLabel>
                        </FormItem>

                        <FormItem>
                          <FormControl>
                            <RadioGroupItem value="due" className="peer sr-only" />
                          </FormControl>
                          <FormLabel className="flex flex-col items-center justify-between rounded-xl border-2 border-muted bg-transparent p-4 hover:bg-gray-50 peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 cursor-pointer transition-all">
                            <Play className="mb-3 h-6 w-6 text-gray-500 peer-data-[state=checked]:text-primary" />
                            <span className="text-sm font-semibold">Due for Review</span>
                            <span className="text-xs text-center text-muted-foreground mt-1">Spaced repetition queue</span>
                          </FormLabel>
                        </FormItem>

                        <FormItem>
                          <FormControl>
                            <RadioGroupItem value="wrong_only" className="peer sr-only" />
                          </FormControl>
                          <FormLabel className="flex flex-col items-center justify-between rounded-xl border-2 border-muted bg-transparent p-4 hover:bg-gray-50 peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 cursor-pointer transition-all">
                            <Settings2 className="mb-3 h-6 w-6 text-gray-500 peer-data-[state=checked]:text-primary" />
                            <span className="text-sm font-semibold">Mistakes</span>
                            <span className="text-xs text-center text-muted-foreground mt-1">Only questions you got wrong</span>
                          </FormLabel>
                        </FormItem>
                      </RadioGroup>
                    </FormControl>
                  </FormItem>
                )}
              />

              <div className="grid md:grid-cols-2 gap-8">
                <FormField
                  control={form.control}
                  name="questionCount"
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex justify-between items-center mb-2">
                        <FormLabel>Number of Questions</FormLabel>
                        <span className="text-sm font-mono bg-gray-100 px-2 py-1 rounded-md">{field.value}</span>
                      </div>
                      <FormControl>
                        <Slider
                          min={1}
                          max={50}
                          step={1}
                          defaultValue={[field.value]}
                          onValueChange={(vals) => field.onChange(vals[0])}
                          className="py-4"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="timeLimit"
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex justify-between items-center mb-2">
                        <FormLabel>Time Limit (Minutes)</FormLabel>
                        <span className="text-sm font-mono bg-gray-100 px-2 py-1 rounded-md">{field.value}m</span>
                      </div>
                      <FormControl>
                        <Slider
                          min={1}
                          max={60}
                          step={1}
                          defaultValue={[field.value]}
                          onValueChange={(vals) => field.onChange(vals[0])}
                          className="py-4"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="subject"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Subject Filter (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="Leave empty for all subjects" {...field} />
                    </FormControl>
                    <FormDescription>Specific subject to practice.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button 
                type="submit" 
                size="lg" 
                className="w-full text-lg h-12 shadow-lg shadow-primary/25"
                disabled={generateMutation.isPending}
              >
                {generateMutation.isPending ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Generating Test...
                  </>
                ) : (
                  "Start Test"
                )}
              </Button>
            </form>
          </Form>
        </div>
      </div>
    </Layout>
  );
}
