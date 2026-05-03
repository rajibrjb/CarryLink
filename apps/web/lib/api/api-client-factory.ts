import axios, { AxiosInstance, InternalAxiosRequestConfig, AxiosError } from 'axios';
import { tokenStorage } from '../auth/token-storage';
import { tokenRefreshManager } from '../auth/token-refresh-manager';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

export class ApiClientFactory {
  static create(): AxiosInstance {
    const instance = axios.create({
      baseURL: API_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add request interceptor
    instance.interceptors.request.use(
      this.handleRequest,
      this.handleRequestError
    );

    // Add response interceptor
    instance.interceptors.response.use(
      response => response,
      this.handleResponseError
    );

    return instance;
  }

  private static handleRequest(
    config: InternalAxiosRequestConfig
  ): InternalAxiosRequestConfig {
    const token = tokenStorage.getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  }

  private static handleRequestError(error: any): Promise<any> {
    return Promise.reject(error);
  }

  private static async handleResponseError(error: AxiosError): Promise<any> {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    // Handle 401 unauthorized errors
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        // Use TokenRefreshManager singleton to handle refresh
        const { accessToken } = await tokenRefreshManager.refresh();

        // Retry original request with new token
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return axios(originalRequest);
      } catch (refreshError) {
        // Refresh failed - error handling delegated to TokenRefreshManager
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
}
