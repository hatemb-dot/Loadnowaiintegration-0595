import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useState } from "react";
import { authClient } from "../lib/auth-client";

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const [showPass, setShowPass] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError("Please enter your email and password");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const { data, error: authError } = await authClient.signIn.email({
        email: email.trim().toLowerCase(),
        password,
      });
      if (authError) {
        setError(authError.message || "Invalid credentials");
      } else {
        setLocation("/dashboard");
      }
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  function fillDemo() {
    setEmail("test@loadnow.com");
    setPassword("test1234");
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4">
      {/* Logo */}
      <div className="flex items-center gap-3 mb-10 cursor-pointer" onClick={() => setLocation("/")}>
        <img src="/logo.png" alt="LoadNow AI" className="h-12 w-12 object-contain" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
        <span className="text-2xl font-bold text-foreground">LoadNow AI</span>
      </div>

      {/* Login Card */}
      <div className="w-full max-w-md gradient-card rounded-2xl p-8">
        <h1 className="text-2xl font-bold text-foreground italic text-center mb-1">Welcome back</h1>
        <p className="text-sm text-muted-foreground text-center mb-6">Sign in to your account to continue</p>

        {/* Error */}
        {error && (
          <div className="mb-4 bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3 text-sm text-red-400">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSignIn} className="space-y-4">
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Email</label>
            <Input
              type="email"
              placeholder="you@example.com"
              className="bg-secondary border-border h-11"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-sm text-muted-foreground">Password</label>
            </div>
            <div className="relative">
              <Input
                type={showPass ? "text" : "password"}
                placeholder="••••••••"
                className="bg-secondary border-border h-11 pr-10"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                onClick={() => setShowPass(!showPass)}
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            className="w-full h-11 font-semibold text-base bg-gradient-to-r from-emerald-500 via-cyan-500 to-purple-500 text-white border-0"
            disabled={loading}
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            {loading ? "Signing in..." : "Sign in"}
          </Button>
        </form>

        {/* Demo Credentials */}
        <div
          className="mt-5 bg-primary/10 border border-primary/20 rounded-lg p-3 cursor-pointer hover:bg-primary/15 transition-colors"
          onClick={fillDemo}
        >
          <p className="text-sm font-medium text-foreground mb-1">Demo Credentials (click to fill):</p>
          <p className="text-xs text-muted-foreground">Email: <strong className="text-foreground">test@loadnow.com</strong></p>
          <p className="text-xs text-muted-foreground">Password: <strong className="text-foreground">test1234</strong></p>
        </div>

        <p className="text-sm text-center text-muted-foreground mt-4">
          Don't have an account?{" "}
          <button onClick={() => setLocation("/register")} className="text-primary hover:underline">
            Create one
          </button>
        </p>
      </div>
    </div>
  );
}
