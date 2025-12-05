import { Problem } from "./mockData";

// API base URL - proxied through Node.js server
const API_BASE = "/api";

async function fetchWithRetry<T>(
  url: string,
  options?: RequestInit,
  retries = 5,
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
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    } catch (error) {
      if (i === retries - 1) throw error;
      await new Promise(r => setTimeout(r, delay));
    }
  }
  throw new Error('Max retries exceeded');
}

export async function fetchProblems(): Promise<Problem[]> {
  const response = await fetchWithRetry(`${API_BASE}/problems`);
  if (!response.ok) throw new Error('Failed to fetch problems');
  return await response.json();
}

export async function fetchProblem(id: string): Promise<Problem | undefined> {
  const response = await fetchWithRetry(`${API_BASE}/problems/${id}`);
  if (!response.ok) {
    if (response.status === 404) return undefined;
    throw new Error('Failed to fetch problem');
  }
  return await response.json();
}

export async function submitSolution(
  problemId: string, 
  language: string, 
  code: string
): Promise<{ status: "success" | "error"; output: string }> {
  try {
    const response = await fetch(`${API_BASE}/execute`, {
      method: "POST",
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ problemId, language, code })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Execution failed');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error executing code:', error);
    return {
      status: "error",
      output: `Execution failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}
