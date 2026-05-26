const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

export interface UserResponse {
  userId: string;
  username: string;
  email: string;
  fullName: string;
  phone?: string;
  unit?: {
    unitId: string;
    unitName: string;
    unitCode: string;
  };
  roles: string[];
  isActive: boolean;
  isVerified: boolean;
  createdAt: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: UserResponse;
}

export async function request(path: string, options: RequestInit = {}) {
  const url = `${API_BASE_URL}${path}`;
  const response = await fetch(url, options);

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
  }

  return response.json();
}

export async function requestWithAuth(path: string, options: RequestInit = {}): Promise<any> {
  const token = localStorage.getItem('accessToken');
  
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  
  const url = `${API_BASE_URL}${path}`;
  let response = await fetch(url, { ...options, headers });

  // Automatic Refresh Token Logic
  if (response.status === 401) {
    const refreshToken = localStorage.getItem('refreshToken');
    if (refreshToken) {
      try {
        const refreshResponse: LoginResponse = await request('/api/auth/refresh', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });

        localStorage.setItem('accessToken', refreshResponse.accessToken);
        localStorage.setItem('refreshToken', refreshResponse.refreshToken);

        // Retry the original request with new token
        headers.set('Authorization', `Bearer ${refreshResponse.accessToken}`);
        response = await fetch(url, { ...options, headers });
      } catch (err) {
        // Refresh token failed -> clean up and redirect to login
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        window.location.href = '/login';
        throw new Error('Session expired, please log in again.');
      }
    }
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
  }

  return response.json();
}
