import { useState, useEffect } from "react";
import { useParams } from "wouter";
import { problems } from "@/lib/mockData";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import Editor from "@monaco-editor/react";
import { Play, CheckCircle2, AlertCircle, Terminal, ChevronLeft } from "lucide-react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";

type Language = "python" | "javascript" | "cpp";

export default function ProblemSolve() {
  const { id } = useParams();
  const problem = problems.find(p => p.id === id);
  const [language, setLanguage] = useState<Language>("python");
  const [code, setCode] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<"idle" | "success" | "error">("idle");
  const [output, setOutput] = useState<string>("");

  useEffect(() => {
    if (problem) {
      setCode(problem.starterCode[language]);
    }
  }, [problem, language]);

  if (!problem) return <div className="p-10 text-center">Problem not found</div>;

  const handleRun = () => {
    setIsRunning(true);
    setResult("idle");
    setOutput("Running tests...");
    
    // Mock execution delay
    setTimeout(() => {
      setIsRunning(false);
      const isSuccess = Math.random() > 0.3; // 70% success rate for demo
      setResult(isSuccess ? "success" : "error");
      setOutput(isSuccess 
        ? `Accepted\nRuntime: 45ms\nMemory: 16.2MB\n\nAll ${problem.examples.length} test cases passed.`
        : `Wrong Answer\n\nInput: ${problem.examples[0].input}\nOutput: undefined\nExpected: ${problem.examples[0].output}`
      );
    }, 1500);
  };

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
            <Badge variant="outline" className="text-xs">
              {problem.difficulty}
            </Badge>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <select 
            value={language}
            onChange={(e) => setLanguage(e.target.value as Language)}
            className="bg-secondary border border-border rounded-md text-sm px-3 py-1.5 focus:outline-none focus:border-primary/50"
          >
            <option value="python">Python</option>
            <option value="javascript">JavaScript</option>
            <option value="cpp">C++</option>
          </select>
          <button 
            onClick={handleRun}
            disabled={isRunning}
            className="flex items-center gap-2 px-4 py-1.5 bg-primary text-primary-foreground rounded-md text-sm font-bold hover:brightness-110 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isRunning ? (
              <>Running...</>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                Run
              </>
            )}
          </button>
        </div>
      </div>

      <ResizablePanelGroup direction="horizontal" className="flex-1">
        
        {/* Problem Description Panel */}
        <ResizablePanel defaultSize={40} minSize={30}>
          <ScrollArea className="h-full p-6">
            <div className="prose prose-invert max-w-none">
              <h3 className="text-xl font-bold mb-4">Description</h3>
              <div className="text-muted-foreground whitespace-pre-line leading-relaxed">
                {problem.description}
              </div>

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
                      <div className="flex gap-2">
                        <span className="text-muted-foreground w-16">Output:</span>
                        <span className="text-foreground">{ex.output}</span>
                      </div>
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

              <h3 className="text-xl font-bold mt-8 mb-4">Constraints</h3>
              <ul className="list-disc pl-5 space-y-1 text-muted-foreground font-mono text-sm">
                {problem.constraints.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          </ScrollArea>
        </ResizablePanel>
        
        <ResizableHandle withHandle />
        
        {/* Code Editor Panel */}
        <ResizablePanel defaultSize={60}>
          <ResizablePanelGroup direction="vertical">
            
            <ResizablePanel defaultSize={70}>
              <Editor
                height="100%"
                theme="vs-dark"
                language={language}
                value={code}
                onChange={(val) => setCode(val || "")}
                options={{
                  minimap: { enabled: false },
                  fontSize: 14,
                  fontFamily: "'JetBrains Mono', monospace",
                  padding: { top: 20 },
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                }}
              />
            </ResizablePanel>

            <ResizableHandle withHandle />

            {/* Console Panel */}
            <ResizablePanel defaultSize={30} minSize={10}>
              <div className="h-full flex flex-col bg-card">
                <div className="h-10 border-b border-border px-4 flex items-center gap-2 shrink-0">
                  <Terminal className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-medium text-muted-foreground">Console</span>
                </div>
                <div className="flex-1 p-4 font-mono text-sm overflow-auto">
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
                    {(result !== "idle" || isRunning) && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="space-y-2"
                      >
                        {isRunning ? (
                          <div className="flex items-center gap-2 text-primary">
                            <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                            Running test cases...
                          </div>
                        ) : (
                          <>
                            <div className={`flex items-center gap-2 font-bold ${result === "success" ? "text-green-400" : "text-red-400"}`}>
                              {result === "success" ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                              {result === "success" ? "Accepted" : "Wrong Answer"}
                            </div>
                            <div className="whitespace-pre-wrap text-muted-foreground border-l-2 border-border pl-4 py-2">
                              {output}
                            </div>
                          </>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </ResizablePanel>

          </ResizablePanelGroup>
        </ResizablePanel>
        
      </ResizablePanelGroup>
    </div>
  );
}
