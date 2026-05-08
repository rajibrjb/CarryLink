import api from '@/lib/api';
import { useAuthStore } from '@/store/auth';
import { authEvents, AuthEventType } from './auth-events';

export async function logoutClient(): Promise<void> {
  try {
    await api.post('/auth/logout');
  } catch {
    // still clear local session
  }
  useAuthStore.getState().logout();
  authEvents.emit({ type: AuthEventType.LOGOUT });
}
