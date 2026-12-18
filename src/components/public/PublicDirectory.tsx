import React, { useState, useEffect } from 'react';
import { Developer } from '../../types';
import { Modal } from '../common/Modal';
import { LandSubmitForm } from '../lands/LandSubmitForm';
import { DeveloperDetailModal, CardOriginRect } from './DeveloperDetailModal';
import { getDeveloperLogoUrl, getDeveloperInitials } from '../../utils/developerLogo';
import { useLanguage } from '../../context/LanguageContext';
import {
  Building2,
  ArrowRight,
  ShieldCheck,
  Search,
  Filter,
  LandPlot,
  Briefcase,
  CheckCircle2,
  Building,
  LayoutDashboard,
  FileText,
  Handshake
} from 'lucide-react';

interface PublicDirectoryProps {
  developers: Developer[];
  onSelectDeveloper?: (id: string) => void;
  onSubmitLand?: () => void;
  dashboardLabel?: string;
  onNavigateToDashboard?: () => void;
}

const POPUP_SEEN_KEY = 'bhoomisetu_land_popup_seen';
const LAND_SUBMITTED_KEY = 'bhoomisetu_land_submitted';

function getDeveloperCardWidthClass(totalCount: number): string {
  if (totalCount === 1) {
    return 'w-full max-w-[280px]';
  }
  if (totalCount === 2) {
    return 'w-[calc(50%-0.5rem)] sm:w-[270px]';
  }
  if (totalCount === 3) {
    return 'w-[calc(50%-0.5rem)] sm:w-[calc(33.333%-0.9rem)] max-w-[300px]';
  }
  if (totalCount === 5) {
    // 5 in 1 clean row on PC (xl), 3+2 centered on tablet (sm/lg), 2-col centered on mobile
    return 'w-[calc(50%-0.5rem)] sm:w-[calc(33.333%-0.9rem)] xl:w-[calc(20%-1.25rem)]';
  }
  if (totalCount % 3 === 0 || totalCount % 4 === 1) {
    // Balanced 3-column rows so an orphan 1 card never hangs alone underneath
    return 'w-[calc(50%-0.5rem)] sm:w-[calc(33.333%-0.9rem)] lg:w-[calc(33.333%-1.05rem)] max-w-[340px]';
  }
  return 'w-[calc(50%-0.5rem)] sm:w-[calc(33.333%-0.9rem)] lg:w-[calc(25%-1.15rem)]';
}

export const PublicDirectory: React.FC<PublicDirectoryProps> = ({
  developers,
  onSubmitLand,
  dashboardLabel,
  onNavigateToDashboard
}) => {
  const { t, language } = useLanguage();
  const [search, setSearch] = useState('');
  const [cityFilter, setCityFilter] = useState('ALL');
  const [expertiseFilter, setExpertiseFilter] = useState('ALL');
  const [landModalOpen, setLandModalOpen] = useState(false);

  // Developer Detail Pop-up state with clicked card origin rect for animation
  const [activeDevModal, setActiveDevModal] = useState<Developer | null>(null);
  const [cardOriginRect, setCardOriginRect] = useState<CardOriginRect | null>(null);

  const handleOpenDevFromCard = (dev: Developer, cardElement: HTMLElement | null) => {
    if (cardElement) {
      const rect = cardElement.getBoundingClientRect();
      setCardOriginRect({
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height
      });
    } else {
      setCardOriginRect(null);
    }
    setActiveDevModal(dev);
  };

  // Trigger pop-up automatically after 30 seconds on page (once per session)
  useEffect(() => {
    try {
      if (
        sessionStorage.getItem(POPUP_SEEN_KEY) ||
        sessionStorage.getItem(LAND_SUBMITTED_KEY)
      ) {
        return;
      }
    } catch {
      // ignore storage errors
    }

    const timer = window.setTimeout(() => {
      setLandModalOpen(true);
      try {
        sessionStorage.setItem(POPUP_SEEN_KEY, '1');
      } catch {
        // ignore
      }
    }, 30000);

    return () => window.clearTimeout(timer);
  }, []);

  const handleCloseLandModal = () => {
    setLandModalOpen(false);
    try {
      sessionStorage.setItem(POPUP_SEEN_KEY, '1');
    } catch {
      // ignore
    }
  };

  // Collect all unique cities
  const allCities = Array.from(
    new Set(developers.flatMap(d => d.operatingCities))
  ).sort();

  const filtered = developers.filter(d => {
    const matchSearch =
      d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.reraNumber.toLowerCase().includes(search.toLowerCase()) ||
      d.operatingCities.some(c => c.toLowerCase().includes(search.toLowerCase()));

    const matchCity =
      cityFilter === 'ALL' || d.operatingCities.includes(cityFilter);

    const matchExpertise =
      expertiseFilter === 'ALL' || (d.coreExpertise as string[]).includes(expertiseFilter);

    return matchSearch && matchCity && matchExpertise;
  });

  return (
    <div className="pb-20">
      {/* 1. HERO SECTION: WHAT WE DO (CONNECT TRUSTED DEVELOPERS TO LAND OWNERS & AGENTS) */}
      <section className="relative bg-gradient-to-b from-slate-100 via-white to-slate-50 border-b border-slate-200 pt-14 pb-16 overflow-hidden">
        <div className="absolute top-0 right-10 w-96 h-96 bg-emerald-100/40 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-10 w-80 h-80 bg-blue-100/30 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-3xl mx-auto text-center">
            {/* Top Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold uppercase tracking-wider mb-4 shadow-2xs">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>{t.hero.networkBadge}</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight leading-[1.15]">
              {t.hero.titlePart1} <span className="text-emerald-700">{t.hero.titlePart2}</span> {t.hero.titlePart3}
            </h1>

            {/* Subtitle */}
            <p className="text-base sm:text-lg text-slate-600 mt-4 leading-relaxed font-normal">
              {t.hero.subtitle}
            </p>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 mt-8">
              <button
                type="button"
                onClick={() => {
                  if (onSubmitLand) {
                    onSubmitLand();
                  } else {
                    setLandModalOpen(true);
                  }
                }}
                className="w-full sm:w-auto px-7 py-4 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white text-sm sm:text-base font-extrabold shadow-lg shadow-emerald-900/20 flex items-center justify-center gap-2.5 transition-all hover:scale-[1.02] cursor-pointer"
              >
                <LandPlot className="w-5 h-5" />
                <span>{t.hero.submitLandButton}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <a
                href="#developers-section"
                className="w-full sm:w-auto px-6 py-4 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 hover:border-slate-400 text-sm font-bold shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Building2 className="w-4 h-4 text-emerald-600" />
                <span>{t.hero.exploreButton}</span>
              </a>

              {onNavigateToDashboard && (
                <button
                  type="button"
                  onClick={onNavigateToDashboard}
                  className="w-full sm:w-auto px-6 py-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <LayoutDashboard className="w-4 h-4 text-emerald-400" />
                  <span>{dashboardLabel || t.dashboardNav.goToDashboard}</span>
                </button>
              )}
            </div>
          </div>

          {/* 3 Value Pillars: What We Do */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-14 max-w-6xl mx-auto">
            {/* Pillar 1: Land Owners */}
            <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mb-4 text-emerald-700">
                <LandPlot className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">{t.hero.pillar1Title}</h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                {t.hero.pillar1Desc}
              </p>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2 text-[11px] font-bold text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t.hero.pillar1Tag}</span>
              </div>
            </div>

            {/* Pillar 2: Real Estate Agents */}
            <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center mb-4 text-blue-700">
                <Briefcase className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">{t.hero.pillar2Title}</h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                {t.hero.pillar2Desc}
              </p>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2 text-[11px] font-bold text-blue-700">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t.hero.pillar2Tag}</span>
              </div>
            </div>

            {/* Pillar 3: Trusted Developers */}
            <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center mb-4 text-amber-700">
                <Building className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">{t.hero.pillar3Title}</h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                {t.hero.pillar3Desc}
              </p>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2 text-[11px] font-bold text-amber-700">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t.hero.pillar3Tag}</span>
              </div>
            </div>
          </div>

          {/* 3-Step Horizontal "How It Works" Section */}
          <div className="mt-14 max-w-6xl mx-auto">
            <div className="text-center mb-8">
              <span className="inline-block text-[11px] font-extrabold uppercase tracking-widest text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                {t.hero.howItWorksBadge}
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-2.5">
                {t.hero.howItWorksTitle}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-xl mx-auto">
                {t.hero.howItWorksSubtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 relative">
              {[
                {
                  step: '01',
                  title: t.hero.howStep1Title,
                  desc: t.hero.howStep1Desc,
                  icon: <FileText className="w-5 h-5 text-emerald-700" />,
                  badgeBg: 'bg-emerald-50 border-emerald-200 text-emerald-700'
                },
                {
                  step: '02',
                  title: t.hero.howStep2Title,
                  desc: t.hero.howStep2Desc,
                  icon: <ShieldCheck className="w-5 h-5 text-blue-700" />,
                  badgeBg: 'bg-blue-50 border-blue-200 text-blue-700'
                },
                {
                  step: '03',
                  title: t.hero.howStep3Title,
                  desc: t.hero.howStep3Desc,
                  icon: <Handshake className="w-5 h-5 text-amber-700" />,
                  badgeBg: 'bg-amber-50 border-amber-200 text-amber-700'
                }
              ].map((item, idx) => (
                <div
                  key={item.step}
                  className="relative p-6 rounded-2xl bg-white border border-slate-200 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${item.badgeBg}`}>
                        {item.icon}
                      </div>
                      <span className="text-xs font-black font-mono text-slate-300 tracking-widest">
                        STEP {item.step}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 tracking-tight">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>

                  {idx < 2 && (
                    <div className="hidden md:flex items-center justify-center absolute -right-3.5 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-white border border-slate-200 shadow-xs text-emerald-600">
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Platform Trust & Deal Pillars Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-sm mt-10 max-w-5xl mx-auto text-center">
            <div>
              <span className="text-2xl sm:text-3xl font-black text-slate-900">{t.hero.trust1Title}</span>
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mt-0.5">{t.hero.trust1Subtitle}</span>
            </div>
            <div className="border-l border-slate-100">
              <span className="text-2xl sm:text-3xl font-black text-emerald-700">{t.hero.trust2Title}</span>
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mt-0.5">{t.hero.trust2Subtitle}</span>
            </div>
            <div className="border-l border-slate-100">
              <span className="text-2xl sm:text-3xl font-black text-slate-900">{t.hero.trust3Title}</span>
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mt-0.5">{t.hero.trust3Subtitle}</span>
            </div>
            <div className="border-l border-slate-100">
              <span className="text-2xl sm:text-3xl font-black text-slate-900">{t.hero.trust4Title}</span>
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mt-0.5">{t.hero.trust4Subtitle}</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. DEVELOPERS CARD SECTION (REPLACES PROJECT DETAILS) */}
      <section id="developers-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-emerald-700 uppercase">
              <Building2 className="w-4 h-4" />
              <span>{t.hero.verifiedDevBadge}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
              {t.hero.verifiedDevTitle}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              {t.hero.verifiedDevSubtitle}
            </p>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 rounded-2xl bg-white border border-slate-200 shadow-sm mb-8">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={t.hero.searchPlaceholder}
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition-colors"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={cityFilter}
                onChange={e => setCityFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 font-semibold focus:outline-none focus:border-emerald-600"
              >
                <option value="ALL">{t.hero.allCities}</option>
                {allCities.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <select
                value={expertiseFilter}
                onChange={e => setExpertiseFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 font-semibold focus:outline-none focus:border-emerald-600"
              >
                <option value="ALL">{t.hero.allExpertise}</option>
                <option value="JV">Joint Venture (JV)</option>
                <option value="JDA">Joint Development (JDA)</option>
                <option value="OUTRIGHT">Outright Purchase</option>
                <option value="REDEVELOPMENT">Redevelopment</option>
              </select>
            </div>
          </div>
        </div>

        {/* Developers Cards Grid (Responsive centered flex-wrap so 5 cards or any count stays balanced) */}
        <div className="flex flex-wrap justify-center gap-4 sm:gap-5 lg:gap-6">
          {filtered.map(dev => {
            const logoUrl = getDeveloperLogoUrl(dev);
            const widthClass = getDeveloperCardWidthClass(filtered.length);
            return (
              <div
                key={dev.id}
                onClick={e => handleOpenDevFromCard(dev, e.currentTarget)}
                className={`${widthClass} group rounded-2xl bg-white border border-slate-200 hover:border-emerald-500/60 p-5 sm:p-6 flex flex-col items-center justify-between text-center transition-all duration-200 shadow-sm hover:shadow-xl hover:-translate-y-1 cursor-pointer`}
              >
                {/* Logo + Developer Name */}
                <div className="w-full flex flex-col items-center">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-slate-50 border border-slate-100 group-hover:border-emerald-200 p-3 flex items-center justify-center mb-4 transition-colors overflow-hidden">
                    {logoUrl ? (
                      <img
                        src={logoUrl}
                        alt={`${dev.name} logo`}
                        className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105"
                        loading="lazy"
                      />
                    ) : (
                      <span className="text-xl font-black text-emerald-700 tracking-tight">
                        {getDeveloperInitials(dev.name)}
                      </span>
                    )}
                  </div>

                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 group-hover:text-emerald-700 transition-colors tracking-tight line-clamp-2 min-h-[2.5rem] flex items-center justify-center">
                    {dev.name}
                  </h3>
                </div>

                {/* Primary Card Button: EXPLORE DEVELOPER */}
                <div className="w-full mt-4 pt-3.5 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      const cardEl = e.currentTarget.closest('.group') as HTMLElement | null;
                      handleOpenDevFromCard(dev, cardEl);
                    }}
                    className="w-full py-2.5 px-3.5 rounded-xl bg-slate-900 hover:bg-emerald-600 group-hover:bg-emerald-600 text-white text-xs font-bold tracking-wide transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span className="truncate">{t.hero.exploreDevBtn}</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="p-12 text-center rounded-2xl bg-white border border-slate-200 mt-6">
            <Building2 className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-900 mb-1">
              {developers.length === 0 ? t.hero.noDevListed : t.hero.noDevFound}
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mb-4">
              {developers.length === 0
                ? 'The verified developer network is being updated with approved partners.'
                : 'Try resetting the city or core expertise filter.'}
            </p>
            {developers.length > 0 && (
              <button
                onClick={() => {
                  setSearch('');
                  setCityFilter('ALL');
                  setExpertiseFilter('ALL');
                }}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 cursor-pointer"
              >
                {t.hero.resetFilters}
              </button>
            )}
          </div>
        )}
      </section>

      {/* 3. DIRECT SINGLE-STEP LAND SUBMISSION MODAL (Auto-triggers after 30 seconds) */}
      <Modal
        isOpen={landModalOpen}
        onClose={handleCloseLandModal}
        title={language === 'mr' ? 'तुमची जमीन दाखल करा — बिल्डर्सकडून थेट ऑफर्स मिळवा' : 'List Your Land — Get Direct Offers from Top Builders'}
        subtitle={language === 'mr' ? 'लॉगिनची गरज नाही • एकाच टप्प्यात माहिती भरा' : 'No login required • Complete single-step submission in under 60 seconds'}
        maxWidth="3xl"
      >
        <LandSubmitForm
          isModal
          onSuccess={() => handleCloseLandModal()}
          onCancel={handleCloseLandModal}
        />
      </Modal>
      {/* 4. CARD-ORIGIN DEVELOPER DETAIL & PROJECTS POP-UP */}
      <DeveloperDetailModal
        developer={activeDevModal}
        originRect={cardOriginRect}
        onClose={() => {
          setActiveDevModal(null);
          setCardOriginRect(null);
        }}
      />
    </div>
  );
};
