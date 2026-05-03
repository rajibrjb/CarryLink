'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/store/auth';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { NotificationsDropdown } from '@/components/notifications-dropdown';

export function Navbar() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <motion.nav
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="glass-header sticky top-0 z-50 backdrop-blur-glass"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo and Brand */}
          <motion.div
            whileHover={{ scale: 1.05 }}
            className="flex items-center"
          >
            <Link href="/dashboard" className="flex items-center">
              <span className="text-2xl font-bold bg-gradient-primary bg-clip-text text-transparent">
                CarrySpace
              </span>
            </Link>
          </motion.div>

          {/* Navigation Links */}
          <div className="hidden md:flex items-center space-x-1">
            {[
              { href: '/dashboard', label: 'Dashboard' },
              { href: '/trips', label: 'Trips' },
              { href: '/requests', label: 'Requests' },
              { href: '/jobs', label: 'My Jobs' },
            ].map((link) => (
              <Link key={link.href} href={link.href}>
                <motion.span
                  whileHover={{ backgroundColor: 'rgba(37, 99, 235, 0.1)' }}
                  className="text-slate-700 hover:text-primary-600 px-3 py-2 rounded-lg text-sm font-medium transition-colors"
                >
                  {link.label}
                </motion.span>
              </Link>
            ))}
          </div>

          {/* User Menu */}
          <div className="flex items-center space-x-4">
            {user && (
              <>
                <NotificationsDropdown />
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  className="flex items-center space-x-3 px-3 py-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <div className="hidden md:block text-right">
                    <div className="text-sm font-medium text-slate-900">{user.fullName}</div>
                    <div className="text-xs text-slate-600">{user.email}</div>
                  </div>
                  <Avatar size="sm" alt={user.fullName} />
                </motion.div>
              </>
            )}
            <Button
              onClick={handleLogout}
              variant="glass"
              size="sm"
            >
              Logout
            </Button>
          </div>
        </div>
      </div>
    </motion.nav>
  );
}
