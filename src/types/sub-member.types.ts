import type { Member } from './member';

export type SubMemberType = 'FAMILY' | 'EMPLOYEE';

export interface SubMember {
  _id: string;
  memberId: string | Member;
  type: SubMemberType;
  subMemberCode: string;
  firstName: string;
  lastName: string;
  fullName?: string;
  fatherName?: string;
  nationalCode: string;
  birthDate?: string | null;
  profileImage?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SubMemberListMeta {
  total: number;
  allowedTypes: SubMemberType[];
  canAddEmployees: boolean;
}

export interface CreateSubMemberPayload {
  type: SubMemberType;
  firstName: string;
  lastName: string;
  fatherName?: string;
  nationalCode: string;
  birthDate?: string | null;
  photo?: File | null;
}

export interface UpdateSubMemberPayload {
  type?: SubMemberType;
  firstName?: string;
  lastName?: string;
  fatherName?: string;
  nationalCode?: string;
  birthDate?: string | null;
  photo?: File | null;
  removePhoto?: boolean;
}

export interface SubMemberFilterParams {
  page?: number;
  limit?: number;
  search?: string;
  type?: SubMemberType | '';
  memberId?: string;
}

export interface SubMemberLookupResult {
  subMember: SubMember;
  parentMember: Member;
  parsed: {
    parentMemberCode: string;
    nationalCode: string;
  } | null;
}

export const subMemberTypeConfig: Record<
  SubMemberType,
  {
    label: string;
    shortLabel: string;
    badgeVariant: 'brand' | 'purple' | 'blue' | 'amber' | 'emerald' | 'default' | 'rose';
  }
> = {
  EMPLOYEE: {
    label: 'کارکنان',
    shortLabel: 'کارمند',
    badgeVariant: 'brand',
  },
  FAMILY: {
    label: 'خانواده',
    shortLabel: 'خانواده',
    badgeVariant: 'purple',
  },
};

/**
 * Helper to check whether a parent member is eligible to register EMPLOYEE sub-members.
 * Matches backend rule: only COMPANY (شرکت) and STORE (فروشگاه) may register employees.
 */
export function canMemberAddEmployees(
  member?: Pick<Member, 'membershipTypeId'> | null,
  membershipTypes?: Array<{ _id: string; code?: string; title?: string }>
): boolean {
  if (!member?.membershipTypeId) return false;

  let mType: { code?: string; title?: string } | undefined;
  if (typeof member.membershipTypeId === 'object') {
    mType = member.membershipTypeId;
  } else if (membershipTypes && membershipTypes.length > 0) {
    mType = membershipTypes.find((t) => t._id === member.membershipTypeId);
  }

  if (!mType) return false;
  const code = String(mType.code || '').trim().toUpperCase();
  const title = String(mType.title || '').trim();
  return code === 'COMPANY' || code === 'STORE' || title === 'شرکت' || title === 'فروشگاه';
}

/**
 * Preview the generated sub-member code on the client before submitting.
 * Mirrors backend format: <parentMemberCode>-<nationalCode>
 */
export function buildSubMemberCodePreview(
  parentMemberCode?: string | null,
  nationalCode?: string | null
): string {
  const cleanParent = String(parentMemberCode || '').trim();
  const cleanNational = String(nationalCode || '')
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
    .replace(/[^0-9]/g, '');

  if (!cleanParent || !cleanNational) return '';
  return `${cleanParent}-${cleanNational}`;
}
