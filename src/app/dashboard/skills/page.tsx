"use client";

import { useState, useEffect } from "react";
import { Loader2, BarChart3, Trophy, ChevronRight, Star, TrendingUp, Cpu, GitMerge, Search, Shield, Zap } from "lucide-react";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from "recharts";

interface SkillData {
  metrics: any;
  level: { title: string; progress: number; next: string };
}

const SKILL_CATEGORIES = [
  { id: "problemSolving", label: "Problem Solving", icon: Zap },
  { id: "architecture", label: "Architecture", icon: Cpu },
  { id: "debugging", label: "Debugging", icon: Search },
  { id: "communication", label: "Communication", icon: Star },
  { id: "git", label: "Git / VCS", icon: GitMerge },
  { id: "testing", label: "Testing & QA", icon: Shield },
];

export default function SkillsPage() {
  const [data, setData] = useState<SkillData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/assessment/skills")
      .then(r => r.json())
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-5 h-5 text-slate-600 animate-spin" />
      </div>
    );
  }

  if (!data) return <div className="text-white text-center py-20">Error loading skills.</div>;

  // Prepare radar chart data
  const radarData = SKILL_CATEGORIES.map(cat => ({
    subject: cat.label,
    A: data.metrics[cat.id] || 0,
    fullMark: 10,
  }));

  // Get all skills for the list view
  const allSkills = Object.entries(data.metrics)
    .filter(([k]) => k !== "id" && k !== "userId" && k !== "createdAt" && k !== "updatedAt")
    .map(([k, v]) => ({ name: k.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()), value: v as number }))
    .sort((a, b) => b.value - a.value);

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-brand text-2xl font-800 text-white mb-2 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-blue-400" />
            Skills & Growth
          </h1>
          <p className="text-sm text-slate-400">Track your technical progression across 14 dimensions.</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-6">
          {/* Radar Chart */}
          <div className="card">
            <h3 className="text-sm font-600 text-white mb-6">Core Competencies Radar</h3>
            <div className="h-80 w-full flex justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                  <PolarGrid stroke="rgba(255,255,255,0.1)" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 600 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 10]} tick={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px' }}
                    itemStyle={{ color: '#8b5cf6', fontWeight: 600 }}
                  />
                  <Radar name="You" dataKey="A" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.3} strokeWidth={2} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* All Skills Breakdown */}
          <div className="card">
            <h3 className="text-sm font-600 text-white mb-4">Detailed Breakdown (0 - 10)</h3>
            <div className="grid grid-cols-2 gap-4">
              {allSkills.map(skill => (
                <div key={skill.name} className="bg-white/[0.02] p-3 rounded-xl border border-white/[0.05]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-500 text-slate-300">{skill.name}</span>
                    <span className="text-xs font-700 text-white font-code">{skill.value.toFixed(1)}</span>
                  </div>
                  <div className="skill-bar-track !h-1.5">
                    <div 
                      className="skill-bar-fill !bg-blue-500" 
                      style={{ width: `${(skill.value / 10) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Current Level */}
          <div className="card !bg-gradient-to-br from-violet-600/20 to-blue-600/20 border-violet-500/30">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center shadow-lg">
                <Trophy className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="text-xs text-slate-400 font-500 uppercase tracking-widest mb-0.5">Current Level</div>
                <div className="text-xl font-800 text-white">{data.level.title} Engineer</div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Progress to {data.level.next}</span>
                <span className="text-white font-700">{data.level.progress.toFixed(0)}%</span>
              </div>
              <div className="skill-bar-track !h-2.5 bg-black/40">
                <div 
                  className="skill-bar-fill bg-gradient-to-r from-violet-500 to-blue-500" 
                  style={{ width: `${data.level.progress}%` }} 
                />
              </div>
            </div>
          </div>

          <div className="card">
            <h3 className="text-sm font-600 text-white mb-4 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-green-400" /> Recent Growth
            </h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-green-500/10 border border-green-500/20 flex items-center justify-center">
                  <GitMerge className="w-4 h-4 text-green-400" />
                </div>
                <div>
                  <div className="text-xs font-600 text-white">Git Mastery</div>
                  <div className="text-[10px] text-slate-400">+0.5 from recent PRs</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
                  <Cpu className="w-4 h-4 text-blue-400" />
                </div>
                <div>
                  <div className="text-xs font-600 text-white">Architecture</div>
                  <div className="text-[10px] text-slate-400">+0.3 from Code Review</div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
