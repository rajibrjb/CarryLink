import { api } from './api';
import { unwrapApiData } from './api-response';

export interface KYCSubmission {
  fullName: string;
  dateOfBirth: string;
  phoneNumber: string;
  address: string;
  city: string;
  country: string;
  postalCode: string;
  idType: string;
  // In a real app, these would be uploaded to cloud storage first
  idDocumentUrl?: string;
  proofOfAddressUrl?: string;
  selfiePhotoUrl?: string;
}

export const kycAPI = {
  /**
   * Submit KYC information for verification
   */
  submitKYC: async (data: KYCSubmission) => {
    const response = await api.post('/users/me/kyc', data);
    return unwrapApiData(response.data);
  },

  /**
   * Get current KYC status
   */
  getKYCStatus: async () => {
    const response = await api.get('/users/me');
    const userData = unwrapApiData(response.data);
    return userData.kycStatus;
  },

  /**
   * Upload document file (mock implementation)
   * In production, this would upload to S3/CloudStorage
   */
  uploadDocument: async (file: File): Promise<string> => {
    // Mock implementation - returns a fake URL
    // TODO: Implement actual file upload to cloud storage
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(`https://storage.example.com/kyc/${Date.now()}-${file.name}`);
      }, 1000);
    });
  },
};
