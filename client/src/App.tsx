import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import Home from "@/pages/home";
import QuestionsPage from "@/pages/questions";
import AddQuestionPage from "@/pages/add-question";
import CreateTestPage from "@/pages/create-test";
import TestRunnerPage from "@/pages/test-runner";
import TestResultsPage from "@/pages/test-results";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/questions" component={QuestionsPage} />
      <Route path="/add" component={AddQuestionPage} />
      <Route path="/test/create" component={CreateTestPage} />
      <Route path="/test/run/:id" component={TestRunnerPage} />
      <Route path="/test/results/:id" component={TestResultsPage} />
      
      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
