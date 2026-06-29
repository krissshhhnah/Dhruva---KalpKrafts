import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import { FileText, LayoutDashboard, Zap } from "lucide-react";
import Link from "next/link";

export default async function PublicTranscriptPage(props: { params: Promise<{ slug: string }> }) {
  const params = await props.params;
  const transcript = await db.engineeringTranscript.findUnique({
    where: { publicSlug: params.slug },
    include: {
      user: {
        include: {
          profile: true,
          company: true,
        },
      },
    },
  });

  if (!transcript || !transcript.isPublic) {
    notFound();
  }

  const { user } = transcript;

  return (
    <div className="min-h-screen" style={{ background: "var(--bg-void)", color: "white" }}>
      {/* Top Navbar */}
      <nav className="h-16 border-b border-white/[0.05] flex items-center justify-between px-8 bg-[#0a1120]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center">
            <Zap className="w-4 h-4 text-white" />
          </div>
          <span className="font-brand font-700 text-lg text-white">
            Engineer<span className="text-gradient">Verse</span>
          </span>
        </div>
        <Link href="/" className="text-sm font-500 text-slate-400 hover:text-white transition-colors">
          Build Your Own
        </Link>
      </nav>

      <main className="max-w-4xl mx-auto py-12 px-6">
        <div className="card !p-0 overflow-hidden border-violet-500/30 shadow-2xl shadow-violet-500/10">
          {/* Header */}
          <div className="bg-gradient-to-br from-violet-600/20 to-blue-600/20 p-10 border-b border-white/[0.05]">
            <div className="flex items-center gap-5">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center text-4xl font-700 text-white shadow-lg shadow-violet-500/30">
                {user.name?.charAt(0).toUpperCase()}
              </div>
              <div>
                <h1 className="text-3xl font-800 text-white mb-2">{user.name}</h1>
                <div className="text-lg text-violet-300 font-500">{user.profile?.currentRole || "Software Engineer"}</div>
              </div>
            </div>
          </div>

          {/* Body */}
          <div className="p-10 space-y-10">
            <div>
              <h3 className="text-sm font-700 text-slate-400 uppercase tracking-widest mb-6 border-b border-white/10 pb-3">Experience Simulation</h3>
              <div className="space-y-6">
                <div className="flex gap-5">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center shrink-0 border border-blue-500/20">
                    <LayoutDashboard className="w-5 h-5 text-blue-400" />
                  </div>
                  <div>
                    <h4 className="text-lg text-white font-700 mb-1">{user.profile?.currentRole || "Engineer"} at {user.company?.name || "Startup"}</h4>
                    <div className="text-sm text-blue-400 mb-4 font-500">EngineerVerse Simulated Environment</div>
                    <ul className="text-base text-slate-300 space-y-3 list-disc list-inside marker:text-slate-600">
                      <li>Merged <strong className="text-white">{transcript.prsmerged} pull requests</strong> undergoing automated architectural review.</li>
                      <li>Resolved <strong className="text-white">{transcript.incidentsSolved} production incidents</strong> under simulated load conditions.</li>
                      <li>Delivered <strong className="text-white">{transcript.featuresDelivered} features</strong> and fixed <strong className="text-white">{transcript.bugsFixed} critical bugs</strong>.</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-700 text-slate-400 uppercase tracking-widest mb-6 border-b border-white/10 pb-3">Verified Competency Scores</h3>
              <div className="grid grid-cols-2 gap-6">
                <div className="bg-white/[0.02] p-6 rounded-2xl border border-white/[0.05]">
                  <div className="text-sm font-600 text-slate-400 mb-2">Code Quality</div>
                  <div className="text-4xl font-800 text-green-400">{(transcript.codeQualityScore || 0).toFixed(1)} <span className="text-lg text-slate-500">/ 10</span></div>
                </div>
                <div className="bg-white/[0.02] p-6 rounded-2xl border border-white/[0.05]">
                  <div className="text-sm font-600 text-slate-400 mb-2">Architecture Level</div>
                  <div className="text-4xl font-800 text-blue-400">{transcript.architectureRating}</div>
                </div>
              </div>
            </div>

            <div className="mt-8 text-center pt-8 border-t border-white/[0.05]">
              <div className="inline-flex items-center gap-2 text-xs font-500 text-slate-500 px-4 py-2 rounded-full border border-white/[0.05] bg-white/[0.02]">
                <FileText className="w-3.5 h-3.5" />
                This is a verified transcript generated by EngineerVerse Simulation Engine.
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
