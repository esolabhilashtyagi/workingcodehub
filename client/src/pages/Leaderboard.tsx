import { useState, useEffect } from "react";
import { Navbar } from "@/components/Navbar";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Trophy, Medal, Crown, Flame, Search, Loader2, ExternalLink, User } from "lucide-react";
import { motion } from "framer-motion";
import { fetchUserProfile, fetchUserSolved, fetchUserContest } from "@/lib/api";

interface UserStats {
  username: string;
  name?: string;
  avatar?: string;
  ranking?: number;
  solved?: number;
  streak?: number;
  contestRating?: number;
  contestsAttended?: number;
}

export default function Leaderboard() {
  const [searchUsername, setSearchUsername] = useState("");
  const [searchedUser, setSearchedUser] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const topUsers: UserStats[] = [
    { username: "tourist", ranking: 1, solved: 3200, contestRating: 3800, streak: 100 },
    { username: "Benq", ranking: 2, solved: 2800, contestRating: 3600, streak: 50 },
    { username: "jiangly", ranking: 3, solved: 2500, contestRating: 3500, streak: 75 },
    { username: "neal_wu", ranking: 4, solved: 2300, contestRating: 3400, streak: 30 },
    { username: "ecnerwala", ranking: 5, solved: 2100, contestRating: 3300, streak: 45 },
  ];

  const handleSearch = async () => {
    if (!searchUsername.trim()) return;
    
    setLoading(true);
    setError(null);
    setSearchedUser(null);
    
    try {
      const [profile, solved, contest] = await Promise.all([
        fetchUserProfile(searchUsername),
        fetchUserSolved(searchUsername),
        fetchUserContest(searchUsername)
      ]);
      
      if (profile) {
        setSearchedUser({
          username: searchUsername,
          name: profile.name,
          avatar: profile.avatar,
          ranking: profile.ranking,
          solved: solved?.solvedProblem || solved?.easySolved + solved?.mediumSolved + solved?.hardSolved || 0,
          contestRating: contest?.contestRating,
          contestsAttended: contest?.contestAttend,
          streak: 0
        });
      } else {
        setError('User not found. Please check the username.');
      }
    } catch (err) {
      setError('Failed to fetch user data. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Crown className="w-6 h-6 text-[#FFD700] fill-[#FFD700]/20" />;
    if (rank === 2) return <Medal className="w-6 h-6 text-gray-300" />;
    if (rank === 3) return <Medal className="w-6 h-6 text-amber-700" />;
    return <span className="font-mono font-bold text-muted-foreground">#{rank}</span>;
  };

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
          <h1 className="text-4xl md:text-5xl font-heading font-bold">Leaderboard</h1>
          <p className="text-muted-foreground">Search for any LeetCode user to see their stats</p>
        </div>

        {/* Search User */}
        <div className="bg-card rounded-xl p-6 border border-border">
          <h3 className="text-lg font-bold mb-4">Search LeetCode User</h3>
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Enter LeetCode username..."
                value={searchUsername}
                onChange={(e) => setSearchUsername(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="pl-10"
                data-testid="input-username"
              />
            </div>
            <button
              onClick={handleSearch}
              disabled={loading || !searchUsername.trim()}
              className="px-6 py-2 bg-primary text-primary-foreground rounded-lg font-bold hover:brightness-110 transition-all disabled:opacity-50"
              data-testid="button-search"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Search'}
            </button>
          </div>

          {error && (
            <p className="mt-4 text-red-400 text-sm">{error}</p>
          )}

          {searchedUser && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 p-4 bg-secondary/30 rounded-lg border border-border/50"
            >
              <div className="flex items-center gap-4">
                {searchedUser.avatar ? (
                  <img 
                    src={searchedUser.avatar} 
                    alt={searchedUser.username}
                    className="w-16 h-16 rounded-full border-2 border-primary"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center border-2 border-primary">
                    <User className="w-8 h-8 text-muted-foreground" />
                  </div>
                )}
                <div className="flex-1">
                  <h4 className="text-xl font-bold">{searchedUser.name || searchedUser.username}</h4>
                  <p className="text-muted-foreground">@{searchedUser.username}</p>
                </div>
                <a 
                  href={`https://leetcode.com/${searchedUser.username}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline flex items-center gap-1"
                >
                  View Profile <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                <div className="text-center p-3 bg-background rounded-lg">
                  <p className="text-2xl font-bold text-primary">{searchedUser.ranking?.toLocaleString() || 'N/A'}</p>
                  <p className="text-xs text-muted-foreground">Global Rank</p>
                </div>
                <div className="text-center p-3 bg-background rounded-lg">
                  <p className="text-2xl font-bold text-green-400">{searchedUser.solved || 0}</p>
                  <p className="text-xs text-muted-foreground">Problems Solved</p>
                </div>
                <div className="text-center p-3 bg-background rounded-lg">
                  <p className="text-2xl font-bold text-yellow-400">{searchedUser.contestRating?.toFixed(0) || 'N/A'}</p>
                  <p className="text-xs text-muted-foreground">Contest Rating</p>
                </div>
                <div className="text-center p-3 bg-background rounded-lg">
                  <p className="text-2xl font-bold text-purple-400">{searchedUser.contestsAttended || 0}</p>
                  <p className="text-xs text-muted-foreground">Contests</p>
                </div>
              </div>
            </motion.div>
          )}
        </div>

        {/* Top Users */}
        <div className="space-y-4">
          <h3 className="text-xl font-bold">Featured Top Coders</h3>
          <p className="text-sm text-muted-foreground">Some of the world's best competitive programmers</p>
          
          <div className="grid grid-cols-12 gap-4 px-6 py-3 text-sm font-medium text-muted-foreground border-b border-border/50 uppercase tracking-wider">
            <div className="col-span-2 md:col-span-1 text-center">Rank</div>
            <div className="col-span-6 md:col-span-5">User</div>
            <div className="col-span-2 md:col-span-2 text-right">Solved</div>
            <div className="col-span-2 md:col-span-2 text-right hidden md:block">Rating</div>
            <div className="col-span-2 md:col-span-2 text-right">Streak</div>
          </div>

          {topUsers.map((user, index) => (
            <motion.div
              key={user.username}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`
                grid grid-cols-12 gap-4 items-center px-6 py-4 rounded-xl border transition-all duration-300
                ${index === 0 ? 'bg-gradient-to-r from-primary/10 to-transparent border-primary/50 shadow-[0_0_20px_rgba(255,215,0,0.1)]' : 'bg-card border-border hover:border-primary/30'}
              `}
            >
              <div className="col-span-2 md:col-span-1 flex justify-center">
                {getRankIcon(index + 1)}
              </div>

              <div className="col-span-6 md:col-span-5 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center font-bold text-xs">
                  {user.username.substring(0, 2).toUpperCase()}
                </div>
                <a 
                  href={`https://leetcode.com/${user.username}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`font-bold hover:underline ${index === 0 ? 'text-primary' : 'text-foreground'}`}
                >
                  {user.username}
                </a>
              </div>

              <div className="col-span-2 md:col-span-2 text-right font-mono text-sm">
                {user.solved?.toLocaleString()}
              </div>

              <div className="col-span-2 md:col-span-2 hidden md:flex justify-end items-center gap-1 text-yellow-400">
                <span className="font-mono text-sm">{user.contestRating}</span>
              </div>

              <div className="col-span-2 md:col-span-2 flex justify-end items-center gap-1 text-orange-500">
                <Flame className="w-4 h-4 fill-orange-500/20" />
                <span className="font-mono text-sm">{user.streak}</span>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Info Box */}
        <div className="bg-secondary/30 rounded-xl p-6 border border-border/50 text-center">
          <p className="text-muted-foreground">
            Search for any LeetCode username above to see their real-time statistics.
            <br />
            <span className="text-xs">Data fetched directly from LeetCode API.</span>
          </p>
        </div>
      </div>
    </div>
  );
}
