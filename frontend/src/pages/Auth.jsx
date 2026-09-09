import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Navigation } from "@/components/Navigation";
import pinkRibbon from "@/assets/pink-ribbon.png";
import { z } from "zod";
const authSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  fullName: z.string().optional()
});
export default function Auth() {
  const [searchParams] = useSearchParams();
  const mode = searchParams.get("mode") || "login";
  const [isLogin, setIsLogin] = useState(mode === "login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        navigate("/dashboard");
      }
    };
    checkUser();
  }, [navigate]);
  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const validation = authSchema.safeParse({ email, password, fullName });
      if (!validation.success) {
        toast({
          variant: "destructive",
          title: "Validation Error",
          description: validation.error.errors[0].message
        });
        setLoading(false);
        return;
      }
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });
        if (error) {
          if (error.message.includes("Invalid login credentials")) {
            toast({
              variant: "destructive",
              title: "Login Failed",
              description: "Invalid email or password. Please try again."
            });
          } else {
            toast({
              variant: "destructive",
              title: "Login Failed",
              description: error.message
            });
          }
        } else {
          toast({
            title: "Welcome back!",
            description: "You have successfully logged in."
          });
          navigate("/dashboard");
        }
      } else {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/`,
            data: {
              full_name: fullName
            }
          }
        });
        if (error) {
          if (error.message.includes("already registered")) {
            toast({
              variant: "destructive",
              title: "Account Exists",
              description: "This email is already registered. Please log in instead."
            });
          } else {
            toast({
              variant: "destructive",
              title: "Sign Up Failed",
              description: error.message
            });
          }
        } else {
          toast({
            title: "Welcome to Hope Connect!",
            description: "Your account has been created successfully."
          });
          navigate("/dashboard");
        }
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "An unexpected error occurred. Please try again."
      });
    } finally {
      setLoading(false);
    }
  };
  return <div className="min-h-screen bg-background">
      <Navigation />
      <div className="container mx-auto px-4 pt-24 pb-12">
        <div className="max-w-md mx-auto">
          <div className="text-center mb-8">
            <img src={pinkRibbon} alt="Pink Ribbon" className="h-16 w-16 mx-auto mb-4" />
            <h1 className="text-4xl font-bold mb-2">Hope Connect</h1>
            <p className="text-muted-foreground">
              {isLogin ? "Welcome back" : "Join our community"}
            </p>
          </div>

          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle>{isLogin ? "Login" : "Create Account"}</CardTitle>
              <CardDescription>
                {isLogin ? "Enter your credentials to access your account" : "Sign up to start your health journey"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAuth} className="space-y-4">
                {!isLogin && <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input
    id="fullName"
    type="text"
    placeholder="Jane Doe"
    value={fullName}
    onChange={(e) => setFullName(e.target.value)}
    required={!isLogin}
  />
                  </div>}
                
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
    id="email"
    type="email"
    placeholder="you@example.com"
    value={email}
    onChange={(e) => setEmail(e.target.value)}
    required
  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
    id="password"
    type="password"
    placeholder="••••••••"
    value={password}
    onChange={(e) => setPassword(e.target.value)}
    required
  />
                  {!isLogin && <p className="text-xs text-muted-foreground">
                      Must be at least 6 characters
                    </p>}
                </div>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Please wait..." : isLogin ? "Login" : "Sign Up"}
                </Button>
              </form>

              <div className="mt-4 text-center text-sm">
                <button
    type="button"
    onClick={() => setIsLogin(!isLogin)}
    className="text-primary hover:underline"
  >
                  {isLogin ? "Don't have an account? Sign up" : "Already have an account? Login"}
                </button>
              </div>
            </CardContent>
          </Card>

          <p className="text-center text-xs text-muted-foreground mt-6">
            By continuing, you agree to our terms of service and privacy policy.
          </p>
        </div>
      </div>
    </div>;
}
