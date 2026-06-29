"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, Building2, Users, Target, Code2, Cpu, Zap, Mail, Bot, Star, GitBranch, Terminal } from "lucide-react";

interface Employee {
  id: string;
  name: string;
  role: string;
  avatar: string;
  personality: string;
  authorityLevel: number;
}

interface Company {
  id: string;
  name: string;
  industry: string;
  fundingStage: string;
  techStack: string; // JSON string
  mission: string;
  vision: string;
  employees: Employee[];
  sprints: { goal: string }[];
}

export default function CompanyPage() {
  const [company, setCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/company")
      .then(r => r.json())
      .then(setCompany)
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

  if (!company) {
    return <div className="text-white text-center py-20">Company not found.</div>;
  }

  const techStack = company.techStack ? JSON.parse(company.techStack) : {};
  const activeSprint = company.sprints?.[0] ?? null;

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-brand text-3xl font-800 text-white mb-2 flex items-center gap-3">
            <Building2 className="w-8 h-8 text-blue-400" />
            {company.name}
          </h1>
          <p className="text-sm text-slate-400 flex items-center gap-2">
            <span className="badge badge-gray">{company.industry}</span>
            <span className="badge badge-violet">{company.fundingStage}</span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-6">
          {/* Mission & Vision */}
          <div className="card space-y-5">
            <div>
              <h3 className="text-sm font-600 text-white mb-2 flex items-center gap-2">
                <Target className="w-4 h-4 text-amber-400" /> Mission
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed bg-white/[0.02] p-4 rounded-xl border border-white/[0.05]">
                {company.mission || "To revolutionize the industry through technology."}
              </p>
            </div>
            <div>
              <h3 className="text-sm font-600 text-white mb-2 flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" /> Vision
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed bg-white/[0.02] p-4 rounded-xl border border-white/[0.05]">
                {company.vision || "Becoming the global leader in our space."}
              </p>
            </div>
          </div>

          {/* AI Employees */}
          <div className="space-y-4">
            <h2 className="text-lg font-700 text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-400" />
              The Team
            </h2>
            <div className="grid grid-cols-2 gap-4">
              {(company.employees || []).map((emp: any) => {
                let parsed = { backstory: "", traits: [], tone: "", quirks: [] };
                try {
                  parsed = JSON.parse(emp.personality);
                } catch (e) {}
                
                return (
                  <div key={emp.id} className="card hover:bg-white/[0.03] transition-colors group">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500/20 to-blue-500/20 border border-white/10 flex items-center justify-center text-xl shrink-0 group-hover:scale-105 transition-transform">
                        {emp.avatar}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-600 text-white">{emp.name}</h4>
                          <span className="badge badge-blue !text-[9px] !px-1.5 flex items-center gap-1">
                            <Bot className="w-3 h-3" /> AI
                          </span>
                        </div>
                        <div className="text-xs text-slate-400 font-500 mb-2">{emp.role}</div>
                        <div className="text-xs text-slate-400/80 leading-relaxed line-clamp-3 italic">
                          "{parsed.backstory || 
                            (emp.role === 'CEO' ? 'Former McKinsey consultant who left to build the company she always wished existed.' :
                             emp.role === 'Engineering Manager' ? '10 years of engineering leadership at Stripe and Monzo before joining as founding EM.' :
                             emp.role === 'Product Manager' ? 'Ex-Revolut PM with an obsession for activation metrics.' :
                             emp.role === 'Senior Engineer' ? '7 years of backend engineering, contributor to several open source projects.' :
                             emp.role === 'QA Engineer' ? 'An AI QA agent purpose-built for the testing pipeline.' :
                             emp.role === 'DevOps Engineer' ? 'Built CI/CD pipelines for 3 startups before joining the team.' :
                             emp.role === 'Security Engineer' ? 'Former penetration tester who now builds the defenses instead of breaking them.' :
                             emp.role === 'HR' ? 'People-first HR leader who helped scale two startups from 10 to 100 people.' :
                             emp.role === 'Recruiter' ? 'Placed over 300 engineers across the industry before moving in-house.' :
                             `A highly skilled ${emp.role.toLowerCase()} who joined the team to build scalable infrastructure.`)
                          }"
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Active Sprint Info */}
          <div className="card !bg-gradient-to-br from-blue-500/10 to-violet-600/10 border-blue-500/20">
            <h3 className="text-sm font-600 text-blue-400 mb-3 flex items-center gap-2">
              <GitBranch className="w-4 h-4" /> Current Focus
            </h3>
            <p className="text-sm text-slate-200 flex items-center gap-2">
              {activeSprint?.goal ? (
                activeSprint.goal
              ) : (
                <span className="flex items-center gap-2 text-slate-400 italic">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Product Manager is planning the sprint...
                </span>
              )}
            </p>
          </div>

          {/* Tech Stack */}
          <div className="card">
            <h3 className="text-sm font-600 text-white mb-4 flex items-center gap-2">
              <Code2 className="w-4 h-4 text-violet-400" /> Tech Stack
            </h3>
            <div className="space-y-4">
              {Object.entries(techStack).map(([category, tech]: [string, any]) => (
                <div key={category}>
                  <div className="text-xs font-600 text-slate-500 uppercase tracking-widest mb-2">{category}</div>
                  <div className="flex flex-wrap gap-2">
                    {Array.isArray(tech) ? tech.map(t => (
                      <span key={t} className="px-2 py-1 bg-white/[0.04] border border-white/[0.08] rounded-md text-xs text-slate-300">
                        {t}
                      </span>
                    )) : null}
                  </div>
                </div>
              ))}
              {Object.keys(techStack).length === 0 && (
                <div className="text-xs text-slate-500 italic">No tech stack defined.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
