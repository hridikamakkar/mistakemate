import { Layout } from "@/components/layout";
import { useQuestions, useDeleteQuestion } from "@/hooks/use-questions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { 
  MoreHorizontal, 
  Search, 
  Trash2, 
  Filter, 
  Loader2,
  Plus
} from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { type Question } from "@shared/schema";

export default function QuestionsPage() {
  const [search, setSearch] = useState("");
  const { data: questions, isLoading } = useQuestions();
  const deleteMutation = useDeleteQuestion();
  const { toast } = useToast();

  const filteredQuestions = questions?.filter((q: Question) => 
    q.questionText.toLowerCase().includes(search.toLowerCase()) ||
    q.subject.toLowerCase().includes(search.toLowerCase()) ||
    q.topic.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this question?")) {
      try {
        await deleteMutation.mutateAsync(id);
        toast({ title: "Question deleted", description: "Successfully removed from your bank." });
      } catch (error) {
        toast({ title: "Error", description: "Could not delete question.", variant: "destructive" });
      }
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold text-gray-900">Question Bank</h1>
            <p className="text-muted-foreground mt-1">Manage and review your collection of questions.</p>
          </div>
          <Link href="/add">
            <Button className="shadow-lg shadow-primary/20 gap-2">
              <Plus className="w-4 h-4" />
              Add Question
            </Button>
          </Link>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-4 border-b flex flex-col sm:flex-row gap-4 items-center justify-between bg-gray-50/50">
            <div className="relative w-full sm:w-96">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input 
                placeholder="Search questions, subjects..." 
                className="pl-9 bg-white"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Button variant="outline" size="sm" className="gap-2 hidden sm:flex">
              <Filter className="w-4 h-4" />
              Filters
            </Button>
          </div>

          <div className="relative overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[150px]">Subject</TableHead>
                  <TableHead className="w-[150px]">Topic</TableHead>
                  <TableHead>Question</TableHead>
                  <TableHead className="w-[100px] text-center">Stats</TableHead>
                  <TableHead className="w-[150px]">Next Review</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-32 text-center">
                      <div className="flex flex-col items-center justify-center text-muted-foreground">
                        <Loader2 className="w-6 h-6 animate-spin mb-2" />
                        Loading questions...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : filteredQuestions?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                      No questions found. Try adding some!
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredQuestions?.map((question: Question) => (
                    <TableRow key={question.id} className="group hover:bg-gray-50/50">
                      <TableCell className="font-medium text-primary">
                        {question.subject}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {question.topic}
                      </TableCell>
                      <TableCell className="max-w-md truncate">
                        {question.questionText}
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-2 text-xs font-medium">
                          <span className="text-green-600">{question.correctCount}</span>
                          <span className="text-gray-300">/</span>
                          <span className="text-red-500">{question.wrongCount}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {format(new Date(question.nextReviewAt), 'MMM d, yyyy')}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem 
                              className="text-red-600 focus:text-red-600 focus:bg-red-50"
                              onClick={() => handleDelete(question.id)}
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </Layout>
  );
}
