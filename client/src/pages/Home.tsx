
import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { trpc } from "@/lib/trpc";
import {
  ArrowUpRight, Award, Bell, BookOpen, Check, ChevronDown,
  CircleHelp, CloudSun, Download, FileCheck2, GraduationCap,
  Leaf, Menu, Search, Send, Settings2, ShieldCheck, Sprout,
  Tractor, TrendingUp, UploadCloud, Users, X
} from "lucide-react";

type Role = "Student" | "Farmer" | "Company" | "College" | "Trainer" | "Admin";

const roleCopy: Record<Role, {
  label: string;
  intro: string;
  icon: typeof Sprout;
  accent: string;
}> = {
  Student: {
    label: "Student workspace",
    intro: "Keep building practical skills that travel from the classroom to the field.",
    icon: GraduationCap,
    accent: "mint"
  },
  Farmer: {
    label: "Farmer workspace",
    intro: "Simple, timely learning and trusted guidance for your next growing decision.",
    icon: Tractor,
    accent: "sand"
  },
  Company: {
    label: "Company workspace",
    intro: "Connect with emerging talent and build a stronger practical pipeline.",
    icon: Users,
    accent: "blue"
  },
  College: {
    label: "College workspace",
    intro: "See how your learners are turning curriculum into capability.",
    icon: BookOpen,
    accent: "lavender"
  },
  Trainer: {
    label: "Trainer workspace",
    intro: "Make every lesson more actionable with clear tasks and feedback.",
    icon: Award,
    accent: "mint"
  },
  Admin: {
    label: "Admin workspace",
    intro: "Keep the learning ecosystem healthy, verified, and moving forward.",
    icon: Settings2,
    accent: "sand"
  },
};

const courses = [
  {
    title: "Regenerative Soil Foundations",
    org: "GreenEarth Institute",
    level: "Beginner",
    duration: "6 weeks",
    progress: 68,
    enrolled: true,
    color: "from-[#dcefe0] to-[#f8fbf7]",
    icon: Leaf,
    lessons: [
      {
        title: "Introduction to Soil Health",
        content: "Soil health refers to the ability of soil to support plant growth and maintain environmental quality. Healthy soil contains minerals, organic matter, water, air and living organisms."
      },
      {
        title: "Understanding Soil Types",
        content: "The main soil types include sandy, clayey and loamy soil. Sandy soil drains water quickly, clayey soil retains more water, and loamy soil provides a balanced environment for plant growth."
      },
      {
        title: "Importance of Organic Matter",
        content: "Organic matter comes from decomposed plant and animal materials. It improves soil structure, supports beneficial microorganisms and helps retain moisture."
      },
      {
        title: "Composting Basics",
        content: "Composting converts organic waste into nutrient-rich material. Dry leaves, vegetable scraps and crop residues can be composted with suitable moisture and aeration."
      },
      {
        title: "Soil Conservation",
        content: "Soil conservation prevents erosion and maintains fertility. Crop rotation, mulching, cover crops and reduced tillage are useful conservation practices."
      }
    ]
  },
  {
    title: "Smart Irrigation & Water Use",
    org: "FieldFlow Labs",
    level: "Intermediate",
    duration: "4 weeks",
    progress: 0,
    enrolled: false,
    color: "from-[#e1edf5] to-[#fbfcfd]",
    icon: CloudSun,
    lessons: [
      {
        title: "Introduction to Irrigation",
        content: "Irrigation is the artificial supply of water to crops. It helps plants receive sufficient water when rainfall is inadequate."
      },
      {
        title: "Drip Irrigation",
        content: "Drip irrigation supplies water slowly near plant roots through pipes and emitters. It reduces water wastage and helps maintain soil moisture."
      },
      {
        title: "Sprinkler Irrigation",
        content: "Sprinkler systems distribute water through pipes and spray nozzles. They imitate rainfall and can be useful for different crop types."
      },
      {
        title: "Smart Irrigation Sensors",
        content: "Soil moisture sensors measure the amount of water in soil. Farmers can use sensor readings to decide when irrigation is needed."
      },
      {
        title: "Water Conservation",
        content: "Water conservation methods include drip irrigation, mulching, rainwater harvesting and irrigation scheduling. These practices help use available water efficiently."
      }
    ]
  },
  {
    title: "Crop Health Scouting",
    org: "AgriNova",
    level: "Beginner",
    duration: "3 weeks",
    progress: 0,
    enrolled: false,
    color: "from-[#f2eadb] to-[#fffdf8]",
    icon: Sprout,
    lessons: [
      {
        title: "Introduction to Crop Scouting",
        content: "Crop scouting is the regular observation of crops to identify their health, growth and possible problems. Early observation helps farmers respond before damage becomes severe."
      },
      {
        title: "Identifying Common Pests",
        content: "Pests such as aphids, caterpillars and whiteflies can damage crops. Check leaves, stems and growing points regularly for signs of infestation."
      },
      {
        title: "Recognizing Plant Diseases",
        content: "Plant diseases may cause leaf spots, wilting, yellowing and unusual growth. Observe affected plants and compare symptoms before deciding on treatment."
      },
      {
        title: "Nutrient Deficiency Symptoms",
        content: "Nutrient deficiencies can cause yellow leaves, poor growth and discoloration. Different nutrients produce different symptoms, so proper diagnosis is important."
      },
      {
        title: "Crop Monitoring Practices",
        content: "Monitor crops regularly, record observations and take photographs of unusual symptoms. Consistent monitoring helps identify changes in crop health."
      }
    ]
  }
];
const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read the selected image."));

    reader.readAsDataURL(file);
  });
export default function Home() {
  const [role, setRole] = useState<Role>("Student");
  const [profileName, setProfileName] = useState("Loading...");
  const [profileOpen, setProfileOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editName, setEditName] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [tab, setTab] = useState<"overview" | "courses" | "certificates" | "admin">("overview");
  const [activeCourse, setActiveCourse] = useState<typeof courses[number] | null>(null);
  const [activeLesson, setActiveLesson] = useState(0);
  const [enrolled, setEnrolled] = useState<string[]>([courses[0].title]);
  const [verifyId, setVerifyId] = useState("");
  const [analysisSent, setAnalysisSent] = useState(false);
  const [analysisResult, setAnalysisResult] = useState("");
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const analyzeCropMutation = trpc.phase2.crop.analyze.useMutation();
  const [roleRequests, setRoleRequests] = useState<any[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const handleCropUpload = async () => {
  toast.info("Upload button clicked!");
console.log("CROP UPLOAD HANDLER STARTED");
  if (!selectedPhoto) {
    toast.error("Please select a crop photo first.");
    return;
  }

  if (!["image/jpeg", "image/png", "image/webp"].includes(selectedPhoto.type)) {
    toast.error("Please select a JPG, PNG, or WebP image.");
    return;
  }

  if (selectedPhoto.size > 10 * 1024 * 1024) {
    toast.error("Image must be smaller than 10 MB.");
    return;
  }

  try {
    setUploading(true);
    setAnalysisSent(false);
    setAnalysisResult("");

    const base64 = await fileToBase64(selectedPhoto);

    const result = await analyzeCropMutation.mutateAsync({
      fileName: selectedPhoto.name,
      contentType: selectedPhoto.type as "image/jpeg" | "image/png" | "image/webp",
      base64,
      question: "Describe the visible crop signs, possible explanations, and safe next steps."
    });

    const aiText = (result.ai_result as { text?: string } | null)?.text;

    setAnalysisResult(aiText || "No analysis text was returned.");
    setAnalysisSent(true);
    toast.success("AI crop review completed!");
  } catch (error) {
    toast.error(error instanceof Error ? error.message : "Crop analysis failed.");
  } finally {
    setUploading(false);
  }
};

  useEffect(() => {
    const loadProfile = async () => {
      if (!supabase) {
        setProfileName("Student");
        return;
      }

      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        setProfileName("Student");
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", user.id)
        .single();

      if (error) {
        console.error("Profile loading error:", error.message);
        setProfileName("Student");
        return;
      }

      setProfileName(data.full_name || "Student");

      setRole(
        data.role.charAt(0).toUpperCase() + data.role.slice(1) as Role
      );
    };

    loadProfile();
  }, []);

  const saveProfile = async () => {
    if (!supabase) return;

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      toast.error("Please log in again.");
      return;
    }

    const { error } = await supabase
      .from("profiles")
      .update({ full_name: editName.trim() })
      .eq("id", user.id);

    if (error) {
      toast.error("Could not update profile.");
      return;
    }

    setProfileName(editName.trim());
    setEditMode(false);
    toast.success("Profile updated successfully!");
  };

  // Workspace switching and privileged-role requests
  const selectRole = async (next: Role) => {
    if (!supabase) {
      toast.error("Database connection unavailable");
      return;
    }

    // If the user is already in this workspace, do nothing.
    if (next === role) {
      setMenuOpen(false);
      return;
    }

    // Trainer and Admin access require approval.
    if (next === "Trainer" || next === "Admin") {
      const { error } = await supabase.rpc("request_role_access", {
        requested_role: next.toLowerCase(),
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      setMenuOpen(false);
      toast.success(`${next} access request submitted for approval`);
      return;
    }

    // Regular workspace switching.
    const { error } = await supabase.rpc("set_my_workspace_role", {
      new_role: next.toLowerCase(),
    });

    if (error) {
      console.error("Role update error:", error.message);
      toast.error("Could not update your role");
      return;
    }

    setRole(next);
    setMenuOpen(false);
    toast.success(`Your profile is now ${next}`);
  };
    
  const loadRoleRequests = async () => {
    if (!supabase || role !== "Admin") return;

    setRequestsLoading(true);

    const { data, error } = await supabase
      .from("role_requests")
      .select("id, user_id, requested_role, status, created_at")
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Request loading error:", error.message);
      toast.error("Could not load role requests");
    } else {
      setRoleRequests(data || []);
    }

    setRequestsLoading(false);
  };

  const reviewRequest = async (requestId: string, approve: boolean) => {
    if (!supabase) return;

    setReviewingId(requestId);

    const { error } = await supabase.rpc("review_role_request", {
      request_id: requestId,
      approve,
    });

    if (error) {
      console.error("Request review error:", error.message);
      toast.error(error.message);
      setReviewingId(null);
      return;
    }

    toast.success(approve ? "Request approved!" : "Request rejected!");
    await loadRoleRequests();
    setReviewingId(null);
  };

  useEffect(() => {
    if (role === "Admin") {
      loadRoleRequests();
    }
  }, [role]);

  const enroll = (title: string) => {
    setEnrolled(v => v.includes(title) ? v : [...v, title]);
    toast.success("Course added to your learning plan");
  };

  const current = roleCopy[role];
  const RoleIcon = current.icon;

  const activeCourses = useMemo(
    () => courses.map(c => ({
      ...c,
      enrolled: enrolled.includes(c.title)
    })),
    [enrolled]
  );

  return (
    <div className="min-h-screen bg-[#f6f8f5] text-[#183128]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-[#e4ebe5] bg-white px-5 py-6 lg:flex">
        <div className="flex items-center gap-3 px-2">
          <div className="grid size-9 place-items-center rounded-xl bg-[#1f6b4f] text-white shadow-sm">
            <Sprout size={20} strokeWidth={2.5} />
          </div>
          <div>
            <div className="font-semibold tracking-tight">
              AgriSkill<span className="text-[#1f6b4f]">Hub</span>
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-[.18em] text-[#9baa9e]">
              learn · practice · grow
            </div>
          </div>
        </div>

        <div className="mt-12 text-[10px] font-bold uppercase tracking-[.18em] text-[#9baa9e]">
          Workspace
        </div>
        <nav className="mt-3 space-y-1">
          <SideLink active={tab === "overview"} icon={TrendingUp} label="Overview" onClick={() => setTab("overview")} />
          <SideLink active={tab === "courses"} icon={BookOpen} label="My learning" onClick={() => setTab("courses")} badge={enrolled.length.toString()} />
          <SideLink active={tab === "certificates"} icon={Award} label="Certificates" onClick={() => setTab("certificates")} />
          {role === "Admin" && (
            <SideLink
              active={tab === "admin"}
             icon={ShieldCheck}
              label="Role approvals"
              badge={roleRequests.length.toString()}
              onClick={() => setTab("admin")}
            />
          )}
          <SideLink icon={Users} label="Community" onClick={() => toast("Community spaces are opening soon")} />
        </nav>

        <div className="mt-10 text-[10px] font-bold uppercase tracking-[.18em] text-[#9baa9e]">
          Tools
        </div>
        <nav className="mt-3 space-y-1">
          <SideLink icon={CircleHelp} label="Ask an expert" onClick={() => toast("Your mentor inbox is ready for the next phase")} />
          <SideLink icon={ShieldCheck} label="Verify a certificate" onClick={() => setTab("certificates")} />
        </nav>

        <div className="mt-auto rounded-2xl bg-[#f0f7f1] p-4">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <div className="grid size-7 place-items-center rounded-full bg-[#d2e8d7] text-[#1f6b4f]">
              <Leaf size={14} />
            </div>
            Growing together
          </div>
          <p className="text-xs leading-5 text-[#718177]">
            Every practical skill adds up to a stronger food system.
          </p>
        </div>
      </aside>

      <main className="lg:pl-[248px]">
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-[#e4ebe5]/80 bg-[#f6f8f5]/90 px-4 backdrop-blur-md sm:px-8 lg:px-10">
          <div className="flex items-center gap-3 lg:hidden">
            <button onClick={() => setMenuOpen(!menuOpen)} className="rounded-lg p-2 hover:bg-white">
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <span className="font-semibold">
              AgriSkill<span className="text-[#1f6b4f]">Hub</span>
            </span>
          </div>

          <div className="relative hidden max-w-sm flex-1 md:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9baa9e]" size={17} />
            <input
              aria-label="Search learning"
              className="h-10 w-full rounded-xl border border-[#e4ebe5] bg-white pl-10 pr-4 text-sm outline-none placeholder:text-[#a6b1aa] focus:border-[#78a88d]"
              placeholder="Search courses, skills, mentors..."
            />
          </div>

          <div className="ml-auto flex items-center gap-3">
            <button onClick={() => toast("You have 2 new learning updates")} className="relative rounded-xl p-2.5 text-[#718177] hover:bg-white">
              <Bell size={18} />
              <span className="absolute right-2 top-2 size-1.5 rounded-full bg-[#d46e5d]" />
            </button>
            <div className="h-7 w-px bg-[#dfe8e0]" />
            <button onClick={() => setProfileOpen(true)} className="flex items-center gap-2 rounded-xl p-1.5 pr-2 hover:bg-white">
              <div className="grid size-8 place-items-center rounded-full bg-[#dbece0] text-sm font-semibold text-[#1f6b4f]">
                NK
              </div>
              <span className="hidden text-sm font-medium sm:block">{profileName}</span>
              <ChevronDown size={15} className="text-[#9baa9e}" />
            </button>
          </div>
        </header>

        {profileOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-xl font-semibold">My Profile</h2>
                <button
                  onClick={() => {
                    setProfileOpen(false);
                    setEditMode(false);
                  }}
                  className="rounded-lg p-2 hover:bg-gray-100"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-sm text-gray-500">Full name</label>
                  {editMode ? (
                    <input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="mt-1 w-full rounded-lg border p-2"
                      placeholder="Enter your name"
                    />
                  ) : (
                    <p className="font-medium">{profileName}</p>
                  )}
                </div>

                <div>
                  <p className="text-sm text-gray-500">Role</p>
                  <p className="font-medium">{role}</p>
                </div>
              </div>

              {editMode ? (
                <button
                  onClick={saveProfile}
                  disabled={!editName.trim()}
                  className="mt-5 w-full rounded-xl bg-[#1f6b4f] py-3 text-white"
                >
                  Save Changes
                </button>
              ) : (
                <button
                  onClick={() => {
                    setEditName(profileName);
                    setEditMode(true);
                  }}
                  className="mt-5 w-full rounded-xl border border-[#1f6b4f] py-3 text-[#1f6b4f]"
                >
                  Edit Profile
                </button>
              )}

              <button
                onClick={() => {
                  setProfileOpen(false);
                  setEditMode(false);
                }}
                className="mt-3 w-full rounded-xl bg-[#1f6b4f] py-3 text-white"
              >
                Close
              </button>

              <button
                onClick={async () => {
                  if (!supabase) return;

                  const { error } = await supabase.auth.signOut();

                  if (error) {
                    toast.error("Logout failed. Please try again.");
                    return;
                  }

                  window.location.href = "/auth";
                }}
                className="mt-3 w-full rounded-xl border border-red-200 py-3 text-red-600 hover:bg-red-50"
              >
                Logout
              </button>
            </div>
          </div>
        )}

        {menuOpen && (
          <div className="absolute left-3 right-3 top-[64px] z-30 rounded-2xl border border-[#e4ebe5] bg-white p-3 shadow-lg lg:hidden">
            <div className="mb-2 px-3 py-2 text-xs font-bold uppercase tracking-widest text-[#9baa9e]">
              Workspace
            </div>
            {(Object.keys(roleCopy) as Role[]).map(r => (
              <button
                key={r}
                onClick={() => selectRole(r)}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-[#f0f7f1]"
              >
                <div className="grid size-7 place-items-center rounded-lg bg-[#edf6ef] text-[#1f6b4f]">
                  <RoleIcon size={15} />
                </div>
                {r}
              </button>
            ))}
          </div>
        )}

        <div className="container py-8 sm:py-10">
          <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
            <div>
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[.16em] text-[#7b9182]">
                <span className="size-2 rounded-full bg-[#7db18b}" />
                Tuesday, 06 December 2026
              </div>
              <h1 className="text-3xl font-semibold tracking-[-.04em] sm:text-[40px]">
                Good morning, Nisha <span className="text-[#b2c5b7]">✳</span>
              </h1>
              <p className="mt-2 max-w-xl text-[15px] leading-6 text-[#718177]">
                {current.intro}
              </p>
            </div>

            <div className="relative">
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="flex items-center gap-3 rounded-xl border border-[#dce7de] bg-white px-3 py-2.5 text-left shadow-sm hover:border-[#9fc1a9]"
              >
                <div className="grid size-8 place-items-center rounded-lg bg-[#eef7f0] text-[#1f6b4f]">
                  <RoleIcon size={17} />
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#9baa9e]">
                    Viewing as
                  </div>
                  <div className="text-sm font-semibold">{current.label}</div>
                </div>
                <ChevronDown size={16} className="ml-3 text-[#9baa9e]" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-14 z-20 w-56 rounded-2xl border border-[#e4ebe5] bg-white p-2 shadow-xl">
                  {(Object.keys(roleCopy) as Role[]).map(r => (
                    <button
                      key={r}
                      onClick={() => selectRole(r)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm ${
                        r === role
                          ? "bg-[#eef7f0] text-[#1f6b4f]"
                          : "hover:bg-[#f6f8f5]"
                      }`}
                    >
                      <span className="grid size-7 place-items-center rounded-lg bg-[#f1f6f2]">
                        <RoleIcon size={15} />
                      </span>
                      {r}
                      {r === role && <Check className="ml-auto" size={15} />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {tab === "overview" && (
            <>
              <section className="grid gap-4 sm:grid-cols-3">
                <Metric icon={BookOpen} label="Courses in progress" value={enrolled.length.toString().padStart(2, "0")} note="1 active this week" tone="green" />
                <Metric icon={TrendingUp} label="Learning streak" value="12 days" note="+3 from last week" tone="sand" />
                <Metric icon={Award} label="Skills verified" value="08" note="2 ready to review" tone="blue" />
              </section>

              <section className="mt-8 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
                <div className="overflow-hidden rounded-3xl border border-[#e1e9e2] bg-white">
                  <div className="flex items-center justify-between border-b border-[#eef2ee] px-6 py-5">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-[.16em] text-[#9baa9e]">Keep going</div>
                      <h2 className="mt-1 text-xl font-semibold tracking-tight">Your learning plan</h2>
                    </div>
                    <button onClick={() => setTab("courses")} className="text-sm font-semibold text-[#1f6b4f] hover:underline">
                      View all <ArrowUpRight className="ml-1 inline" size={15} />
                    </button>
                  </div>
                  <div className="divide-y divide-[#eef2ee]">
                    {activeCourses.map(course => (
                      <CourseRow key={course.title} course={course} onEnroll={() => enroll(course.title)} />
                    ))}
                  </div>
                </div>

                <div className="rounded-3xl border border-[#e1e9e2] bg-[#1f6b4f] p-6 text-[#f3faf5]">
                  <div className="flex items-center justify-between">
                    <div className="rounded-xl bg-white/10 p-2.5"><Sprout size={20} /></div>
                    <span className="rounded-full bg-[#d5eedc] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1f6b4f]">Weekly focus</span>
                  </div>
                  <div className="mt-10">
                    <div className="text-sm text-[#c7e2ce]">Your next field skill</div>
                    <h2 className="mt-1 text-2xl font-semibold tracking-tight">Read your soil</h2>
                    <p className="mt-3 text-sm leading-6 text-[#c7e2ce]">
                      Complete the 12-minute lesson on soil texture and unlock your first field badge.
                    </p>
                    <button
                      onClick={() => {
                        setTab("courses");
                        toast.success("Lesson opened");
                      }}
                      className="mt-6 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#1f6b4f] transition hover:bg-[#edf8ef]"
                    >
                      Continue lesson <ArrowUpRight className="ml-1 inline" size={15} />
                    </button>
                  </div>
                </div>
              </section>

              <section className="mt-8 grid gap-6 xl:grid-cols-[1fr_1.15fr]">
                <div className="rounded-3xl border border-[#e1e9e2] bg-white p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-[.16em] text-[#9baa9e]">Career signal</div>
                      <h2 className="mt-1 text-xl font-semibold tracking-tight">Skills snapshot</h2>
                    </div>
                    <button onClick={() => toast("Skill profile editor opened")} className="rounded-lg p-2 text-[#9baa9e] hover:bg-[#f3f7f3]">
                      <Settings2 size={17} />
                    </button>
                  </div>
                  <div className="mt-6 space-y-5">
                    <Skill label="Soil health" value={82} color="bg-[#1f6b4f]" />
                    <Skill label="Crop scouting" value={64} color="bg-[#6da77b]" />
                    <Skill label="Water management" value={48} color="bg-[#a9c7d9]" />
                  </div>
                  <div className="mt-6 flex items-center gap-2 rounded-xl bg-[#faf7ef] px-3 py-2.5 text-xs text-[#887b5e]">
                    <TrendingUp size={15} /> You’re ahead of 72% of learners in your cohort.
                  </div>
                </div>

                <div className="rounded-3xl border border-[#e1e9e2] bg-white p-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-[.16em] text-[#9baa9e]">For your path</div>
                      <h2 className="mt-1 text-xl font-semibold tracking-tight">Recommended for you</h2>
                    </div>
                    <span className="rounded-full bg-[#edf6ef] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#447457]">AI matched</span>
                  </div>
                  <div className="mt-5 flex gap-4 rounded-2xl border border-[#edf1ed] p-3">
                    <div className="grid size-16 shrink-0 place-items-center rounded-xl bg-[#eaf4eb] text-[#4b9160]">
                      <CloudSun size={27} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold">Climate-smart farm planning</h3>
                      <p className="mt-1 text-xs leading-5 text-[#718177]">A practical path built from your soil health goals.</p>
                      <button onClick={() => enroll("Climate-smart farm planning")} className="mt-2 text-xs font-semibold text-[#1f6b4f]">
                        Explore course <ArrowUpRight className="ml-1 inline" size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            </>
          )}

{tab === "courses" && activeCourse && (
  <section className="rounded-3xl border border-[#e1e9e2] bg-white p-6">
    <button
      onClick={() => setActiveCourse(null)}
      className="mb-6 rounded-xl border border-[#cfe1d2] px-4 py-2 text-sm font-semibold text-[#1f6b4f]"
    >
      ← Back to My Learning
    </button>

    <div className="text-xs font-bold uppercase tracking-wider text-[#9baa9e]">
      {activeCourse.org} · {activeCourse.level}
    </div>

    <h2 className="mt-2 text-2xl font-semibold">
      {activeCourse.title}
    </h2>

    <div className="mt-6 rounded-2xl bg-[#f5fbf6] p-5">
      <div className="text-sm font-semibold text-[#718177]">
        Lesson {activeLesson + 1} of {activeCourse.lessons.length}
      </div>

      <h3 className="mt-3 text-xl font-semibold text-[#1f6b4f]">
        {activeCourse.lessons[activeLesson].title}
      </h3>

      <p className="mt-4 text-base leading-8 text-[#52645a]">
        {activeCourse.lessons[activeLesson].content}
      </p>
    </div>

    <div className="mt-6 flex flex-wrap justify-between gap-3">
      <button
        disabled={activeLesson === 0}
        onClick={() => setActiveLesson(activeLesson - 1)}
        className="rounded-xl border border-[#cfe1d2] px-5 py-2.5 text-sm font-semibold disabled:opacity-40"
      >
        Previous lesson
      </button>

      <button
        onClick={() => {
          if (activeLesson < activeCourse.lessons.length - 1) {
            setActiveLesson(activeLesson + 1);
          } else {
            toast.success("You have completed all lessons in this course!");
          }
        }}
        className="rounded-xl bg-[#1f6b4f] px-5 py-2.5 text-sm font-semibold text-white"
      >
        {activeLesson === activeCourse.lessons.length - 1
          ? "Finish course"
          : "Next lesson →"}
      </button>
    </div>
  </section>
)}

          {tab === "courses" && !activeCourse && (
            <section>
              <div className="mb-5 flex items-end justify-between">
                <div>
                  <div className="text-xs font-bold uppercase tracking-[.16em] text-[#9baa9e]">Learning library</div>
                  <h2 className="mt-1 text-2xl font-semibold tracking-tight">Courses for your next step</h2>
                </div>
                <div className="rounded-xl bg-white px-3 py-2 text-sm text-[#718177]">{enrolled.length} enrolled</div>
              </div>
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {activeCourses.map(course => (
                  <CourseCard
  key={course.title}
  course={course}
  onEnroll={() => enroll(course.title)}
  onContinue={() => {
    setActiveCourse(course);
    setActiveLesson(0);
  }}
/>
                ))}
              </div>
            </section>
          )}

          {tab === "certificates" && (
            <section className="grid gap-6 xl:grid-cols-[1.2fr_.8fr]">
              <div className="rounded-3xl border border-[#e1e9e2] bg-white p-6">
                <div className="text-xs font-bold uppercase tracking-[.16em] text-[#9baa9e]">Verified achievements</div>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight">Your certificates</h2>
                <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-[#dce9de] bg-[#f5fbf6] p-5 sm:flex-row sm:items-center">
                  <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[#dcefe0] text-[#1f6b4f]">
                    <Award size={28} />
                  </div>
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">Regenerative Soil Foundations</h3>
                      <span className="rounded-full bg-[#d7eadb] px-2 py-1 text-[10px] font-bold uppercase text-[#39724e]">Verified</span>
                    </div>
                    <p className="mt-1 text-sm text-[#718177]">Issued by GreenEarth Institute · 05 Dec 2026</p>
                    <p className="mt-3 text-xs font-medium text-[#7b9182]">
                      Verification ID: <span className="font-mono text-[#1f6b4f]">ASH-26-04921</span>
                    </p>
                  </div>
                  
<button
  onClick={() => {
    const certificate = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>AgriSkillHub Certificate</title>
        <style>
          body {
            font-family: Georgia, serif;
            background: #f5fbf6;
            padding: 40px;
            text-align: center;
          }
          .certificate {
            background: white;
            border: 8px double #39724e;
            padding: 65px 35px;
            max-width: 800px;
            margin: 30px auto;
          }
          h1 { color: #1f6b4f; font-size: 38px; }
          h2 { margin-top: 35px; }
          .id { margin-top: 40px; font-size: 13px; }
          @media print {
            body { background: white; }
          }
        </style>
      </head>
      <body>
        <div class="certificate">
          <h1>AgriSkillHub</h1>
          <h2>Certificate of Achievement</h2>
          <p>This certifies that</p>
<h2>${profileName}</h2>
<p>has successfully completed</p>
<h2>Regenerative Soil Foundations</h2>
          <p>Issued by GreenEarth Institute</p>
          <p class="id">Verification ID: ASH-26-04921</p>
          <p>Issued: 05 December 2026</p>
        </div>
        <script>window.onload = () => window.print();<\/script>
      </body>
      </html>
    `;

    const file = new Blob([certificate], {
      type: "text/html"
    });

    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = "AgriSkillHub-Certificate.html";
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Certificate downloaded!");
  }}
  className="rounded-xl border border-[#cfe1d2] bg-white p-2.5 text-[#1f6b4f] hover:bg-[#eef7f0]"
>
  <Download size={18} />
</button>

                </div>
              </div>

              <div className="rounded-3xl border border-[#e1e9e2] bg-white p-6">
                <div className="flex items-center gap-2 text-[#1f6b4f]">
                  <ShieldCheck size={19} />
                  <div className="text-xs font-bold uppercase tracking-[.16em]">Public verification</div>
                </div>
                <h2 className="mt-2 text-xl font-semibold tracking-tight">Check a certificate</h2>
                <p className="mt-2 text-sm leading-6 text-[#718177]">
                  Enter a verification ID to confirm a learner’s achievement.
                </p>
                <div className="mt-5 flex gap-2">
                  <input
                    value={verifyId}
                    onChange={e => setVerifyId(e.target.value)}
                    placeholder="ASH-26-04921"
                    className="min-w-0 flex-1 rounded-xl border border-[#e4ebe5] bg-[#fbfdfb] px-3 py-2.5 font-mono text-sm outline-none focus:border-[#78a88d]"
                  />
                  <button
                    onClick={() => toast(verifyId.toUpperCase() === "ASH-26-04921" ? "Certificate verified · Nisha Kumari" : "No certificate found for that ID")}
                    className="rounded-xl bg-[#1f6b4f] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#18583f]"
                  >
                    Verify
                  </button>
                </div>
              </div>
            </section>
          )}

          {tab === "admin" && role === "Admin" && (
            <section>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-[.16em] text-[#9baa9e]">
                    Administration
                  </div>
                  <h2 className="mt-1 text-2xl font-semibold tracking-tight">
                    Role approval requests
                  </h2>
                  <p className="mt-2 text-sm text-[#718177]">
                    Review requests for Trainer and Admin access.
                  </p>
                </div>

                <button
                  onClick={loadRoleRequests}
                  disabled={requestsLoading}
                  className="rounded-xl border border-[#cfe1d2] bg-white px-4 py-2.5 text-sm font-semibold text-[#1f6b4f]"
                >
                  {requestsLoading ? "Refreshing..." : "Refresh requests"}
                </button>
              </div>

              <div className="rounded-3xl border border-[#e1e9e2] bg-white p-6">
                <div className="mb-5 flex items-center justify-between">
                  <h3 className="font-semibold">Pending requests</h3>
                  <span className="rounded-full bg-[#faf4e8] px-3 py-1 text-xs font-semibold text-[#9b8050]">
                    {roleRequests.length} pending
                  </span>
                </div>

                {requestsLoading ? (
                  <p className="py-8 text-center text-sm text-[#718177]">
                    Loading requests...
                  </p>
                ) : roleRequests.length === 0 ? (
                  <div className="rounded-2xl bg-[#f5fbf6] px-4 py-10 text-center">
                    <Check className="mx-auto mb-3 text-[#4c865d]" size={28} />
                    <p className="font-semibold">No pending requests</p>
                    <p className="mt-1 text-sm text-[#718177]">
                      New access requests will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {roleRequests.map((request) => (
                      <div
                        key={request.id}
                        className="flex flex-col gap-4 rounded-2xl border border-[#e4ebe5] p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold capitalize">
                              {request.requested_role} access
                            </span>
                            <span className="rounded-full bg-[#faf4e8] px-2.5 py-1 text-[10px] font-bold uppercase text-[#9b8050]">
                              Pending
                            </span>
                          </div>
                          <p className="mt-2 text-xs text-[#718177]">
                            User ID: {request.user_id}
                          </p>
                          <p className="mt-1 text-xs text-[#9baa9e]">
                            Requested: {new Date(request.created_at).toLocaleString()}
                          </p>
                        </div>

                        <div className="flex gap-2">
                          <button
                            disabled={reviewingId === request.id}
                            onClick={() => reviewRequest(request.id, false)}
                            className="rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                          >
                            Reject
                          </button>
                          <button
                            disabled={reviewingId === request.id}
                            onClick={() => reviewRequest(request.id, true)}
                            className="rounded-xl bg-[#1f6b4f] px-4 py-2 text-sm font-semibold text-white hover:bg-[#18583f] disabled:opacity-50"
                          >
                            {reviewingId === request.id ? "Please wait..." : "Approve"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}


         
<section className="mt-8 grid gap-6 xl:grid-cols-[1fr_1fr]">
  <div className="rounded-3xl border border-[#e1e9e2] bg-white p-6">
    <div className="flex items-start justify-between">
      <div>
        <div className="text-xs font-bold uppercase tracking-[.16em] text-[#9baa9e]">For farmers</div>
        <h2 className="mt-1 text-xl font-semibold tracking-tight">Crop check-in</h2>
      </div>
      <div className="rounded-xl bg-[#faf7ef] p-2.5 text-[#9b8050]">
        <Tractor size={19} />
      </div>
    </div>

    <p className="mt-3 text-sm leading-6 text-[#718177]">
      Share a crop photo for AI-assisted triage. It’s a starting point for questions, not a diagnosis.
    </p>

    <div className="mt-5 flex items-center gap-3 rounded-2xl border border-dashed border-[#c9dbcb] bg-[#fbfdfb] p-4">
      <div className="grid size-10 place-items-center rounded-xl bg-[#edf6ef] text-[#1f6b4f]">
        <UploadCloud size={19} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold">Add a field photo</div>
        <div className="text-xs text-[#8c9b91]">
          JPG, PNG or WebP · up to 10 MB
        </div>

        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="mt-2 block w-full text-xs"
          onChange={(e) => {
            const file = e.target.files?.[0] ?? null;
            setSelectedPhoto(file);
            setAnalysisSent(false);
            setAnalysisResult("");
          }}
        />

        {selectedPhoto && (
          <p className="mt-2 text-xs text-[#1f6b4f]">
            Selected: {selectedPhoto.name}
          </p>
        )}
      </div>

     <button
  type="button"
  onClick={handleCropUpload}
  disabled={uploading || !selectedPhoto}
  className="rounded-xl border border-[#cfe1d2] bg-white px-3 py-2 text-xs font-semibold text-[#1f6b4f] hover:bg-[#eef7f0] disabled:opacity-50"
>
  {uploading ? "Analyzing..." : analysisSent ? "Submitted" : "Upload"}
</button>
    </div>

    {analysisSent && (
      <div className="mt-4 rounded-xl bg-[#f5fbf6] p-3 text-xs leading-5 text-[#51745b]">
        <span className="font-semibold">Gemini AI Crop Analysis:</span>
        <p className="mt-2 whitespace-pre-wrap">{analysisResult}</p>
        <p className="mt-3 font-medium">
          AI suggestions are not a confirmed diagnosis. Consult a qualified agricultural expert.
        </p>
      </div>
    )}
  </div>

  <div className="rounded-3xl border border-[#e1e9e2] bg-[#f0f7f1] p-6">
    <div className="flex items-center gap-2 text-[#1f6b4f]">
      <FileCheck2 size={18} />
      <div className="text-xs font-bold uppercase tracking-[.16em]">Recent activity</div>
    </div>
    <div className="mt-4 space-y-4">
      <Activity icon={Check} title="Completed lesson: Soil texture" time="Today, 9:42 AM" />
      <Activity icon={Send} title="Submitted field report" time="Yesterday, 4:18 PM" />
      <Activity icon={Award} title="Earned skill badge: Soil health" time="02 Dec 2026" />
    </div>
  </div>
</section>

        </div>
      </main>
    </div>
  );
}

function SideLink({
  active,
  icon: Icon,
  label,
  badge,
  onClick
}: {
  active?: boolean;
  icon: typeof Leaf;
  label: string;
  badge?: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
        active
          ? "bg-[#eaf4eb] text-[#1f6b4f]"
          : "text-[#718177] hover:bg-[#f6f8f5] hover:text-[#315d48]"
      }`}
    >
      <Icon size={17} />
      <span className="flex-1 text-left">{label}</span>
      {badge && (
        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#6b8a73]">
          {badge}
        </span>
      )}
    </button>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
  note,
  tone
}: {
  icon: typeof Leaf;
  label: string;
  value: string;
  note: string;
  tone: string;
}) {
  const bg =
    tone === "green"
      ? "bg-[#eaf4eb] text-[#1f6b4f]"
      : tone === "sand"
      ? "bg-[#faf4e8] text-[#9b8050]"
      : "bg-[#e8f0f5] text-[#5f8eaa]";

  return (
    <div className="rounded-2xl border border-[#e1e9e2] bg-white p-5">
      <div className={`mb-5 grid size-9 place-items-center rounded-xl ${bg}`}>
        <Icon size={18} />
      </div>
      <div className="text-sm text-[#718177]">{label}</div>
      <div className="mt-1 flex items-end gap-2">
        <div className="text-2xl font-semibold tracking-tight">{value}</div>
        <div className="pb-1 text-xs font-medium text-[#6e9b78]">{note}</div>
      </div>
    </div>
  );
}

function Skill({
  label,
  value,
  color
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div>
      <div className="mb-2 flex justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-[#718177]">{value}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-[#edf1ed]">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

function CourseRow({
  course,
  onEnroll
}: {
  course: typeof courses[number];
  onEnroll: () => void;
}) {
  const Icon = course.icon;

  return (
    <div className="flex gap-4 p-5">
      <div className={`grid size-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br ${course.color} text-[#4e8e60]`}>
        <Icon size={26} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="font-semibold tracking-tight">{course.title}</h3>
            <p className="mt-1 text-xs text-[#849188]">{course.org} · {course.duration}</p>
          </div>
          {course.enrolled ? (
            <span className="rounded-full bg-[#eaf4eb] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#4c865d]">
              {course.progress}% complete
            </span>
          ) : (
            <button onClick={onEnroll} className="rounded-lg border border-[#cfe1d2] px-2.5 py-1.5 text-xs font-semibold text-[#1f6b4f] hover:bg-[#eef7f0]">
              Enroll
            </button>
          )}
        </div>
        {course.enrolled && (
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#edf1ed]">
            <div className="h-full rounded-full bg-[#6da77b]" style={{ width: `${course.progress}%` }} />
          </div>
        )}
      </div>
    </div>
  );
}


function CourseCard({
  course,
  onEnroll,
  onContinue
}: {
  course: typeof courses[number];
  onEnroll: () => void;
  onContinue: () => void;
}) {
  const Icon = course.icon;

  return (
    <div className="overflow-hidden rounded-3xl border border-[#e1e9e2] bg-white transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className={`flex h-36 items-center justify-center bg-gradient-to-br ${course.color} text-[#4e8e60]`}>
        <Icon size={42} strokeWidth={1.5} />
      </div>

      <div className="p-5">
        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#9baa9e]">
          <span>{course.level}</span>
          <span>{course.duration}</span>
        </div>

        <h3 className="mt-3 text-lg font-semibold tracking-tight">
          {course.title}
        </h3>

        <p className="mt-1 text-sm text-[#718177]">{course.org}</p>

        <button
          onClick={course.enrolled ? onContinue : onEnroll}
          className={`mt-5 w-full rounded-xl px-3 py-2.5 text-sm font-semibold ${
            course.enrolled
              ? "bg-[#edf6ef] text-[#1f6b4f]"
              : "bg-[#1f6b4f] text-white hover:bg-[#18583f]"
          }`}
        >
          {course.enrolled
            ? `${course.progress}% complete · Continue`
            : "Add to learning plan"}
        </button>
      </div>
    </div>
  );
}


function Activity({
  icon: Icon,
  title,
  time
}: {
  icon: typeof Check;
  title: string;
  time: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="grid size-8 place-items-center rounded-lg bg-white text-[#4d9160]">
        <Icon size={15} />
      </div>
      <div>
        <div className="text-sm font-medium">{title}</div>
        <div className="text-xs text-[#809287]">{time}</div>
      </div>
    </div>
  );
}
