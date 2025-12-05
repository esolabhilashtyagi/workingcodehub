import { useState, useMemo, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Problem } from "@/lib/mockData";
import { fetchProblems } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Search, Filter, ArrowRight, Code, X, Loader2 } from "lucide-react";
import { motion } from "framer-motion";

export default function ProblemList() {
  const [search, setSearch] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState<string | null>(null);
  const [, setLocation] = useLocation();
  const [problems, setProblems] = useState<Problem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProblems()
      .then(data => {
        setProblems(data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to fetch problems:', err);
        setLoading(false);
      });
  }, []);

  const filteredProblems = useMemo(() => {
    return problems.filter(p => {
      const matchesSearch = search.trim() === "" || 
        p.title.toLowerCase().includes(search.toLowerCase()) ||
        p.description.toLowerCase().includes(search.toLowerCase());
      
      const matchesDifficulty = !difficultyFilter || p.difficulty === difficultyFilter;
      
      return matchesSearch && matchesDifficulty;
    });
  }, [search, difficultyFilter, problems]);

  const handlePickRandom = () => {
    if (problems.length === 0) return;
    const randomIndex = Math.floor(Math.random() * problems.length);
    const randomProblem = problems[randomIndex];
    setLocation(`/problem/${randomProblem.id}`);
  };

  const getDifficultyColor = (diff: string) => {
    switch (diff) {
      case "Easy": return "text-green-400 bg-green-400/10 border-green-400/20";
      case "Medium": return "text-yellow-400 bg-yellow-400/10 border-yellow-400/20";
      case "Hard": return "text-red-400 bg-red-400/10 border-red-400/20";
      default: return "text-muted-foreground";
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground p-6 md:p-12">
      <div className="max-w-5xl mx-auto space-y-12">
        
        {/* Hero Section */}
        <div className="text-center space-y-6 py-12">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-5xl md:text-7xl font-heading font-bold tracking-tight"
          >
            Master the <br/>
            <span className="text-gradient-gold">Art of Code</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-xl text-muted-foreground max-w-2xl mx-auto"
          >
            Join the elite community of competitive programmers. 
            Solve problems, optimize algorithms, and climb the global ranks.
          </motion.p>
        </div>

        {/* Filters & Search */}
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between sticky top-20 z-30 bg-background/80 backdrop-blur-xl p-4 rounded-xl border border-border/40 shadow-2xl shadow-black/50">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              type="text"
              data-testid="input-search"
              placeholder="Search problems..." 
              className="pl-10 pr-10 bg-secondary/50 border-border focus:border-primary/50 transition-all"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button 
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                data-testid="button-clear-search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="flex gap-2 flex-wrap justify-center">
            <div className="flex gap-1">
              {["Easy", "Medium", "Hard"].map((diff) => (
                <button 
                  key={diff}
                  onClick={() => setDifficultyFilter(difficultyFilter === diff ? null : diff)}
                  data-testid={`button-filter-${diff.toLowerCase()}`}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-all ${
                    difficultyFilter === diff 
                      ? getDifficultyColor(diff) + " border-current"
                      : "bg-secondary/50 border-border hover:bg-secondary text-muted-foreground"
                  }`}
                >
                  {diff}
                </button>
              ))}
            </div>
            <button 
              onClick={handlePickRandom}
              data-testid="button-pick-random"
              className="px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors text-sm font-bold shadow-[0_0_20px_rgba(255,215,0,0.3)]"
            >
              Pick Random
            </button>
          </div>
        </div>

        {/* Problem Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <span className="ml-3 text-muted-foreground">Loading problems...</span>
          </div>
        ) : filteredProblems.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-muted-foreground text-lg">No problems found matching your criteria</p>
            <button 
              onClick={() => { setSearch(""); setDifficultyFilter(null); }}
              className="mt-4 text-primary hover:underline"
              data-testid="button-clear-filters"
            >
              Clear filters
            </button>
          </div>
        ) : null}
        <div className="grid gap-4">
          {!loading && filteredProblems.map((problem, index) => (
            <motion.div
              key={problem.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Link href={`/problem/${problem.id}`}>
                <div className="group relative overflow-hidden rounded-xl bg-card border border-border hover:border-primary/50 transition-all duration-300 p-6 flex items-center justify-between cursor-pointer hover:shadow-[0_0_30px_rgba(0,0,0,0.5)]">
                  <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  
                  <div className="flex items-center gap-6 z-10">
                    <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                      <Code className="w-6 h-6 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-lg font-bold group-hover:text-primary transition-colors">{problem.title}</h3>
                      <div className="flex gap-3 text-sm text-muted-foreground">
                        <span>Acceptance: 65%</span>
                        <span>•</span>
                        <span>{problem.examples.length} Test Cases</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-6 z-10">
                    <Badge variant="outline" className={`${getDifficultyColor(problem.difficulty)} px-3 py-1`}>
                      {problem.difficulty}
                    </Badge>
                    <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
