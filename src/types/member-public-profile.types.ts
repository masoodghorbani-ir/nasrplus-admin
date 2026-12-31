export type PublicProfileVerificationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type ResumeItemCategory = 'WORK' | 'PROJECT' | 'EDUCATION' | 'AWARD' | 'OTHER';

export interface IResumeItem {
  _id?: string;
  title: string;
  organization?: string;
  category: ResumeItemCategory;
  startDate?: string;
  endDate?: string;
  isCurrent?: boolean;
  description?: string;
  order?: number;
}

export interface IPublicProfileVerificationLog {
  _id?: string;
  fromStatus?: PublicProfileVerificationStatus;
  toStatus: PublicProfileVerificationStatus;
  changedBy?:
    | string
    | {
        _id: string;
        firstName?: string;
        lastName?: string;
        username?: string;
        type?: string;
      }
    | null;
  changedAt: string;
  comment?: string;
}

export interface IPublicProfileMemberSummary {
  _id: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  memberCode: string;
  profileImage?: string;
  status?: string;
  membershipDate?: string;
  expiryDate?: string;
  membershipTypeId?: string | { _id: string; title: string; code?: string } | null;
  specializationId?: string | { _id: string; title: string; code?: string } | null;
  rankId?: string | { _id: string; title: string; code?: string } | null;
  natureOfMembership?: string | { _id: string; title: string; code?: string } | null;
  companyInformation?:
    | string
    | { _id: string; companyName?: string; brandName?: string; website?: string }
    | null;
}

export interface IPublicProfileApprovedSkill {
  _id: string;
  specializationId?: string | { _id: string; title: string; code?: string } | null;
  startDate?: string;
  selfAssessmentPercentage?: number;
  hasCertificate?: boolean;
  certificateTitle?: string;
  description?: string;
}

export interface IPublicProfileResumeModification {
  before: IResumeItem;
  after: IResumeItem;
}

export interface IPublicProfileFieldChange {
  field: string;
  label: string;
  type: 'text' | 'image' | 'resume';
  oldValue?: string;
  newValue?: string;
  resumeDiff?: {
    added: IResumeItem[];
    removed: IResumeItem[];
    modified: IPublicProfileResumeModification[];
  };
}

export interface IMemberPublicProfile {
  _id: string;
  memberId: string | IPublicProfileMemberSummary;
  slug?: string;
  bannerImage?: string;
  logoImage?: string;
  activityTitle: string;
  shortDescription: string;
  fullDescription: string;
  resumeItems: IResumeItem[];
  contactEmail?: string;
  website?: string;
  city?: string;
  verificationStatus: PublicProfileVerificationStatus;
  verifiedBy?:
    | string
    | {
        _id: string;
        firstName?: string;
        lastName?: string;
        username?: string;
        type?: string;
      }
    | null;
  verifiedAt?: string | null;
  rejectionReason?: string;
  verificationLogs?: IPublicProfileVerificationLog[];
  lastApprovedSnapshot?: Record<string, any> | null;
  pendingChanges?: IPublicProfileFieldChange[];
  isActive: boolean;
  approvedSkills?: IPublicProfileApprovedSkill[];
  createdAt: string;
  updatedAt: string;
}

export interface IUpsertPublicProfilePayload {
  slug?: string;
  activityTitle: string;
  shortDescription?: string;
  fullDescription?: string;
  resumeItems: IResumeItem[];
  contactEmail?: string;
  website?: string;
  city?: string;
  isActive?: boolean;
  verificationStatus?: PublicProfileVerificationStatus;
  rejectionReason?: string;
}

export interface IVerifyPublicProfilePayload {
  status: PublicProfileVerificationStatus;
  rejectionReason?: string;
  comment?: string;
}

export const RESUME_CATEGORY_META: Record<
  ResumeItemCategory,
  { label: string; colorClass: string }
> = {
  WORK: {
    label: 'سابقه کاری',
    colorClass: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800',
  },
  PROJECT: {
    label: 'پروژه و نمونه کار',
    colorClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  },
  EDUCATION: {
    label: 'دوره و تحصیلات',
    colorClass: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800',
  },
  AWARD: {
    label: 'افتخار و گواهینامه',
    colorClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  },
  OTHER: {
    label: 'سایر سوابق',
    colorClass: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  },
};
