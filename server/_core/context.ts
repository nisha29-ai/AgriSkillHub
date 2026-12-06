import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { User } from "../../drizzle/schema";
import { getSupabaseAdmin, getSupabaseUserFromToken } from "./supabase";
import { sdk } from "./sdk";

export type AppProfile = {
  id: string;
  name?: string | null;
  full_name: string;
  email: string;
  role: "student" | "farmer" | "company" | "college" | "trainer" | "admin";
  organization_name?: string | null;
};

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
  supabaseUser: { id: string; email?: string | null } | null;
  profile: AppProfile | null;
};

function bearerToken(req: CreateExpressContextOptions["req"]) {
  const header = req.headers.authorization;
  return typeof header === "string" && header.startsWith("Bearer ") ? header.slice(7) : null;
}

export async function createContext(opts: CreateExpressContextOptions): Promise<TrpcContext> {
  const token = bearerToken(opts.req);
  if (token) {
    const supabaseUser = await getSupabaseUserFromToken(token);
    if (supabaseUser) {
      let profile: AppProfile | null = null;
      try {
        const { data } = await getSupabaseAdmin().from("profiles").select("id,full_name,email,role,organization_name").eq("id", supabaseUser.id).maybeSingle();
        profile = (data as AppProfile | null) ?? null;
      } catch (error) {
        console.warn("[Supabase] Profile lookup unavailable:", error instanceof Error ? error.message : error);
      }
      return { req: opts.req, res: opts.res, user: null, supabaseUser: { id: supabaseUser.id, email: supabaseUser.email }, profile };
    }
  }

  try {
    const user = await sdk.authenticateRequest(opts.req);
    return { req: opts.req, res: opts.res, user, supabaseUser: null, profile: null };
  } catch {
    return { req: opts.req, res: opts.res, user: null, supabaseUser: null, profile: null };
  }
}
