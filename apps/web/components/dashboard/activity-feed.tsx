'use client';

import * as React from 'react';
import { Timeline, type TimelineItem } from '../ui/timeline';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { EmptyState } from '../ui/empty-state';
import { Button } from '../ui/button';
import { Activity } from 'lucide-react';

interface ActivityFeedProps {
  activities?: TimelineItem[];
  loading?: boolean;
  onViewDetails?: (id: string) => void;
  onLoadMore?: () => void;
}

const ActivityFeed: React.FC<ActivityFeedProps> = ({
  activities = [],
  loading = false,
  onViewDetails,
  onLoadMore,
}) => {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity size={20} className="text-primary-600" />
          Recent Activity
        </CardTitle>
      </CardHeader>

      <CardContent>
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-slate-200 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : activities.length > 0 ? (
          <>
            <Timeline
              items={activities.map((item) => ({
                ...item,
                onClick: () => onViewDetails?.(item.id),
              }))}
            />
            {onLoadMore && (
              <Button variant="ghost" className="w-full mt-4" onClick={onLoadMore}>
                Load More
              </Button>
            )}
          </>
        ) : (
          <EmptyState
            icon="📭"
            title="No Activity Yet"
            description="Your activity will appear here"
          />
        )}
      </CardContent>
    </Card>
  );
};

export { ActivityFeed };
