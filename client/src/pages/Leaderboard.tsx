import { Navbar } from "@/components/Navbar";
import { Badge } from "@/components/ui/badge";
import { Trophy, Medal, Crown, Flame } from "lucide-react";
import { motion } from "framer-motion";

export default function Leaderboard() {
  const leaders = [
    { rank: 1, user: "AlgoMaster_99", xp: 15420, solved: 420, streak: 45 },
    { rank: 2, user: "Pythonista_X", xp: 14850, solved: 395, streak: 12 },
    { rank: 3, user: "CodeNinja", xp: 13200, solved: 350, streak: 28 },
    { rank: 4, user: "ByteWizard", xp: 12100, solved: 310, streak: 5 },
    { rank: 5, user: "NullPointer", xp: 11500, solved: 290, streak: 1 },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <div className="max-w-4xl mx-auto p-6 md:p-12 space-y-8">
        
        <div className="text-center space-y-4 mb-12">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="inline-flex items-center justify-center p-4 rounded-full bg-primary/10 border border-primary/20 mb-4"
          >
            <Trophy className="w-12 h-12 text-primary" />
          </motion.div>
          <h1 className="text-4xl md:text-5xl font-heading font-bold">Global Leaderboard</h1>
          <p className="text-muted-foreground">Top performers this season. Rise through the ranks!</p>
        </div>

        <div className="grid gap-4">
          <div className="grid grid-cols-12 gap-4 px-6 py-3 text-sm font-medium text-muted-foreground border-b border-border/50 uppercase tracking-wider">
            <div className="col-span-2 md:col-span-1 text-center">Rank</div>
            <div className="col-span-6 md:col-span-5">User</div>
            <div className="col-span-2 md:col-span-2 text-right">Solved</div>
            <div className="col-span-2 md:col-span-2 text-right hidden md:block">Streak</div>
            <div className="col-span-2 md:col-span-2 text-right">XP</div>
          </div>

          {leaders.map((leader, index) => (
            <motion.div
              key={leader.user}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`
                grid grid-cols-12 gap-4 items-center px-6 py-4 rounded-xl border transition-all duration-300
                ${index === 0 ? 'bg-gradient-to-r from-primary/10 to-transparent border-primary/50 shadow-[0_0_20px_rgba(255,215,0,0.1)]' : 'bg-card border-border hover:border-primary/30'}
              `}
            >
              <div className="col-span-2 md:col-span-1 flex justify-center">
                {index === 0 ? (
                  <Crown className="w-6 h-6 text-[#FFD700] fill-[#FFD700]/20" />
                ) : index === 1 ? (
                  <Medal className="w-6 h-6 text-gray-300" />
                ) : index === 2 ? (
                  <Medal className="w-6 h-6 text-amber-700" />
                ) : (
                  <span className="font-mono font-bold text-muted-foreground">#{leader.rank}</span>
                )}
              </div>

              <div className="col-span-6 md:col-span-5 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center font-bold text-xs">
                  {leader.user.substring(0, 2).toUpperCase()}
                </div>
                <span className={`font-bold ${index === 0 ? 'text-primary' : 'text-foreground'}`}>
                  {leader.user}
                </span>
              </div>

              <div className="col-span-2 md:col-span-2 text-right font-mono text-sm">
                {leader.solved}
              </div>

              <div className="col-span-2 md:col-span-2 hidden md:flex justify-end items-center gap-1 text-orange-500">
                <Flame className="w-4 h-4 fill-orange-500/20" />
                <span className="font-mono text-sm">{leader.streak}</span>
              </div>

              <div className="col-span-2 md:col-span-2 text-right font-mono font-bold text-primary">
                {leader.xp.toLocaleString()}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
