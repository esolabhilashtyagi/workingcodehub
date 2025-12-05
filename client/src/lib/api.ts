import { Problem } from "./mockData";

// Python backend API base URL
const API_BASE = "http://localhost:8000/api";

export async function fetchProblems(): Promise<Problem[]> {
  try {
    const response = await fetch(`${API_BASE}/problems`);
    if (!response.ok) throw new Error('Failed to fetch problems');
    return await response.json();
  } catch (error) {
    console.error('Error fetching problems:', error);
    // Fallback to mock data if backend is not available
    const { problems } = await import("./mockData");
    return problems;
  }
}

export async function fetchProblem(id: string): Promise<Problem | undefined> {
  try {
    const response = await fetch(`${API_BASE}/problems/${id}`);
    if (!response.ok) {
      if (response.status === 404) return undefined;
      throw new Error('Failed to fetch problem');
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching problem:', error);
    // Fallback to mock data if backend is not available
    const { problems } = await import("./mockData");
    return problems.find(p => p.id === id);
  }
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
