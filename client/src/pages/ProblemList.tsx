import { useState } from "react";
import { Link } from "wouter";
import { problems } from "@/lib/mockData";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Search, Filter, ArrowRight, Code } from "lucide-react";
import { motion } from "framer-motion";

export default function ProblemList() {
  const [search, setSearch] = useState("");

  const filteredProblems = problems.filter(p => 
    p.title.toLowerCase().includes(search.toLowerCase()) ||
    p.description.toLowerCase().includes(search.toLowerCase())
  );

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
              placeholder="Search problems..." 
              className="pl-10 bg-secondary/50 border-border focus:border-primary/50 transition-all"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <button className="px-4 py-2 rounded-lg bg-secondary/50 border border-border hover:bg-secondary hover:text-primary transition-colors text-sm font-medium flex items-center gap-2">
              <Filter className="w-4 h-4" />
              Filter
            </button>
            <button className="px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors text-sm font-bold shadow-[0_0_20px_rgba(255,215,0,0.3)]">
              Pick Random
            </button>
          </div>
        </div>

        {/* Problem Grid */}
        <div className="grid gap-4">
          {filteredProblems.map((problem, index) => (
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
