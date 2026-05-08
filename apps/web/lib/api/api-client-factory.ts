import axios, { AxiosInstance, InternalAxiosRequestConfig, AxiosError } from 'axios';
import { tokenRefreshManager } from '../auth/token-refresh-manager';

const API_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

export class ApiClientFactory {
  static create(): AxiosInstance {
    const instance = axios.create({
      baseURL: API_URL,
      withCredentials: true,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    instance.interceptors.request.use(
      this.handleRequest,
      this.handleRequestError
    );

    instance.interceptors.response.use(
      response => response,
      this.handleResponseError
    );

    return instance;
  }

  private static handleRequest(
    config: InternalAxiosRequestConfig
  ): InternalAxiosRequestConfig {
    return config;
  }

  private static handleRequestError(error: any): Promise<any> {
    return Promise.reject(error);
  }

  private static async handleResponseError(error: AxiosError): Promise<any> {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        await tokenRefreshManager.refresh();
        return axios(originalRequest);
      } catch (refreshError) {
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
}
