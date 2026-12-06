import { FormEvent, useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { ArrowLeft, Check, Leaf, Loader2, Sprout } from "lucide-react";
import { requireSupabase } from "@/lib/supabase";

type Mode = "login" | "signup" | "reset";
const roles = ["student", "farmer", "company", "college", "trainer"] as const;

export default function AuthPage() {
  const [, navigate] = useLocation();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<(typeof roles)[number]>("student");
  const [busy, setBusy] = useState(false);
  const supabaseConfigured = Boolean(window.__MANUS_CONFIG__?.supabaseUrl && window.__MANUS_CONFIG__?.supabaseAnonKey);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!supabaseConfigured) { toast.error("Supabase is not configured. See PHASE2_SETUP.md."); return; }
    setBusy(true);
    try {
      const supabase = requireSupabase();
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate("/");
        toast.success("Signed in");
      } else if (mode === "signup") {
        const { error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName, role } } });
        if (error) throw error;
        toast.success("Account created. Check your email if confirmation is enabled.");
        setMode("login");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/auth/reset` });
        if (error) throw error;
        toast.success("Password reset instructions sent");
      }
    } catch (error) { toast.error(error instanceof Error ? error.message : "Authentication failed"); } finally { setBusy(false); }
  }

  return <main className="min-h-screen bg-[#f6f8f5] px-4 py-10 text-[#183128]"><div className="mx-auto max-w-md"><button onClick={() => navigate("/")} className="mb-8 flex items-center gap-2 text-sm font-semibold text-[#718177] hover:text-[#1f6b4f]"><ArrowLeft size={16}/> Back to AgriSkillHub</button><div className="mb-8 flex items-center gap-3"><div className="grid size-10 place-items-center rounded-xl bg-[#1f6b4f] text-white"><Sprout size={22}/></div><div><div className="font-semibold tracking-tight">AgriSkill<span className="text-[#1f6b4f]">Hub</span></div><div className="text-[10px] font-semibold uppercase tracking-[.18em] text-[#9baa9e]">learn · practice · grow</div></div></div><div className="rounded-3xl border border-[#e1e9e2] bg-white p-6 shadow-sm sm:p-8"><div className="mb-6"><div className="text-xs font-bold uppercase tracking-[.16em] text-[#9baa9e]">{mode === "reset" ? "Account recovery" : mode === "signup" ? "Join the ecosystem" : "Your learning workspace"}</div><h1 className="mt-2 text-2xl font-semibold tracking-tight">{mode === "reset" ? "Reset your password" : mode === "signup" ? "Create your account" : "Welcome back"}</h1><p className="mt-2 text-sm leading-6 text-[#718177]">{mode === "reset" ? "We’ll send a secure reset link to your email." : "Use your real Supabase account to access persisted learning data."}</p></div>{!supabaseConfigured && <div className="mb-5 rounded-2xl border border-[#eadfca] bg-[#fffaf0] p-3 text-xs leading-5 text-[#816d47]"><span className="font-semibold">Setup required:</span> configure Supabase URL and anon key from `.env.example` before using authentication.</div>}<form onSubmit={submit} className="space-y-4">{mode === "signup" && <><label className="block text-sm font-medium">Full name<input value={fullName} onChange={e => setFullName(e.target.value)} required className="mt-1.5 w-full rounded-xl border border-[#e4ebe5] px-3 py-2.5 outline-none focus:border-[#78a88d]"/></label><div><div className="mb-2 text-sm font-medium">I am joining as</div><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{roles.map(item => <button type="button" key={item} onClick={() => setRole(item)} className={`rounded-xl border px-3 py-2 text-xs font-semibold capitalize ${role === item ? "border-[#a8c9af] bg-[#edf6ef] text-[#1f6b4f]" : "border-[#e4ebe5] text-[#718177]"}`}>{role === item && <Check className="mr-1 inline" size={13}/>} {item}</button>)}</div></div></>}<label className="block text-sm font-medium">Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} required className="mt-1.5 w-full rounded-xl border border-[#e4ebe5] px-3 py-2.5 outline-none focus:border-[#78a88d]"/></label>{mode !== "reset" && <label className="block text-sm font-medium">Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} minLength={8} required className="mt-1.5 w-full rounded-xl border border-[#e4ebe5] px-3 py-2.5 outline-none focus:border-[#78a88d]"/></label>}<button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1f6b4f] px-4 py-3 text-sm font-semibold text-white hover:bg-[#18583f] disabled:opacity-60">{busy && <Loader2 className="animate-spin" size={16}/>} {mode === "reset" ? "Send reset link" : mode === "signup" ? "Create account" : "Sign in"}</button></form><div className="mt-5 flex flex-wrap justify-between gap-3 text-xs font-semibold text-[#1f6b4f]">{mode !== "signup" && <button onClick={() => setMode("signup")}>Create account</button>}{mode === "login" && <button onClick={() => setMode("reset")}>Forgot password?</button>}{mode !== "login" && <button onClick={() => setMode("login")}>Back to sign in</button>}</div></div><div className="mt-5 flex items-center justify-center gap-2 text-xs text-[#9baa9e]"><Leaf size={13}/> Your data stays in your configured Supabase project.</div></div></main>;
}
