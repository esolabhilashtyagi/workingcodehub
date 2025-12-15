import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Plus, Users, ClipboardList, BarChart3, Clock, CheckCircle, XCircle, LogOut, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  fetchProblems, 
  createAssessment, 
  getRecruiterAssessments, 
  getAssessmentReport,
  downloadAssessmentReport,
  User, 
  Problem,
  Assessment 
} from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

export default function RecruiterDashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [selectedProblems, setSelectedProblems] = useState<Problem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [assessmentTitle, setAssessmentTitle] = useState("");
  const [candidateEmail, setCandidateEmail] = useState("");
  const [selectedReport, setSelectedReport] = useState<any>(null);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [loading, setLoading] = useState(true);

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

  const loadData = async (recruiterId: number) => {
    setLoading(true);
    const [problemsData, assessmentsData] = await Promise.all([
      fetchProblems({ limit: 100 }),
      getRecruiterAssessments(recruiterId)
    ]);
    setProblems(problemsData);
    setAssessments(assessmentsData);
    setLoading(false);
  };

  const handleLogout = () => {
    localStorage.removeItem("user");
    setLocation("/auth");
  };

  const toggleProblem = (problem: Problem) => {
    if (selectedProblems.find(p => p.id === problem.id)) {
      setSelectedProblems(selectedProblems.filter(p => p.id !== problem.id));
    } else {
      setSelectedProblems([...selectedProblems, problem]);
    }
  };

  const handleCreateAssessment = async () => {
    if (!user || !assessmentTitle || !candidateEmail || selectedProblems.length === 0) {
      toast({ title: "Error", description: "Please fill all fields and select at least one question", variant: "destructive" });
      return;
    }

    const result = await createAssessment(user.id, assessmentTitle, candidateEmail, selectedProblems);
    if (result.error) {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    } else {
      toast({ title: "Success", description: "Assessment created and sent to candidate" });
      setIsCreateOpen(false);
      setAssessmentTitle("");
      setCandidateEmail("");
      setSelectedProblems([]);
      loadData(user.id);
    }
  };

  const viewReport = async (assessmentId: number) => {
    const report = await getAssessmentReport(assessmentId);
    if (report) {
      setSelectedReport(report);
      setIsReportOpen(true);
    }
  };

  const handleDownloadReport = async (assessmentId: number) => {
    try {
      await downloadAssessmentReport(assessmentId);
      toast({ title: "Success", description: "Report downloaded successfully" });
    } catch (error) {
      toast({ title: "Error", description: "Failed to download report", variant: "destructive" });
    }
  };

  const filteredProblems = problems.filter(p => {
    const matchesSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDifficulty = !difficultyFilter || p.difficulty === difficultyFilter;
    return matchesSearch && matchesDifficulty;
  });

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

        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold">Assessments</h2>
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
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Assessment Title</Label>
                    <Input 
                      id="title" 
                      placeholder="e.g., Frontend Developer Test"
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
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label>Select Questions ({selectedProblems.length} selected)</Label>
                    <div className="flex gap-2">
                      <Input 
                        placeholder="Search problems..."
                        className="w-48"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        data-testid="input-search-problems"
                      />
                      <select 
                        className="px-3 py-2 rounded-md border bg-background"
                        value={difficultyFilter}
                        onChange={(e) => setDifficultyFilter(e.target.value)}
                        data-testid="select-difficulty"
                      >
                        <option value="">All Difficulties</option>
                        <option value="Easy">Easy</option>
                        <option value="Medium">Medium</option>
                        <option value="Hard">Hard</option>
                      </select>
                    </div>
                  </div>

                  {selectedProblems.length > 0 && (
                    <div className="flex flex-wrap gap-2 p-3 bg-primary/5 rounded-lg">
                      {selectedProblems.map(p => (
                        <Badge 
                          key={p.id} 
                          variant="secondary" 
                          className="cursor-pointer hover:bg-destructive/20"
                          onClick={() => toggleProblem(p)}
                          data-testid={`badge-selected-${p.id}`}
                        >
                          {p.title} <XCircle className="w-3 h-3 ml-1" />
                        </Badge>
                      ))}
                    </div>
                  )}

                  <div className="border rounded-lg max-h-64 overflow-y-auto">
                    {filteredProblems.map(problem => (
                      <div 
                        key={problem.id}
                        className={`flex items-center justify-between p-3 border-b last:border-b-0 cursor-pointer hover:bg-muted/50 transition-colors ${
                          selectedProblems.find(p => p.id === problem.id) ? 'bg-primary/10' : ''
                        }`}
                        onClick={() => toggleProblem(problem)}
                        data-testid={`problem-row-${problem.id}`}
                      >
                        <div className="flex items-center gap-3">
                          <input 
                            type="checkbox" 
                            checked={!!selectedProblems.find(p => p.id === problem.id)}
                            onChange={() => {}}
                            className="rounded"
                          />
                          <span className="font-medium">{problem.title}</span>
                        </div>
                        <Badge className={getDifficultyColor(problem.difficulty)}>
                          {problem.difficulty}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>

                <Button 
                  className="w-full" 
                  onClick={handleCreateAssessment}
                  disabled={!assessmentTitle || !candidateEmail || selectedProblems.length === 0}
                  data-testid="button-submit-assessment"
                >
                  Create & Send Assessment
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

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
                    <Button variant="outline" onClick={() => viewReport(assessment.id)} data-testid={`button-view-report-${assessment.id}`}>
                      <BarChart3 className="w-4 h-4 mr-2" />
                      View Report
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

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
                      <p className="text-2xl font-bold" data-testid="text-avg-time">{Math.floor(selectedReport.summary?.avg_time_per_question / 60)}m</p>
                      <p className="text-sm text-muted-foreground">Avg Time/Question</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-6 text-center">
                      <ClipboardList className="w-8 h-8 mx-auto text-green-500 mb-2" />
                      <p className="text-2xl font-bold" data-testid="text-total-attempts">{selectedReport.summary?.total_attempts}</p>
                      <p className="text-sm text-muted-foreground">Total Attempts</p>
                    </CardContent>
                  </Card>
                </div>

                <div>
                  <h4 className="text-lg font-semibold mb-4">Question Breakdown</h4>
                  <div className="space-y-3">
                    {selectedReport.questions?.map((q: any, idx: number) => (
                      <Card key={idx} data-testid={`card-question-${q.problem_id}`}>
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              {q.solved ? (
                                <CheckCircle className="w-5 h-5 text-green-500" />
                              ) : (
                                <XCircle className="w-5 h-5 text-red-500" />
                              )}
                              <div>
                                <p className="font-medium">{q.problem_title}</p>
                                <p className="text-sm text-muted-foreground">
                                  {q.attempts} attempts | {Math.floor(q.time_spent_seconds / 60)}m {q.time_spent_seconds % 60}s
                                </p>
                              </div>
                            </div>
                            <Badge className={getDifficultyColor(q.difficulty)}>
                              {q.difficulty}
                            </Badge>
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
