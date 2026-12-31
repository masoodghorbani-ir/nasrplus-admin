import type {
  AddressType,
  Province,
  City,
  MembershipType,
  Specialization,
  Rank,
  NatureOfMembership,
  AcademicQualification,
} from './lookups';
import type { IAcademicQualification } from './academic-qualification.types';
import type { Company } from './company';
import type { SubMember } from './sub-member.types';

export type MemberStatus =
  | 'PENDING'
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'EXPIRED'
  | 'REJECTED';

export type Gender = 'MALE' | 'FEMALE' | 'OTHER';

export type PhoneType = 'MOBILE' | 'LANDLINE' | 'FAX' | 'SUPPORT' | 'OTHER';

export interface MemberTelephone {
  _id: string;
  membershipId?: string;
  phoneType: PhoneType;
  phoneNumber: string;
  areaCode?: string;
  countryCode?: string;
  extension?: string;
  title?: string;
  isPrimary?: boolean;
}

export interface CreateTelephoneInput {
  phoneType?: PhoneType;
  phoneNumber: string;
  areaCode?: string;
  countryCode?: string;
  extension?: string;
  title?: string;
  isPrimary?: boolean;
}

export type UpdateTelephoneInput = Partial<CreateTelephoneInput>;

export interface MemberAddress {
  _id: string;
  membershipId?: string;
  addressType: string | AddressType;
  province: string | Province;
  city: string | City;
  postalCode?: string;
  address: string;
  plaque?: string;
  isPrimary?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateAddressInput {
  addressType: string;
  province: string;
  city: string;
  postalCode?: string;
  address: string;
  plaque?: string;
  isPrimary?: boolean;
}

export type UpdateAddressInput = Partial<CreateAddressInput>;

export interface Member {
  _id: string;
  memberCode: string;
  nationalCode?: string;
  firstName?: string;
  lastName?: string;
  fatherName?: string;
  gender?: Gender;
  birthDate?: string;
  profileImage?: string;
  status: MemberStatus;
  membershipTypeId: string | MembershipType;
  specializationId: string | Specialization;
  rankId?: string | Rank;
  latestAcademicQualifications?: string | AcademicQualification | IAcademicQualification;
  academicQualifications?: (AcademicQualification | IAcademicQualification)[];
  natureOfMembership: string | NatureOfMembership;
  companyInformation?: string | Company;
  membershipDate?: string;
  expiryDate?: string;
  notes?: string;
  addresses?: MemberAddress[];
  telephones?: MemberTelephone[];
  subMembers?: SubMember[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateMemberInput {
  memberCode: string;
  nationalCode?: string;
  firstName?: string;
  lastName?: string;
  fatherName?: string;
  gender?: Gender;
  birthDate?: string;
  profileImage?: string;
  membershipTypeId: string;
  specializationId: string;
  rankId?: string;
  latestAcademicQualifications?: string;
  natureOfMembership: string;
  companyInformation?: string;
  membershipDate?: string;
  expiryDate?: string;
}

export interface UpdateMemberInput {
  memberCode?: string;
  nationalCode?: string;
  firstName?: string;
  lastName?: string;
  fatherName?: string;
  gender?: Gender;
  birthDate?: string;
  profileImage?: string;
  status?: MemberStatus;
  membershipTypeId?: string;
  specializationId?: string;
  rankId?: string;
  latestAcademicQualifications?: string;
  natureOfMembership?: string;
  companyInformation?: string;
  membershipDate?: string;
  expiryDate?: string;
  notes?: string;
}

export interface MemberFilterParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: MemberStatus | '';
  natureOfMembership?: string;
  membershipTypeId?: string;
  specializationId?: string;
  rankId?: string;
}

export interface VerificationBucketStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}

export interface DashboardStats {
  summary: {
    totalMembers: number;
    activeMembers: number;
    pendingMembers: number;
    suspendedMembers: number;
    expiredMembers: number;
    rejectedMembers: number;
    expiringSoonMembers: number;
    newMembersLast30Days: number;
    membersGrowthPercent: number | null;
    totalCompanies: number;
    newCompaniesLast30Days: number;
    companiesGrowthPercent: number | null;
  };
  verifications: {
    skills: VerificationBucketStats;
    qualifications: VerificationBucketStats;
    totalPendingReviews: number;
  };
  bySpecialization: Array<{ id: string; title: string; count: number }>;
  byMembershipType: Array<{ id: string; title: string; count: number }>;
  byRank: Array<{ id: string; title: string; level: number | null; count: number }>;
  byStatus: Array<{ status: MemberStatus; count: number }>;
  monthlyRegistrations: Array<{ year: number; month: number; count: number }>;
  recentMembers: Member[];
  expiringMembers: Array<{
    _id: string;
    memberCode: string;
    firstName?: string;
    lastName?: string;
    expiryDate?: string;
    membershipTypeId?: string | { _id: string; title: string };
  }>;
}
