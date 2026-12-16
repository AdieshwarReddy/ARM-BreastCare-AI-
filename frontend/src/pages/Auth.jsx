import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { AppLayout } from "@/components/AppLayout";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { supabase, isSupabaseConfigured } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { BRANDING } from "@/config/branding";
import pinkRibbon from "@/assets/pink-ribbon.png";

const authSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  fullName: z.string().optional(),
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
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) navigate("/history");
    }).catch(() => {});
  }, [navigate]);

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const validation = authSchema.safeParse({ email, password, fullName });
      if (!validation.success) {
        toast({ variant: "destructive", title: "Validation Error", description: validation.error.errors[0].message });
        return;
      }
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) {
          toast({ variant: "destructive", title: "Sign In Failed", description: error.message });
        } else {
          toast({ title: "Signed in", description: "Optional research history sync is active." });
          navigate("/history");
        }
      } else {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/`,
            data: { full_name: fullName },
          },
        });
        if (error) {
          toast({ variant: "destructive", title: "Registration Failed", description: error.message });
        } else {
          toast({ title: "Account Created", description: "Check your email if confirmation is enabled." });
          navigate("/history");
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout>
      <div className="max-w-md mx-auto py-6 space-y-6">
        <div className="text-center space-y-2">
          <img src={pinkRibbon} alt="ARM BreastCare AI" className="h-12 w-12 mx-auto" />
          <h1 className="text-2xl font-bold">{BRANDING.name}</h1>
          <Badge variant={isSupabaseConfigured ? "default" : "secondary"}>
            {isSupabaseConfigured ? "Supabase Cloud Auth" : "Local Browser Demo Auth (Optional)"}
          </Badge>
        </div>

        <DisclaimerBanner compact />

        <Card>
          <CardHeader>
            <CardTitle>{isLogin ? "Optional Sign In" : "Create Research Account"}</CardTitle>
            <CardDescription>
              Registration is optional—all classification, explainability, and dataset tools work anonymously.
              Sign in only to persist non-identifiable WDBC research logs per account.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAuth} className="space-y-4">
              {!isLogin && (
                <div className="space-y-1.5">
                  <Label htmlFor="fullName">Researcher Display Name</Label>
                  <Input
                    id="fullName"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Researcher"
                    required={!isLogin}
                  />
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="researcher@example.edu"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Authenticating..." : isLogin ? "Sign In" : "Create Account"}
              </Button>
            </form>

            <div className="mt-4 text-center text-sm">
              <button
                type="button"
                onClick={() => setIsLogin(!isLogin)}
                className="text-accent hover:underline"
              >
                {isLogin ? "Need an optional account? Register" : "Already registered? Sign in"}
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
