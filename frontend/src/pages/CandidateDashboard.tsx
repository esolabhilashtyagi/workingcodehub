import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import { ClipboardList, Clock, CheckCircle, Play, Code2, LogOut, ArrowLeft, Timer, Database, FileQuestion, Brain, Layers, Send, Save, History, AlertTriangle, ChevronDown, ChevronUp, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Editor from "@monaco-editor/react";
import { 
  getCandidateAssessments, 
  getAssessment,
  fetchProblem,
  submitAssessmentSolution,
  saveAssessmentDraft,
  runCode,
  getSubmissionHistory,
  getQuestionTestCases,
  autoSubmitAssessment,
  getDataset,
  User, 
  Assessment,
  QuestionType,
  SubmissionHistory
} from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

const QUESTION_TYPE_ICONS: Record<QuestionType, any> = {
  dsa: Code2,
  sql: Database,
  mcq: FileQuestion,
  data_science: Brain,
  backend: Layers,
  frontend: Layers,
  agent: Brain
};

const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  dsa: "DSA/Coding",
  sql: "SQL Query",
  mcq: "MCQ",
  data_science: "Data Science",
  backend: "Backend",
  frontend: "Frontend",
  agent: "Agent/Chatbot"
};

const LANGUAGE_OPTIONS: Record<QuestionType, { value: string; label: string }[]> = {
  dsa: [
    { value: 'python', label: 'Python 3' },
    { value: 'javascript', label: 'JavaScript' },
    { value: 'cpp', label: 'C++' },
    { value: 'java', label: 'Java' }
  ],
  sql: [{ value: 'sql', label: 'SQL' }],
  mcq: [],
  data_science: [{ value: 'python', label: 'Python 3' }],
  backend: [
    { value: 'python', label: 'Python' },
    { value: 'javascript', label: 'Node.js' },
    { value: 'java', label: 'Java' }
  ],
  frontend: [
    { value: 'javascript', label: 'JavaScript' },
    { value: 'typescript', label: 'TypeScript' }
  ],
  agent: [
    { value: 'python', label: 'Python' },
    { value: 'javascript', label: 'JavaScript' }
  ]
};

export default function CandidateDashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [selectedAssessment, setSelectedAssessment] = useState<any>(null);
  const [currentQuestion, setCurrentQuestion] = useState<any>(null);
  const [currentQuestionDetails, setCurrentQuestionDetails] = useState<any>(null);
  const [testCases, setTestCases] = useState<any>(null);
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("python");
  const [selectedMcqOption, setSelectedMcqOption] = useState<string>("");
  const [output, setOutput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'list' | 'assessment' | 'solve' | 'history'>('list');
  const [timeSpent, setTimeSpent] = useState(0);
  const [totalTimeRemaining, setTotalTimeRemaining] = useState<number | null>(null);
  const [showTestCases, setShowTestCases] = useState(true);
  const [submissionHistory, setSubmissionHistory] = useState<SubmissionHistory[]>([]);
  const [selectedSubmission, setSelectedSubmission] = useState<SubmissionHistory | null>(null);
  const [isSubmissionViewOpen, setIsSubmissionViewOpen] = useState(false);
  const [datasetContent, setDatasetContent] = useState<string | null>(null);
  const [showDataset, setShowDataset] = useState(false);
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const autoSaveRef = useRef<NodeJS.Timeout | null>(null);
  const assessmentTimerRef = useRef<NodeJS.Timeout | null>(null);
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
      loadHistory(parsed.id);
    } else {
      setLocation("/auth");
    }
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (autoSaveRef.current) clearInterval(autoSaveRef.current);
      if (assessmentTimerRef.current) clearInterval(assessmentTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (totalTimeRemaining !== null && totalTimeRemaining > 0 && selectedAssessment) {
      assessmentTimerRef.current = setInterval(() => {
        setTotalTimeRemaining(prev => {
          if (prev === null) return null;
          if (prev <= 1) {
            handleAutoSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => {
        if (assessmentTimerRef.current) clearInterval(assessmentTimerRef.current);
      };
    }
  }, [selectedAssessment?.id]);

  const loadAssessments = async (email: string) => {
    setLoading(true);
    const data = await getCandidateAssessments(email);
    setAssessments(data);
    setLoading(false);
  };

  const loadHistory = async (userId: string) => {
    const data = await getSubmissionHistory(userId, { limit: 50 });
    setSubmissionHistory(data.submissions || []);
  };

  const handleLogout = () => {
    localStorage.removeItem("user");
    setLocation("/auth");
  };

  const handleAutoSubmit = async () => {
    if (!user || !selectedAssessment) return;
    
    toast({
      title: "Time's Up!",
      description: "Auto-submitting your assessment...",
      variant: "destructive"
    });

    await autoSubmitAssessment(selectedAssessment.id, user.id, { code, language });
    
    if (timerRef.current) clearInterval(timerRef.current);
    if (autoSaveRef.current) clearInterval(autoSaveRef.current);
    if (assessmentTimerRef.current) clearInterval(assessmentTimerRef.current);
    
    setView('list');
    setSelectedAssessment(null);
    setCurrentQuestion(null);
    if (user) loadAssessments(user.email);
  };

  const openAssessment = async (assessmentId: string) => {
    const data = await getAssessment(assessmentId);
    if (data) {
      setSelectedAssessment(data);
      if (data.time_limit_minutes) {
        setTotalTimeRemaining(data.time_limit_minutes * 60);
      }
      setView('assessment');
    }
  };

  const startQuestion = async (question: any) => {
    setCurrentQuestion(question);
    setTestCases(null);
    setDatasetContent(null);
    
    const questionType = question.question_type || question.type || 'dsa';
    const questionId = question.question_id || question.id;
    
    if (questionType === 'dsa' && questionId) {
      const details = await fetchProblem(questionId);
      setCurrentQuestionDetails(details);
      const starterCodeMap = details?.starterCode as Record<string, string> | undefined;
      const starterCode = starterCodeMap?.[language] || getDefaultCode(language, questionType);
      setCode(starterCode);
    } else {
      setCurrentQuestionDetails(question);
      setCode(getDefaultCode(language, questionType));
    }

    if (questionId && ['dsa', 'sql', 'backend', 'frontend'].includes(questionType)) {
      const tcData = await getQuestionTestCases(questionId);
      if (tcData) {
        setTestCases(tcData);
      }
    }

    if (questionType === 'data_science' && question.dataset_url) {
      const dataset = await getDataset(question.dataset_url);
      if (dataset?.content) {
        setDatasetContent(dataset.content);
      }
    }
    
    const existingSubmission = selectedAssessment.submissions?.find(
      (s: any) => s.question_id === questionId || s.question_id === question.id
    );
    
    if (existingSubmission) {
      if (existingSubmission.code) setCode(existingSubmission.code);
      if (existingSubmission.language) setLanguage(existingSubmission.language);
      if (existingSubmission.selected_option) setSelectedMcqOption(existingSubmission.selected_option);
    }
    
    setOutput("");
    setTimeSpent(0);
    startTimeRef.current = Date.now();
    
    timerRef.current = setInterval(() => {
      setTimeSpent(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 1000);
    
    autoSaveRef.current = setInterval(() => {
      handleAutoSave();
    }, 30000);
    
    setView('solve');
  };

  const getDefaultCode = (lang: string, type: QuestionType) => {
    if (type === 'sql') {
      return '-- Write your SQL query here\nSELECT * FROM table_name;';
    }
    if (type === 'data_science') {
      return '# Data Science Challenge\nimport pandas as pd\nimport numpy as np\nfrom sklearn.model_selection import train_test_split\n\n# Load dataset\ndf = pd.read_csv("dataset.csv")\n\n# Your solution here\n';
    }
    
    const defaults: Record<string, string> = {
      python: '# Write your solution here\n\ndef solution():\n    pass\n',
      javascript: '// Write your solution here\n\nfunction solution() {\n    \n}\n',
      cpp: '// Write your solution here\n#include <iostream>\nusing namespace std;\n\nint main() {\n    return 0;\n}\n',
      java: '// Write your solution here\npublic class Solution {\n    public static void main(String[] args) {\n        \n    }\n}\n'
    };
    return defaults[lang] || defaults.python;
  };

  const handleAutoSave = useCallback(async () => {
    if (!user || !selectedAssessment || !currentQuestion) return;
    
    const questionId = currentQuestion.question_id || currentQuestion.id;
    const questionType = currentQuestion.question_type || currentQuestion.type || 'dsa';
    
    await saveAssessmentDraft(
      selectedAssessment.id,
      questionId,
      user.id,
      questionType === 'mcq' 
        ? { selectedOption: selectedMcqOption }
        : { code, language }
    );

    toast({
      title: "Draft Saved",
      description: "Your progress has been auto-saved",
    });
  }, [user, selectedAssessment, currentQuestion, code, language, selectedMcqOption]);

  const handleRun = async () => {
    setIsRunning(true);
    setOutput("Running...");
    
    const result = await runCode(language, code, currentQuestionDetails?.exampleTestcases || "");
    setOutput(result.output || result.message || "No output");
    setIsRunning(false);
  };

  const handleSubmit = async () => {
    if (!user || !selectedAssessment || !currentQuestion) return;
    
    setIsRunning(true);
    setOutput("Submitting...");
    
    const questionId = currentQuestion.question_id || currentQuestion.id;
    const questionType = currentQuestion.question_type || currentQuestion.type || 'dsa';
    const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
    
    let answer: any = { type: questionType };
    
    if (questionType === 'mcq') {
      answer.selectedOption = selectedMcqOption;
    } else if (questionType === 'sql') {
      answer.query = code;
    } else {
      answer.code = code;
      answer.language = language;
    }
    
    const result = await submitAssessmentSolution(
      selectedAssessment.id,
      questionId,
      user.id,
      answer,
      elapsed
    );
    
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (autoSaveRef.current) {
      clearInterval(autoSaveRef.current);
      autoSaveRef.current = null;
    }
    
    if (result.error) {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    } else {
      const status = result.status || 'Submitted';
      toast({ 
        title: status === "Accepted" ? "Accepted!" : status, 
        description: status === "Accepted" 
          ? `Your solution passed! Score: ${result.score || 0}` 
          : "Your answer has been submitted",
        variant: status === "Accepted" ? "default" : "destructive"
      });
      
      const updatedAssessment = await getAssessment(selectedAssessment.id);
      setSelectedAssessment(updatedAssessment);
      loadHistory(user.id);
    }
    
    setOutput(result.status || "Submitted");
    setIsRunning(false);
  };

  const goBackToAssessment = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (autoSaveRef.current) {
      clearInterval(autoSaveRef.current);
      autoSaveRef.current = null;
    }
    setView('assessment');
    setCurrentQuestion(null);
    setCurrentQuestionDetails(null);
    setSelectedMcqOption("");
    setTestCases(null);
    setDatasetContent(null);
  };

  const viewSubmissionCode = (submission: SubmissionHistory) => {
    setSelectedSubmission(submission);
    setIsSubmissionViewOpen(true);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const formatTimeExtended = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (mins < 60) return `${mins}m ${secs}s`;
    const hrs = Math.floor(mins / 60);
    return `${hrs}h ${mins % 60}m`;
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "Easy": return "bg-green-500/10 text-green-500";
      case "Medium": return "bg-yellow-500/10 text-yellow-500";
      case "Hard": return "bg-red-500/10 text-red-500";
      default: return "bg-gray-500/10 text-gray-500";
    }
  };

  const getTypeColor = (type: QuestionType) => {
    switch (type) {
      case "dsa": return "bg-blue-500/10 text-blue-500";
      case "sql": return "bg-purple-500/10 text-purple-500";
      case "mcq": return "bg-orange-500/10 text-orange-500";
      case "data_science": return "bg-pink-500/10 text-pink-500";
      case "backend": return "bg-cyan-500/10 text-cyan-500";
      case "frontend": return "bg-emerald-500/10 text-emerald-500";
      case "agent": return "bg-indigo-500/10 text-indigo-500";
      default: return "bg-gray-500/10 text-gray-500";
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed": return <Badge className="bg-green-500/10 text-green-500">Completed</Badge>;
      case "in_progress": return <Badge className="bg-yellow-500/10 text-yellow-500">In Progress</Badge>;
      case "Accepted": return <Badge className="bg-green-500/10 text-green-500">Accepted</Badge>;
      case "Wrong Answer": return <Badge className="bg-red-500/10 text-red-500">Wrong Answer</Badge>;
      case "Runtime Error": return <Badge className="bg-orange-500/10 text-orange-500">Runtime Error</Badge>;
      default: return <Badge className="bg-gray-500/10 text-gray-500">{status || 'Pending'}</Badge>;
    }
  };

  const isQuestionSolved = (questionId: string) => {
    return selectedAssessment?.submissions?.some(
      (s: any) => (s.question_id === questionId) && s.status === "Accepted"
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const questionType = (currentQuestion?.question_type || currentQuestion?.type || 'dsa') as QuestionType;

  if (view === 'solve' && currentQuestion) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <header className="border-b border-border/50 bg-card/50 backdrop-blur-xl sticky top-0 z-50">
          <div className="container mx-auto px-4 h-14 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm" onClick={goBackToAssessment} data-testid="button-back">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <span className="font-medium">{currentQuestion.title || currentQuestion.problem_title}</span>
              <Badge className={getTypeColor(questionType)}>
                {QUESTION_TYPE_LABELS[questionType]}
              </Badge>
              <Badge className={getDifficultyColor(currentQuestion.difficulty)}>
                {currentQuestion.difficulty}
              </Badge>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Timer className="w-4 h-4" />
                <span className="font-mono" data-testid="text-timer">{formatTime(timeSpent)}</span>
              </div>
              {totalTimeRemaining !== null && (
                <div className={`flex items-center gap-2 px-3 py-1 rounded-lg ${totalTimeRemaining < 300 ? 'bg-destructive/20 text-destructive animate-pulse' : 'bg-yellow-500/20 text-yellow-500'}`}>
                  <AlertTriangle className="w-4 h-4" />
                  <span className="font-mono font-bold" data-testid="text-total-timer">{formatTime(totalTimeRemaining)}</span>
                </div>
              )}
              {questionType !== 'mcq' && LANGUAGE_OPTIONS[questionType]?.length > 1 && (
                <select 
                  className="px-3 py-1.5 rounded-md border bg-background text-sm"
                  value={language}
                  onChange={(e) => {
                    setLanguage(e.target.value);
                    setCode(getDefaultCode(e.target.value, questionType));
                  }}
                  data-testid="select-language"
                >
                  {LANGUAGE_OPTIONS[questionType].map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              )}
            </div>
          </div>
        </header>

        <div className="flex-1 flex">
          <div className="w-1/2 border-r border-border overflow-y-auto">
            <div className="p-6">
              <h2 className="text-xl font-bold mb-4">{currentQuestionDetails?.title || currentQuestion.title}</h2>
              <div 
                className="prose prose-invert max-w-none"
                dangerouslySetInnerHTML={{ __html: currentQuestionDetails?.description || currentQuestion.description || 'No description available.' }}
              />
              
              {questionType === 'mcq' && currentQuestion.mcq_options && (
                <div className="mt-6 space-y-3">
                  <h3 className="font-semibold">Select your answer:</h3>
                  {currentQuestion.mcq_options.map((option: any) => (
                    <div 
                      key={option.id}
                      className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                        selectedMcqOption === option.id 
                          ? 'border-primary bg-primary/10' 
                          : 'border-border hover:border-primary/50'
                      }`}
                      onClick={() => setSelectedMcqOption(option.id)}
                      data-testid={`option-${option.id}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          selectedMcqOption === option.id ? 'border-primary' : 'border-muted-foreground'
                        }`}>
                          {selectedMcqOption === option.id && (
                            <div className="w-2.5 h-2.5 rounded-full bg-primary" />
                          )}
                        </div>
                        <span>{option.text}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {testCases && testCases.visible_test_cases?.length > 0 && (
                <div className="mt-6">
                  <button 
                    className="flex items-center gap-2 font-semibold text-lg mb-3"
                    onClick={() => setShowTestCases(!showTestCases)}
                  >
                    {showTestCases ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    Test Cases ({testCases.visible_test_cases.length} visible, {testCases.hidden_test_cases_count} hidden)
                  </button>
                  {showTestCases && (
                    <div className="space-y-3">
                      {testCases.visible_test_cases.map((tc: any, idx: number) => (
                        <div key={idx} className="p-4 bg-muted/50 rounded-lg space-y-2">
                          <div className="flex justify-between items-center">
                            <Badge variant="secondary">Test Case {idx + 1}</Badge>
                          </div>
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <p className="text-muted-foreground mb-1">Input:</p>
                              <pre className="p-2 bg-background rounded font-mono text-xs">{tc.input}</pre>
                            </div>
                            <div>
                              <p className="text-muted-foreground mb-1">Expected Output:</p>
                              <pre className="p-2 bg-background rounded font-mono text-xs">{tc.expected_output}</pre>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {datasetContent && (
                <div className="mt-6">
                  <button 
                    className="flex items-center gap-2 font-semibold text-lg mb-3"
                    onClick={() => setShowDataset(!showDataset)}
                  >
                    {showDataset ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    Dataset Preview
                  </button>
                  {showDataset && (
                    <div className="p-4 bg-muted/50 rounded-lg">
                      <pre className="text-xs font-mono overflow-auto max-h-64">{datasetContent.slice(0, 2000)}</pre>
                      {datasetContent.length > 2000 && <p className="text-muted-foreground mt-2">...truncated</p>}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="w-1/2 flex flex-col">
            {questionType !== 'mcq' ? (
              <>
                <div className="flex-1">
                  <Editor
                    height="100%"
                    theme="vs-dark"
                    language={questionType === 'sql' ? 'sql' : language === 'cpp' ? 'cpp' : language}
                    value={code}
                    onChange={(val) => setCode(val || "")}
                    options={{
                      minimap: { enabled: false },
                      fontSize: 14,
                      fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                      padding: { top: 20 },
                      scrollBeyondLastLine: false,
                      automaticLayout: true,
                      tabSize: 4,
                      wordWrap: "on",
                    }}
                  />
                </div>

                <div className="h-48 border-t border-border">
                  <div className="flex items-center justify-between px-4 py-2 bg-muted/30">
                    <span className="text-sm font-medium">Output</span>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={handleAutoSave} data-testid="button-save">
                        <Save className="w-4 h-4 mr-1" />
                        Save
                      </Button>
                      {questionType !== 'sql' && (
                        <Button size="sm" variant="outline" onClick={handleRun} disabled={isRunning} data-testid="button-run">
                          <Play className="w-4 h-4 mr-1" />
                          Run
                        </Button>
                      )}
                      <Button size="sm" onClick={handleSubmit} disabled={isRunning} data-testid="button-submit">
                        <Send className="w-4 h-4 mr-1" />
                        Submit
                      </Button>
                    </div>
                  </div>
                  <pre className="p-4 text-sm font-mono overflow-auto h-32" data-testid="text-output">
                    {output || "Click 'Run' to execute your code or 'Submit' to submit your answer"}
                  </pre>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center">
                <Button size="lg" onClick={handleSubmit} disabled={!selectedMcqOption || isRunning} data-testid="button-submit-mcq">
                  <Send className="w-5 h-5 mr-2" />
                  Submit Answer
                </Button>
              </div>
            )}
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
              <Button variant="ghost" onClick={() => { 
                setView('list'); 
                if (assessmentTimerRef.current) clearInterval(assessmentTimerRef.current);
              }} data-testid="button-back-list">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <h1 className="text-xl font-bold">{selectedAssessment.title}</h1>
              {getStatusBadge(selectedAssessment.status)}
            </div>
            {totalTimeRemaining !== null && (
              <div className={`flex items-center gap-2 px-4 py-2 rounded-lg ${totalTimeRemaining < 300 ? 'bg-destructive/20 animate-pulse' : 'bg-destructive/10'}`}>
                <Clock className={`w-5 h-5 ${totalTimeRemaining < 300 ? 'text-destructive' : 'text-destructive'}`} />
                <span className={`font-mono font-bold ${totalTimeRemaining < 300 ? 'text-destructive' : 'text-destructive'}`}>
                  {formatTime(totalTimeRemaining)}
                </span>
                {totalTimeRemaining < 300 && <span className="text-sm text-destructive ml-2">Time running out!</span>}
              </div>
            )}
          </div>
        </header>

        <main className="container mx-auto px-4 py-8">
          <div className="grid gap-4">
            {selectedAssessment.questions?.map((q: any, idx: number) => {
              const qId = q.question_id || q.id;
              const qType = (q.question_type || q.type || 'dsa') as QuestionType;
              const solved = isQuestionSolved(qId);
              const Icon = QUESTION_TYPE_ICONS[qType] || Code2;
              
              return (
                <Card 
                  key={idx} 
                  className={`hover:border-primary/50 transition-colors ${solved ? 'border-green-500/50' : ''}`}
                  data-testid={`card-question-${qId}`}
                >
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        {solved ? (
                          <CheckCircle className="w-6 h-6 text-green-500" />
                        ) : (
                          <Icon className="w-6 h-6 text-muted-foreground" />
                        )}
                        <div>
                          <h3 className="text-lg font-semibold">{q.title || q.problem_title}</h3>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge className={getTypeColor(qType)}>
                              {QUESTION_TYPE_LABELS[qType]}
                            </Badge>
                            <Badge className={getDifficultyColor(q.difficulty)}>
                              {q.difficulty}
                            </Badge>
                            {q.points && (
                              <Badge variant="outline">{q.points} pts</Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      <Button 
                        onClick={() => startQuestion(q)}
                        variant={solved ? "outline" : "default"}
                        data-testid={`button-solve-${qId}`}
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
        <Tabs defaultValue="assessments" className="space-y-6">
          <TabsList>
            <TabsTrigger value="assessments">My Assessments</TabsTrigger>
            <TabsTrigger value="history">Submission History</TabsTrigger>
          </TabsList>

          <TabsContent value="assessments" className="space-y-6">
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
                      <p className="text-2xl font-bold" data-testid="text-completed-assessments">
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
                      <p className="text-2xl font-bold" data-testid="text-pending-assessments">
                        {assessments.filter(a => a.status === "pending").length}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {assessments.length === 0 ? (
              <Card className="p-12 text-center">
                <ClipboardList className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No assessments assigned</h3>
                <p className="text-muted-foreground">You will see assessments here once a recruiter assigns them to you</p>
              </Card>
            ) : (
              <div className="grid gap-4">
                {assessments.map(a => (
                  <Card 
                    key={a.id} 
                    className="hover:border-primary/50 transition-colors cursor-pointer"
                    onClick={() => openAssessment(a.id)}
                    data-testid={`card-assessment-${a.id}`}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <ClipboardList className="w-8 h-8 text-primary" />
                          <div>
                            <h3 className="text-lg font-semibold">{a.title}</h3>
                            <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                              {a.recruiter_name && <span>From: {a.recruiter_name}</span>}
                              <span>{a.question_count} questions</span>
                              {a.time_limit_minutes && <span>Time: {a.time_limit_minutes} min</span>}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          {getStatusBadge(a.status)}
                          <Button>
                            {a.status === "completed" ? "View Results" : "Start"}
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <History className="w-5 h-5" />
                  Recent Submissions
                </CardTitle>
              </CardHeader>
              <CardContent>
                {submissionHistory.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No submissions yet</p>
                ) : (
                  <div className="space-y-3">
                    {submissionHistory.map(sub => (
                      <div key={sub.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                        <div className="flex items-center gap-4">
                          <div className="p-2 rounded-lg bg-muted">
                            {QUESTION_TYPE_ICONS[sub.question_type] ? 
                              <Code2 className="w-5 h-5" /> : 
                              <Code2 className="w-5 h-5" />
                            }
                          </div>
                          <div>
                            <p className="font-medium">{sub.assessment_title}</p>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Badge className={getTypeColor(sub.question_type)} variant="secondary">
                                {QUESTION_TYPE_LABELS[sub.question_type] || sub.question_type}
                              </Badge>
                              <span>Score: {sub.score}</span>
                              <span>Time: {formatTimeExtended(sub.time_spent_seconds)}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          {getStatusBadge(sub.status)}
                          {sub.code && (
                            <Button size="sm" variant="outline" onClick={() => viewSubmissionCode(sub)}>
                              <Eye className="w-4 h-4 mr-1" />
                              View Code
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      <Dialog open={isSubmissionViewOpen} onOpenChange={setIsSubmissionViewOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>Submission Details</DialogTitle>
          </DialogHeader>
          {selectedSubmission && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge className={getTypeColor(selectedSubmission.question_type)}>
                    {QUESTION_TYPE_LABELS[selectedSubmission.question_type]}
                  </Badge>
                  {getStatusBadge(selectedSubmission.status)}
                </div>
                <div className="text-sm text-muted-foreground">
                  Score: {selectedSubmission.score} | Time: {formatTimeExtended(selectedSubmission.time_spent_seconds)}
                </div>
              </div>
              {selectedSubmission.code && (
                <div className="border rounded-lg overflow-hidden">
                  <div className="bg-muted px-4 py-2 text-sm font-medium">
                    {selectedSubmission.language || 'Code'}
                  </div>
                  <Editor
                    height="400px"
                    theme="vs-dark"
                    language={selectedSubmission.language || 'python'}
                    value={selectedSubmission.code}
                    options={{
                      readOnly: true,
                      minimap: { enabled: false },
                      fontSize: 14,
                    }}
                  />
                </div>
              )}
              {selectedSubmission.query && (
                <div className="border rounded-lg overflow-hidden">
                  <div className="bg-muted px-4 py-2 text-sm font-medium">SQL Query</div>
                  <pre className="p-4 bg-background font-mono text-sm overflow-auto">{selectedSubmission.query}</pre>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
