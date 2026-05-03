export enum AuthEventType {
  TOKEN_REFRESHED = 'auth:token-refreshed',
  TOKEN_EXPIRED = 'auth:token-expired',
  LOGOUT = 'auth:logout',
  LOGIN = 'auth:login',
}

export interface AuthEvent {
  type: AuthEventType;
  payload?: any;
}

class AuthEventManager {
  private listeners: Map<AuthEventType, Set<(event: AuthEvent) => void>> = new Map();

  subscribe(eventType: AuthEventType, callback: (event: AuthEvent) => void): () => void {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, new Set());
    }
    this.listeners.get(eventType)!.add(callback);

    // Return unsubscribe function
    return () => {
      this.listeners.get(eventType)?.delete(callback);
    };
  }

  emit(event: AuthEvent): void {
    const listeners = this.listeners.get(event.type);
    if (listeners) {
      listeners.forEach(callback => callback(event));
    }
  }
}

// Singleton instance
export const authEvents = new AuthEventManager();
