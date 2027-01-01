import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { environment } from '../../environments/environment';
import { AuthService } from '../services/auth.service';
import { authInterceptor } from './auth.interceptor';

describe('Dashboard API credentials', () => {
    it('sends the API key before login and adds the user token for authenticated API requests', () => {
        const originalApiKey: string = environment.apiKey;
        environment.apiKey = 'test-dashboard-key';
        try {
            const getToken = vi.fn<() => string | null>().mockReturnValue(null);
            TestBed.configureTestingModule({
                providers: [
                    provideHttpClient(withInterceptors([authInterceptor])),
                    provideHttpClientTesting(),
                    { provide: AuthService, useValue: { getToken } },
                ],
            });
            const http: HttpClient = TestBed.inject(HttpClient);
            const requests: HttpTestingController = TestBed.inject(HttpTestingController);
            const apiUrl: string = environment.apiUrl.replace(/\/+$/, '');

            http.post(`${apiUrl}/login`, {}).subscribe();
            const login = requests.expectOne(`${apiUrl}/login`);
            expect(login.request.headers.get('Authorization')).toBe('Bearer test-dashboard-key');
            expect(login.request.headers.has('User-Auth')).toBe(false);
            login.flush({});

            getToken.mockReturnValue('Bearer user-token');
            http.get(`${apiUrl}/profile`).subscribe();
            const profile = requests.expectOne(`${apiUrl}/profile`);
            expect(profile.request.headers.get('Authorization')).toBe('Bearer test-dashboard-key');
            expect(profile.request.headers.get('User-Auth')).toBe('user-token');
            profile.flush({});

            http.get('/assets/icon.svg').subscribe();
            const asset = requests.expectOne('/assets/icon.svg');
            expect(asset.request.headers.has('User-Auth')).toBe(false);
            expect(asset.request.headers.has('Authorization')).toBe(false);
            asset.flush({});
            requests.verify();
        } finally {
            environment.apiKey = originalApiKey;
        }
    });
});
