import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Developer,
  Project,
  ProjectStatus,
  ComputedDeveloperStats
} from '../../types';
import { publicApi } from '../../services/api';
import { ProjectCard } from './ProjectCard';
import { InquireModal } from './InquireModal';
import { VerificationBadge, ExpertiseBadge } from '../common/Badge';
import { getDeveloperLogoUrl, getDeveloperInitials } from '../../utils/developerLogo';
import {
  X,
  ExternalLink,
  MessageSquare,
  Building,
  Award,
  Users,
  Calendar,
  CheckCircle,
  Clock,
  Mail,
  Phone,
  Search,
  Layers,
  MapPin
} from 'lucide-react';

export interface CardOriginRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface DeveloperDetailModalProps {
  developer: Developer | null;
  originRect: CardOriginRect | null;
  onClose: () => void;
}

type AnimationPhase = 'entering' | 'open' | 'closing';

export const DeveloperDetailModal: React.FC<DeveloperDetailModalProps> = ({
  developer,
  originRect,
  onClose
}) => {
  const [phase, setPhase] = useState<AnimationPhase>('entering');
  const [fullDev, setFullDev] = useState<Developer | null>(developer);
  const [projects, setProjects] = useState<Project[]>(developer?.projects || []);
  const [stats, setStats] = useState<ComputedDeveloperStats | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);

  // Project filter state
  const [selectedStatus, setSelectedStatus] = useState<ProjectStatus | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Nested inquiry modal
  const [inquireOpen, setInquireOpen] = useState(false);
  const [selectedProjectForInquiry, setSelectedProjectForInquiry] = useState<Project | null>(null);

  // Compute card-to-center transform vector
  const originTransform = useMemo(() => {
    if (!originRect || typeof window === 'undefined') {
      return 'translate3d(0px, 24px, 0px) scale(0.92)';
    }
    const cardCx = originRect.left + originRect.width / 2;
    const cardCy = originRect.top + originRect.height / 2;
    const viewCx = window.innerWidth / 2;
    const viewCy = window.innerHeight / 2;
    const dx = Math.round(cardCx - viewCx);
    const dy = Math.round(cardCy - viewCy);
    const targetWidth = Math.min(window.innerWidth - 32, 1024);
    const scale = Math.max(0.18, Math.min(0.45, originRect.width / targetWidth));
    return `translate3d(${dx}px, ${dy}px, 0px) scale(${scale.toFixed(3)})`;
  }, [originRect]);

  // Trigger open transition on mount / developer change
  useEffect(() => {
    if (!developer) return;

    setFullDev(developer);
    setProjects(developer.projects || []);
    setStats(null);
    setSelectedStatus('ALL');
    setSearchQuery('');
    setPhase('entering');

    let raf1 = 0;
    let raf2 = 0;
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setPhase('open');
      });
    });

    // Lock page scroll
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Load full developer profile & latest projects
    let active = true;
    setLoadingProfile(true);
    publicApi
      .getDeveloperProfile(developer.id)
      .then(res => {
        if (!active) return;
        setFullDev(res.developer);
        setProjects(res.projects || []);
        setStats(res.stats);
      })
      .catch(() => {
        // Fallback smoothly to summary data already passed from card
      })
      .finally(() => {
        if (active) setLoadingProfile(false);
      });

    return () => {
      active = false;
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      document.body.style.overflow = prevOverflow;
    };
  }, [developer]);

  const handleAnimatedClose = useCallback(() => {
    setPhase('closing');
    window.setTimeout(() => {
      onClose();
    }, 260);
  }, [onClose]);

  useEffect(() => {
    if (!developer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !inquireOpen) {
        handleAnimatedClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [developer, inquireOpen, handleAnimatedClose]);

  const filteredProjects = useMemo(() => {
    return projects.filter(project => {
      if (selectedStatus !== 'ALL' && project.status !== selectedStatus) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const rera = project.reraProjectNumber || project.reraProjectId || '';
        return (
          project.name.toLowerCase().includes(q) ||
          project.city.toLowerCase().includes(q) ||
          project.address.toLowerCase().includes(q) ||
          rera.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [projects, selectedStatus, searchQuery]);

  if (!developer) return null;

  const activeDev = fullDev || developer;
  const logoUrl = getDeveloperLogoUrl(activeDev);
  const hasValidWebsite =
    Boolean(activeDev.websiteUrl) &&
    activeDev.websiteUrl.trim() !== 'https://.' &&
    activeDev.websiteUrl.trim().length > 8;

  const completedCount =
    stats?.projectsCompleted ?? projects.filter(p => p.status === 'DELIVERED').length;
  const upcomingCount =
    stats?.upcomingProjects ?? projects.filter(p => p.status === 'UPCOMING').length;

  const statusCounts = {
    ALL: projects.length,
    DELIVERED: projects.filter(p => p.status === 'DELIVERED').length,
    ONGOING: projects.filter(p => p.status === 'ONGOING').length,
    UPCOMING: projects.filter(p => p.status === 'UPCOMING').length
  };

  const isExpanded = phase === 'open';

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 overflow-hidden">
        {/* Animated Backdrop */}
        <div
          onClick={handleAnimatedClose}
          className={`fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300 ${
            isExpanded ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Animated Card-Origin Container */}
        <div
          onClick={e => e.stopPropagation()}
          style={{
            transform: isExpanded ? 'translate3d(0px, 0px, 0px) scale(1)' : originTransform,
            opacity: isExpanded ? 1 : phase === 'entering' ? 0.35 : 0,
            transition:
              phase === 'closing'
                ? 'transform 260ms cubic-bezier(0.4, 0, 1, 1), opacity 220ms ease-in'
                : 'transform 400ms cubic-bezier(0.16, 1, 0.3, 1), opacity 260ms ease-out'
          }}
          className="relative z-10 w-full max-w-5xl max-h-[92vh] bg-white rounded-3xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden will-change-transform"
        >
          {/* Sticky Modal Header */}
          <div className="flex items-start sm:items-center justify-between gap-4 px-5 sm:px-7 py-4 sm:py-5 border-b border-slate-200 bg-gradient-to-r from-slate-50 via-white to-emerald-50/40 shrink-0">
            <div className="flex items-center gap-4 min-w-0">
              {/* Developer Logo Box */}
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-center p-2 shrink-0 overflow-hidden">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt={`${activeDev.name} logo`}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-lg font-black text-emerald-700 tracking-tight">
                    {getDeveloperInitials(activeDev.name)}
                  </span>
                )}
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <VerificationBadge
                    status={activeDev.verificationStatus}
                    reraNumber={activeDev.reraNumber}
                  />
                  {activeDev.establishedYear ? (
                    <span className="text-[11px] text-slate-500 flex items-center gap-1 font-semibold">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      Est. {activeDev.establishedYear}
                    </span>
                  ) : null}
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold text-slate-900 tracking-tight truncate">
                  {activeDev.name}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSelectedProjectForInquiry(null);
                  setInquireOpen(true);
                }}
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Inquire / Contact</span>
              </button>

              <button
                type="button"
                onClick={handleAnimatedClose}
                aria-label="Close developer profile"
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-6 space-y-6 bg-slate-50/50">
            {/* 1. KPI Summary Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                  <Award className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Experience</span>
                  <span className="text-base sm:text-lg font-black text-slate-900 num-tabular">
                    {stats?.yearsExperience ?? activeDev.yearsOfExperience}+ Yrs
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Customers</span>
                  <span className="text-base sm:text-lg font-black text-slate-900 num-tabular">
                    {stats?.happyCustomers || activeDev.happyCustomersCount || activeDev.happyCustomers?.toLocaleString() || '1,000+'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
                  <CheckCircle className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Completed</span>
                  <span className="text-base sm:text-lg font-black text-emerald-700 num-tabular">
                    {completedCount} Projects
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5 text-indigo-600" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Pipeline</span>
                  <span className="text-base sm:text-lg font-black text-indigo-700 num-tabular">
                    {upcomingCount} Upcoming
                  </span>
                </div>
              </div>
            </div>

            {/* 2. Developer Info & Contact Details */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Overview */}
              <div className="lg:col-span-2 p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-4">
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Building className="w-4 h-4 text-emerald-600" />
                    <h3 className="text-sm font-extrabold text-slate-900">About Developer & Expertise</h3>
                  </div>
                  {hasValidWebsite && (
                    <a
                      href={activeDev.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800"
                    >
                      <span>Website</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {activeDev.description}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1 mr-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                    Cities:
                  </span>
                  {activeDev.operatingCities.map((city, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-0.5 text-xs rounded-lg bg-slate-100 text-slate-800 font-semibold border border-slate-200"
                    >
                      {city}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                    Expertise:
                  </span>
                  {activeDev.coreExpertise.map((exp, idx) => (
                    <ExpertiseBadge key={idx} expertise={exp} />
                  ))}
                </div>
              </div>

              {/* Contact Desk Card */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <h3 className="text-sm font-extrabold text-slate-900 pb-2.5 border-b border-slate-100">
                    Contact & Compliance
                  </h3>

                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Contact Officer
                    </span>
                    <p className="text-sm font-bold text-slate-900 mt-0.5">
                      {activeDev.contactPerson?.name || activeDev.contactPersonName || 'Corporate Desk'}
                    </p>
                  </div>

                  {(activeDev.contactPerson?.email || activeDev.contactEmail) && (
                    <div className="flex items-center gap-2 text-xs text-slate-700">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <a
                        href={`mailto:${activeDev.contactPerson?.email || activeDev.contactEmail}`}
                        className="hover:text-emerald-700 truncate font-medium"
                      >
                        {activeDev.contactPerson?.email || activeDev.contactEmail}
                      </a>
                    </div>
                  )}

                  {(activeDev.contactPerson?.phone || activeDev.contactPhone) && (
                    <div className="flex items-center gap-2 text-xs text-slate-700">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <a
                        href={`tel:${activeDev.contactPerson?.phone || activeDev.contactPhone}`}
                        className="hover:text-emerald-700 font-mono font-semibold"
                      >
                        {activeDev.contactPerson?.phone || activeDev.contactPhone}
                      </a>
                    </div>
                  )}

                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      RERA Registration
                    </span>
                    <span className="text-xs font-mono font-bold text-emerald-800 break-all">
                      {activeDev.reraNumber}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedProjectForInquiry(null);
                    setInquireOpen(true);
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Send Direct Inquiry</span>
                </button>
              </div>
            </div>

            {/* 3. Projects Portfolio Section */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-emerald-700">
                    <Layers className="w-3.5 h-3.5" />
                    <span>Project Portfolio</span>
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900 tracking-tight">
                    Projects by {activeDev.name} ({projects.length})
                  </h3>
                </div>

                {projects.length > 0 && (
                  <div className="relative sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      placeholder="Search projects..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                )}
              </div>

              {/* Project Status Tabs */}
              {projects.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {(['ALL', 'DELIVERED', 'ONGOING', 'UPCOMING'] as const).map(tab => {
                    const active = selectedStatus === tab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setSelectedStatus(tab)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                          active
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <span>{tab === 'ALL' ? 'All' : tab}</span>
                        <span
                          className={`px-1.5 rounded text-[10px] font-mono ${
                            active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {statusCounts[tab]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Project Cards Grid */}
              {loadingProfile && projects.length === 0 ? (
                <div className="p-10 rounded-2xl bg-white border border-slate-200 text-center">
                  <div className="w-8 h-8 border-3 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mx-auto mb-3" />
                  <p className="text-xs font-semibold text-slate-500">Loading projects...</p>
                </div>
              ) : filteredProjects.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {filteredProjects.map(project => (
                    <ProjectCard
                      key={project.id}
                      project={project}
                      onInquire={proj => {
                        setSelectedProjectForInquiry(proj);
                        setInquireOpen(true);
                      }}
                    />
                  ))}
                </div>
              ) : (
                <div className="p-10 rounded-2xl bg-white border border-slate-200 text-center">
                  <Building className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-bold text-slate-800">
                    {projects.length === 0 ? 'No Projects Listed Yet' : 'No Matching Projects'}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {projects.length === 0
                      ? 'Project portfolio records for this developer are currently being updated.'
                      : 'Try clearing the search query or selecting All projects.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Inquiry Modal rendered outside the CSS-transformed panel */}
      <InquireModal
        isOpen={inquireOpen}
        onClose={() => setInquireOpen(false)}
        developer={activeDev}
        selectedProject={selectedProjectForInquiry}
      />
    </>
  );
};
