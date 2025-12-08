import { Link, useLocation } from "wouter";
import { Code2, User, Trophy } from "lucide-react";

export function Navbar() {
  const [location] = useLocation();

  return (
    <nav className="h-16 border-b border-border/40 bg-background/80 backdrop-blur-md sticky top-0 z-50">
      <div className="container mx-auto h-full flex items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 group cursor-pointer">
          <div className="p-2 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
            <Code2 className="w-6 h-6 text-primary" />
          </div>
          <span className="font-heading font-bold text-xl tracking-tight">
            Code<span className="text-primary">Duel</span>
          </span>
        </Link>

        <div className="flex items-center gap-6">
          <Link href="/" className={`text-sm font-medium transition-colors hover:text-primary ${location === '/' ? 'text-primary' : 'text-muted-foreground'}`}>
            Problems
          </Link>
          <Link href="/contest" className={`text-sm font-medium transition-colors hover:text-primary ${location === '/contest' ? 'text-primary' : 'text-muted-foreground'}`}>
            Contest
          </Link>
          <Link href="/leaderboard" className={`text-sm font-medium transition-colors hover:text-primary ${location === '/leaderboard' ? 'text-primary' : 'text-muted-foreground'}`}>
            Leaderboard
          </Link>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary/50 border border-border/50">
            <Trophy className="w-4 h-4 text-primary" />
            <span className="text-xs font-mono font-medium text-primary">2450 XP</span>
          </div>
          <Link href="/auth">
            <button className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center border border-border hover:border-primary/50 transition-colors">
              <User className="w-4 h-4 text-muted-foreground" />
            </button>
          </Link>
        </div>
      </div>
    </nav>
  );
}
