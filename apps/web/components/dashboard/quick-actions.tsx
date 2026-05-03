'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '../ui/card';
import { Button } from '../ui/button';
import { containerVariants, itemVariants } from '@/lib/animations';
import { Plus, Send } from 'lucide-react';

interface QuickActionsProps {
  onPostTrip?: () => void;
  onSendRequest?: () => void;
}

const QuickActions: React.FC<QuickActionsProps> = ({ onPostTrip, onSendRequest }) => {
  const actions = [
    {
      title: 'Post a Trip',
      description: 'Share your upcoming travel and earn money',
      icon: <Plus size={24} />,
      color: 'bg-gradient-primary',
      onClick: onPostTrip,
    },
    {
      title: 'Send a Request',
      description: 'Need something delivered? Post a request',
      icon: <Send size={24} />,
      color: 'bg-gradient-warm',
      onClick: onSendRequest,
    },
  ];

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-1 md:grid-cols-2 gap-4"
    >
      {actions.map((action) => (
        <motion.div key={action.title} variants={itemVariants}>
          <Card className="overflow-hidden h-full cursor-pointer group" hover>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div
                  className={`${action.color} text-white p-4 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}
                >
                  {action.icon}
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-slate-900 mb-1">{action.title}</h3>
                  <p className="text-sm text-slate-600">{action.description}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </motion.div>
  );
};

export { QuickActions };
