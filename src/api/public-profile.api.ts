import apiClient from './client';
import type {
  ApiResponse,
  IMemberPublicProfile,
  IUpsertPublicProfilePayload,
  IVerifyPublicProfilePayload,
} from '@/types';

export const publicProfileApi = {
  /**
   * Publicly accessible profile by slug or memberCode (no auth required)
   */
  async getPublicProfileByIdentifier(
    identifier: string
  ): Promise<ApiResponse<IMemberPublicProfile>> {
    const response = await apiClient.get<ApiResponse<IMemberPublicProfile>>(
      `/members/public-profiles/view/${encodeURIComponent(identifier)}`
    );
    return response.data;
  },

  /**
   * Get a specific member's public profile (Member Portal or Admin)
   */
  async getMemberPublicProfile(
    memberId: string
  ): Promise<ApiResponse<IMemberPublicProfile | null>> {
    const response = await apiClient.get<ApiResponse<IMemberPublicProfile | null>>(
      `/members/${memberId}/public-profile`
    );
    return response.data;
  },

  /**
   * Create or update a member's public profile (Member Portal or Admin)
   */
  async upsertMemberPublicProfile(
    memberId: string,
    payload: IUpsertPublicProfilePayload
  ): Promise<ApiResponse<IMemberPublicProfile>> {
    const response = await apiClient.put<ApiResponse<IMemberPublicProfile>>(
      `/members/${memberId}/public-profile`,
      payload
    );
    return response.data;
  },

  /**
   * Upload header banner image
   */
  async uploadBanner(
    memberId: string,
    file: File
  ): Promise<ApiResponse<IMemberPublicProfile>> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post<ApiResponse<IMemberPublicProfile>>(
      `/members/${memberId}/public-profile/banner`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      }
    );
    return response.data;
  },

  /**
   * Delete header banner image
   */
  async deleteBanner(memberId: string): Promise<ApiResponse<IMemberPublicProfile>> {
    const response = await apiClient.delete<ApiResponse<IMemberPublicProfile>>(
      `/members/${memberId}/public-profile/banner`
    );
    return response.data;
  },

  /**
   * Upload logo image
   */
  async uploadLogo(
    memberId: string,
    file: File
  ): Promise<ApiResponse<IMemberPublicProfile>> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post<ApiResponse<IMemberPublicProfile>>(
      `/members/${memberId}/public-profile/logo`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      }
    );
    return response.data;
  },

  /**
   * Delete logo image
   */
  async deleteLogo(memberId: string): Promise<ApiResponse<IMemberPublicProfile>> {
    const response = await apiClient.delete<ApiResponse<IMemberPublicProfile>>(
      `/members/${memberId}/public-profile/logo`
    );
    return response.data;
  },

  /**
   * Admin verify member's public profile by memberId
   */
  async verifyMemberPublicProfile(
    memberId: string,
    payload: IVerifyPublicProfilePayload
  ): Promise<ApiResponse<IMemberPublicProfile>> {
    const response = await apiClient.patch<ApiResponse<IMemberPublicProfile>>(
      `/members/${memberId}/public-profile/verify`,
      payload
    );
    return response.data;
  },

  /**
   * Delete member's public profile by memberId
   */
  async deleteMemberPublicProfile(
    memberId: string
  ): Promise<ApiResponse<IMemberPublicProfile>> {
    const response = await apiClient.delete<ApiResponse<IMemberPublicProfile>>(
      `/members/${memberId}/public-profile`
    );
    return response.data;
  },

  // --- Admin Global Kartabl APIs ---
  async getAllPublicProfiles(params?: {
    verificationStatus?: string;
    isActive?: string;
    memberId?: string;
  }): Promise<ApiResponse<IMemberPublicProfile[]>> {
    const response = await apiClient.get<ApiResponse<IMemberPublicProfile[]>>(
      '/members/public-profiles',
      { params }
    );
    return response.data;
  },

  async getPublicProfileByIdGlobal(
    profileId: string
  ): Promise<ApiResponse<IMemberPublicProfile>> {
    const response = await apiClient.get<ApiResponse<IMemberPublicProfile>>(
      `/members/public-profiles/${profileId}`
    );
    return response.data;
  },

  async updatePublicProfileGlobal(
    profileId: string,
    payload: IUpsertPublicProfilePayload
  ): Promise<ApiResponse<IMemberPublicProfile>> {
    const response = await apiClient.put<ApiResponse<IMemberPublicProfile>>(
      `/members/public-profiles/${profileId}`,
      payload
    );
    return response.data;
  },

  async verifyPublicProfileGlobal(
    profileId: string,
    payload: IVerifyPublicProfilePayload
  ): Promise<ApiResponse<IMemberPublicProfile>> {
    const response = await apiClient.patch<ApiResponse<IMemberPublicProfile>>(
      `/members/public-profiles/${profileId}/verify`,
      payload
    );
    return response.data;
  },

  async deletePublicProfileGlobal(
    profileId: string
  ): Promise<ApiResponse<IMemberPublicProfile>> {
    const response = await apiClient.delete<ApiResponse<IMemberPublicProfile>>(
      `/members/public-profiles/${profileId}`
    );
    return response.data;
  },
};
