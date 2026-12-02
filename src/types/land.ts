export type AreaUnit = 'SQ_METERS' | 'SQ_FEET' | 'GUNTHA' | 'ACRES';

export type LandSubmitterType = 'OWNER' | 'AGENT';

export type ZoningCategory =
  | 'RESIDENTIAL'
  | 'COMMERCIAL'
  | 'INDUSTRIAL'
  | 'AGRICULTURAL'
  | 'PROPOSED';

export type ProposedDealType =
  | 'JOINT_DEVELOPMENT'
  | 'JOINT_VENTURE'
  | 'OUTRIGHT_SALE'
  | 'LONG_TERM_LEASE'
  | 'REDEVELOPMENT';

export type OwnershipType =
  | 'FREEHOLD'
  | 'LEASEHOLD'
  | 'ANCESTRAL'
  | 'POWER_OF_ATTORNEY';

export type LandParcelStatus =
  | 'PENDING_REVIEW'
  | 'VERIFIED'
  | 'REJECTED'
  | 'IN_DISCUSSION';

export interface LandParcelPayload {
  contactName: string;
  contactPhone: string;
  contactEmail?: string;
  userType: LandSubmitterType;

  title: string;
  city: string;
  sector: string;
  state: string;
  pincode: string;
  plotSurveyNumber?: string;
  landmark?: string;
  locationUrl?: string;
  latitude?: number;
  longitude?: number;

  totalArea: number;
  areaUnit: AreaUnit;
  roadWidthFeet?: number;
  plotFacing?: string;

  zoning: ZoningCategory;
  dealType: ProposedDealType;

  expectedPrice?: number;
  pricePerUnit?: number;
  isPriceNegotiable?: boolean;
  expectedRevenueSharePercentage?: number;
  expectedSecurityDeposit?: number;
  expectedRent?: number;
  shiftingCharges?: number;

  // Legacy/optional fields for backward compatibility with existing records
  ownershipType?: OwnershipType;
  hasClearTitle?: boolean;
  isLitigationFree?: boolean;
  agencyName?: string;
  brokeragePercentage?: number;
  description?: string;
  ownerName?: string;
  ownerPhone?: string;
  sectorNumber?: string;
}

export interface LandParcelResponse extends LandParcelPayload {
  id: string;
  userId?: string;
  status: LandParcelStatus;
  adminNotes?: string;
  createdAt?: string;
  updatedAt?: string;
}
