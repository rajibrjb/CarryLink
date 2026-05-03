'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Avatar } from '../ui/avatar';
import { EmptyState } from '../ui/empty-state';
import { containerVariants, itemVariants } from '@/lib/animations';
import { Zap, Star } from 'lucide-react';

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
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Zap size={20} className="text-yellow-500" />
          Recommended Matches
        </CardTitle>
      </CardHeader>

      <CardContent>
        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="h-24 bg-slate-200 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : matches.length > 0 ? (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="space-y-3"
          >
            {matches.slice(0, 3).map((match) => (
              <motion.div
                key={match.id}
                variants={itemVariants}
                className="glass-card rounded-lg p-4 cursor-pointer hover:shadow-glass-lg transition-all"
                onClick={() => onView?.(match.id)}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-start gap-3 flex-1">
                    {match.avatar && (
                      <Avatar size="sm" src={match.avatar} alt={match.userName} />
                    )}
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-sm text-slate-900 truncate">
                        {match.title}
                      </h4>
                      {match.userName && (
                        <p className="text-xs text-slate-600">{match.userName}</p>
                      )}
                    </div>
                  </div>

                  {match.price && (
                    <p className="font-semibold text-primary-600 text-sm">
                      ${match.price}
                    </p>
                  )}
                </div>

                <p className="text-xs text-slate-600 mb-3 line-clamp-2">
                  {match.description}
                </p>

                <div className="flex items-center justify-between">
                  <Badge variant="success" glass>
                    <Star size={12} />
                    {match.score}% Match
                  </Badge>

                  <Button
                    size="sm"
                    variant="default"
                    onClick={(e) => {
                      e.stopPropagation();
                      onAccept?.(match.id);
                    }}
                  >
                    Accept
                  </Button>
                </div>
              </motion.div>
            ))}

            {matches.length > 3 && (
              <Button variant="ghost" className="w-full" onClick={onViewAll}>
                View All Matches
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
