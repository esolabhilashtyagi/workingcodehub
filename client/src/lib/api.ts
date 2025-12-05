import { Problem } from "./mockData";

// This will be replaced with actual API calls to the Python backend
// once the fullstack upgrade is complete.

const API_BASE = "/api";

export async function fetchProblems(): Promise<Problem[]> {
  // Placeholder for: return fetch(`${API_BASE}/problems`).then(res => res.json());
  const { problems } = await import("./mockData");
  return problems;
}

export async function fetchProblem(id: string): Promise<Problem | undefined> {
  // Placeholder for: return fetch(`${API_BASE}/problems/${id}`).then(res => res.json());
  const { problems } = await import("./mockData");
  return problems.find(p => p.id === id);
}

export async function submitSolution(
  problemId: string, 
  language: string, 
  code: string
): Promise<{ status: "success" | "error"; output: string }> {
  // Placeholder for Python backend execution
  /*
  const res = await fetch(`${API_BASE}/execute`, {
    method: "POST",
    body: JSON.stringify({ problemId, language, code })
  });
  return res.json();
  */

  // Mock execution for prototype
  return new Promise((resolve) => {
    setTimeout(() => {
      const isSuccess = Math.random() > 0.3;
      resolve({
        status: isSuccess ? "success" : "error",
        output: isSuccess 
          ? "Accepted\nRuntime: 45ms\nMemory: 16.2MB\n\nAll test cases passed."
          : "Wrong Answer\n\nInput: [1, 2]\nOutput: undefined\nExpected: [3]"
      });
    }, 1500);
  });
}
