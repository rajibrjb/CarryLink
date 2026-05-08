'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Package2, Plane } from 'lucide-react';
import { useAuthStore } from '@/store/auth';
import { logoutClient } from '@/lib/auth/logout-client';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { NotificationsDropdown } from '@/components/notifications-dropdown';

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const user = useAuthStore((state) => state.user);

  const handleLogout = async () => {
    await logoutClient();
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
            <Link href="/dashboard" className="flex items-center gap-3 group">
              <div className="relative">
                {/* Logo Icon Container */}
                <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center shadow-lg shadow-primary-500/30 group-hover:shadow-primary-500/50 transition-all duration-300">
                  <Package2 className="w-5 h-5 text-white" strokeWidth={2.5} />
                  <Plane className="w-3 h-3 text-white absolute top-1 right-1 rotate-45" />
                </div>
              </div>
              {/* Brand Text */}
              <div className="flex flex-col">
                <span className="text-xl font-bold text-slate-900 group-hover:text-primary-600 transition-colors">
                  CarrySpace
                </span>
                <span className="text-[10px] text-slate-500 font-medium tracking-wider uppercase">
                  Connect • Ship • Travel
                </span>
              </div>
            </Link>
          </motion.div>

          {/* Navigation Links */}
          <div className="hidden md:flex items-center space-x-1">
            {[
              { href: '/dashboard', label: 'Dashboard' },
              { href: '/trips', label: 'Trips' },
              { href: '/requests', label: 'Requests' },
              { href: '/matching', label: 'Matches' },
              { href: '/jobs', label: 'My Jobs' },
            ].map((link) => {
              const isActive =
                pathname === link.href ||
                (link.href !== '/dashboard' && pathname?.startsWith(`${link.href}/`));

              return (
                <Link key={link.href} href={link.href}>
                  <motion.span
                    whileHover={{ backgroundColor: 'rgba(37, 99, 235, 0.1)' }}
                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-primary-600 text-white shadow-sm hover:text-white'
                        : 'text-slate-700 hover:text-primary-600'
                    }`}
                  >
                    {link.label}
                  </motion.span>
                </Link>
              );
            })}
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
