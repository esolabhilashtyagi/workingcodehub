import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Plus, Users, ClipboardList, BarChart3, Clock, CheckCircle, XCircle, LogOut, Download, Code, Database, Brain, FileQuestion, Layers, Upload, Trash2, Eye, TrendingUp, Award, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  fetchProblems,
  fetchQuestions,
  createQuestion,
  createAssessment, 
  getRecruiterAssessments, 
  getAssessmentReport,
  downloadAssessmentReport,
  getDetailedAnalytics,
  getDatasets,
  uploadDataset,
  deleteDataset,
  compareCandidates,
  generateSQLQuestion,
  User, 
  Problem,
  Question,
  QuestionType,
  Assessment,
  Dataset,
  CandidateComparison

} from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

const QUESTION_TYPE_ICONS: Record<QuestionType, any> = {
  dsa: Code,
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

export default function RecruiterDashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [selectedQuestions, setSelectedQuestions] = useState<{ id: string; type: QuestionType; title: string; difficulty: string; points?: number }[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState<QuestionType | "">("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isCreateQuestionOpen, setIsCreateQuestionOpen] = useState(false);
  const [isUploadDatasetOpen, setIsUploadDatasetOpen] = useState(false);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [assessmentTitle, setAssessmentTitle] = useState("");
  const [candidateEmail, setCandidateEmail] = useState("");
  const [timeLimitMinutes, setTimeLimitMinutes] = useState<number>(60);
  const [selectedReport, setSelectedReport] = useState<any>(null);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("assessments");
  const [selectedForComparison, setSelectedForComparison] = useState<string[]>([]);
  const [comparisonResults, setComparisonResults] = useState<CandidateComparison[]>([]);

  const [newQuestion, setNewQuestion] = useState<Partial<Question> & { test_cases?: any[] }>({
    type: 'dsa',
    difficulty: 'Medium',
    title: '',
    description: '',
    category: '',
    tags: [],
    time_limit_minutes: 30,
    points: 100,
    test_cases: [],
    mcq_options: [],
    correct_answer: '',
    dataset_url: ''
  });

  const [newDataset, setNewDataset] = useState({
    name: '',
    content: '',
    file_type: 'csv',
    description: ''
  });

  const [newTestCase, setNewTestCase] = useState({
    input: '',
    expected_output: '',
    is_hidden: false
  });

  const [newMcqOption, setNewMcqOption] = useState({
    text: '',
    is_correct: false
  });

  // SQLAI states
  const [isSQLAIOpen, setIsSQLAIOpen] = useState(false);
  const [sqlaiPrompt, setSqlaiPrompt] = useState('');
  const [sqlaiEngine, setSqlaiEngine] = useState<'postgres' | 'mysql' | 'bigquery' | 'snowflake'>('postgres');
  const [sqlaiDifficulty, setSqlaiDifficulty] = useState<'easy' | 'intermediate' | 'hard'>('intermediate');
  const [generatingSQL, setGeneratingSQL] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("user");
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed.role !== "recruiter") {
        setLocation("/candidate");
        return;
      }
      setUser(parsed);
      loadData(parsed.id);
    } else {
      setLocation("/auth");
    }
  }, []);

  const loadData = async (recruiterId: string) => {
    setLoading(true);
    const [problemsData, questionsData, assessmentsData, datasetsData, analyticsData] = await Promise.all([
      fetchProblems({ limit: 100 }),
      fetchQuestions({ created_by: recruiterId }),
      getRecruiterAssessments(recruiterId),
      getDatasets(recruiterId),
      getDetailedAnalytics(recruiterId)
    ]);
    setProblems(problemsData);
    setQuestions(questionsData);
    setAssessments(assessmentsData);
    setDatasets(datasetsData);
    setAnalytics(analyticsData);
    setLoading(false);
  };

  const handleLogout = () => {
    localStorage.removeItem("user");
    setLocation("/auth");
  };

  const toggleQuestion = (q: { id: string; type: QuestionType; title: string; difficulty: string }) => {
    if (selectedQuestions.find(sq => sq.id === q.id)) {
      setSelectedQuestions(selectedQuestions.filter(sq => sq.id !== q.id));
    } else {
      setSelectedQuestions([...selectedQuestions, { ...q, points: 100 }]);
    }
  };

  const handleCreateAssessment = async () => {
    if (!user || !assessmentTitle || !candidateEmail || selectedQuestions.length === 0) {
      toast({ title: "Error", description: "Please fill all fields and select at least one question", variant: "destructive" });
      return;
    }

    const result = await createAssessment({
      recruiterId: user.id,
      title: assessmentTitle,
      candidateEmail,
      questions: selectedQuestions,
      timeLimitMinutes
    });
    
    if (result.error) {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    } else {
      toast({ title: "Success", description: "Assessment created and sent to candidate" });
      setIsCreateOpen(false);
      setAssessmentTitle("");
      setCandidateEmail("");
      setSelectedQuestions([]);
      setTimeLimitMinutes(60);
      loadData(user.id);
    }
  };

  const addTestCase = () => {
    if (!newTestCase.input && !newTestCase.expected_output) return;
    const cases = newQuestion.test_cases || [];
    setNewQuestion({
      ...newQuestion,
      test_cases: [...cases, { ...newTestCase, id: `tc_${Date.now()}` }]
    });
    setNewTestCase({ input: '', expected_output: '', is_hidden: false });
  };

  const removeTestCase = (index: number) => {
    const cases = [...(newQuestion.test_cases || [])];
    cases.splice(index, 1);
    setNewQuestion({ ...newQuestion, test_cases: cases });
  };

  const addMcqOption = () => {
    if (!newMcqOption.text) return;
    const options = newQuestion.mcq_options || [];
    const newOpt = { ...newMcqOption, id: `opt_${Date.now()}` };
    if (newOpt.is_correct) {
      setNewQuestion({ ...newQuestion, correct_answer: newOpt.id });
    }
    setNewQuestion({
      ...newQuestion,
      mcq_options: [...options, newOpt]
    });
    setNewMcqOption({ text: '', is_correct: false });
  };

  const removeMcqOption = (index: number) => {
    const options = [...(newQuestion.mcq_options || [])];
    options.splice(index, 1);
    setNewQuestion({ ...newQuestion, mcq_options: options });
  };

  const handleCreateQuestion = async () => {
    if (!user || !newQuestion.title || !newQuestion.description) {
      toast({ title: "Error", description: "Please fill all required fields", variant: "destructive" });
      return;
    }

    const result = await createQuestion({
      ...newQuestion,
      created_by: user.id
    });
    
    if (result.error) {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    } else {
      toast({ title: "Success", description: "Question created successfully" });
      setIsCreateQuestionOpen(false);
      setNewQuestion({
        type: 'dsa',
        difficulty: 'Medium',
        title: '',
        description: '',
        category: '',
        tags: [],
        time_limit_minutes: 30,
        points: 100,
        test_cases: [],
        mcq_options: [],
        correct_answer: '',
        dataset_url: ''
      });
      loadData(user.id);
    }
  };

  const handleGenerateSQLQuestion = async () => {
    if (!user || !sqlaiPrompt.trim()) {
      toast({ title: "Error", description: "Please provide a prompt for SQL generation", variant: "destructive" });
      return;
    }

    setGeneratingSQL(true);
    try {
      const result = await generateSQLQuestion({
        prompt: sqlaiPrompt,
        engine: sqlaiEngine,
        difficulty: sqlaiDifficulty,
        category: 'SQL Interview',
        points: 100,
        created_by: user.id
      });

      if (result.error) {
        toast({ title: "Error", description: result.error, variant: "destructive" });
      } else {
        toast({ title: "Success", description: "SQL question generated successfully!" });
        setIsSQLAIOpen(false);
        setSqlaiPrompt('');
        loadData(user.id);
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to generate SQL question", variant: "destructive" });
    } finally {
      setGeneratingSQL(false);
    }
  };

  const handleUploadDataset = async () => {
    if (!user || !newDataset.name || !newDataset.content) {
      toast({ title: "Error", description: "Please provide name and content", variant: "destructive" });
      return;
    }

    const result = await uploadDataset({
      ...newDataset,
      created_by: user.id
    });
    
    if (result.error) {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    } else {
      toast({ title: "Success", description: "Dataset uploaded successfully" });
      setIsUploadDatasetOpen(false);
      setNewDataset({ name: '', content: '', file_type: 'csv', description: '' });
      loadData(user.id);
    }
  };

  const handleDeleteDataset = async (id: string) => {
    const result = await deleteDataset(id);
    if (result.error) {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    } else {
      toast({ title: "Success", description: "Dataset deleted" });
      if (user) loadData(user.id);
    }
  };

  const viewReport = async (assessmentId: string) => {
    const report = await getAssessmentReport(assessmentId);
    if (report) {
      setSelectedReport(report);
      setIsReportOpen(true);
    }
  };

  const handleDownloadReport = async (assessmentId: string) => {
    try {
      await downloadAssessmentReport(assessmentId);
      toast({ title: "Success", description: "Report downloaded successfully" });
    } catch (error) {
      toast({ title: "Error", description: "Failed to download report", variant: "destructive" });
    }
  };

  const toggleComparisonSelection = (id: string) => {
    if (selectedForComparison.includes(id)) {
      setSelectedForComparison(selectedForComparison.filter(a => a !== id));
    } else {
      setSelectedForComparison([...selectedForComparison, id]);
    }
  };

  const handleCompare = async () => {
    if (selectedForComparison.length < 2) {
      toast({ title: "Error", description: "Select at least 2 candidates to compare", variant: "destructive" });
      return;
    }
    const result = await compareCandidates(selectedForComparison);
    setComparisonResults(result.candidates);
    setIsCompareOpen(true);
  };

  const allQuestions = [
    ...problems.map(p => ({ id: p.id, type: 'dsa' as QuestionType, title: p.title, difficulty: p.difficulty, source: 'leetcode' })),
    ...questions.map(q => ({ id: q.id, type: q.type, title: q.title, difficulty: q.difficulty, source: 'custom' }))
  ];

  const filteredQuestions = allQuestions.filter(q => {
    const matchesSearch = q.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDifficulty = !difficultyFilter || q.difficulty === difficultyFilter;
    const matchesType = !typeFilter || q.type === typeFilter;
    return matchesSearch && matchesDifficulty && matchesType;
  });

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
      default: return <Badge className="bg-gray-500/10 text-gray-500">Pending</Badge>;
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (mins >= 60) {
      const hrs = Math.floor(mins / 60);
      return `${hrs}h ${mins % 60}m`;
    }
    return `${mins}m ${secs}s`;
  };

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold">Recruiter Dashboard</h1>
            <Badge variant="outline" className="text-primary">{user?.name}</Badge>
          </div>
          <Button variant="ghost" onClick={handleLogout} data-testid="button-logout">
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-lg bg-primary/10">
                  <ClipboardList className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Assessments</p>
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
                    {analytics?.summary?.completed || 0}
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
                    {analytics?.summary?.pending || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-lg bg-blue-500/10">
                  <TrendingUp className="w-6 h-6 text-blue-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Avg Score</p>
                  <p className="text-2xl font-bold" data-testid="text-avg-score">
                    {analytics?.summary?.average_score || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-lg bg-purple-500/10">
                  <FileQuestion className="w-6 h-6 text-purple-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Questions</p>
                  <p className="text-2xl font-bold" data-testid="text-custom-questions">{questions.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <TabsList>
              <TabsTrigger value="assessments">Assessments</TabsTrigger>
              <TabsTrigger value="questions">Question Bank</TabsTrigger>
              <TabsTrigger value="datasets">Datasets</TabsTrigger>
              <TabsTrigger value="analytics">Analytics</TabsTrigger>
            </TabsList>
            
            <div className="flex gap-2">
              {activeTab === "assessments" && selectedForComparison.length >= 2 && (
                <Button variant="outline" onClick={handleCompare} data-testid="button-compare">
                  <Users className="w-4 h-4 mr-2" />
                  Compare ({selectedForComparison.length})
                </Button>
              )}
              
              {activeTab === "questions" && (
                <>
                  <Dialog open={isSQLAIOpen} onOpenChange={setIsSQLAIOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" data-testid="button-generate-sql">
                        <Brain className="w-4 h-4 mr-2" />
                        Generate SQL with AI
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl">
                      <DialogHeader>
                        <DialogTitle>Generate SQL Question with AI</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        <div className="space-y-2">
                          <Label>Prompt *</Label>
                          <textarea
                            className="w-full px-3 py-2 rounded-md border bg-background min-h-24"
                            placeholder="Describe the SQL question you want to generate...&#10;&#10;Example: Create an intermediate SQL interview question involving JOINs and GROUP BY"
                            value={sqlaiPrompt}
                            onChange={(e) => setSqlaiPrompt(e.target.value)}
                          />
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>SQL Engine</Label>
                            <select
                              className="w-full px-3 py-2 rounded-md border bg-background"
                              value={sqlaiEngine}
                              onChange={(e) => setSqlaiEngine(e.target.value as any)}
                            >
                              <option value="postgres">PostgreSQL</option>
                              <option value="mysql">MySQL</option>
                              <option value="bigquery">BigQuery</option>
                              <option value="snowflake">Snowflake</option>
                            </select>
                          </div>
                          <div className="space-y-2">
                            <Label>Difficulty</Label>
                            <select
                              className="w-full px-3 py-2 rounded-md border bg-background"
                              value={sqlaiDifficulty}
                              onChange={(e) => setSqlaiDifficulty(e.target.value as any)}
                            >
                              <option value="easy">Easy</option>
                              <option value="intermediate">Intermediate</option>
                              <option value="hard">Hard</option>
                            </select>
                          </div>
                        </div>
                        
                        <Button 
                          className="w-full" 
                          onClick={handleGenerateSQLQuestion}
                          disabled={generatingSQL || !sqlaiPrompt.trim()}
                        >
                          {generatingSQL ? "Generating..." : "Generate SQL Question"}
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                  
                  <Dialog open={isCreateQuestionOpen} onOpenChange={setIsCreateQuestionOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" data-testid="button-create-question">
                        <Plus className="w-4 h-4 mr-2" />
                        Create Question
                      </Button>
                    </DialogTrigger>
                  <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Create New Question</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label>Question Type</Label>
                          <select
                            className="w-full px-3 py-2 rounded-md border bg-background"
                            value={newQuestion.type}
                            onChange={(e) => setNewQuestion({ ...newQuestion, type: e.target.value as QuestionType })}
                            data-testid="select-question-type"
                          >
                            {Object.entries(QUESTION_TYPE_LABELS).map(([value, label]) => (
                              <option key={value} value={value}>{label}</option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-2">
                          <Label>Difficulty</Label>
                          <select
                            className="w-full px-3 py-2 rounded-md border bg-background"
                            value={newQuestion.difficulty}
                            onChange={(e) => setNewQuestion({ ...newQuestion, difficulty: e.target.value as any })}
                            data-testid="select-difficulty"
                          >
                            <option value="Easy">Easy</option>
                            <option value="Medium">Medium</option>
                            <option value="Hard">Hard</option>
                          </select>
                        </div>
                        <div className="space-y-2">
                          <Label>Points</Label>
                          <Input
                            type="number"
                            value={newQuestion.points}
                            onChange={(e) => setNewQuestion({ ...newQuestion, points: parseInt(e.target.value) })}
                            data-testid="input-points"
                          />
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <Label>Title *</Label>
                        <Input
                          placeholder="Question title"
                          value={newQuestion.title}
                          onChange={(e) => setNewQuestion({ ...newQuestion, title: e.target.value })}
                          data-testid="input-question-title"
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label>Description *</Label>
                        <textarea
                          className="w-full px-3 py-2 rounded-md border bg-background min-h-32"
                          placeholder="Question description (supports markdown)"
                          value={newQuestion.description}
                          onChange={(e) => setNewQuestion({ ...newQuestion, description: e.target.value })}
                          data-testid="textarea-question-description"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Category</Label>
                          <Input
                            placeholder="e.g., Arrays, Joins, Classification"
                            value={newQuestion.category}
                            onChange={(e) => setNewQuestion({ ...newQuestion, category: e.target.value })}
                            data-testid="input-category"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Time Limit (min)</Label>
                          <Input
                            type="number"
                            value={newQuestion.time_limit_minutes}
                            onChange={(e) => setNewQuestion({ ...newQuestion, time_limit_minutes: parseInt(e.target.value) })}
                            data-testid="input-time-limit"
                          />
                        </div>
                      </div>

                      {newQuestion.type === 'data_science' && (
                        <div className="space-y-2">
                          <Label>Dataset (select from uploaded datasets)</Label>
                          <select
                            className="w-full px-3 py-2 rounded-md border bg-background"
                            value={newQuestion.dataset_url}
                            onChange={(e) => setNewQuestion({ ...newQuestion, dataset_url: e.target.value })}
                          >
                            <option value="">No dataset</option>
                            {datasets.map(d => (
                              <option key={d.id} value={d.id}>{d.name}</option>
                            ))}
                          </select>
                        </div>
                      )}

                      {newQuestion.type === 'mcq' && (
                        <div className="space-y-4 p-4 border rounded-lg">
                          <Label className="text-lg font-semibold">MCQ Options</Label>
                          {(newQuestion.mcq_options || []).map((opt: any, idx: number) => (
                            <div key={idx} className="flex items-center gap-2 p-2 bg-muted/50 rounded">
                              <span className={`px-2 py-1 rounded text-xs ${opt.is_correct ? 'bg-green-500/20 text-green-500' : 'bg-gray-500/20'}`}>
                                {opt.is_correct ? 'Correct' : 'Option'}
                              </span>
                              <span className="flex-1">{opt.text}</span>
                              <Button size="sm" variant="ghost" onClick={() => removeMcqOption(idx)}>
                                <Trash2 className="w-4 h-4 text-destructive" />
                              </Button>
                            </div>
                          ))}
                          <div className="flex gap-2">
                            <Input
                              placeholder="Option text"
                              value={newMcqOption.text}
                              onChange={(e) => setNewMcqOption({ ...newMcqOption, text: e.target.value })}
                              className="flex-1"
                            />
                            <label className="flex items-center gap-2 text-sm">
                              <input
                                type="checkbox"
                                checked={newMcqOption.is_correct}
                                onChange={(e) => setNewMcqOption({ ...newMcqOption, is_correct: e.target.checked })}
                              />
                              Correct
                            </label>
                            <Button size="sm" onClick={addMcqOption}>Add</Button>
                          </div>
                        </div>
                      )}

                      {['dsa', 'sql', 'backend', 'frontend'].includes(newQuestion.type || '') && (
                        <div className="space-y-4 p-4 border rounded-lg">
                          <Label className="text-lg font-semibold">Test Cases</Label>
                          {(newQuestion.test_cases || []).map((tc: any, idx: number) => (
                            <div key={idx} className="p-3 bg-muted/50 rounded space-y-2">
                              <div className="flex justify-between items-center">
                                <Badge variant={tc.is_hidden ? "destructive" : "secondary"}>
                                  {tc.is_hidden ? 'Hidden' : 'Visible'}
                                </Badge>
                                <Button size="sm" variant="ghost" onClick={() => removeTestCase(idx)}>
                                  <Trash2 className="w-4 h-4 text-destructive" />
                                </Button>
                              </div>
                              <div className="grid grid-cols-2 gap-2 text-sm">
                                <div>
                                  <span className="text-muted-foreground">Input:</span>
                                  <pre className="bg-background p-2 rounded mt-1">{tc.input}</pre>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">Expected:</span>
                                  <pre className="bg-background p-2 rounded mt-1">{tc.expected_output}</pre>
                                </div>
                              </div>
                            </div>
                          ))}
                          <div className="space-y-2">
                            <div className="grid grid-cols-2 gap-2">
                              <Input
                                placeholder="Input"
                                value={newTestCase.input}
                                onChange={(e) => setNewTestCase({ ...newTestCase, input: e.target.value })}
                              />
                              <Input
                                placeholder="Expected output"
                                value={newTestCase.expected_output}
                                onChange={(e) => setNewTestCase({ ...newTestCase, expected_output: e.target.value })}
                              />
                            </div>
                            <div className="flex gap-2">
                              <label className="flex items-center gap-2 text-sm">
                                <input
                                  type="checkbox"
                                  checked={newTestCase.is_hidden}
                                  onChange={(e) => setNewTestCase({ ...newTestCase, is_hidden: e.target.checked })}
                                />
                                Hidden test case
                              </label>
                              <Button size="sm" onClick={addTestCase}>Add Test Case</Button>
                            </div>
                          </div>
                        </div>
                      )}

                      <Button className="w-full" onClick={handleCreateQuestion} data-testid="button-submit-question">
                        Create Question
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
                </>
              )}

              {activeTab === "datasets" && (
                <Dialog open={isUploadDatasetOpen} onOpenChange={setIsUploadDatasetOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" data-testid="button-upload-dataset">
                      <Upload className="w-4 h-4 mr-2" />
                      Upload Dataset
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>Upload Dataset</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Name</Label>
                          <Input
                            placeholder="Dataset name"
                            value={newDataset.name}
                            onChange={(e) => setNewDataset({ ...newDataset, name: e.target.value })}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>File Type</Label>
                          <select
                            className="w-full px-3 py-2 rounded-md border bg-background"
                            value={newDataset.file_type}
                            onChange={(e) => setNewDataset({ ...newDataset, file_type: e.target.value })}
                          >
                            <option value="csv">CSV</option>
                            <option value="json">JSON</option>
                          </select>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Description</Label>
                        <Input
                          placeholder="Dataset description"
                          value={newDataset.description}
                          onChange={(e) => setNewDataset({ ...newDataset, description: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Content (paste CSV or JSON data)</Label>
                        <textarea
                          className="w-full px-3 py-2 rounded-md border bg-background min-h-48 font-mono text-sm"
                          placeholder={newDataset.file_type === 'csv' 
                            ? "col1,col2,col3\nval1,val2,val3\n..." 
                            : '[\n  {"key": "value"},\n  ...\n]'}
                          value={newDataset.content}
                          onChange={(e) => setNewDataset({ ...newDataset, content: e.target.value })}
                        />
                      </div>
                      <Button className="w-full" onClick={handleUploadDataset}>
                        Upload Dataset
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              )}
              
              <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                <DialogTrigger asChild>
                  <Button data-testid="button-create-assessment">
                    <Plus className="w-4 h-4 mr-2" />
                    Create Assessment
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Create New Assessment</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-6 py-4">
                    <div className="grid grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="title">Assessment Title</Label>
                        <Input 
                          id="title" 
                          placeholder="e.g., Senior Backend Developer Test"
                          value={assessmentTitle}
                          onChange={(e) => setAssessmentTitle(e.target.value)}
                          data-testid="input-assessment-title"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email">Candidate Email</Label>
                        <Input 
                          id="email" 
                          type="email"
                          placeholder="candidate@example.com"
                          value={candidateEmail}
                          onChange={(e) => setCandidateEmail(e.target.value)}
                          data-testid="input-candidate-email"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="time">Time Limit (minutes)</Label>
                        <Input 
                          id="time" 
                          type="number"
                          value={timeLimitMinutes}
                          onChange={(e) => setTimeLimitMinutes(parseInt(e.target.value))}
                          data-testid="input-time-limit"
                        />
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <Label>Select Questions ({selectedQuestions.length} selected)</Label>
                        <div className="flex gap-2">
                          <Input 
                            placeholder="Search questions..."
                            className="w-48"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            data-testid="input-search-questions"
                          />
                          <select 
                            className="px-3 py-2 rounded-md border bg-background"
                            value={typeFilter}
                            onChange={(e) => setTypeFilter(e.target.value as QuestionType | "")}
                            data-testid="select-type-filter"
                          >
                            <option value="">All Types</option>
                            {Object.entries(QUESTION_TYPE_LABELS).map(([value, label]) => (
                              <option key={value} value={value}>{label}</option>
                            ))}
                          </select>
                          <select 
                            className="px-3 py-2 rounded-md border bg-background"
                            value={difficultyFilter}
                            onChange={(e) => setDifficultyFilter(e.target.value)}
                            data-testid="select-difficulty-filter"
                          >
                            <option value="">All Difficulties</option>
                            <option value="Easy">Easy</option>
                            <option value="Medium">Medium</option>
                            <option value="Hard">Hard</option>
                          </select>
                        </div>
                      </div>

                      {selectedQuestions.length > 0 && (
                        <div className="flex flex-wrap gap-2 p-3 bg-primary/5 rounded-lg">
                          {selectedQuestions.map(q => (
                            <Badge 
                              key={q.id} 
                              variant="secondary" 
                              className="cursor-pointer hover:bg-destructive/20"
                              onClick={() => toggleQuestion(q)}
                              data-testid={`badge-selected-${q.id}`}
                            >
                              {q.title} <XCircle className="w-3 h-3 ml-1" />
                            </Badge>
                          ))}
                        </div>
                      )}

                      <div className="border rounded-lg max-h-64 overflow-y-auto">
                        {filteredQuestions.map(q => {
                          const Icon = QUESTION_TYPE_ICONS[q.type] || Code;
                          return (
                            <div 
                              key={q.id}
                              className={`flex items-center justify-between p-3 border-b last:border-b-0 cursor-pointer hover:bg-muted/50 transition-colors ${
                                selectedQuestions.find(sq => sq.id === q.id) ? 'bg-primary/10' : ''
                              }`}
                              onClick={() => toggleQuestion(q)}
                              data-testid={`question-row-${q.id}`}
                            >
                              <div className="flex items-center gap-3">
                                <input 
                                  type="checkbox" 
                                  checked={!!selectedQuestions.find(sq => sq.id === q.id)}
                                  readOnly
                                  className="w-4 h-4"
                                />
                                <Icon className="w-4 h-4 text-muted-foreground" />
                                <span>{q.title}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge className={getTypeColor(q.type)} variant="secondary">
                                  {QUESTION_TYPE_LABELS[q.type]}
                                </Badge>
                                <Badge className={getDifficultyColor(q.difficulty)}>
                                  {q.difficulty}
                                </Badge>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <Button className="w-full" onClick={handleCreateAssessment} disabled={selectedQuestions.length === 0}>
                      Create Assessment ({selectedQuestions.length} questions)
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          <TabsContent value="assessments" className="space-y-4">
            {assessments.length === 0 ? (
              <Card className="p-12 text-center">
                <ClipboardList className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No assessments yet</h3>
                <p className="text-muted-foreground mb-4">Create your first assessment to get started</p>
              </Card>
            ) : (
              <div className="space-y-3">
                {assessments.map(a => (
                  <Card key={a.id} className="hover:border-primary/50 transition-colors">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <input
                            type="checkbox"
                            checked={selectedForComparison.includes(a.id)}
                            onChange={() => toggleComparisonSelection(a.id)}
                            className="w-4 h-4"
                            data-testid={`checkbox-compare-${a.id}`}
                          />
                          <div>
                            <h3 className="font-semibold">{a.title}</h3>
                            <p className="text-sm text-muted-foreground">{a.candidate_email}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          {getStatusBadge(a.status)}
                          <Badge variant="outline">{a.question_count} questions</Badge>
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => viewReport(a.id)} data-testid={`button-report-${a.id}`}>
                              <Eye className="w-4 h-4 mr-1" />
                              Report
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => handleDownloadReport(a.id)} data-testid={`button-download-${a.id}`}>
                              <Download className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="questions" className="space-y-4">
            <div className="flex gap-4 mb-4">
              <Input
                placeholder="Search questions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="max-w-xs"
              />
              <select 
                className="px-3 py-2 rounded-md border bg-background"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as QuestionType | "")}
              >
                <option value="">All Types</option>
                {Object.entries(QUESTION_TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
              <select 
                className="px-3 py-2 rounded-md border bg-background"
                value={difficultyFilter}
                onChange={(e) => setDifficultyFilter(e.target.value)}
              >
                <option value="">All Difficulties</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>

            <div className="grid gap-3">
              {filteredQuestions.slice(0, 50).map(q => {
                const Icon = QUESTION_TYPE_ICONS[q.type] || Code;
                return (
                  <Card key={q.id} className="hover:border-primary/30 transition-colors">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Icon className="w-5 h-5 text-muted-foreground" />
                          <div>
                            <h3 className="font-medium">{q.title}</h3>
                            <Badge variant="outline" className="text-xs">{q.source}</Badge>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className={getTypeColor(q.type)}>
                            {QUESTION_TYPE_LABELS[q.type]}
                          </Badge>
                          <Badge className={getDifficultyColor(q.difficulty)}>
                            {q.difficulty}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
            {filteredQuestions.length > 50 && (
              <p className="text-center text-muted-foreground">Showing 50 of {filteredQuestions.length} questions</p>
            )}
          </TabsContent>

          <TabsContent value="datasets" className="space-y-4">
            {datasets.length === 0 ? (
              <Card className="p-12 text-center">
                <Database className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No datasets yet</h3>
                <p className="text-muted-foreground mb-4">Upload CSV or JSON datasets for data science questions</p>
              </Card>
            ) : (
              <div className="grid gap-3">
                {datasets.map(d => (
                  <Card key={d.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <FileText className="w-8 h-8 text-muted-foreground" />
                          <div>
                            <h3 className="font-medium">{d.name}</h3>
                            <p className="text-sm text-muted-foreground">{d.description || 'No description'}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <Badge variant="outline">{d.file_type.toUpperCase()}</Badge>
                          <span className="text-sm text-muted-foreground">{formatBytes(d.size_bytes)}</span>
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" asChild>
                              <a href={`/api/datasets/${d.id}/download`} download>
                                <Download className="w-4 h-4" />
                              </a>
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => handleDeleteDataset(d.id)}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            {analytics ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground">Acceptance Rate</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-2xl font-bold text-green-500">
                        {analytics.summary?.total_submissions > 0 
                          ? Math.round((analytics.summary.accepted_submissions / analytics.summary.total_submissions) * 100)
                          : 0}%
                      </p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground">Total Submissions</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-2xl font-bold">{analytics.summary?.total_submissions || 0}</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground">Avg Time/Question</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-2xl font-bold">{formatTime(analytics.summary?.average_time_seconds || 0)}</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground">Wrong Answers</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-2xl font-bold text-red-500">{analytics.summary?.wrong_answer || 0}</p>
                    </CardContent>
                  </Card>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Performance by Question Type</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {Object.entries(analytics.type_breakdown || {}).map(([type, data]: [string, any]) => (
                          <div key={type} className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span>{QUESTION_TYPE_LABELS[type as QuestionType] || type}</span>
                              <span>{data.accepted}/{data.total} solved</span>
                            </div>
                            <div className="w-full bg-muted rounded-full h-2">
                              <div 
                                className="bg-primary h-2 rounded-full transition-all"
                                style={{ width: `${data.total > 0 ? (data.accepted / data.total) * 100 : 0}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Recent Assessments</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {(analytics.recent_assessments || []).slice(0, 5).map((a: any) => (
                          <div key={a.id} className="flex items-center justify-between p-2 bg-muted/50 rounded">
                            <div>
                              <p className="font-medium text-sm">{a.title}</p>
                              <p className="text-xs text-muted-foreground">{a.candidate_email}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              {getStatusBadge(a.status)}
                              <Badge variant="outline">{a.score} pts</Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </>
            ) : (
              <Card className="p-12 text-center">
                <BarChart3 className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No analytics data yet</h3>
                <p className="text-muted-foreground">Analytics will appear once candidates complete assessments</p>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </main>

      <Dialog open={isReportOpen} onOpenChange={setIsReportOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Candidate Report</DialogTitle>
          </DialogHeader>
          {selectedReport && (
            <div className="space-y-6 py-4">
              <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
                <div>
                  <p className="text-sm text-muted-foreground">Candidate</p>
                  <p className="font-medium">{selectedReport.candidate?.name || selectedReport.candidate?.email}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Assessment</p>
                  <p className="font-medium">{selectedReport.assessment?.title}</p>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-4">
                <Card>
                  <CardContent className="pt-4 text-center">
                    <p className="text-3xl font-bold text-primary">{selectedReport.summary?.total_score}</p>
                    <p className="text-sm text-muted-foreground">Total Score</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-4 text-center">
                    <p className="text-3xl font-bold">{selectedReport.summary?.completion_rate}%</p>
                    <p className="text-sm text-muted-foreground">Completion</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-4 text-center">
                    <p className="text-3xl font-bold">{selectedReport.summary?.solved_questions}/{selectedReport.summary?.total_questions}</p>
                    <p className="text-sm text-muted-foreground">Solved</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-4 text-center">
                    <p className="text-3xl font-bold">{selectedReport.summary?.total_time_formatted}</p>
                    <p className="text-sm text-muted-foreground">Total Time</p>
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-3">
                <h3 className="font-semibold">Question Breakdown</h3>
                {selectedReport.questions?.map((q: any) => (
                  <div key={q.question_id} className="p-3 border rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{q.title}</span>
                        <Badge className={getDifficultyColor(q.difficulty)}>{q.difficulty}</Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        {q.solved ? (
                          <CheckCircle className="w-5 h-5 text-green-500" />
                        ) : (
                          <XCircle className="w-5 h-5 text-red-500" />
                        )}
                        <span className="font-medium">{q.score}/{q.points} pts</span>
                      </div>
                    </div>
                    <div className="flex gap-4 text-sm text-muted-foreground">
                      <span>Time: {formatTime(q.time_spent_seconds)}</span>
                      <span>Attempts: {q.attempts}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={isCompareOpen} onOpenChange={setIsCompareOpen}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Candidate Comparison</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            {comparisonResults.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b">
                      <th className="p-3 text-left">Rank</th>
                      <th className="p-3 text-left">Candidate</th>
                      <th className="p-3 text-center">Score</th>
                      <th className="p-3 text-center">Solved</th>
                      <th className="p-3 text-center">Completion</th>
                      <th className="p-3 text-center">Time</th>
                      <th className="p-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {comparisonResults.map((c, idx) => (
                      <tr key={c.assessment_id} className={`border-b ${idx === 0 ? 'bg-yellow-500/10' : ''}`}>
                        <td className="p-3">
                          {c.rank === 1 && <Award className="w-5 h-5 text-yellow-500 inline mr-1" />}
                          #{c.rank}
                        </td>
                        <td className="p-3">
                          <p className="font-medium">{c.candidate_email}</p>
                          <p className="text-xs text-muted-foreground">{c.assessment_title}</p>
                        </td>
                        <td className="p-3 text-center font-bold">{c.total_score}</td>
                        <td className="p-3 text-center">{c.solved_questions}/{c.total_questions}</td>
                        <td className="p-3 text-center">{c.completion_rate}%</td>
                        <td className="p-3 text-center">{formatTime(c.total_time_seconds)}</td>
                        <td className="p-3 text-center">{getStatusBadge(c.status)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-center text-muted-foreground">Select assessments to compare candidates</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
