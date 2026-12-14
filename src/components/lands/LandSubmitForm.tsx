import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Compass,
  DollarSign,
  CheckCircle2,
  ExternalLink,
  Building,
  Briefcase,
  Percent,
  Save,
  User,
  Phone,
  Mail,
  LandPlot
} from 'lucide-react';
import {
  AreaUnit,
  LandParcelPayload,
  LandParcelResponse,
  LandSubmitterType,
  ProposedDealType,
  ZoningCategory
} from '../../types/land';
import { landApi } from '../../services/landApi';
import { authService } from '../../services/auth';
import { formatIndianCurrency, formatIndianCurrencyFull, getAreaUnitLabel } from '../../utils/formatters';
import { useToast } from '../common/Toast';
import { useLanguage } from '../../context/LanguageContext';

interface LandSubmitFormProps {
  editParcelId?: string | null;
  onSuccess: (parcel: LandParcelResponse) => void;
  onCancel: () => void;
  isModal?: boolean;
}

const TOP_CITIES = ['Pune', 'Mumbai', 'Bengaluru', 'Gurgaon', 'Noida', 'Hyderabad', 'Delhi NCR', 'Chennai', 'Ahmedabad', 'Kolkata', 'Nashik', 'Nagpur'];
const STATES = ['Maharashtra', 'Karnataka', 'Haryana', 'Uttar Pradesh', 'Telangana', 'Delhi', 'Tamil Nadu', 'Gujarat', 'West Bengal', 'Rajasthan'];
const PLOT_FACINGS = [
  'North',
  'East',
  'South',
  'West',
  'North-East',
  'North-West',
  'South-East',
  'South-West',
  'North-East Corner',
  'North-West Corner',
  'South-East Corner',
  'South-West Corner',
  '2-Side Open',
  '3-Side Open',
  '4-Side Open / Island Plot',
  'Main Road / Highway Facing',
  'Park / Garden Facing'
];

function extractCoordinatesFromUrl(url: string): { latitude?: number; longitude?: number } {
  if (!url) return {};
  // Matches patterns like ?q=18.5913,73.7389 or @18.5913,73.7389 or ll=18.5913,73.7389
  const match = url.match(/(?:q=|@|ll=)(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/);
  if (match) {
    const lat = parseFloat(match[1]);
    const lng = parseFloat(match[2]);
    if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
      return { latitude: lat, longitude: lng };
    }
  }
  return {};
}

export const LandSubmitForm: React.FC<LandSubmitFormProps> = ({
  editParcelId,
  onSuccess,
  onCancel,
  isModal = false
}) => {
  const { showToast } = useToast();
  const { t, language } = useLanguage();
  const session = authService.getSession();

  const getZoningCategoryLabel = (cat: ZoningCategory) => {
    switch (cat) {
      case 'RESIDENTIAL': return t.form.zoningRes;
      case 'COMMERCIAL': return t.form.zoningComm;
      case 'INDUSTRIAL': return t.form.zoningInd;
      case 'AGRICULTURAL': return t.form.zoningAgri;
      case 'PROPOSED': return t.form.zoningProp;
      default: return cat;
    }
  };

  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingInitial, setIsFetchingInitial] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [submittedParcel, setSubmittedParcel] = useState<LandParcelResponse | null>(null);
  const [areaInput, setAreaInput] = useState('');

  const [formData, setFormData] = useState<LandParcelPayload>({
    contactName: session?.name || '',
    contactPhone: '',
    contactEmail: session?.email || '',
    userType: session?.role === 'AGENT' ? 'AGENT' : 'OWNER',

    title: '',
    city: 'Pune',
    sector: '',
    state: 'Maharashtra',
    pincode: '',
    plotSurveyNumber: '',
    landmark: '',
    locationUrl: '',
    latitude: undefined,
    longitude: undefined,

    totalArea: 0,
    areaUnit: 'ACRES',
    roadWidthFeet: undefined,
    plotFacing: 'East',

    zoning: 'COMMERCIAL',
    dealType: 'JOINT_VENTURE',

    expectedPrice: undefined,
    pricePerUnit: undefined,
    isPriceNegotiable: true,
    expectedRevenueSharePercentage: 45,
    expectedSecurityDeposit: undefined,
    expectedRent: undefined,
    shiftingCharges: undefined
  });

  const isAgent = formData.userType === 'AGENT';

  // Load existing parcel details if in edit mode
  useEffect(() => {
    if (editParcelId) {
      setIsFetchingInitial(true);
      landApi.getLandById(editParcelId)
        .then(raw => {
          const data = (raw as any)?.data || (raw as any)?.parcel || raw;
          setFormData({
            contactName: data.contactName || data.ownerName || '',
            contactPhone: data.contactPhone || data.ownerPhone || '',
            contactEmail: data.contactEmail || '',
            userType: data.userType === 'AGENT' ? 'AGENT' : 'OWNER',

            title: data.title || '',
            city: data.city || 'Pune',
            sector: data.sector || '',
            state: data.state || 'Maharashtra',
            pincode: data.pincode || '',
            plotSurveyNumber: data.plotSurveyNumber || '',
            landmark: data.landmark || '',
            locationUrl: data.locationUrl || '',
            latitude: data.latitude ?? undefined,
            longitude: data.longitude ?? undefined,

            totalArea: data.totalArea || 0,
            areaUnit: data.areaUnit || 'ACRES',
            roadWidthFeet: data.roadWidthFeet ?? undefined,
            plotFacing: data.plotFacing || 'East',

            zoning: data.zoning || 'COMMERCIAL',
            dealType: data.dealType || 'JOINT_VENTURE',

            expectedPrice: data.expectedPrice ?? undefined,
            pricePerUnit: data.pricePerUnit ?? undefined,
            isPriceNegotiable: data.isPriceNegotiable ?? true,
            expectedRevenueSharePercentage: data.expectedRevenueSharePercentage ?? 45,
            expectedSecurityDeposit: data.expectedSecurityDeposit ?? undefined,
            expectedRent: data.expectedRent ?? undefined,
            shiftingCharges: data.shiftingCharges ?? undefined
          });
          setAreaInput(data.totalArea ? String(data.totalArea) : '');
        })
        .catch(err => {
          showToast('error', 'Failed to load land details', err.message);
        })
        .finally(() => {
          setIsFetchingInitial(false);
        });
    }
  }, [editParcelId, showToast]);

  // Recalculate pricePerUnit dynamically when price or area changes
  const handlePriceChange = (value: number | undefined) => {
    if (!value || value <= 0) {
      setFormData(prev => ({ ...prev, expectedPrice: undefined, pricePerUnit: undefined }));
      return;
    }
    const area = formData.totalArea > 0 ? formData.totalArea : 1;
    const unitPrice = Math.round(value / area);
    setFormData(prev => ({
      ...prev,
      expectedPrice: value,
      pricePerUnit: unitPrice
    }));
  };

  const handleAreaChange = (area: number) => {
    const validArea = area > 0 ? area : 1;
    const price = formData.expectedPrice;
    const unitPrice = price && price > 0 ? Math.round(price / validArea) : prevOrUndefined(formData.pricePerUnit);
    setFormData(prev => ({
      ...prev,
      totalArea: area,
      pricePerUnit: price && price > 0 ? unitPrice : prev.pricePerUnit
    }));
  };

  function prevOrUndefined(v?: number) {
    return v && v > 0 ? v : undefined;
  }

  const handleLocationUrlChange = (url: string) => {
    const coords = extractCoordinatesFromUrl(url);
    setFormData(prev => ({
      ...prev,
      locationUrl: url,
      latitude: coords.latitude !== undefined ? coords.latitude : prev.latitude,
      longitude: coords.longitude !== undefined ? coords.longitude : prev.longitude
    }));
  };

  const validateAll = (): boolean => {
    if (!formData.contactName.trim()) {
      showToast('error', 'Contact Name Required', 'Please enter your full name.');
      return false;
    }
    if (!formData.contactPhone.trim() || formData.contactPhone.replace(/[^0-9]/g, '').length < 10) {
      showToast('error', 'Valid Phone Number Required', 'Please enter a valid 10-digit phone number.');
      return false;
    }
    if (formData.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.contactEmail.trim())) {
      showToast('error', 'Invalid Email Format', 'Please provide a valid email address or leave it blank.');
      return false;
    }
    if (!formData.title.trim()) {
      showToast('error', 'Land Title Required', 'Please enter a descriptive title for your land parcel.');
      return false;
    }
    if (!formData.city.trim()) {
      showToast('error', 'City Required', 'Please specify the city location.');
      return false;
    }
    if (!formData.sector.trim()) {
      showToast('error', 'Location / Sector Required', 'Please specify the locality, sector, or micro-market.');
      return false;
    }
    if (!formData.state.trim()) {
      showToast('error', 'State Required', 'Please specify the state.');
      return false;
    }
    if (!formData.pincode.trim() || !/^\d{6}$/.test(formData.pincode.trim())) {
      showToast('error', 'Valid 6-Digit Pincode Required', 'Pincode must be exactly 6 digits.');
      return false;
    }
    if (!formData.totalArea || formData.totalArea <= 0) {
      showToast('error', 'Area Required', 'Total land area must be greater than zero.');
      return false;
    }
    if (
      (formData.dealType === 'JOINT_VENTURE' || formData.dealType === 'REDEVELOPMENT') &&
      formData.expectedRevenueSharePercentage !== undefined &&
      (formData.expectedRevenueSharePercentage < 0 || formData.expectedRevenueSharePercentage > 100)
    ) {
      showToast('error', 'Share Percentage Invalid', 'Revenue/Area share percentage must be between 0% and 100%.');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!validateAll()) return;

    const isJV = formData.dealType === 'JOINT_VENTURE';
    const isOutright = formData.dealType === 'OUTRIGHT_SALE';
    const isRedevelopment = formData.dealType === 'REDEVELOPMENT';

    const payload: LandParcelPayload = {
      contactName: formData.contactName.trim(),
      contactPhone: formData.contactPhone.trim(),
      contactEmail: formData.contactEmail?.trim() || undefined,
      userType: formData.userType,

      title: formData.title.trim(),
      city: formData.city.trim(),
      sector: formData.sector.trim(),
      state: formData.state.trim(),
      pincode: formData.pincode.trim(),
      plotSurveyNumber: formData.plotSurveyNumber?.trim() || undefined,
      landmark: formData.landmark?.trim() || undefined,
      locationUrl: formData.locationUrl?.trim() || undefined,
      latitude: formData.latitude !== undefined && !Number.isNaN(formData.latitude) ? formData.latitude : undefined,
      longitude: formData.longitude !== undefined && !Number.isNaN(formData.longitude) ? formData.longitude : undefined,

      totalArea: Number(formData.totalArea),
      areaUnit: formData.areaUnit,
      roadWidthFeet: formData.roadWidthFeet !== undefined && formData.roadWidthFeet > 0 ? Number(formData.roadWidthFeet) : undefined,
      plotFacing: formData.plotFacing?.trim() || undefined,

      zoning: formData.zoning,
      dealType: formData.dealType,

      expectedPrice:
        isOutright && formData.expectedPrice !== undefined && formData.expectedPrice > 0
          ? Number(formData.expectedPrice)
          : undefined,
      pricePerUnit:
        isOutright && formData.pricePerUnit !== undefined && formData.pricePerUnit > 0
          ? Number(formData.pricePerUnit)
          : undefined,
      isPriceNegotiable: formData.isPriceNegotiable ?? true,
      expectedRevenueSharePercentage:
        (isJV || isRedevelopment) && formData.expectedRevenueSharePercentage !== undefined
          ? Number(formData.expectedRevenueSharePercentage)
          : undefined,
      expectedSecurityDeposit:
        isJV && formData.expectedSecurityDeposit !== undefined && formData.expectedSecurityDeposit > 0
          ? Number(formData.expectedSecurityDeposit)
          : undefined,
      expectedRent:
        isRedevelopment && formData.expectedRent !== undefined && formData.expectedRent > 0
          ? Number(formData.expectedRent)
          : undefined,
      shiftingCharges:
        isRedevelopment && formData.shiftingCharges !== undefined && formData.shiftingCharges > 0
          ? Number(formData.shiftingCharges)
          : undefined
    };

    setIsLoading(true);
    try {
      let result: LandParcelResponse;
      if (editParcelId) {
        result = await landApi.updateLand(editParcelId, payload);
        showToast('success', 'Parcel Updated', 'Land parcel specifications updated successfully.');
      } else {
        result = await landApi.submitLand(payload);
        try {
          sessionStorage.setItem('bhoomisetu_land_submitted', '1');
        } catch {
          // ignore
        }
        showToast('success', 'Land Submitted', 'Your land parcel has been submitted directly for developer offers & review.');
      }
      setSubmittedParcel(result);
      setShowSuccessModal(true);
    } catch (err: any) {
      showToast('error', 'Submission Failed', err.message || 'Unable to submit land parcel.');
    } finally {
      setIsLoading(false);
    }
  };

  if (isFetchingInitial) {
    return (
      <div className="max-w-4xl mx-auto py-16 px-4 text-center">
        <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <h3 className="text-base font-bold text-slate-800">Loading Land Parcel Specifications...</h3>
        <p className="text-xs text-slate-500 mt-1">Fetching verified record from database.</p>
      </div>
    );
  }

  return (
    <div className={isModal ? 'w-full' : 'max-w-4xl mx-auto px-4 sm:px-6 py-8'}>
      {/* Page Title (hidden in modal mode since modal has its own header) */}
      {!isModal && (
        <div className="mb-6 pb-5 border-b border-slate-200">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[10px] font-black tracking-widest text-emerald-700 uppercase bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
              {isAgent ? t.form.channelPartnerPortal : t.form.landownerAlliance}
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs text-slate-500 font-medium">
              {editParcelId ? t.form.editExisting : 'No Login Required • Single-Step Submission'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {editParcelId ? t.form.titleEdit : t.form.titleNew}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {t.form.subtitle}
          </p>
        </div>
      )}

      {/* Single-Step Submission Form */}
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* 1. SUBMITTER & CONTACT DETAILS */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-100">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                {language === 'mr' ? '१. संपर्क आणि भूमिका तपशील' : '1. Contact & Submitter Details'}
              </h2>
              <p className="text-[11px] text-slate-500">
                {language === 'mr' ? 'लॉगिनची आवश्यकता नाही — थेट संपर्क माहिती भरा.' : 'No login needed — direct details for developer alliances.'}
              </p>
            </div>
          </div>

          {/* Role Toggle: OWNER vs AGENT */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {language === 'mr' ? 'तुम्ही कोण आहात?' : 'I am submitting as:'} <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, userType: 'OWNER' })}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  formData.userType === 'OWNER'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800 ring-1 ring-emerald-500/40 shadow-2xs'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <LandPlot className="w-4 h-4 text-emerald-600" />
                <span>{language === 'mr' ? 'जमीन मालक (Owner)' : 'Land Owner (OWNER)'}</span>
              </button>

              <button
                type="button"
                onClick={() => setFormData({ ...formData, userType: 'AGENT' as LandSubmitterType })}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  formData.userType === 'AGENT'
                    ? 'bg-blue-50 border-blue-500 text-blue-800 ring-1 ring-blue-500/40 shadow-2xs'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Briefcase className="w-4 h-4 text-blue-600" />
                <span>{language === 'mr' ? 'एजंट / मध्यस्थ (Agent)' : 'Channel Partner / Agent'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {language === 'mr' ? 'संपर्क व्यक्तीचे नाव' : 'Contact Name'} <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  required
                  value={formData.contactName}
                  onChange={e => setFormData({ ...formData, contactName: e.target.value })}
                  placeholder={language === 'mr' ? 'तुमचे पूर्ण नाव लिहा' : 'Enter your full name'}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50/70 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all font-medium"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {language === 'mr' ? 'फोन / व्हॉट्सअॅप नंबर' : 'Contact Phone'} <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="tel"
                  required
                  value={formData.contactPhone}
                  onChange={e => setFormData({ ...formData, contactPhone: e.target.value.replace(/[^0-9+\-\s]/g, '') })}
                  placeholder={language === 'mr' ? '१० अंकी मोबाईल नंबर लिहा' : 'Enter 10-digit mobile number'}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50/70 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all font-mono font-medium"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {language === 'mr' ? 'ईमेल (पर्यायी)' : 'Contact Email'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  value={formData.contactEmail || ''}
                  onChange={e => setFormData({ ...formData, contactEmail: e.target.value })}
                  placeholder={language === 'mr' ? 'तुमचा ईमेल पत्ता' : 'name@company.com'}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50/70 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all font-medium"
                />
              </div>
            </div>
          </div>
        </div>

        {/* 2. PARCEL TITLE & LOCATION DETAILS */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-100">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                {language === 'mr' ? '२. जमिनीचा मथळा व स्थान तपशील' : '2. Parcel Title & Location Details'}
              </h2>
              <p className="text-[11px] text-slate-500">{t.form.step1Desc}</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {language === 'mr' ? 'जमिनीचे शीर्षक / मथळा' : 'Land Parcel Title'} <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={e => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g. 5 Acre Prime Commercial Land on Highway"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/70 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all font-medium"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.form.city} <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                list="cities-list"
                required
                value={formData.city}
                onChange={e => setFormData({ ...formData, city: e.target.value })}
                placeholder={t.form.cityPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/70 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all font-medium"
              />
              <datalist id="cities-list">
                {TOP_CITIES.map(c => <option key={c} value={c} />)}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.form.landLocation} <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.sector}
                onChange={e => setFormData({ ...formData, sector: e.target.value })}
                placeholder="e.g. Hinjewadi Phase 2"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/70 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {language === 'mr' ? 'राज्य' : 'State'} <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                list="states-list"
                required
                value={formData.state}
                onChange={e => setFormData({ ...formData, state: e.target.value })}
                placeholder="Maharashtra"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/70 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all font-medium"
              />
              <datalist id="states-list">
                {STATES.map(s => <option key={s} value={s} />)}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.form.pincode} <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={6}
                value={formData.pincode}
                onChange={e => setFormData({ ...formData, pincode: e.target.value.replace(/[^0-9]/g, '') })}
                placeholder="411057"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/70 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all font-mono font-medium"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.form.gatSurvey}
              </label>
              <input
                type="text"
                value={formData.plotSurveyNumber || ''}
                onChange={e => setFormData({ ...formData, plotSurveyNumber: e.target.value })}
                placeholder="e.g. Survey No. 42/1B"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/70 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {language === 'mr' ? 'जवळचे प्रसिद्ध ठिकाण (Landmark)' : 'Prominent Landmark'}
              </label>
              <input
                type="text"
                value={formData.landmark || ''}
                onChange={e => setFormData({ ...formData, landmark: e.target.value })}
                placeholder="e.g. Near Wipro Circle"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/70 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all font-medium"
              />
            </div>
          </div>

          {/* Google Maps Location Link */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
              <span>{t.form.googleMaps}</span>
              {formData.locationUrl && (
                <a
                  href={formData.locationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] text-emerald-600 hover:text-emerald-700 flex items-center gap-1 font-semibold"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>{language === 'mr' ? 'लिंक तपासा' : 'Test Link'}</span>
                </a>
              )}
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="url"
                value={formData.locationUrl || ''}
                onChange={e => handleLocationUrlChange(e.target.value)}
                placeholder={language === 'mr' ? 'गुगल मॅप्स लिंक येथे पेस्ट करा' : 'Paste Google Maps location link'}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50/70 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all font-mono"
              />
            </div>
          </div>
        </div>

        {/* 3. DIMENSIONS & ZONING */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center border border-blue-100">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                {language === 'mr' ? '३. क्षेत्रफळ व झोनिंग' : '3. Dimensions & Zoning'}
              </h2>
              <p className="text-[11px] text-slate-500">{t.form.step2Desc}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.form.totalArea} <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                inputMode="decimal"
                required
                value={areaInput}
                onChange={e => {
                  const raw = e.target.value;
                  if (raw === '' || /^\d*\.?\d*$/.test(raw)) {
                    setAreaInput(raw);
                    handleAreaChange(parseFloat(raw) || 0);
                  }
                }}
                placeholder="e.g. 5.00"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/70 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all font-mono font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.form.areaUnit} <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.areaUnit}
                onChange={e => setFormData({ ...formData, areaUnit: e.target.value as AreaUnit })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/70 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all font-medium cursor-pointer"
              >
                <option value="ACRES">{t.form.unitAcres}</option>
                <option value="GUNTHA">{t.form.unitGuntha}</option>
                <option value="SQ_FEET">{t.form.unitSqFeet}</option>
                <option value="SQ_METERS">{t.form.unitSqMeters}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.form.roadWidth}
              </label>
              <input
                type="number"
                min="0"
                onWheel={e => e.currentTarget.blur()}
                value={formData.roadWidthFeet ?? ''}
                onChange={e => setFormData({ ...formData, roadWidthFeet: e.target.value ? parseFloat(e.target.value) : undefined })}
                placeholder="e.g. 60"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/70 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all font-mono font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.form.plotFacing}
              </label>
              <select
                value={formData.plotFacing || 'East'}
                onChange={e => setFormData({ ...formData, plotFacing: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/70 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all font-medium cursor-pointer"
              >
                {PLOT_FACINGS.map(f => (
                  <option key={f} value={f}>{f}</option>
                ))}
                {formData.plotFacing && !PLOT_FACINGS.includes(formData.plotFacing) && (
                  <option value={formData.plotFacing}>{formData.plotFacing}</option>
                )}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {t.form.zoning} <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {(['RESIDENTIAL', 'COMMERCIAL', 'INDUSTRIAL', 'AGRICULTURAL', 'PROPOSED'] as ZoningCategory[]).map((cat, idx) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFormData({ ...formData, zoning: cat })}
                  className={`py-2 px-2.5 rounded-xl border text-center transition-all cursor-pointer text-xs font-bold ${
                    idx === 4 ? 'col-span-2 sm:col-span-1' : ''
                  } ${
                    formData.zoning === cat
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-slate-50/80 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {getZoningCategoryLabel(cat)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 4. DEAL STRUCTURE & COMMERCIALS */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center border border-amber-100">
              <DollarSign className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                {language === 'mr' ? '४. आर्थिक व करार रचना' : '4. Proposal Structure & Commercials'}
              </h2>
              <p className="text-[11px] text-slate-500">{t.form.step3Desc}</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              {t.form.dealStructure} <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
                { id: 'JOINT_VENTURE', title: t.form.dealJvTitle, desc: t.form.dealJvDesc },
                { id: 'OUTRIGHT_SALE', title: t.form.dealOutrightTitle, desc: t.form.dealOutrightDesc },
                { id: 'REDEVELOPMENT', title: t.form.dealRedevTitle, desc: t.form.dealRedevDesc }
              ].map(option => (
                <div
                  key={option.id}
                  onClick={() => setFormData({ ...formData, dealType: option.id as ProposedDealType })}
                  className={`p-3 rounded-2xl border cursor-pointer transition-all ${
                    formData.dealType === option.id
                      ? 'bg-emerald-50/60 border-emerald-600 ring-1 ring-emerald-600 shadow-2xs'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">{option.title}</span>
                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                      formData.dealType === option.id
                        ? 'border-emerald-600 bg-emerald-600'
                        : 'border-slate-300'
                    }`}>
                      {formData.dealType === option.id && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">{option.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* JOINT VENTURE (JV) TERMS: Revenue Share % + Expected Security Deposit */}
          {formData.dealType === 'JOINT_VENTURE' && (
            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                    <Percent className="w-3.5 h-3.5 text-emerald-700" />
                    <span>{t.form.revenueShare}</span>
                  </label>
                  <div className="text-sm font-extrabold text-emerald-700 font-mono bg-white px-2.5 py-0.5 rounded-lg border border-emerald-300">
                    {formData.expectedRevenueSharePercentage ?? 45}%
                  </div>
                </div>
                <input
                  type="range"
                  min="10"
                  max="80"
                  step="0.5"
                  value={formData.expectedRevenueSharePercentage ?? 45}
                  onChange={e => setFormData({ ...formData, expectedRevenueSharePercentage: parseFloat(e.target.value) })}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
              </div>

              <div className="pt-3 border-t border-emerald-200/70">
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  {t.form.securityDeposit}
                </label>
                <input
                  type="number"
                  step="50000"
                  min="0"
                  value={formData.expectedSecurityDeposit ?? ''}
                  onChange={e => setFormData({ ...formData, expectedSecurityDeposit: e.target.value ? parseFloat(e.target.value) : undefined })}
                  placeholder={language === 'mr' ? 'अपेक्षित अनामत रक्कम (₹)' : 'Enter expected security deposit (₹)'}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 transition-all font-mono font-medium"
                />
                {formData.expectedSecurityDeposit ? (
                  <div className="mt-1.5 flex items-center gap-2 text-xs">
                    <span className="font-bold text-emerald-700 font-mono bg-white px-2 py-0.5 rounded border border-emerald-200">
                      {formatIndianCurrency(formData.expectedSecurityDeposit)}
                    </span>
                    <span className="text-slate-500 text-[11px] font-mono">
                      ({formatIndianCurrencyFull(formData.expectedSecurityDeposit)})
                    </span>
                  </div>
                ) : null}
                <p className="text-[10px] text-slate-500 mt-1">
                  {t.form.securityDepositDesc}
                </p>
              </div>
            </div>
          )}

          {/* OUTRIGHT SALE TERMS: Expected Price & Price Per Unit */}
          {formData.dealType === 'OUTRIGHT_SALE' && (
            <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200/80 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    {t.form.totalPrice}
                  </label>
                  <input
                    type="number"
                    step="100000"
                    min="0"
                    value={formData.expectedPrice ?? ''}
                    onChange={e => handlePriceChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                    placeholder={language === 'mr' ? 'अपेक्षित एकूण किंमत (₹)' : 'Enter expected total price (₹)'}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 transition-all font-mono font-medium"
                  />
                  {formData.expectedPrice ? (
                    <div className="mt-1.5 flex items-center gap-2 text-xs">
                      <span className="font-bold text-emerald-700 font-mono bg-white px-2 py-0.5 rounded border border-emerald-200">
                        {formatIndianCurrency(formData.expectedPrice)}
                      </span>
                      <span className="text-slate-500 text-[11px] font-mono">
                        ({formatIndianCurrencyFull(formData.expectedPrice)})
                      </span>
                    </div>
                  ) : null}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    {t.form.pricePerUnit} {getAreaUnitLabel(formData.areaUnit)}
                  </label>
                  <input
                    type="number"
                    value={formData.pricePerUnit ?? ''}
                    onChange={e => setFormData({ ...formData, pricePerUnit: e.target.value ? parseFloat(e.target.value) : undefined })}
                    placeholder={language === 'mr' ? 'स्वयंचलित दर किंवा स्वतः भरा' : 'Auto-calculated or enter rate'}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 transition-all font-mono font-medium"
                  />
                  {formData.pricePerUnit ? (
                    <div className="mt-1.5 text-xs text-slate-600 font-mono">
                      ≈ {formatIndianCurrency(formData.pricePerUnit)} / {getAreaUnitLabel(formData.areaUnit)}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          )}

          {/* REDEVELOPMENT TERMS: Rent, Accommodation/Shifting Charges, Revenue Share % */}
          {formData.dealType === 'REDEVELOPMENT' && (
            <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-200/80 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold text-indigo-950">
                <Building className="w-4 h-4 text-indigo-700" />
                <span>{t.form.redevelopmentHeader}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    {t.form.expectedRent}
                  </label>
                  <input
                    type="number"
                    step="1000"
                    min="0"
                    value={formData.expectedRent ?? ''}
                    onChange={e => setFormData({ ...formData, expectedRent: e.target.value ? parseFloat(e.target.value) : undefined })}
                    placeholder={language === 'mr' ? 'मासिक घरभाडे (₹)' : 'Enter monthly rent (₹)'}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 font-mono"
                  />
                  {formData.expectedRent ? (
                    <div className="mt-1.5 text-xs font-bold text-indigo-700 font-mono">
                      {formatIndianCurrency(formData.expectedRent)} / mo
                    </div>
                  ) : null}
                  <p className="text-[10px] text-slate-500 mt-1">{t.form.expectedRentDesc}</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    {t.form.shiftingCharges}
                  </label>
                  <input
                    type="number"
                    step="5000"
                    min="0"
                    value={formData.shiftingCharges ?? ''}
                    onChange={e => setFormData({ ...formData, shiftingCharges: e.target.value ? parseFloat(e.target.value) : undefined })}
                    placeholder={language === 'mr' ? 'निवास / स्थलांतर खर्च (₹)' : 'Enter accommodation / shifting charges (₹)'}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 font-mono"
                  />
                  {formData.shiftingCharges ? (
                    <div className="mt-1.5 text-xs font-bold text-indigo-700 font-mono">
                      {formatIndianCurrency(formData.shiftingCharges)}
                    </div>
                  ) : null}
                  <p className="text-[10px] text-slate-500 mt-1">{t.form.shiftingChargesDesc}</p>
                </div>
              </div>

              <div className="pt-3 border-t border-indigo-200/70">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                    <Percent className="w-3.5 h-3.5 text-indigo-700" />
                    <span>{t.form.revenueShare}</span>
                  </label>
                  <div className="text-sm font-extrabold text-indigo-700 font-mono bg-white px-2.5 py-0.5 rounded-lg border border-indigo-300">
                    {formData.expectedRevenueSharePercentage ?? 45}%
                  </div>
                </div>
                <input
                  type="range"
                  min="10"
                  max="80"
                  step="0.5"
                  value={formData.expectedRevenueSharePercentage ?? 45}
                  onChange={e => setFormData({ ...formData, expectedRevenueSharePercentage: parseFloat(e.target.value) })}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
            <div>
              <span className="text-xs font-bold text-slate-800 block">{t.form.priceNegotiable}</span>
              <span className="text-[11px] text-slate-500">{t.form.priceNegotiableDesc}</span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isPriceNegotiable ?? true}
                onChange={e => setFormData({ ...formData, isPriceNegotiable: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>
        </div>

        {/* Single-Step Submit Footer */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-3 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs font-bold transition-all cursor-pointer"
          >
            {t.form.cancel}
          </button>

          <button
            type="submit"
            disabled={isLoading}
            className="flex items-center gap-2 px-7 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white text-xs sm:text-sm font-bold tracking-wide shadow-lg shadow-emerald-900/20 disabled:opacity-50 transition-all cursor-pointer"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>{t.form.submitting}</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>{editParcelId ? t.form.updateBtn : t.form.submitBtn}</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Confirmation Dialog / Success Modal */}
      {showSuccessModal && submittedParcel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-100 text-center">
            <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4 border border-emerald-100 shadow-sm">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <h3 className="text-lg font-black text-slate-900 mb-1">
              {editParcelId
                ? (language === 'mr' ? 'जमिनीची माहिती यशस्वीरीत्या अपडेट केली' : 'Parcel Successfully Updated')
                : (language === 'mr' ? 'जमीन पुनरावलोकनासाठी यशस्वीपणे दाखल केली!' : 'Land Submitted Successfully!')}
            </h3>
            <p className="text-xs text-slate-500 mb-5 leading-relaxed">
              {language === 'mr' ? (
                <>आपला जमिनीचा प्रस्ताव <span className="font-bold text-slate-800">"{submittedParcel.title}"</span> नोंदवला गेला आहे.</>
              ) : (
                <>Your land parcel <span className="font-bold text-slate-800">"{submittedParcel.title}"</span> has been received{submittedParcel.id ? <> (Ref: <span className="font-mono text-emerald-700 font-bold">{submittedParcel.id}</span>)</> : null}. Verified builders & our alliance desk will reach out shortly.</>
              )}
            </p>

            <div className="bg-slate-50 rounded-2xl p-4 text-left border border-slate-100 mb-5 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">{language === 'mr' ? 'स्थान:' : 'Location:'}</span>
                <span className="font-semibold text-slate-800">{submittedParcel.sector}, {submittedParcel.city}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{language === 'mr' ? 'क्षेत्रफळ व झोनिंग:' : 'Area & Zoning:'}</span>
                <span className="font-semibold text-slate-800">{submittedParcel.totalArea} {submittedParcel.areaUnit} ({submittedParcel.zoning})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{language === 'mr' ? 'करार रचना:' : 'Deal Structure:'}</span>
                <span className="font-semibold text-emerald-700">{submittedParcel.dealType?.replace(/_/g, ' ')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{language === 'mr' ? 'सद्यस्थिती:' : 'Status:'}</span>
                <span className="font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                  {submittedParcel.status || 'PENDING_REVIEW'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowSuccessModal(false);
                onSuccess(submittedParcel);
              }}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-md shadow-emerald-900/10 cursor-pointer"
            >
              {session
                ? (language === 'mr' ? 'माझ्या दाखल केलेल्या जमिनी पहा' : 'Go to My Land Submissions')
                : (language === 'mr' ? 'पूर्ण झाले' : 'Done')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
