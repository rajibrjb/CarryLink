'use client';

import * as React from 'react';
import { Card, CardContent } from '../ui/card';
import { Avatar } from '../ui/avatar';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Star, CheckCircle, AlertCircle } from 'lucide-react';

interface UserProfileCardProps {
  userName?: string;
  userEmail?: string;
  avatar?: string;
  rating?: number;
  reviewCount?: number;
  kycStatus?: 'VERIFIED' | 'PENDING' | 'REJECTED';
  onEditProfile?: () => void;
  onCompleteKyc?: () => void;
}

const UserProfileCard: React.FC<UserProfileCardProps> = ({
  userName = 'John Doe',
  userEmail = 'john@example.com',
  avatar,
  rating = 4.8,
  reviewCount = 24,
  kycStatus = 'PENDING',
  onEditProfile,
  onCompleteKyc,
}) => {
  const kycVariant =
    kycStatus === 'VERIFIED' ? 'success' : kycStatus === 'REJECTED' ? 'error' : 'warning';
  const kycIcon =
    kycStatus === 'VERIFIED' ? <CheckCircle size={14} /> : <AlertCircle size={14} />;
  const kycLabel =
    kycStatus === 'VERIFIED' ? 'Verified' : kycStatus === 'REJECTED' ? 'Rejected' : 'Pending';

  return (
    <Card className="overflow-hidden shadow-lg border border-gray-200/50">
      <CardContent className="p-0">
        {/* Header Background with Gradient */}
        <div className="relative h-32 bg-gradient-to-br from-primary-600 via-primary-500 to-primary-700">
          {/* Decorative Pattern */}
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white rounded-full -mr-16 -mt-16" />
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-white rounded-full -ml-12 -mb-12" />
          </div>
        </div>

        <div className="px-6 pb-6">
          {/* Avatar - Positioned over the gradient */}
          <div className="flex items-end justify-between -mt-16 mb-4">
            <Avatar
              size="lg"
              src={avatar}
              alt={userName}
              className="ring-4 ring-white shadow-xl"
            />

            <Button
              size="sm"
              variant="outline"
              onClick={onEditProfile}
              className="bg-white hover:bg-gray-50 border-gray-300 mt-4"
            >
              Edit Profile
            </Button>
          </div>

          {/* Profile Info */}
          <div className="mb-5">
            <h3 className="text-xl font-bold text-slate-900 mb-1">{userName}</h3>
            <p className="text-sm text-slate-600 mb-3">{userEmail}</p>

            {/* Rating */}
            <div className="flex items-center gap-2 mb-3">
              <div className="flex items-center gap-1">
                <Star size={16} className="fill-yellow-400 text-yellow-400" />
                <span className="font-semibold text-slate-900">{rating}</span>
              </div>
              <span className="text-xs text-slate-600">({reviewCount} reviews)</span>
            </div>

            {/* KYC Status */}
            <Badge variant={kycVariant} icon={kycIcon}>
              {kycLabel}
            </Badge>
          </div>

          {/* KYC Action */}
          {kycStatus !== 'VERIFIED' && (
            <Button
              className="w-full bg-primary-600 hover:bg-primary-700 text-white shadow-md"
              onClick={onCompleteKyc}
              size="sm"
            >
              {kycStatus === 'PENDING' ? 'Complete KYC Verification' : 'Resubmit KYC'}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export { UserProfileCard };
