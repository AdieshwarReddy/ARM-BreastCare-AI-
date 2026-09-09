import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { LogOut, Menu, X, Sparkles, Activity } from "lucide-react";
import pinkRibbon from "@/assets/pink-ribbon.png";

export const Navigation = () => {
  const [user, setUser] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    }).catch(() => {});

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription?.unsubscribe();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut().catch(() => {});
    setUser(null);
    navigate("/");
  };

  const navLinks = [
    { to: "/predict", label: "ML Predict", highlight: true },
    { to: "/history", label: "History" },
    { to: "/model-info", label: "Model Benchmarks" },
    ...(user ? [{ to: "/dashboard", label: "Dashboard" }] : []),
    { to: "/assessment", label: "Symptom Check" },
    { to: "/about", label: "About" }
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-md border-b border-border/80 shadow-sm">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3 hover:opacity-90 transition-opacity">
          <img src={pinkRibbon} alt="Pink Ribbon" className="h-8 w-8" />
          <span className="text-2xl font-bold bg-gradient-hero bg-clip-text text-transparent">
            Hope Connect
          </span>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-1.5">
          {navLinks.map((link) => (
            <Button
              key={link.to}
              variant={link.highlight ? "default" : "ghost"}
              size="sm"
              className={link.highlight ? "shadow-sm font-semibold" : ""}
              asChild
            >
              <Link to={link.to}>
                {link.highlight && <Sparkles className="h-3.5 w-3.5 mr-1" />}
                {link.label}
              </Link>
            </Button>
          ))}

          <div className="h-5 w-[1px] bg-border mx-1" />

          {user ? (
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-1.5" />
              Logout
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" asChild>
                <Link to="/auth">Sign In</Link>
              </Button>
              <Button size="sm" variant="outline" asChild>
                <Link to="/auth?mode=signup">Register</Link>
              </Button>
            </div>
          )}
        </div>

        {/* Mobile menu toggle */}
        <Button
          variant="ghost"
          size="sm"
          className="md:hidden"
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>

      {/* Mobile dropdown */}
      {mobileOpen && (
        <div className="md:hidden border-b border-border bg-background p-4 space-y-2">
          {navLinks.map((link) => (
            <Button
              key={link.to}
              variant={link.highlight ? "default" : "ghost"}
              size="sm"
              className="w-full justify-start"
              asChild
              onClick={() => setMobileOpen(false)}
            >
              <Link to={link.to}>
                {link.highlight && <Activity className="h-4 w-4 mr-2" />}
                {link.label}
              </Link>
            </Button>
          ))}
          <div className="pt-2 border-t border-border flex flex-col gap-2">
            {user ? (
              <Button variant="outline" size="sm" onClick={handleLogout} className="w-full">
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            ) : (
              <>
                <Button variant="outline" size="sm" asChild className="w-full">
                  <Link to="/auth">Sign In</Link>
                </Button>
                <Button size="sm" asChild className="w-full">
                  <Link to="/auth?mode=signup">Register</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};
