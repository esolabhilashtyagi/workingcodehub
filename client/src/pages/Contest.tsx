import { useState, useEffect } from "react";
import { Navbar } from "@/components/Navbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, Clock, Trophy, ArrowRight, Users, Loader2, ExternalLink } from "lucide-react";
import { motion } from "framer-motion";
import { fetchContests } from "@/lib/api";

interface Contest {
  title: string;
  titleSlug?: string;
  startTime: number;
  duration: number;
  cardImg?: string;
}

export default function Contest() {
  const [contests, setContests] = useState<Contest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadContests = async () => {
      try {
        const data = await fetchContests();
        if (data && Array.isArray(data)) {
          setContests(data);
        } else if (data && data.contests) {
          setContests(data.contests);
        }
      } catch (err) {
        setError('Failed to load contests');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadContests();
  }, []);

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp * 1000);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  };

  const getTimeUntil = (timestamp: number) => {
    const now = Date.now() / 1000;
    const diff = timestamp - now;
    
    if (diff <= 0) return 'Started';
    
    const days = Math.floor(diff / 86400);
    const hours = Math.floor((diff % 86400) / 3600);
    const minutes = Math.floor((diff % 3600) / 60);
    
    if (days > 0) return `Starts in ${days}d ${hours}h`;
    if (hours > 0) return `Starts in ${hours}h ${minutes}m`;
    return `Starts in ${minutes}m`;
  };

  const isActive = (contest: Contest) => {
    const now = Date.now() / 1000;
    return now >= contest.startTime && now < contest.startTime + contest.duration;
  };

  const activeContests = contests.filter(c => isActive(c));
  const upcomingContests = contests.filter(c => !isActive(c) && c.startTime > Date.now() / 1000);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <div className="max-w-5xl mx-auto p-6 md:p-12 space-y-12">
        
        <div className="text-center space-y-4">
          <h1 className="text-4xl md:text-5xl font-heading font-bold">Contests</h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Compete with the best programmers from around the world. 
            Prove your skills in real-time LeetCode contests.
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <span className="ml-3 text-muted-foreground">Loading contests...</span>
          </div>
        ) : error ? (
          <div className="text-center py-20">
            <p className="text-red-400">{error}</p>
          </div>
        ) : (
          <>
            {/* Active Contests */}
            {activeContests.length > 0 && (
              <section className="space-y-6">
                <h2 className="text-2xl font-heading font-bold flex items-center gap-2">
                  <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                  </span>
                  Happening Now
                </h2>
                
                <div className="grid gap-6">
                  {activeContests.map((contest, index) => (
                    <motion.div
                      key={contest.titleSlug || index}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      <Card className="border-primary/50 bg-primary/5 overflow-hidden relative">
                        <div className="absolute top-0 left-0 w-1 h-full bg-primary animate-pulse" />
                        <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                          <div className="space-y-1">
                            <CardTitle className="text-2xl">{contest.title}</CardTitle>
                            <CardDescription className="text-primary font-bold flex items-center gap-2">
                              <Clock className="w-4 h-4" />
                              Live Now
                            </CardDescription>
                          </div>
                          <Badge className="bg-primary text-primary-foreground hover:bg-primary/90">Live</Badge>
                        </CardHeader>
                        <CardContent>
                          <div className="flex items-center gap-6 text-sm text-muted-foreground mb-6">
                            <div className="flex items-center gap-2">
                              <Clock className="w-4 h-4" />
                              Duration: {formatDuration(contest.duration)}
                            </div>
                            <div className="flex items-center gap-2">
                              <Trophy className="w-4 h-4" />
                              Ranked
                            </div>
                          </div>
                          <a 
                            href={`https://leetcode.com/contest/${contest.titleSlug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Button className="w-full font-bold shadow-lg shadow-primary/20">
                              Enter Contest <ExternalLink className="w-4 h-4 ml-2" />
                            </Button>
                          </a>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </section>
            )}

            {/* Upcoming Contests */}
            <section className="space-y-6">
              <h2 className="text-2xl font-heading font-bold">Upcoming Contests</h2>
              {upcomingContests.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">
                  <p>No upcoming contests scheduled at this time.</p>
                  <p className="text-sm mt-2">Check back later for new contests!</p>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-6">
                  {upcomingContests.map((contest, index) => (
                    <motion.div
                      key={contest.titleSlug || index}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <Card className="hover:border-primary/50 transition-all duration-300">
                        <CardHeader>
                          <CardTitle className="text-xl">{contest.title}</CardTitle>
                          <CardDescription className="flex items-center gap-2">
                            <Calendar className="w-4 h-4" />
                            {formatDate(contest.startTime)}
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="flex justify-between items-center">
                            <div className="space-y-1 text-sm text-muted-foreground">
                              <p>Duration: {formatDuration(contest.duration)}</p>
                              <p className="text-primary font-medium">{getTimeUntil(contest.startTime)}</p>
                            </div>
                            <a 
                              href={`https://leetcode.com/contest/${contest.titleSlug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <Button variant="outline" className="hover:bg-secondary hover:text-primary">
                                Register <ExternalLink className="w-3 h-3 ml-1" />
                              </Button>
                            </a>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              )}
            </section>

            {/* Contest Info */}
            <section className="bg-secondary/30 rounded-xl p-6 border border-border/50">
              <h3 className="text-lg font-bold mb-4">About LeetCode Contests</h3>
              <div className="grid md:grid-cols-3 gap-6 text-sm text-muted-foreground">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-foreground font-medium">
                    <Clock className="w-4 h-4 text-primary" />
                    Weekly Contest
                  </div>
                  <p>Every Sunday at 10:30 AM GMT+8. Duration: 1.5 hours with 4 problems.</p>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-foreground font-medium">
                    <Calendar className="w-4 h-4 text-primary" />
                    Biweekly Contest
                  </div>
                  <p>Every other Saturday at 10:30 PM GMT+8. Duration: 1.5 hours with 4 problems.</p>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-foreground font-medium">
                    <Trophy className="w-4 h-4 text-primary" />
                    Ranking
                  </div>
                  <p>Global ranking based on solving time and penalties. Top performers earn LeetCoins!</p>
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
