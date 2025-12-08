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
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

async function fetchWithRetry(
  url: string,
  options?: RequestInit,
  retries = 3,
  delay = 1000
): Promise<Response> {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(url, options);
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
