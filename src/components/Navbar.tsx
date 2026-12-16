import React from "react";

interface NavbarProps {
  onNavigateSection: (sectionId: string) => void;
  onLaunchWorkspace: () => void;
}

export function Navbar({ onNavigateSection, onLaunchWorkspace }: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 bg-[#F8F9FB]/85 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="flex items-center gap-2.5 text-lg font-display font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB] rounded"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="24" height="24" rx="6" fill="#0F172A" />
            <path
              d="M15.5 8.75C14.65 7.95 13.5 7.5 12.2 7.5C9.45 7.5 7.5 9.45 7.5 12C7.5 14.55 9.45 16.5 12.2 16.5C13.5 16.5 14.65 16.05 15.5 15.25"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <circle cx="16.5" cy="12" r="1.5" fill="#3B82F6" />
          </svg>
          <span>Cluely</span>
        </a>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          <button
            type="button"
            onClick={() => onNavigateSection("features")}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Features
          </button>
          <button
            type="button"
            onClick={onLaunchWorkspace}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Live Copilot
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection("playbooks")}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Playbooks
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection("opensource")}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open Source
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onLaunchWorkspace}
            className="cluely-cta px-4 py-2 text-sm font-medium text-white rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            Launch Workspace
          </button>
        </div>
      </div>
    </header>
  );
}
