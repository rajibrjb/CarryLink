'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Avatar } from '../ui/avatar';
import { EmptyState } from '../ui/empty-state';
import { containerVariants, itemVariants } from '@/lib/animations';
import { Sparkles, Star, MapPin, TrendingUp, ArrowRight, DollarSign } from 'lucide-react';

interface RecommendedMatch {
  id: string;
  title: string;
  description: string;
  score: number; // 0-100
  avatar?: string;
  userName?: string;
  location?: string;
  price?: number;
}

interface RecommendedMatchesProps {
  matches?: RecommendedMatch[];
  loading?: boolean;
  onAccept?: (id: string) => void;
  onView?: (id: string) => void;
  onViewAll?: () => void;
}

const RecommendedMatches: React.FC<RecommendedMatchesProps> = ({
  matches = [],
  loading = false,
  onAccept,
  onView,
  onViewAll,
}) => {
  const getMatchQuality = (score: number) => {
    if (score >= 85) return { label: 'Excellent', color: 'bg-green-500', textColor: 'text-green-700', bgColor: 'bg-green-50' };
    if (score >= 70) return { label: 'Good', color: 'bg-blue-500', textColor: 'text-blue-700', bgColor: 'bg-blue-50' };
    return { label: 'Fair', color: 'bg-yellow-500', textColor: 'text-yellow-700', bgColor: 'bg-yellow-50' };
  };

  return (
    <Card className="h-full shadow-lg border-primary-100">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <div className="p-2 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-lg">
              <Sparkles size={18} className="text-white" />
            </div>
            <span className="text-lg">Recommended Matches</span>
          </CardTitle>
          {matches.length > 0 && (
            <Badge variant="info" className="font-semibold">
              {matches.length} available
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-gradient-to-r from-slate-100 to-slate-50 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : matches.length > 0 ? (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="space-y-3"
          >
            {matches.slice(0, 3).map((match) => {
              const quality = getMatchQuality(match.score);
              return (
                <motion.div
                  key={match.id}
                  variants={itemVariants}
                  className="group relative bg-white border-2 border-slate-200 hover:border-primary-300 rounded-xl p-4 cursor-pointer hover:shadow-xl transition-all duration-300"
                  onClick={() => onView?.(match.id)}
                >
                  {/* Match Quality Indicator */}
                  <div className="absolute top-3 right-3">
                    <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full ${quality.bgColor}`}>
                      <div className={`w-2 h-2 rounded-full ${quality.color} animate-pulse`} />
                      <span className={`text-xs font-bold ${quality.textColor}`}>
                        {match.score}%
                      </span>
                    </div>
                  </div>

                  {/* Header */}
                  <div className="flex items-start gap-3 mb-3 pr-16">
                    {match.avatar ? (
                      <Avatar size="md" src={match.avatar} alt={match.userName} className="ring-2 ring-primary-100" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white font-bold">
                        {match.userName?.[0] || '?'}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-sm text-slate-900 mb-0.5 group-hover:text-primary-600 transition-colors">
                        {match.title}
                      </h4>
                      {match.userName && (
                        <p className="text-xs text-slate-600 font-medium">{match.userName}</p>
                      )}
                      {match.location && (
                        <div className="flex items-center gap-1 mt-1">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          <p className="text-xs text-slate-500">{match.location}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-xs text-slate-600 mb-4 line-clamp-2 leading-relaxed">
                    {match.description}
                  </p>

                  {/* Footer Actions */}
                  <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
                    {match.price && (
                      <div className="flex items-center gap-1">
                        <DollarSign className="w-4 h-4 text-green-600" />
                        <span className="font-bold text-green-600 text-sm">${match.price}</span>
                      </div>
                    )}

                    <div className="flex items-center gap-2 ml-auto">
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs border-slate-300 hover:border-primary-500 hover:text-primary-600"
                        onClick={(e) => {
                          e.stopPropagation();
                          onView?.(match.id);
                        }}
                      >
                        View
                      </Button>
                      <Button
                        size="sm"
                        className="text-xs bg-primary-600 hover:bg-primary-700 text-white shadow-md gap-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          onAccept?.(match.id);
                        }}
                      >
                        Accept
                        <ArrowRight className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                </motion.div>
              );
            })}

            {matches.length > 3 && (
              <Button
                variant="outline"
                className="w-full border-2 border-dashed border-primary-300 hover:border-primary-500 hover:bg-primary-50 text-primary-600 font-semibold gap-2"
                onClick={onViewAll}
              >
                View All {matches.length} Matches
                <TrendingUp className="w-4 h-4" />
              </Button>
            )}
          </motion.div>
        ) : (
          <EmptyState
            icon="🎯"
            title="No Matches Yet"
            description="Great matches will appear here when available"
          />
        )}
      </CardContent>
    </Card>
  );
};

export { RecommendedMatches, type RecommendedMatch };
