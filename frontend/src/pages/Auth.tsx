import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Code2, ArrowLeft } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { loginUser, registerUser } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

export default function Auth() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regName, setRegName] = useState("");
  const [regRole, setRegRole] = useState("candidate");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    const result = await loginUser(loginEmail, loginPassword);
    
    if (result.error) {
      toast({ title: "Login Failed", description: result.error, variant: "destructive" });
    } else if (result.user) {
      localStorage.setItem("user", JSON.stringify(result.user));
      toast({ title: "Welcome back!", description: `Logged in as ${result.user.name}` });
      setLocation(result.user.role === "recruiter" ? "/recruiter" : "/candidate");
    }
    
    setIsLoading(false);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    const result = await registerUser(regEmail, regPassword, regName, regRole);
    
    if (result.error) {
      toast({ title: "Registration Failed", description: result.error, variant: "destructive" });
    } else if (result.user) {
      localStorage.setItem("user", JSON.stringify(result.user));
      toast({ title: "Account Created!", description: `Welcome, ${result.user.name}!` });
      setLocation(result.user.role === "recruiter" ? "/recruiter" : "/candidate");
    }
    
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[100px] -z-10" />

      <div className="w-full max-w-md space-y-8">
        <div className="text-center space-y-2">
          <div className="flex justify-center mb-6">
            <div className="p-3 rounded-xl bg-primary/10 border border-primary/20">
              <Code2 className="w-10 h-10 text-primary" />
            </div>
          </div>
          <h1 className="text-3xl font-heading font-bold">Welcome to CodeDuel</h1>
          <p className="text-muted-foreground">Technical assessments made simple</p>
        </div>

        <Card className="border-border/50 bg-card/50 backdrop-blur-xl">
          <Tabs defaultValue="login" className="w-full">
            <CardHeader>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login" data-testid="tab-login">Login</TabsTrigger>
                <TabsTrigger value="register" data-testid="tab-register">Register</TabsTrigger>
              </TabsList>
            </CardHeader>
            
            <CardContent>
              <TabsContent value="login">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input 
                      id="email" 
                      type="email" 
                      placeholder="name@example.com" 
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      required 
                      data-testid="input-login-email"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <Input 
                      id="password" 
                      type="password" 
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      required 
                      data-testid="input-login-password"
                    />
                  </div>
                  <Button type="submit" className="w-full font-bold" disabled={isLoading} data-testid="button-login">
                    {isLoading ? "Signing in..." : "Sign In"}
                  </Button>
                </form>
              </TabsContent>
              
              <TabsContent value="register">
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="reg-name">Full Name</Label>
                    <Input 
                      id="reg-name" 
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      required 
                      data-testid="input-reg-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reg-email">Email</Label>
                    <Input 
                      id="reg-email" 
                      type="email" 
                      placeholder="name@example.com"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      required 
                      data-testid="input-reg-email"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reg-password">Password</Label>
                    <Input 
                      id="reg-password" 
                      type="password"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      required 
                      data-testid="input-reg-password"
                    />
                  </div>
                  <div className="space-y-3">
                    <Label>I am a:</Label>
                    <RadioGroup value={regRole} onValueChange={setRegRole} className="flex gap-4">
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="candidate" id="candidate" data-testid="radio-candidate" />
                        <Label htmlFor="candidate" className="cursor-pointer">Candidate</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="recruiter" id="recruiter" data-testid="radio-recruiter" />
                        <Label htmlFor="recruiter" className="cursor-pointer">Recruiter</Label>
                      </div>
                    </RadioGroup>
                  </div>
                  <Button type="submit" className="w-full font-bold" disabled={isLoading} data-testid="button-register">
                    {isLoading ? "Creating account..." : "Create Account"}
                  </Button>
                </form>
              </TabsContent>
            </CardContent>
          </Tabs>
        </Card>

        <div className="text-center">
          <Link href="/" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
