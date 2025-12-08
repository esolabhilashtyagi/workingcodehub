import { useState, useEffect } from "react";
import { useParams } from "wouter";
import { fetchProblem, runCode, submitSolution, Problem } from "@/lib/api";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import Editor from "@monaco-editor/react";
import { Play, CheckCircle2, AlertCircle, Terminal, ChevronLeft, Send, RotateCcw, Loader2 } from "lucide-react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

type Language = "python" | "javascript" | "cpp" | "java";

const LANGUAGE_LABELS: Record<Language, string> = {
  python: "Python 3",
  javascript: "JavaScript",
  cpp: "C++",
  java: "Java"
};

const DEFAULT_CODE: Record<Language, string> = {
  python: `# Write your solution here
def solution():
    pass

# Read input and call your solution
`,
  javascript: `// Write your solution here
function solution() {
    
}

// Read input and call your solution
`,
  cpp: `#include <iostream>
using namespace std;

int main() {
    // Write your solution here
    
    return 0;
}`,
  java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        // Write your solution here
        
    }
}`
};

export default function ProblemSolve() {
  const { id } = useParams();
  const [problem, setProblem] = useState<Problem | undefined>();
  const [loading, setLoading] = useState(true);
  const [language, setLanguage] = useState<Language>("python");
  const [code, setCode] = useState("");
  const [customInput, setCustomInput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<"idle" | "success" | "error">("idle");
  const [output, setOutput] = useState<string>("");
  const [runtime, setRuntime] = useState<string>("");
  const [memory, setMemory] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"testcase" | "result">("testcase");

  useEffect(() => {
    if (id) {
      setLoading(true);
      fetchProblem(id).then(p => {
        setProblem(p);
        if (p) {
          // Set starter code from API or default
          const starterCode = p.starterCode?.[language] || DEFAULT_CODE[language];
          setCode(starterCode);
          // Set example test case as custom input
          if (p.exampleTestcases) {
            setCustomInput(p.exampleTestcases);
          }
        }
        setLoading(false);
      });
    }
  }, [id]);

  useEffect(() => {
    if (problem) {
      const starterCode = problem.starterCode?.[language] || DEFAULT_CODE[language];
      setCode(starterCode);
    }
  }, [language, problem]);

  const handleRun = async () => {
    setIsRunning(true);
    setResult("idle");
    setOutput("Running code...");
    setActiveTab("result");
    
    try {
      const response = await runCode(language, code, customInput);
      setResult(response.status);
      setOutput(response.output);
      setRuntime(response.runtime || "");
      setMemory(response.memory || "");
    } catch (error) {
      setResult("error");
      setOutput("Execution failed. Please try again.");
    } finally {
      setIsRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (!problem) return;
    
    setIsSubmitting(true);
    setResult("idle");
    setOutput("Submitting solution...");
    setActiveTab("result");
    
    try {
      const response = await submitSolution(
        problem.id, 
        language, 
        code,
        customInput
      );
      setResult(response.status);
      setOutput(response.output);
      setRuntime(response.runtime || "");
      setMemory(response.memory || "");
    } catch (error) {
      setResult("error");
      setOutput("Submission failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    if (problem) {
      const starterCode = problem.starterCode?.[language] || DEFAULT_CODE[language];
      setCode(starterCode);
    }
  };

  const getDifficultyColor = (diff: string) => {
    switch (diff) {
      case "Easy": return "text-green-400 bg-green-400/10 border-green-400/20";
      case "Medium": return "text-yellow-400 bg-yellow-400/10 border-yellow-400/20";
      case "Hard": return "text-red-400 bg-red-400/10 border-red-400/20";
      default: return "text-muted-foreground";
    }
  };

  if (loading) {
    return (
      <div className="h-[calc(100vh-64px)] flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">Loading problem...</span>
      </div>
    );
  }

  if (!problem) {
    return (
      <div className="h-[calc(100vh-64px)] flex flex-col items-center justify-center bg-background">
        <p className="text-xl text-muted-foreground mb-4">Problem not found</p>
        <Link href="/">
          <button className="text-primary hover:underline">Back to problems</button>
        </Link>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-64px)] flex flex-col bg-background overflow-hidden">
      {/* Header */}
      <div className="h-14 border-b border-border bg-secondary/20 flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-4">
          <Link href="/" className="p-2 hover:bg-secondary rounded-md transition-colors">
            <ChevronLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-2">
            <h2 className="font-bold">{problem.title}</h2>
            <Badge variant="outline" className={`text-xs ${getDifficultyColor(problem.difficulty)}`}>
              {problem.difficulty}
            </Badge>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <select 
            value={language}
            onChange={(e) => setLanguage(e.target.value as Language)}
            className="bg-secondary border border-border rounded-md text-sm px-3 py-1.5 focus:outline-none focus:border-primary/50"
            data-testid="select-language"
          >
            {Object.entries(LANGUAGE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <button
            onClick={handleReset}
            className="p-2 hover:bg-secondary rounded-md transition-colors"
            title="Reset code"
            data-testid="button-reset"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button 
            onClick={handleRun}
            disabled={isRunning || isSubmitting}
            className="flex items-center gap-2 px-4 py-1.5 bg-secondary border border-border text-foreground rounded-md text-sm font-medium hover:bg-secondary/80 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            data-testid="button-run"
          >
            {isRunning ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4" />
            )}
            Run
          </button>
          <button 
            onClick={handleSubmit}
            disabled={isRunning || isSubmitting}
            className="flex items-center gap-2 px-4 py-1.5 bg-primary text-primary-foreground rounded-md text-sm font-bold hover:brightness-110 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            data-testid="button-submit"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            Submit
          </button>
        </div>
      </div>

      <ResizablePanelGroup direction="horizontal" className="flex-1">
        
        {/* Problem Description Panel */}
        <ResizablePanel defaultSize={40} minSize={25}>
          <ScrollArea className="h-full p-6">
            <div className="prose prose-invert max-w-none">
              <h3 className="text-xl font-bold mb-4">Description</h3>
              <div 
                className="text-muted-foreground leading-relaxed problem-description"
                dangerouslySetInnerHTML={{ __html: problem.description || 'No description available.' }}
              />

              {problem.examples && problem.examples.length > 0 && (
                <>
                  <h3 className="text-xl font-bold mt-8 mb-4">Examples</h3>
                  <div className="space-y-4">
                    {problem.examples.map((ex, i) => (
                      <div key={i} className="bg-secondary/30 rounded-lg p-4 border border-border/50">
                        <p className="font-mono text-sm text-muted-foreground mb-2">Example {i + 1}:</p>
                        <div className="space-y-2 text-sm font-mono">
                          <div className="flex gap-2">
                            <span className="text-muted-foreground w-16">Input:</span>
                            <span className="text-foreground">{ex.input}</span>
                          </div>
                          {ex.output && (
                            <div className="flex gap-2">
                              <span className="text-muted-foreground w-16">Output:</span>
                              <span className="text-foreground">{ex.output}</span>
                            </div>
                          )}
                          {ex.explanation && (
                            <div className="flex gap-2">
                              <span className="text-muted-foreground w-16">Note:</span>
                              <span className="text-muted-foreground">{ex.explanation}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {problem.constraints && problem.constraints.length > 0 && (
                <>
                  <h3 className="text-xl font-bold mt-8 mb-4">Constraints</h3>
                  <ul className="list-disc pl-5 space-y-1 text-muted-foreground font-mono text-sm">
                    {problem.constraints.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </>
              )}

              {problem.hints && problem.hints.length > 0 && (
                <>
                  <h3 className="text-xl font-bold mt-8 mb-4">Hints</h3>
                  <div className="space-y-2">
                    {problem.hints.map((hint, i) => (
                      <details key={i} className="bg-secondary/30 rounded-lg p-3 border border-border/50">
                        <summary className="cursor-pointer text-sm font-medium">Hint {i + 1}</summary>
                        <p className="mt-2 text-sm text-muted-foreground">{hint}</p>
                      </details>
                    ))}
                  </div>
                </>
              )}

              {problem.topicTags && problem.topicTags.length > 0 && (
                <>
                  <h3 className="text-xl font-bold mt-8 mb-4">Related Topics</h3>
                  <div className="flex flex-wrap gap-2">
                    {problem.topicTags.map((tag, i) => (
                      <Badge key={i} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </>
              )}
            </div>
          </ScrollArea>
        </ResizablePanel>
        
        <ResizableHandle withHandle />
        
        {/* Code Editor Panel */}
        <ResizablePanel defaultSize={60}>
          <ResizablePanelGroup direction="vertical">
            
            <ResizablePanel defaultSize={65}>
              <Editor
                height="100%"
                theme="vs-dark"
                language={language === 'cpp' ? 'cpp' : language}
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
            </ResizablePanel>

            <ResizableHandle withHandle />

            {/* Console Panel */}
            <ResizablePanel defaultSize={35} minSize={15}>
              <div className="h-full flex flex-col bg-card">
                {/* Tabs */}
                <div className="h-10 border-b border-border px-4 flex items-center gap-4 shrink-0">
                  <button
                    onClick={() => setActiveTab("testcase")}
                    className={`text-sm font-medium transition-colors ${
                      activeTab === "testcase" 
                        ? "text-foreground" 
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Testcase
                  </button>
                  <button
                    onClick={() => setActiveTab("result")}
                    className={`text-sm font-medium transition-colors flex items-center gap-2 ${
                      activeTab === "result" 
                        ? "text-foreground" 
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Terminal className="w-4 h-4" />
                    Result
                  </button>
                </div>
                
                <div className="flex-1 p-4 overflow-auto">
                  {activeTab === "testcase" ? (
                    <div className="space-y-3">
                      <label className="text-sm text-muted-foreground">Custom Input:</label>
                      <textarea
                        value={customInput}
                        onChange={(e) => setCustomInput(e.target.value)}
                        placeholder="Enter your test input here..."
                        className="w-full h-32 bg-secondary/50 border border-border rounded-lg p-3 text-sm font-mono resize-none focus:outline-none focus:border-primary/50"
                        data-testid="textarea-input"
                      />
                    </div>
                  ) : (
                    <div className="font-mono text-sm">
                      <AnimatePresence mode="wait">
                        {result === "idle" && !output && (
                          <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="text-muted-foreground/50 italic"
                          >
                            Run your code to see results...
                          </motion.div>
                        )}
                        {(result !== "idle" || isRunning || isSubmitting || output) && (
                          <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="space-y-3"
                          >
                            {(isRunning || isSubmitting) ? (
                              <div className="flex items-center gap-2 text-primary">
                                <Loader2 className="w-4 h-4 animate-spin" />
                                {isSubmitting ? 'Submitting...' : 'Running...'}
                              </div>
                            ) : (
                              <>
                                <div className={`flex items-center gap-2 font-bold ${result === "success" ? "text-green-400" : "text-red-400"}`}>
                                  {result === "success" ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                                  {result === "success" ? "Accepted" : "Error"}
                                </div>
                                {(runtime || memory) && (
                                  <div className="flex gap-4 text-xs text-muted-foreground">
                                    {runtime && <span>Runtime: {runtime}</span>}
                                    {memory && <span>Memory: {memory}</span>}
                                  </div>
                                )}
                                <div className="whitespace-pre-wrap text-muted-foreground border-l-2 border-border pl-4 py-2 bg-secondary/30 rounded-r">
                                  {output}
                                </div>
                              </>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}
                </div>
              </div>
            </ResizablePanel>

          </ResizablePanelGroup>
        </ResizablePanel>
        
      </ResizablePanelGroup>
    </div>
  );
}
