import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { ClipboardList, Clock, CheckCircle, Play, Code2, LogOut, ArrowLeft, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  getCandidateAssessments, 
  getAssessment,
  fetchProblem,
  submitAssessmentSolution,
  runCode,
  User, 
  Assessment 
} from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

export default function CandidateDashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [selectedAssessment, setSelectedAssessment] = useState<any>(null);
  const [currentProblem, setCurrentProblem] = useState<any>(null);
  const [currentProblemDetails, setCurrentProblemDetails] = useState<any>(null);
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("python");
  const [output, setOutput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'list' | 'assessment' | 'solve'>('list');
  const [timeSpent, setTimeSpent] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    const stored = localStorage.getItem("user");
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed.role !== "candidate") {
        setLocation("/recruiter");
        return;
      }
      setUser(parsed);
      loadAssessments(parsed.email);
    } else {
      setLocation("/auth");
    }
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const loadAssessments = async (email: string) => {
    setLoading(true);
    const data = await getCandidateAssessments(email);
    setAssessments(data);
    setLoading(false);
  };

  const handleLogout = () => {
    localStorage.removeItem("user");
    setLocation("/auth");
  };

  const openAssessment = async (assessmentId: number) => {
    const data = await getAssessment(assessmentId);
    if (data) {
      setSelectedAssessment(data);
      setView('assessment');
    }
  };

  const startProblem = async (question: any) => {
    setCurrentProblem(question);
    const details = await fetchProblem(question.problem_id);
    setCurrentProblemDetails(details);
    
    const existingSubmission = selectedAssessment.submissions?.find(
      (s: any) => s.problem_id === question.problem_id
    );
    
    if (existingSubmission) {
      setCode(existingSubmission.code);
      setLanguage(existingSubmission.language);
    } else {
      const starterCode = details?.starterCode as Record<string, string> | undefined;
      setCode(starterCode?.[language] || getDefaultCode(language));
    }
    
    setOutput("");
    setTimeSpent(0);
    startTimeRef.current = Date.now();
    
    timerRef.current = setInterval(() => {
      setTimeSpent(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 1000);
    
    setView('solve');
  };

  const getDefaultCode = (lang: string) => {
    const defaults: Record<string, string> = {
      python: '# Write your solution here\n\ndef solution():\n    pass\n',
      javascript: '// Write your solution here\n\nfunction solution() {\n    \n}\n',
      cpp: '// Write your solution here\n#include <iostream>\nusing namespace std;\n\nint main() {\n    return 0;\n}\n',
      java: '// Write your solution here\npublic class Solution {\n    public static void main(String[] args) {\n        \n    }\n}\n'
    };
    return defaults[lang] || defaults.python;
  };

  const handleRun = async () => {
    setIsRunning(true);
    setOutput("Running...");
    
    const result = await runCode(language, code, currentProblemDetails?.exampleTestcases || "");
    setOutput(result.output || result.message || "No output");
    setIsRunning(false);
  };

  const handleSubmit = async () => {
    if (!user || !selectedAssessment || !currentProblem) return;
    
    setIsRunning(true);
    setOutput("Submitting...");
    
    const runResult = await runCode(language, code, currentProblemDetails?.exampleTestcases || "");
    const status = runResult.status === "success" ? "Accepted" : "Wrong Answer";
    
    const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
    
    const result = await submitAssessmentSolution(
      selectedAssessment.id,
      currentProblem.problem_id,
      user.id,
      code,
      language,
      status,
      elapsed
    );
    
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    
    if (result.error) {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    } else {
      toast({ 
        title: status === "Accepted" ? "Accepted!" : "Wrong Answer", 
        description: status === "Accepted" ? "Your solution passed all test cases" : "Please try again",
        variant: status === "Accepted" ? "default" : "destructive"
      });
      
      const updatedAssessment = await getAssessment(selectedAssessment.id);
      setSelectedAssessment(updatedAssessment);
    }
    
    setOutput(runResult.output || runResult.message || "No output");
    setIsRunning(false);
  };

  const goBackToAssessment = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setView('assessment');
    setCurrentProblem(null);
    setCurrentProblemDetails(null);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "Easy": return "bg-green-500/10 text-green-500";
      case "Medium": return "bg-yellow-500/10 text-yellow-500";
      case "Hard": return "bg-red-500/10 text-red-500";
      default: return "bg-gray-500/10 text-gray-500";
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed": return <Badge className="bg-green-500/10 text-green-500">Completed</Badge>;
      case "in_progress": return <Badge className="bg-yellow-500/10 text-yellow-500">In Progress</Badge>;
      default: return <Badge className="bg-gray-500/10 text-gray-500">Pending</Badge>;
    }
  };

  const isProblemSolved = (problemId: string) => {
    return selectedAssessment?.submissions?.some(
      (s: any) => s.problem_id === problemId && s.status === "Accepted"
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (view === 'solve' && currentProblem && currentProblemDetails) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <header className="border-b border-border/50 bg-card/50 backdrop-blur-xl sticky top-0 z-50">
          <div className="container mx-auto px-4 h-14 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm" onClick={goBackToAssessment} data-testid="button-back">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <span className="font-medium">{currentProblem.problem_title}</span>
              <Badge className={getDifficultyColor(currentProblem.difficulty)}>
                {currentProblem.difficulty}
              </Badge>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Timer className="w-4 h-4" />
                <span className="font-mono" data-testid="text-timer">{formatTime(timeSpent)}</span>
              </div>
              <select 
                className="px-3 py-1.5 rounded-md border bg-background text-sm"
                value={language}
                onChange={(e) => {
                  setLanguage(e.target.value);
                  setCode(currentProblemDetails?.starterCode?.[e.target.value] || getDefaultCode(e.target.value));
                }}
                data-testid="select-language"
              >
                <option value="python">Python</option>
                <option value="javascript">JavaScript</option>
                <option value="cpp">C++</option>
                <option value="java">Java</option>
              </select>
            </div>
          </div>
        </header>

        <div className="flex-1 flex">
          <div className="w-1/2 border-r border-border overflow-y-auto p-6">
            <h2 className="text-xl font-bold mb-4">{currentProblemDetails.title}</h2>
            <div 
              className="prose prose-invert max-w-none"
              dangerouslySetInnerHTML={{ __html: currentProblemDetails.description }}
            />
          </div>

          <div className="w-1/2 flex flex-col">
            <div className="flex-1 p-4">
              <textarea
                className="w-full h-full bg-card border rounded-lg p-4 font-mono text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Write your code here..."
                data-testid="textarea-code"
              />
            </div>

            <div className="h-48 border-t border-border">
              <div className="flex items-center justify-between px-4 py-2 bg-muted/30">
                <span className="text-sm font-medium">Output</span>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={handleRun} disabled={isRunning} data-testid="button-run">
                    <Play className="w-4 h-4 mr-1" />
                    Run
                  </Button>
                  <Button size="sm" onClick={handleSubmit} disabled={isRunning} data-testid="button-submit">
                    <CheckCircle className="w-4 h-4 mr-1" />
                    Submit
                  </Button>
                </div>
              </div>
              <pre className="p-4 text-sm font-mono overflow-auto h-32" data-testid="text-output">
                {output || "Click 'Run' to execute your code"}
              </pre>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'assessment' && selectedAssessment) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b border-border/50 bg-card/50 backdrop-blur-xl sticky top-0 z-50">
          <div className="container mx-auto px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" onClick={() => setView('list')} data-testid="button-back-list">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <h1 className="text-xl font-bold">{selectedAssessment.title}</h1>
              {getStatusBadge(selectedAssessment.status)}
            </div>
          </div>
        </header>

        <main className="container mx-auto px-4 py-8">
          <div className="grid gap-4">
            {selectedAssessment.questions?.map((q: any, idx: number) => {
              const solved = isProblemSolved(q.problem_id);
              return (
                <Card 
                  key={idx} 
                  className={`hover:border-primary/50 transition-colors ${solved ? 'border-green-500/50' : ''}`}
                  data-testid={`card-question-${q.problem_id}`}
                >
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        {solved ? (
                          <CheckCircle className="w-6 h-6 text-green-500" />
                        ) : (
                          <Code2 className="w-6 h-6 text-muted-foreground" />
                        )}
                        <div>
                          <h3 className="text-lg font-semibold">{q.problem_title}</h3>
                          <Badge className={getDifficultyColor(q.difficulty)}>{q.difficulty}</Badge>
                        </div>
                      </div>
                      <Button 
                        onClick={() => startProblem(q)}
                        variant={solved ? "outline" : "default"}
                        data-testid={`button-solve-${q.problem_id}`}
                      >
                        {solved ? "Review" : "Solve"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold">Candidate Dashboard</h1>
            <Badge variant="outline" className="text-primary">{user?.name}</Badge>
          </div>
          <Button variant="ghost" onClick={handleLogout} data-testid="button-logout">
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-lg bg-primary/10">
                  <ClipboardList className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Assessments</p>
                  <p className="text-2xl font-bold" data-testid="text-total-assessments">{assessments.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-lg bg-green-500/10">
                  <CheckCircle className="w-6 h-6 text-green-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Completed</p>
                  <p className="text-2xl font-bold" data-testid="text-completed">
                    {assessments.filter(a => a.status === "completed").length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-lg bg-yellow-500/10">
                  <Clock className="w-6 h-6 text-yellow-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Pending</p>
                  <p className="text-2xl font-bold" data-testid="text-pending">
                    {assessments.filter(a => a.status !== "completed").length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <h2 className="text-2xl font-bold mb-6">Your Assessments</h2>

        {assessments.length === 0 ? (
          <Card className="p-12 text-center">
            <ClipboardList className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No assessments assigned</h3>
            <p className="text-muted-foreground">You'll see assessments here when a recruiter assigns them to you</p>
          </Card>
        ) : (
          <div className="space-y-4">
            {assessments.map(assessment => (
              <Card 
                key={assessment.id} 
                className="hover:border-primary/50 transition-colors cursor-pointer"
                onClick={() => openAssessment(assessment.id)}
                data-testid={`card-assessment-${assessment.id}`}
              >
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold">{assessment.title}</h3>
                        {getStatusBadge(assessment.status)}
                      </div>
                      <div className="flex items-center gap-6 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <ClipboardList className="w-4 h-4" />
                          {assessment.question_count || 0} questions
                        </span>
                        {assessment.recruiter_name && (
                          <span>From: {assessment.recruiter_name}</span>
                        )}
                        <span>
                          {new Date(assessment.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    <Button variant="outline" data-testid={`button-start-${assessment.id}`}>
                      {assessment.status === "completed" ? "Review" : "Start"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
