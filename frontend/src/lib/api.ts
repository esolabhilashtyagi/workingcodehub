export interface Problem {
  id: string;
  title: string;
  difficulty: "Easy" | "Medium" | "Hard";
  description: string;
  examples: {
    input: string;
    output: string;
    explanation?: string;
  }[];
  constraints: string[];
  topicTags?: string[];
  acRate?: number;
  frontendQuestionId?: string;
  paidOnly?: boolean;
  starterCode?: {
    python?: string;
    javascript?: string;
    cpp?: string;
    java?: string;
  };
  codeSnippets?: {
    lang: string;
    langSlug: string;
    code: string;
  }[];
  exampleTestcases?: string;
  hints?: string[];
}

export type QuestionType = 'dsa' | 'sql' | 'mcq' | 'data_science' | 'backend' | 'frontend' | 'agent';

export interface Question {
  id: string;
  title: string;
  type: QuestionType;
  difficulty: "Easy" | "Medium" | "Hard";
  description: string;
  category: string;
  tags: string[];
  time_limit_minutes?: number;
  points?: number;
  test_cases?: TestCase[];
  mcq_options?: MCQOption[];
  correct_answer?: string;
  starter_code?: Record<string, string>;
  expected_output?: string;
  dataset_url?: string;
  created_by?: string;
  created_at?: string;
}

export interface TestCase {
  input: string;
  expected_output: string;
  is_hidden: boolean;
}

export interface MCQOption {
  id: string;
  text: string;
  is_correct: boolean;
}

export interface Contest {
  title: string;
  titleSlug: string;
  startTime: number;
  duration: number;
  originStartTime?: number;
}

export interface UserProfile {
  username: string;
  name: string;
  avatar: string;
  ranking: number;
  reputation: number;
  gitHub: string;
  twitter: string;
  linkedIN: string;
  website: string[];
}

export interface ExecutionResult {
  status: "success" | "error";
  output: string;
  runtime?: string;
  memory?: string;
  message?: string;
  expected?: string;
  passed_tests?: number;
  total_tests?: number;
}

// Use relative URLs so they work on any origin
const API_BASE = "";

async function fetchWithRetry(
  url: string,
  options?: RequestInit,
  retries = 3,
  delay = 1000
): Promise<Response> {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(options?.headers || {})
        }
      });
      if (response.ok || response.status === 404) {
        return response;
      }
      if (response.status === 503 && i < retries - 1) {
        await new Promise(r => setTimeout(r, delay));
        continue;
      }
      return response;
    } catch (error) {
      if (i === retries - 1) throw error;
      await new Promise(r => setTimeout(r, delay));
    }
  }
  throw new Error('Max retries exceeded');
}

export async function fetchProblems(params?: {
  limit?: number;
  skip?: number;
  difficulty?: string;
  tags?: string;
}): Promise<Problem[]> {
  try {
    let url = `${API_BASE}/api/problems`;
    const queryParams = new URLSearchParams();
    
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.skip) queryParams.append('skip', params.skip.toString());
    if (params?.difficulty) queryParams.append('difficulty', params.difficulty);
    if (params?.tags) queryParams.append('tags', params.tags);
    
    if (queryParams.toString()) {
      url += `?${queryParams.toString()}`;
    }
    
    const response = await fetchWithRetry(url);
    if (!response.ok) {
      console.error('Failed to fetch problems:', response.status);
      return [];
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching problems:', error);
    return [];
  }
}

export async function fetchProblem(id: string): Promise<Problem | undefined> {
  try {
    const response = await fetchWithRetry(`${API_BASE}/api/problems/${id}`);
    if (!response.ok) {
      if (response.status === 404) return undefined;
      throw new Error('Failed to fetch problem');
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching problem:', error);
    return undefined;
  }
}

export async function fetchDailyProblem(): Promise<any> {
  try {
    const response = await fetchWithRetry(`${API_BASE}/api/daily`);
    if (!response.ok) throw new Error('Failed to fetch daily problem');
    return await response.json();
  } catch (error) {
    console.error('Error fetching daily problem:', error);
    return null;
  }
}

export async function fetchContests(): Promise<any> {
  try {
    const response = await fetchWithRetry(`${API_BASE}/api/contests`);
    if (!response.ok) throw new Error('Failed to fetch contests');
    return await response.json();
  } catch (error) {
    console.error('Error fetching contests:', error);
    return { contests: [] };
  }
}

export async function fetchUserProfile(username: string): Promise<UserProfile | null> {
  try {
    const response = await fetchWithRetry(`${API_BASE}/api/user/${username}`);
    if (!response.ok) return null;
    return await response.json();
  } catch (error) {
    console.error('Error fetching user profile:', error);
    return null;
  }
}

export async function fetchUserContest(username: string): Promise<any> {
  try {
    const response = await fetchWithRetry(`${API_BASE}/api/user/${username}/contest`);
    if (!response.ok) return null;
    return await response.json();
  } catch (error) {
    console.error('Error fetching user contest:', error);
    return null;
  }
}

export async function fetchUserSolved(username: string): Promise<any> {
  try {
    const response = await fetchWithRetry(`${API_BASE}/api/user/${username}/solved`);
    if (!response.ok) return null;
    return await response.json();
  } catch (error) {
    console.error('Error fetching user solved:', error);
    return null;
  }
}

export async function runCode(
  language: string,
  code: string,
  stdin?: string
): Promise<ExecutionResult> {
  try {
    const response = await fetch(`${API_BASE}/api/run`, {
      method: "POST",
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ language, code, stdin })
    });
    
    return await response.json();
  } catch (error) {
    console.error('Error running code:', error);
    return {
      status: "error",
      output: `Execution failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

export async function submitSolution(
  problemId: string,
  language: string,
  code: string,
  stdin?: string,
  expectedOutput?: string
): Promise<ExecutionResult> {
  try {
    const response = await fetch(`${API_BASE}/api/execute`, {
      method: "POST",
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ 
        problemId, 
        language, 
        code,
        stdin,
        expectedOutput
      })
    });
    
    return await response.json();
  } catch (error) {
    console.error('Error executing code:', error);
    return {
      status: "error",
      output: `Execution failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'recruiter' | 'candidate';
}

export interface Assessment {
  id: string;
  title: string;
  candidate_email: string;
  status: 'pending' | 'in_progress' | 'completed';
  created_at: string;
  recruiter_name?: string;
  question_count?: number;
  completed_count?: number;
  time_limit_minutes?: number;
  questions?: AssessmentQuestion[];
}

export interface AssessmentQuestion {
  id: string;
  question_id: string;
  question_type: QuestionType;
  title: string;
  difficulty: string;
  points?: number;
}

export async function registerUser(email: string, password: string, name: string, role: string): Promise<{user?: User; error?: string}> {
  try {
    const response = await fetch(`${API_BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name, role })
    });
    return await response.json();
  } catch (error) {
    return { error: 'Registration failed' };
  }
}

export async function loginUser(email: string, password: string): Promise<{user?: User; error?: string}> {
  try {
    const response = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return await response.json();
  } catch (error) {
    return { error: 'Login failed' };
  }
}

export async function fetchQuestions(params?: {
  type?: QuestionType;
  difficulty?: string;
  category?: string;
  created_by?: string;
}): Promise<Question[]> {
  try {
    let url = `${API_BASE}/api/questions`;
    const queryParams = new URLSearchParams();
    
    if (params?.type) queryParams.append('type', params.type);
    if (params?.difficulty) queryParams.append('difficulty', params.difficulty);
    if (params?.category) queryParams.append('category', params.category);
    if (params?.created_by) queryParams.append('created_by', params.created_by);
    
    if (queryParams.toString()) {
      url += `?${queryParams.toString()}`;
    }
    
    const response = await fetchWithRetry(url);
    if (!response.ok) return [];
    return await response.json();
  } catch (error) {
    console.error('Error fetching questions:', error);
    return [];
  }
}

export async function createQuestion(question: Partial<Question>): Promise<{id?: string; error?: string}> {
  try {
    const response = await fetch(`${API_BASE}/api/questions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(question)
    });
    return await response.json();
  } catch (error) {
    return { error: 'Failed to create question' };
  }
}

export async function updateQuestion(id: string, question: Partial<Question>): Promise<{success?: boolean; error?: string}> {
  try {
    const response = await fetch(`${API_BASE}/api/questions/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(question)
    });
    return await response.json();
  } catch (error) {
    return { error: 'Failed to update question' };
  }
}

export async function deleteQuestion(id: string): Promise<{success?: boolean; error?: string}> {
  try {
    const response = await fetch(`${API_BASE}/api/questions/${id}`, {
      method: 'DELETE'
    });
    return await response.json();
  } catch (error) {
    return { error: 'Failed to delete question' };
  }
}

export interface SQLAIGenerateRequest {
  prompt: string;
  engine?: 'postgres' | 'mysql' | 'bigquery' | 'snowflake';
  difficulty?: 'easy' | 'intermediate' | 'hard';
  category?: string;
  points?: number;
  created_by?: string;
}

export interface SQLAIQuestion {
  id: string;
  question: Question;
  message: string;
}

export async function generateSQLQuestion(data: SQLAIGenerateRequest): Promise<{id?: string; question?: Question; error?: string}> {
  try {
    const response = await fetch(`${API_BASE}/api/questions/generate-sql`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return await response.json();
  } catch (error) {
    return { error: 'Failed to generate SQL question' };
  }
}

export interface SQLExplanation {
  question_id: string;
  sql_query: string;
  explanation: any;
  engine: string;
}

export async function explainSQLQuestion(questionId: string): Promise<{explanation?: SQLExplanation; error?: string}> {
  try {
    const response = await fetch(`${API_BASE}/api/questions/${questionId}/explain-sql`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    return await response.json();
  } catch (error) {
    return { error: 'Failed to get SQL explanation' };
  }
}

export async function createAssessment(data: {
  recruiterId: string;
  title: string;
  candidateEmail: string;
  questions: { id: string; type: QuestionType; title: string; difficulty: string; points?: number }[];
  timeLimitMinutes?: number;
}): Promise<{id?: string; error?: string}> {
  try {
    const response = await fetch(`${API_BASE}/api/assessments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return await response.json();
  } catch (error) {
    return { error: 'Failed to create assessment' };
  }
}

export async function getRecruiterAssessments(recruiterId: string): Promise<Assessment[]> {
  try {
    const response = await fetch(`${API_BASE}/api/assessments/recruiter/${recruiterId}`);
    return await response.json();
  } catch (error) {
    return [];
  }
}

export async function getCandidateAssessments(email: string): Promise<Assessment[]> {
  try {
    const response = await fetch(`${API_BASE}/api/assessments/candidate/${encodeURIComponent(email)}`);
    return await response.json();
  } catch (error) {
    return [];
  }
}

export async function getAssessment(id: string): Promise<any> {
  try {
    const response = await fetch(`${API_BASE}/api/assessments/${id}`);
    return await response.json();
  } catch (error) {
    return null;
  }
}

export async function getAssessmentReport(id: string): Promise<any> {
  try {
    const response = await fetch(`${API_BASE}/api/assessments/${id}/report`);
    return await response.json();
  } catch (error) {
    return null;
  }
}

export async function downloadAssessmentReport(id: string): Promise<void> {
  try {
    const response = await fetch(`${API_BASE}/api/assessments/${id}/report/download`);
    if (!response.ok) {
      throw new Error('Failed to download report');
    }
    const blob = await response.blob();
    const contentDisposition = response.headers.get('Content-Disposition');
    let filename = `candidate_report_${id}.json`;
    if (contentDisposition) {
      const match = contentDisposition.match(/filename="(.+)"/);
      if (match) filename = match[1];
    }
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  } catch (error) {
    console.error('Error downloading report:', error);
    throw error;
  }
}

export async function submitAssessmentSolution(
  assessmentId: string,
  questionId: string,
  candidateId: string,
  answer: {
    type: QuestionType;
    code?: string;
    language?: string;
    selectedOption?: string;
    query?: string;
  },
  timeSpent: number
): Promise<{id?: string; status?: string; score?: number; error?: string}> {
  try {
    const response = await fetch(`${API_BASE}/api/assessments/${assessmentId}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questionId, candidateId, answer, timeSpent })
    });
    return await response.json();
  } catch (error) {
    return { error: 'Failed to submit solution' };
  }
}

export async function saveAssessmentDraft(
  assessmentId: string,
  questionId: string,
  candidateId: string,
  draft: {
    code?: string;
    language?: string;
    selectedOption?: string;
    query?: string;
  }
): Promise<{success?: boolean; error?: string}> {
  try {
    const response = await fetch(`${API_BASE}/api/assessments/${assessmentId}/draft`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questionId, candidateId, draft })
    });
    return await response.json();
  } catch (error) {
    return { error: 'Failed to save draft' };
  }
}

export async function getAnalytics(recruiterId: string): Promise<any> {
  try {
    const response = await fetch(`${API_BASE}/api/analytics/${recruiterId}`);
    return await response.json();
  } catch (error) {
    return null;
  }
}

export async function getDetailedAnalytics(recruiterId: string): Promise<any> {
  try {
    const response = await fetch(`${API_BASE}/api/analytics/${recruiterId}/detailed`);
    return await response.json();
  } catch (error) {
    return null;
  }
}

export interface Dataset {
  id: string;
  name: string;
  file_type: string;
  description: string;
  size_bytes: number;
  created_at: string;
  content?: string;
}

export async function uploadDataset(data: {
  name: string;
  content: string;
  file_type: string;
  description: string;
  created_by: string;
}): Promise<{id?: string; error?: string}> {
  try {
    const response = await fetch(`${API_BASE}/api/datasets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return await response.json();
  } catch (error) {
    return { error: 'Failed to upload dataset' };
  }
}

export async function getDatasets(createdBy?: string): Promise<Dataset[]> {
  try {
    let url = `${API_BASE}/api/datasets`;
    if (createdBy) url += `?created_by=${createdBy}`;
    const response = await fetch(url);
    return await response.json();
  } catch (error) {
    return [];
  }
}

export async function getDataset(id: string): Promise<Dataset | null> {
  try {
    const response = await fetch(`${API_BASE}/api/datasets/${id}`);
    return await response.json();
  } catch (error) {
    return null;
  }
}

export async function deleteDataset(id: string): Promise<{success?: boolean; error?: string}> {
  try {
    const response = await fetch(`${API_BASE}/api/datasets/${id}`, {
      method: 'DELETE'
    });
    return await response.json();
  } catch (error) {
    return { error: 'Failed to delete dataset' };
  }
}

export interface SubmissionHistory {
  id: string;
  assessment_id: string;
  assessment_title: string;
  question_id: string;
  question_type: QuestionType;
  code: string;
  language: string;
  query: string;
  selected_option: string;
  status: string;
  score: number;
  time_spent_seconds: number;
  attempts: number;
  submitted_at: string;
}

export async function getSubmissionHistory(candidateId: string, params?: {
  limit?: number;
  skip?: number;
}): Promise<{submissions: SubmissionHistory[]; total: number; has_more: boolean}> {
  try {
    let url = `${API_BASE}/api/submissions/history/${candidateId}`;
    const queryParams = new URLSearchParams();
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.skip) queryParams.append('skip', params.skip.toString());
    if (queryParams.toString()) url += `?${queryParams.toString()}`;
    
    const response = await fetch(url);
    return await response.json();
  } catch (error) {
    return { submissions: [], total: 0, has_more: false };
  }
}

export interface CandidateComparison {
  assessment_id: string;
  candidate_email: string;
  assessment_title: string;
  status: string;
  total_score: number;
  total_time_seconds: number;
  solved_questions: number;
  total_questions: number;
  completion_rate: number;
  avg_time_per_question: number;
  submissions_count: number;
  rank: number;
}

export async function compareCandidates(assessmentIds: string[]): Promise<{candidates: CandidateComparison[]; comparison_generated_at: string}> {
  try {
    const response = await fetch(`${API_BASE}/api/candidates/compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ assessment_ids: assessmentIds })
    });
    return await response.json();
  } catch (error) {
    return { candidates: [], comparison_generated_at: '' };
  }
}

export async function getQuestionTestCases(questionId: string): Promise<any> {
  try {
    const response = await fetch(`${API_BASE}/api/questions/${questionId}/test-cases`);
    return await response.json();
  } catch (error) {
    return null;
  }
}

export async function updateQuestionTestCases(questionId: string, testCases: any[]): Promise<{success?: boolean; error?: string}> {
  try {
    const response = await fetch(`${API_BASE}/api/questions/${questionId}/test-cases`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ test_cases: testCases })
    });
    return await response.json();
  } catch (error) {
    return { error: 'Failed to update test cases' };
  }
}

export async function autoSubmitAssessment(assessmentId: string, candidateId: string, currentDraft?: any): Promise<{success?: boolean; error?: string}> {
  try {
    const response = await fetch(`${API_BASE}/api/assessments/${assessmentId}/auto-submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ candidateId, currentDraft })
    });
    return await response.json();
  } catch (error) {
    return { error: 'Failed to auto-submit assessment' };
  }
}

export async function getLibraryPackages(language: string): Promise<{name: string; description: string}[]> {
  try {
    const response = await fetch(`${API_BASE}/api/library-packages?language=${language}`);
    return await response.json();
  } catch (error) {
    return [];
  }
}
