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
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        {/* Header Background */}
        <div className="h-24 bg-gradient-primary" />

        <div className="px-6 pb-6">
          {/* Avatar */}
          <div className="flex items-start justify-between -mt-12 mb-4">
            <Avatar
              size="lg"
              src={avatar}
              alt={userName}
              glass
            />

            <Button
              size="sm"
              variant="outline"
              onClick={onEditProfile}
            >
              Edit Profile
            </Button>
          </div>

          {/* Profile Info */}
          <div className="mb-4">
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
            <Badge variant={kycVariant} glass icon={kycIcon}>
              {kycLabel}
            </Badge>
          </div>

          {/* KYC Action */}
          {kycStatus !== 'VERIFIED' && (
            <Button
              className="w-full"
              variant={kycStatus === 'PENDING' ? 'default' : 'destructive'}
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
