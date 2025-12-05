import { Navbar } from "@/components/Navbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, Clock, Trophy, ArrowRight, Users } from "lucide-react";
import { motion } from "framer-motion";

export default function Contest() {
  const activeContests = [
    {
      id: 1,
      title: "Weekly Contest 385",
      startTime: "Live Now",
      duration: "1h 30m",
      participants: 12450,
      status: "active"
    }
  ];

  const upcomingContests = [
    {
      id: 2,
      title: "Bi-Weekly Contest 124",
      startTime: "Starts in 2 days",
      duration: "1h 30m",
      participants: 4500,
      status: "upcoming"
    },
    {
      id: 3,
      title: "Weekly Contest 386",
      startTime: "Starts in 9 days",
      duration: "1h 30m",
      participants: 1200,
      status: "upcoming"
    }
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <div className="max-w-5xl mx-auto p-6 md:p-12 space-y-12">
        
        <div className="text-center space-y-4">
          <h1 className="text-4xl md:text-5xl font-heading font-bold">Contests</h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Compete with the best programmers from around the world. 
            Prove your skills in real-time.
          </p>
        </div>

        {/* Active Contests */}
        <section className="space-y-6">
          <h2 className="text-2xl font-heading font-bold flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
            </span>
            Happening Now
          </h2>
          
          <div className="grid gap-6">
            {activeContests.map((contest) => (
              <motion.div
                key={contest.id}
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
                        Ends in 45m 12s
                      </CardDescription>
                    </div>
                    <Badge className="bg-primary text-primary-foreground hover:bg-primary/90">Live</Badge>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-6 text-sm text-muted-foreground mb-6">
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4" />
                        {contest.participants.toLocaleString()} Participants
                      </div>
                      <div className="flex items-center gap-2">
                        <Trophy className="w-4 h-4" />
                        Ranked
                      </div>
                    </div>
                    <Button className="w-full font-bold shadow-lg shadow-primary/20">
                      Enter Contest <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Upcoming Contests */}
        <section className="space-y-6">
          <h2 className="text-2xl font-heading font-bold">Upcoming</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {upcomingContests.map((contest, index) => (
              <motion.div
                key={contest.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="hover:border-primary/50 transition-all duration-300">
                  <CardHeader>
                    <CardTitle className="text-xl">{contest.title}</CardTitle>
                    <CardDescription className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      {contest.startTime}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex justify-between items-center">
                      <div className="text-sm text-muted-foreground">
                        Duration: {contest.duration}
                      </div>
                      <Button variant="outline" className="hover:bg-secondary hover:text-primary">
                        Register
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </section>

      </div>
    </div>
  );
}
