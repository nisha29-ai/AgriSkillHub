import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { analyzeCropImage, askAgricultureAssistant } from "./gemini";
import { getSupabaseAdmin } from "./_core/supabase";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";

const role = z.enum(["student", "farmer", "company", "college", "trainer", "admin"]);
function requireSupabase(ctx: { supabaseUser: { id: string } | null; profile: { role: z.infer<typeof role> } | null }) {
  if (!ctx.supabaseUser || !ctx.profile) throw new TRPCError({ code: "UNAUTHORIZED", message: "A configured Supabase session and profile are required." });
  return { userId: ctx.supabaseUser.id, profile: ctx.profile };
}
function requireRole(ctx: Parameters<typeof requireSupabase>[0], roles: Array<z.infer<typeof role>>) {
  const auth = requireSupabase(ctx);
  if (!roles.includes(auth.profile.role)) throw new TRPCError({ code: "FORBIDDEN", message: "Your role cannot perform this action." });
  return auth;
}
async function activity(userId: string, eventType: string, entityType?: string, entityId?: string) {
  await getSupabaseAdmin().from("activity_events").insert({ user_id: userId, event_type: eventType, entity_type: entityType ?? null, entity_id: entityId ?? null });
}

export const phase2Router = router({
  profile: router({
    me: protectedProcedure.query(({ ctx }) => requireSupabase(ctx).profile),
    update: protectedProcedure.input(z.object({ fullName: z.string().min(1).max(120), bio: z.string().max(1000).optional(), organizationName: z.string().max(160).optional(), role: role.optional() })).mutation(async ({ ctx, input }) => {
      const auth = requireSupabase(ctx);
      const safeRole = input.role && auth.profile.role === "admin" ? input.role : auth.profile.role;
      const { data, error } = await getSupabaseAdmin().from("profiles").update({ full_name: input.fullName, bio: input.bio ?? null, organization_name: input.organizationName ?? null, role: safeRole }).eq("id", auth.userId).select().single();
      if (error) throw new TRPCError({ code: "BAD_REQUEST", message: error.message });
      return data;
    }),
  }),
  courses: router({
    list: publicProcedure.query(async () => {
      const { data, error } = await getSupabaseAdmin().from("courses").select("*").eq("published", true).order("created_at", { ascending: false });
      if (error) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
      return data ?? [];
    }),
    create: protectedProcedure.input(z.object({ title: z.string().min(3).max(160), description: z.string().max(4000), level: z.string().max(40), durationWeeks: z.number().int().positive().max(52), published: z.boolean().default(false) })).mutation(async ({ ctx, input }) => {
      const auth = requireRole(ctx, ["company", "college", "trainer", "admin"]);
      const { data, error } = await getSupabaseAdmin().from("courses").insert({ created_by: auth.userId, title: input.title, description: input.description, level: input.level, duration_weeks: input.durationWeeks, published: input.published }).select().single();
      if (error) throw new TRPCError({ code: "BAD_REQUEST", message: error.message });
      await activity(auth.userId, "course_created", "course", data.id);
      return data;
    }),
    mine: protectedProcedure.query(async ({ ctx }) => {
      const auth = requireSupabase(ctx);
      const { data, error } = await getSupabaseAdmin().from("enrollments").select("*, course:courses(*)").eq("student_id", auth.userId).order("enrolled_at", { ascending: false });
      if (error) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
      return data ?? [];
    }),
    enroll: protectedProcedure.input(z.object({ courseId: z.string().uuid() })).mutation(async ({ ctx, input }) => {
      const auth = requireRole(ctx, ["student", "farmer"]);
      const { data, error } = await getSupabaseAdmin().from("enrollments").insert({ course_id: input.courseId, student_id: auth.userId }).select().single();
      if (error) throw new TRPCError({ code: "BAD_REQUEST", message: error.message });
      await activity(auth.userId, "course_enrolled", "course", input.courseId);
      return data;
    }),
    updateProgress: protectedProcedure.input(z.object({ enrollmentId: z.string().uuid(), progressPercent: z.number().int().min(0).max(100) })).mutation(async ({ ctx, input }) => {
      const auth = requireSupabase(ctx);
      const { data, error } = await getSupabaseAdmin().from("enrollments").update({ progress_percent: input.progressPercent, status: input.progressPercent === 100 ? "completed" : "active", completed_at: input.progressPercent === 100 ? new Date().toISOString() : null }).eq("id", input.enrollmentId).eq("student_id", auth.userId).select().single();
      if (error) throw new TRPCError({ code: "BAD_REQUEST", message: error.message });
      await activity(auth.userId, "course_progress_updated", "enrollment", input.enrollmentId);
      return data;
    }),
  }),
  assignments: router({
    create: protectedProcedure.input(z.object({ courseId: z.string().uuid(), title: z.string().min(3), instructions: z.string().max(8000), dueAt: z.string().datetime().optional() })).mutation(async ({ ctx, input }) => {
      const auth = requireRole(ctx, ["trainer", "company", "college", "admin"]);
      const { data, error } = await getSupabaseAdmin().from("assignments").insert({ course_id: input.courseId, created_by: auth.userId, title: input.title, instructions: input.instructions, due_at: input.dueAt ?? null }).select().single();
      if (error) throw new TRPCError({ code: "BAD_REQUEST", message: error.message });
      return data;
    }),
    submit: protectedProcedure.input(z.object({ assignmentId: z.string().uuid(), reportText: z.string().max(12000), filePath: z.string().max(500).optional() })).mutation(async ({ ctx, input }) => {
      const auth = requireRole(ctx, ["student", "farmer"]);
      const { data, error } = await getSupabaseAdmin().from("submissions").upsert({ assignment_id: input.assignmentId, student_id: auth.userId, report_text: input.reportText, file_path: input.filePath ?? null }, { onConflict: "assignment_id,student_id" }).select().single();
      if (error) throw new TRPCError({ code: "BAD_REQUEST", message: error.message });
      await activity(auth.userId, "assignment_submitted", "submission", data.id);
      return data;
    }),
    evaluate: protectedProcedure.input(z.object({ submissionId: z.string().uuid(), score: z.number().min(0).max(100), feedback: z.string().max(5000) })).mutation(async ({ ctx, input }) => {
      const auth = requireRole(ctx, ["trainer", "company", "college", "admin"]);
      const { data, error } = await getSupabaseAdmin().from("submissions").update({ score: input.score, feedback: input.feedback, evaluated_by: auth.userId, evaluated_at: new Date().toISOString() }).eq("id", input.submissionId).select().single();
      if (error) throw new TRPCError({ code: "BAD_REQUEST", message: error.message });
      return data;
    }),
  }),
  internships: router({
    list: publicProcedure.query(async () => {
      const { data, error } = await getSupabaseAdmin().from("internships").select("*").eq("is_open", true).order("created_at", { ascending: false });
      if (error) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
      return data ?? [];
    }),
    create: protectedProcedure.input(z.object({ title: z.string().min(3), description: z.string().max(8000), location: z.string().max(160).optional(), skills: z.array(z.string().max(60)).max(20) })).mutation(async ({ ctx, input }) => {
      const auth = requireRole(ctx, ["company"]);
      const { data, error } = await getSupabaseAdmin().from("internships").insert({ company_id: auth.userId, ...input }).select().single();
      if (error) throw new TRPCError({ code: "BAD_REQUEST", message: error.message });
      return data;
    }),
    submitApplication: protectedProcedure.input(z.object({ internshipId: z.string().uuid(), coverNote: z.string().max(5000) })).mutation(async ({ ctx, input }) => {
      const auth = requireRole(ctx, ["student"]);
      const { data, error } = await getSupabaseAdmin().from("internship_applications").insert({ internship_id: input.internshipId, student_id: auth.userId, cover_note: input.coverNote }).select().single();
      if (error) throw new TRPCError({ code: "BAD_REQUEST", message: error.message });
      await activity(auth.userId, "internship_applied", "internship", input.internshipId);
      return data;
    }),
    reviewApplication: protectedProcedure.input(z.object({ applicationId: z.string().uuid(), status: z.enum(["shortlisted", "rejected", "accepted"]) })).mutation(async ({ ctx, input }) => {
      const auth = requireRole(ctx, ["company", "admin"]);
      const { data: application } = await getSupabaseAdmin().from("internship_applications").select("internship_id").eq("id", input.applicationId).single();
      if (!application) throw new TRPCError({ code: "NOT_FOUND", message: "Application not found" });
      const { data, error } = await getSupabaseAdmin().from("internship_applications").update({ status: input.status }).eq("id", input.applicationId).select().single();
      if (error) throw new TRPCError({ code: "BAD_REQUEST", message: error.message });
      await activity(auth.userId, "internship_application_reviewed", "application", input.applicationId);
      return data;
    }),
  }),
  certificates: router({
    verify: publicProcedure.input(z.object({ verificationId: z.string().min(4).max(64) })).query(async ({ input }) => {
      const { data, error } = await getSupabaseAdmin().from("certificates").select("verification_id,issued_at,metadata,course:courses(title),student:profiles(full_name)").eq("verification_id", input.verificationId.toUpperCase()).maybeSingle();
      if (error) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
      return data;
    }),
    issue: protectedProcedure.input(z.object({ courseId: z.string().uuid(), studentId: z.string().uuid(), metadata: z.record(z.string(), z.unknown()).optional() })).mutation(async ({ ctx, input }) => {
      const auth = requireRole(ctx, ["trainer", "college", "admin"]);
      const { data, error } = await getSupabaseAdmin().from("certificates").insert({ course_id: input.courseId, student_id: input.studentId, issued_by: auth.userId, metadata: input.metadata ?? {} }).select().single();
      if (error) throw new TRPCError({ code: "BAD_REQUEST", message: error.message });
      return data;
    }),
  }),
  crop: router({
    analyze: protectedProcedure.input(z.object({ fileName: z.string().regex(/^[a-zA-Z0-9._-]+$/), contentType: z.enum(["image/jpeg", "image/png", "image/webp"]), base64: z.string().min(100).max(14_000_000), question: z.string().max(1000).optional() })).mutation(async ({ ctx, input }) => {
      const auth = requireRole(ctx, ["farmer"]);
      const bucket = process.env.SUPABASE_STORAGE_BUCKET ?? "crop-images";
      const path = `${auth.userId}/${crypto.randomUUID()}-${input.fileName}`;
      const bytes = Buffer.from(input.base64.replace(/^data:[^;]+;base64,/, ""), "base64");
      const storage = getSupabaseAdmin().storage.from(bucket);
      const upload = await storage.upload(path, bytes, { contentType: input.contentType, upsert: false });
      if (upload.error) throw new TRPCError({ code: "BAD_REQUEST", message: upload.error.message });
      const imageDataUrl = `data:${input.contentType};base64,${input.base64.replace(/^data:[^;]+;base64,/, "")}`;
      const aiText = await analyzeCropImage(imageDataUrl, input.question);
      const { data, error } = await getSupabaseAdmin().from("crop_analyses").insert({ farmer_id: auth.userId, image_path: path, mime_type: input.contentType, question: input.question ?? null, ai_result: { text: aiText } }).select().single();
      if (error) throw new TRPCError({ code: "BAD_REQUEST", message: error.message });
      await getSupabaseAdmin().from("file_uploads").insert({ owner_id: auth.userId, bucket, path, mime_type: input.contentType, size_bytes: bytes.length });
      await activity(auth.userId, "crop_analysis_created", "crop_analysis", data.id);
      return data;
    }),
  }),
  assistant: router({ ask: protectedProcedure.input(z.object({ question: z.string().min(2).max(4000) })).mutation(async ({ ctx, input }) => { const auth = requireSupabase(ctx); const answer = await askAgricultureAssistant(input.question); await activity(auth.userId, "assistant_question"); return { answer, disclaimer: "AI-assisted guidance is a starting point, not verified agricultural advice." }; }) }),
  notifications: protectedProcedure.query(async ({ ctx }) => { const auth = requireSupabase(ctx); const { data, error } = await getSupabaseAdmin().from("notifications").select("*").eq("user_id", auth.userId).order("created_at", { ascending: false }).limit(50); if (error) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message }); return data ?? []; }),
});
