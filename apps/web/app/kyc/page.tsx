'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthLayout } from '@/components/auth-layout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/store/auth';
import { kycAPI } from '@/lib/api-kyc';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  Upload,
  CheckCircle2,
  AlertCircle,
  Phone,
  CreditCard,
  Home,
  User,
  Camera,
  FileText,
  Lock,
  ChevronRight,
  ChevronLeft,
  Info,
  X,
  Check,
} from 'lucide-react';

interface KYCFormData {
  // Personal Information
  fullName: string;
  dateOfBirth: string;
  phoneNumber: string;
  address: string;
  city: string;
  country: string;
  postalCode: string;

  // Documents
  idType: 'passport' | 'drivers_license' | 'national_id' | '';
  idDocument: File | null;
  proofOfAddress: File | null;
  selfiePhoto: File | null;
}

const STEPS = [
  {
    id: 1,
    title: 'Personal Info',
    description: 'Basic information',
    icon: User,
  },
  {
    id: 2,
    title: 'Documents',
    description: 'ID verification',
    icon: FileText,
  },
  {
    id: 3,
    title: 'Verification',
    description: 'Selfie & review',
    icon: Camera,
  },
];

export default function KYCPage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<KYCFormData>({
    fullName: user?.fullName || '',
    dateOfBirth: '',
    phoneNumber: '',
    address: '',
    city: '',
    country: '',
    postalCode: '',
    idType: '',
    idDocument: null,
    proofOfAddress: null,
    selfiePhoto: null,
  });

  const updateFormData = (field: keyof KYCFormData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleFileUpload = (field: keyof KYCFormData, file: File | null) => {
    if (file && file.size > 10 * 1024 * 1024) {
      alert('File size must be less than 10MB');
      return;
    }
    updateFormData(field, file);
  };

  const validateStep = (step: number): boolean => {
    if (step === 1) {
      return !!(
        formData.fullName &&
        formData.dateOfBirth &&
        formData.phoneNumber &&
        formData.address &&
        formData.city &&
        formData.country &&
        formData.postalCode
      );
    }
    if (step === 2) {
      return !!(formData.idType && formData.idDocument && formData.proofOfAddress);
    }
    if (step === 3) {
      return !!formData.selfiePhoto;
    }
    return false;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(prev + 1, 3));
    } else {
      alert('Please fill in all required fields');
    }
  };

  const handleBack = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const handleSubmit = async () => {
    if (!validateStep(3)) {
      alert('Please complete all steps');
      return;
    }

    setIsSubmitting(true);
    try {
      // Upload documents first (mock implementation for now)
      const [idDocUrl, proofAddressUrl, selfieUrl] = await Promise.all([
        formData.idDocument ? kycAPI.uploadDocument(formData.idDocument) : Promise.resolve(''),
        formData.proofOfAddress ? kycAPI.uploadDocument(formData.proofOfAddress) : Promise.resolve(''),
        formData.selfiePhoto ? kycAPI.uploadDocument(formData.selfiePhoto) : Promise.resolve(''),
      ]);

      // Submit KYC data
      await kycAPI.submitKYC({
        fullName: formData.fullName,
        dateOfBirth: formData.dateOfBirth,
        phoneNumber: formData.phoneNumber,
        address: formData.address,
        city: formData.city,
        country: formData.country,
        postalCode: formData.postalCode,
        idType: formData.idType,
        idDocumentUrl: idDocUrl,
        proofOfAddressUrl: proofAddressUrl,
        selfiePhotoUrl: selfieUrl,
      });

      alert('KYC submitted successfully! We will review your information within 24-48 hours.');
      router.push('/dashboard');
    } catch (error: any) {
      console.error('KYC submission error:', error);
      const errorMessage = error.response?.data?.message || 'Failed to submit KYC. Please try again.';
      alert(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Check if already verified
  if (user?.kycStatus === 'VERIFIED') {
    return (
      <AuthLayout>
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
          <Card className="max-w-md w-full p-8 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-10 h-10 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Already Verified!</h2>
            <p className="text-slate-600 mb-6">Your account is already verified.</p>
            <Button onClick={() => router.push('/dashboard')} className="w-full">
              Go to Dashboard
            </Button>
          </Card>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-50 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-primary-500 to-primary-700 rounded-2xl mb-4 shadow-lg">
              <ShieldCheck className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-slate-900 mb-2">Identity Verification</h1>
            <p className="text-slate-600 max-w-2xl mx-auto">
              Complete your KYC verification to unlock all features and start earning money by delivering items during your travels.
            </p>
          </div>

          {/* Progress Steps */}
          <div className="mb-8">
            <div className="flex items-center justify-between max-w-2xl mx-auto">
              {STEPS.map((step, index) => (
                <div key={step.id} className="flex items-center flex-1">
                  <div className="flex flex-col items-center flex-1">
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center border-2 transition-all ${
                        currentStep > step.id
                          ? 'bg-green-500 border-green-500'
                          : currentStep === step.id
                          ? 'bg-primary-600 border-primary-600 ring-4 ring-primary-100'
                          : 'bg-white border-slate-300'
                      }`}
                    >
                      {currentStep > step.id ? (
                        <Check className="w-6 h-6 text-white" />
                      ) : (
                        <step.icon
                          className={`w-6 h-6 ${
                            currentStep === step.id ? 'text-white' : 'text-slate-400'
                          }`}
                        />
                      )}
                    </div>
                    <div className="mt-2 text-center">
                      <p
                        className={`text-sm font-semibold ${
                          currentStep >= step.id ? 'text-slate-900' : 'text-slate-500'
                        }`}
                      >
                        {step.title}
                      </p>
                      <p className="text-xs text-slate-500">{step.description}</p>
                    </div>
                  </div>
                  {index < STEPS.length - 1 && (
                    <div
                      className={`h-0.5 flex-1 mx-4 transition-all ${
                        currentStep > step.id ? 'bg-green-500' : 'bg-slate-300'
                      }`}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Form Content */}
          <Card className="p-8 shadow-xl">
            <AnimatePresence mode="wait">
              {/* Step 1: Personal Information */}
              {currentStep === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-200 rounded-xl">
                    <Info className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <h3 className="font-semibold text-blue-900 mb-1">Why we need this</h3>
                      <p className="text-sm text-blue-700">
                        We collect this information to comply with regulations and ensure the safety of our community.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Full Legal Name *
                      </label>
                      <input
                        type="text"
                        value={formData.fullName}
                        onChange={(e) => updateFormData('fullName', e.target.value)}
                        placeholder="As shown on your ID"
                        className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Date of Birth *
                      </label>
                      <input
                        type="date"
                        value={formData.dateOfBirth}
                        onChange={(e) => updateFormData('dateOfBirth', e.target.value)}
                        className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Phone Number *
                      </label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                        <input
                          type="tel"
                          value={formData.phoneNumber}
                          onChange={(e) => updateFormData('phoneNumber', e.target.value)}
                          placeholder="+1 (555) 000-0000"
                          className="w-full pl-11 pr-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Country *
                      </label>
                      <input
                        type="text"
                        value={formData.country}
                        onChange={(e) => updateFormData('country', e.target.value)}
                        placeholder="United States"
                        className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Street Address *
                    </label>
                    <div className="relative">
                      <Home className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
                      <input
                        type="text"
                        value={formData.address}
                        onChange={(e) => updateFormData('address', e.target.value)}
                        placeholder="123 Main Street, Apt 4B"
                        className="w-full pl-11 pr-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        City *
                      </label>
                      <input
                        type="text"
                        value={formData.city}
                        onChange={(e) => updateFormData('city', e.target.value)}
                        placeholder="New York"
                        className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Postal Code *
                      </label>
                      <input
                        type="text"
                        value={formData.postalCode}
                        onChange={(e) => updateFormData('postalCode', e.target.value)}
                        placeholder="10001"
                        className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all"
                      />
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Step 2: Document Upload */}
              {currentStep === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
                    <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <h3 className="font-semibold text-amber-900 mb-1">Document Guidelines</h3>
                      <ul className="text-sm text-amber-700 space-y-1">
                        <li>• Documents must be clear, in color, and not expired</li>
                        <li>• All four corners must be visible</li>
                        <li>• Max file size: 10MB (JPG, PNG, PDF)</li>
                      </ul>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-3">
                      ID Document Type *
                    </label>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {[
                        { value: 'passport', label: 'Passport', icon: CreditCard },
                        { value: 'drivers_license', label: 'Driver\'s License', icon: CreditCard },
                        { value: 'national_id', label: 'National ID', icon: CreditCard },
                      ].map((type) => (
                        <button
                          key={type.value}
                          type="button"
                          onClick={() => updateFormData('idType', type.value)}
                          className={`p-4 border-2 rounded-xl transition-all ${
                            formData.idType === type.value
                              ? 'border-primary-500 bg-primary-50'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <type.icon
                            className={`w-6 h-6 mx-auto mb-2 ${
                              formData.idType === type.value ? 'text-primary-600' : 'text-slate-400'
                            }`}
                          />
                          <p
                            className={`text-sm font-medium ${
                              formData.idType === type.value ? 'text-primary-900' : 'text-slate-700'
                            }`}
                          >
                            {type.label}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <FileUploadCard
                    label="Upload ID Document *"
                    description="Front and back (if applicable)"
                    file={formData.idDocument}
                    onFileChange={(file) => handleFileUpload('idDocument', file)}
                  />

                  <FileUploadCard
                    label="Proof of Address *"
                    description="Utility bill, bank statement (within 3 months)"
                    file={formData.proofOfAddress}
                    onFileChange={(file) => handleFileUpload('proofOfAddress', file)}
                  />
                </motion.div>
              )}

              {/* Step 3: Selfie Verification */}
              {currentStep === 3 && (
                <motion.div
                  key="step3"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <div className="flex items-start gap-3 p-4 bg-green-50 border border-green-200 rounded-xl">
                    <Camera className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <h3 className="font-semibold text-green-900 mb-1">Selfie Verification</h3>
                      <p className="text-sm text-green-700">
                        Take a clear selfie holding your ID document next to your face for verification.
                      </p>
                    </div>
                  </div>

                  <FileUploadCard
                    label="Upload Selfie with ID *"
                    description="Clear photo of you holding your ID document"
                    file={formData.selfiePhoto}
                    onFileChange={(file) => handleFileUpload('selfiePhoto', file)}
                    accept="image/*"
                  />

                  {/* Summary */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-4">
                    <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                      <Lock className="w-5 h-5 text-slate-600" />
                      Review Your Information
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-slate-600">Name</p>
                        <p className="font-medium text-slate-900">{formData.fullName}</p>
                      </div>
                      <div>
                        <p className="text-slate-600">Date of Birth</p>
                        <p className="font-medium text-slate-900">{formData.dateOfBirth}</p>
                      </div>
                      <div>
                        <p className="text-slate-600">Phone</p>
                        <p className="font-medium text-slate-900">{formData.phoneNumber}</p>
                      </div>
                      <div>
                        <p className="text-slate-600">ID Type</p>
                        <p className="font-medium text-slate-900 capitalize">
                          {formData.idType.replace('_', ' ')}
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Navigation Buttons */}
            <div className="flex items-center justify-between mt-8 pt-6 border-t border-slate-200">
              <Button
                variant="outline"
                onClick={handleBack}
                disabled={currentStep === 1}
                className="gap-2"
              >
                <ChevronLeft className="w-4 h-4" />
                Back
              </Button>

              <div className="flex items-center gap-2 text-sm text-slate-600">
                <Lock className="w-4 h-4" />
                <span>Your data is encrypted and secure</span>
              </div>

              {currentStep < 3 ? (
                <Button onClick={handleNext} className="gap-2">
                  Next
                  <ChevronRight className="w-4 h-4" />
                </Button>
              ) : (
                <Button
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="bg-green-600 hover:bg-green-700 gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      Submit for Verification
                    </>
                  )}
                </Button>
              )}
            </div>
          </Card>

          {/* Security Notice */}
          <div className="mt-6 text-center">
            <p className="text-sm text-slate-600">
              <Lock className="w-4 h-4 inline mr-1" />
              Your information is encrypted and will only be used for verification purposes.
            </p>
          </div>
        </div>
      </div>
    </AuthLayout>
  );
}

// File Upload Component
interface FileUploadCardProps {
  label: string;
  description: string;
  file: File | null;
  onFileChange: (file: File | null) => void;
  accept?: string;
}

function FileUploadCard({ label, description, file, onFileChange, accept = 'image/*,application/pdf' }: FileUploadCardProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      onFileChange(droppedFile);
    }
  };

  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-2">{label}</label>
      <p className="text-xs text-slate-500 mb-3">{description}</p>

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-xl p-8 transition-all ${
          isDragging
            ? 'border-primary-500 bg-primary-50'
            : file
            ? 'border-green-500 bg-green-50'
            : 'border-slate-300 hover:border-slate-400'
        }`}
      >
        <input
          type="file"
          accept={accept}
          onChange={(e) => onFileChange(e.target.files?.[0] || null)}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />

        {file ? (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="font-medium text-slate-900">{file.name}</p>
                <p className="text-sm text-slate-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onFileChange(null);
              }}
              className="p-2 hover:bg-red-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-red-600" />
            </button>
          </div>
        ) : (
          <div className="text-center">
            <Upload className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-700 mb-1">
              Drop your file here or click to browse
            </p>
            <p className="text-xs text-slate-500">JPG, PNG or PDF (max 10MB)</p>
          </div>
        )}
      </div>
    </div>
  );
}
