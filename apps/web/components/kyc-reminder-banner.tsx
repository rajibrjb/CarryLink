'use client';

import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth';
import { AlertCircle, ShieldCheck, X } from 'lucide-react';
import { Button } from './ui/button';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export function KYCReminderBanner() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const [isDismissed, setIsDismissed] = useState(false);

  // Don't show if user is verified or banner is dismissed
  if (!user || user.kycStatus === 'VERIFIED' || isDismissed) {
    return null;
  }

  const getBannerConfig = () => {
    if (user.kycStatus === 'REJECTED') {
      return {
        icon: AlertCircle,
        bgColor: 'bg-red-50',
        borderColor: 'border-red-200',
        textColor: 'text-red-800',
        iconColor: 'text-red-600',
        title: 'KYC Verification Rejected',
        message: 'Your verification was rejected. Please resubmit with correct documents.',
        buttonText: 'Resubmit KYC',
        buttonClass: 'bg-red-600 hover:bg-red-700',
      };
    }

    return {
      icon: ShieldCheck,
      bgColor: 'bg-amber-50',
      borderColor: 'border-amber-200',
      textColor: 'text-amber-900',
      iconColor: 'text-amber-600',
      title: 'Complete Your Verification',
      message: 'Verify your identity to unlock all features and start earning money.',
      buttonText: 'Complete KYC',
      buttonClass: 'bg-amber-600 hover:bg-amber-700',
    };
  };

  const config = getBannerConfig();
  const Icon = config.icon;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className={`relative border-b-2 ${config.borderColor} ${config.bgColor} px-4 py-3`}
      >
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className={`p-2 bg-white rounded-lg shadow-sm`}>
                <Icon className={`w-5 h-5 ${config.iconColor}`} />
              </div>
              <div>
                <p className={`font-semibold ${config.textColor} text-sm`}>
                  {config.title}
                </p>
                <p className={`text-xs ${config.textColor} opacity-90`}>
                  {config.message}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                onClick={() => router.push('/kyc')}
                className={`${config.buttonClass} text-white shadow-md`}
              >
                {config.buttonText}
              </Button>
              <button
                onClick={() => setIsDismissed(true)}
                className={`p-1.5 rounded-lg hover:bg-white/50 transition-colors ${config.textColor}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
