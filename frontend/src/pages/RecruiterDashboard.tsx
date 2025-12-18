import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Plus, Users, ClipboardList, BarChart3, Clock, CheckCircle, XCircle, LogOut, Download, Code, Database, Brain, FileQuestion, Layers } from "lucide-react";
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
  User, 
  Problem,
  Question,
  QuestionType,
  Assessment 
} from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

const QUESTION_TYPE_ICONS: Record<QuestionType, any> = {
  dsa: Code,
  sql: Database,
  mcq: FileQuestion,
  data_science: Brain,
  backend: Layers,
  frontend: Layers
};

const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  dsa: "DSA/Coding",
  sql: "SQL Query",
  mcq: "MCQ",
  data_science: "Data Science",
  backend: "Backend",
  frontend: "Frontend"
};

export default function RecruiterDashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [selectedQuestions, setSelectedQuestions] = useState<{ id: string; type: QuestionType; title: string; difficulty: string; points?: number }[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState<QuestionType | "">("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isCreateQuestionOpen, setIsCreateQuestionOpen] = useState(false);
  const [assessmentTitle, setAssessmentTitle] = useState("");
  const [candidateEmail, setCandidateEmail] = useState("");
  const [timeLimitMinutes, setTimeLimitMinutes] = useState<number>(60);
  const [selectedReport, setSelectedReport] = useState<any>(null);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("assessments");

  const [newQuestion, setNewQuestion] = useState<Partial<Question>>({
    type: 'dsa',
    difficulty: 'Medium',
    title: '',
    description: '',
    category: '',
    tags: [],
    time_limit_minutes: 30,
    points: 100
  });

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
    const [problemsData, questionsData, assessmentsData] = await Promise.all([
      fetchProblems({ limit: 100 }),
      fetchQuestions({ created_by: recruiterId }),
      getRecruiterAssessments(recruiterId)
    ]);
    setProblems(problemsData);
    setQuestions(questionsData);
    setAssessments(assessmentsData);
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
        points: 100
      });
      loadData(user.id);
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
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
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
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-lg bg-blue-500/10">
                  <FileQuestion className="w-6 h-6 text-blue-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Custom Questions</p>
                  <p className="text-2xl font-bold" data-testid="text-custom-questions">{questions.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <div className="flex items-center justify-between">
            <TabsList>
              <TabsTrigger value="assessments">Assessments</TabsTrigger>
              <TabsTrigger value="questions">Question Bank</TabsTrigger>
            </TabsList>
            
            <div className="flex gap-2">
              {activeTab === "questions" && (
                <Dialog open={isCreateQuestionOpen} onOpenChange={setIsCreateQuestionOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" data-testid="button-create-question">
                      <Plus className="w-4 h-4 mr-2" />
                      Create Question
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Create New Question</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="grid grid-cols-2 gap-4">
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
                      </div>
                      
                      <div className="space-y-2">
                        <Label>Title</Label>
                        <Input
                          placeholder="Question title"
                          value={newQuestion.title}
                          onChange={(e) => setNewQuestion({ ...newQuestion, title: e.target.value })}
                          data-testid="input-question-title"
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label>Description</Label>
                        <textarea
                          className="w-full px-3 py-2 rounded-md border bg-background min-h-32"
                          placeholder="Question description (supports markdown)"
                          value={newQuestion.description}
                          onChange={(e) => setNewQuestion({ ...newQuestion, description: e.target.value })}
                          data-testid="textarea-question-description"
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label>Category</Label>
                          <Input
                            placeholder="e.g., Arrays, Joins"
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

                      <Button className="w-full" onClick={handleCreateQuestion} data-testid="button-submit-question">
                        Create Question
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
                              <span className={`w-2 h-2 rounded-full mr-2 ${getTypeColor(q.type).replace('bg-', 'bg-').replace('/10', '')}`}></span>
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
                                  onChange={() => {}}
                                  className="rounded"
                                />
                                <Icon className="w-4 h-4 text-muted-foreground" />
                                <span className="font-medium">{q.title}</span>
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
                          );
                        })}
                      </div>
                    </div>

                    <Button 
                      className="w-full" 
                      onClick={handleCreateAssessment}
                      disabled={!assessmentTitle || !candidateEmail || selectedQuestions.length === 0}
                      data-testid="button-submit-assessment"
                    >
                      Create & Send Assessment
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
                <p className="text-muted-foreground mb-4">Create your first assessment to start evaluating candidates</p>
              </Card>
            ) : (
              <div className="space-y-4">
                {assessments.map(assessment => (
                  <Card key={assessment.id} className="hover:border-primary/50 transition-colors" data-testid={`card-assessment-${assessment.id}`}>
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-lg font-semibold">{assessment.title}</h3>
                            {getStatusBadge(assessment.status)}
                          </div>
                          <div className="flex items-center gap-6 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Users className="w-4 h-4" />
                              {assessment.candidate_email}
                            </span>
                            <span className="flex items-center gap-1">
                              <ClipboardList className="w-4 h-4" />
                              {assessment.question_count || 0} questions
                            </span>
                            <span className="flex items-center gap-1">
                              <CheckCircle className="w-4 h-4" />
                              {assessment.completed_count || 0} solved
                            </span>
                            <span>
                              {new Date(assessment.created_at).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" onClick={() => handleDownloadReport(assessment.id)} data-testid={`button-download-${assessment.id}`}>
                            <Download className="w-4 h-4" />
                          </Button>
                          <Button variant="outline" onClick={() => viewReport(assessment.id)} data-testid={`button-view-report-${assessment.id}`}>
                            <BarChart3 className="w-4 h-4 mr-2" />
                            View Report
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="questions" className="space-y-4">
            {questions.length === 0 ? (
              <Card className="p-12 text-center">
                <FileQuestion className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No custom questions yet</h3>
                <p className="text-muted-foreground mb-4">Create custom questions for SQL, MCQ, Data Science, and more</p>
              </Card>
            ) : (
              <div className="grid gap-4">
                {questions.map(q => {
                  const Icon = QUESTION_TYPE_ICONS[q.type] || Code;
                  return (
                    <Card key={q.id} className="hover:border-primary/50 transition-colors" data-testid={`card-question-${q.id}`}>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg ${getTypeColor(q.type)}`}>
                              <Icon className="w-4 h-4" />
                            </div>
                            <div>
                              <h4 className="font-medium">{q.title}</h4>
                              <p className="text-sm text-muted-foreground">{q.category}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge className={getTypeColor(q.type)}>
                              {QUESTION_TYPE_LABELS[q.type]}
                            </Badge>
                            <Badge className={getDifficultyColor(q.difficulty)}>
                              {q.difficulty}
                            </Badge>
                            {q.time_limit_minutes && (
                              <Badge variant="outline">
                                <Clock className="w-3 h-3 mr-1" />
                                {q.time_limit_minutes}m
                              </Badge>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>

        <Dialog open={isReportOpen} onOpenChange={setIsReportOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <div className="flex items-center justify-between">
                <DialogTitle>Candidate Report: {selectedReport?.assessment?.title}</DialogTitle>
                {selectedReport && (
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => handleDownloadReport(selectedReport.assessment.id)}
                    data-testid="button-download-report"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download JSON
                  </Button>
                )}
              </div>
            </DialogHeader>
            {selectedReport && (
              <div className="space-y-6 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground">Candidate</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-lg font-semibold" data-testid="text-candidate-name">{selectedReport.candidate?.name || 'Not Registered'}</p>
                      <p className="text-sm text-muted-foreground">{selectedReport.candidate?.email || selectedReport.assessment?.candidate_email}</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground">Completion Rate</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-3xl font-bold text-primary" data-testid="text-completion-rate">{selectedReport.summary?.completion_rate}%</p>
                      <p className="text-sm text-muted-foreground">
                        {selectedReport.summary?.solved_questions} of {selectedReport.summary?.total_questions} questions
                      </p>
                    </CardContent>
                  </Card>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <Card>
                    <CardContent className="pt-6 text-center">
                      <Clock className="w-8 h-8 mx-auto text-primary mb-2" />
                      <p className="text-2xl font-bold" data-testid="text-total-time">{selectedReport.summary?.total_time_formatted}</p>
                      <p className="text-sm text-muted-foreground">Total Time Spent</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-6 text-center">
                      <BarChart3 className="w-8 h-8 mx-auto text-yellow-500 mb-2" />
                      <p className="text-2xl font-bold" data-testid="text-avg-time">{Math.floor((selectedReport.summary?.avg_time_per_question || 0) / 60)}m</p>
                      <p className="text-sm text-muted-foreground">Avg Time/Question</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-6 text-center">
                      <ClipboardList className="w-8 h-8 mx-auto text-green-500 mb-2" />
                      <p className="text-2xl font-bold" data-testid="text-total-score">{selectedReport.summary?.total_score || 0}</p>
                      <p className="text-sm text-muted-foreground">Total Score</p>
                    </CardContent>
                  </Card>
                </div>

                <div>
                  <h4 className="text-lg font-semibold mb-4">Question Breakdown</h4>
                  <div className="space-y-3">
                    {selectedReport.questions?.map((q: any, idx: number) => (
                      <Card key={idx} data-testid={`card-question-${q.question_id}`}>
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              {q.solved ? (
                                <CheckCircle className="w-5 h-5 text-green-500" />
                              ) : (
                                <XCircle className="w-5 h-5 text-red-500" />
                              )}
                              <div>
                                <p className="font-medium">{q.title}</p>
                                <p className="text-sm text-muted-foreground">
                                  {q.attempts || 0} attempts | {Math.floor((q.time_spent_seconds || 0) / 60)}m {(q.time_spent_seconds || 0) % 60}s
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge className={getTypeColor(q.type || 'dsa')}>
                                {QUESTION_TYPE_LABELS[q.type as QuestionType] || 'DSA'}
                              </Badge>
                              <Badge className={getDifficultyColor(q.difficulty)}>
                                {q.difficulty}
                              </Badge>
                              <Badge variant="outline">{q.score || 0} pts</Badge>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
