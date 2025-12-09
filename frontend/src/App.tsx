import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { Navbar } from "@/components/Navbar";
import ProblemList from "@/pages/ProblemList";
import ProblemSolve from "@/pages/ProblemSolve";
import Leaderboard from "@/pages/Leaderboard";
import Contest from "@/pages/Contest";
import Auth from "@/pages/Auth";
import RecruiterDashboard from "@/pages/RecruiterDashboard";
import CandidateDashboard from "@/pages/CandidateDashboard";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={ProblemList} />
      <Route path="/problem/:id" component={ProblemSolve} />
      <Route path="/leaderboard" component={Leaderboard} />
      <Route path="/contest" component={Contest} />
      <Route path="/auth" component={Auth} />
      <Route path="/recruiter" component={RecruiterDashboard} />
      <Route path="/candidate" component={CandidateDashboard} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <div className="min-h-screen bg-background text-foreground font-sans">
        <Navbar />
        <Router />
        <Toaster />
      </div>
    </QueryClientProvider>
  );
}

export default App;
