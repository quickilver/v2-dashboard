import { HttpClient, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { AuthService } from './auth.service';
import { AuthLoginResponse } from '../models/responses/auth/auth-login.response';
import { UserModel } from '../models/user.model';
import { environment } from '../../environments/environment';

const user: UserModel = {
    id: 1,
    name: 'Test',
    email: 'test@example.com',
    email_verified_at: null,
    full_access: true,
    created_at: '',
    updated_at: '',
};
const response: AuthLoginResponse = { access_token: 'test-token', token_type: 'Bearer', user };

describe('AuthService session storage', () => {
    function createStorage(): Storage {
        const values = new Map<string, string>();
        return {
            get length(): number {
                return values.size;
            },
            clear: () => values.clear(),
            getItem: (key: string) => values.get(key) ?? null,
            key: (index: number) => Array.from(values.keys())[index] ?? null,
            removeItem: (key: string) => {
                values.delete(key);
            },
            setItem: (key: string, value: string) => {
                values.set(key, value);
            },
        };
    }

    beforeEach(() => {
        vi.stubGlobal('localStorage', createStorage());
        vi.stubGlobal('sessionStorage', createStorage());
        TestBed.configureTestingModule({
            providers: [provideHttpClient(), provideHttpClientTesting()],
        });
    });

    afterEach(() => {
        TestBed.inject(HttpTestingController).verify();
        vi.unstubAllGlobals();
    });

    it('keeps the existing default persistent session and restores it', async () => {
        const auth: AuthService = TestBed.inject(AuthService);
        const login = auth.login(user.email, 'test-password');
        const request = TestBed.inject(HttpTestingController).expectOne(
            `${environment.apiUrl}/login`,
        );
        expect(request.request.body).toEqual({ email: user.email, password: 'test-password' });
        request.flush(response);
        await login;
        expect(window.localStorage.getItem('auth_token')).toBe('Bearer test-token');
        expect(window.sessionStorage.getItem('auth_token')).toBeNull();

        const restored = new AuthService(TestBed.inject(HttpClient));
        expect(restored.isAuthenticated()).toBe(true);
        expect(restored.user()?.name).toBe('Test');
    });

    it('requests a discoverable challenge without credentials and stores the token only after assertion', async () => {
        const auth: AuthService = TestBed.inject(AuthService);
        const first = auth.passkeyOptions();
        const challenge = { ticket: 'ticket', options: { challenge: 'abc' } };
        const options = TestBed.inject(HttpTestingController).expectOne(
            `${environment.apiUrl}/login/passkey/options`,
        );
        expect(options.request.body).toEqual({});
        options.flush(challenge);
        expect(await first).toEqual(challenge);
        expect(auth.isAuthenticated()).toBe(false);
        expect(window.localStorage.getItem('auth_token')).toBeNull();
        expect(window.sessionStorage.getItem('auth_token')).toBeNull();
        const credential = { id: 'key' } as PublicKeyCredentialJSON;
        const second = auth.completePasskey('ticket', credential, false);
        const request = TestBed.inject(HttpTestingController).expectOne(
            `${environment.apiUrl}/login/passkey`,
        );
        expect(request.request.body).toEqual({ ticket: 'ticket', credential });
        request.flush(response);
        await second;
        expect(auth.isAuthenticated()).toBe(true);
        expect(window.sessionStorage.getItem('auth_token')).toBe('Bearer test-token');
    });

    it('uses only session storage when remember is unchecked and updates the same profile storage', async () => {
        window.localStorage.setItem('auth_token', 'old-token');
        window.localStorage.setItem('auth_user', JSON.stringify(user));
        const auth: AuthService = TestBed.inject(AuthService);
        const login = auth.login(user.email, 'test-password', false);
        TestBed.inject(HttpTestingController)
            .expectOne(`${environment.apiUrl}/login`)
            .flush(response);
        await login;
        expect(window.localStorage.getItem('auth_token')).toBeNull();
        expect(window.sessionStorage.getItem('auth_token')).toBe('Bearer test-token');

        const restored = new AuthService(TestBed.inject(HttpClient));
        expect(restored.getToken()).toBe('Bearer test-token');
        const update: Promise<UserModel> = restored.loadProfile();
        TestBed.inject(HttpTestingController)
            .expectOne(`${environment.apiUrl}/profile`)
            .flush({ data: { ...user, name: 'Updated' } });
        await update;
        expect(JSON.parse(window.sessionStorage.getItem('auth_user')!).name).toBe('Updated');
        expect(window.localStorage.getItem('auth_user')).toBeNull();

        restored.logout();
        expect(restored.isAuthenticated()).toBe(false);
        expect(window.sessionStorage.getItem('auth_token')).toBeNull();
        expect(window.localStorage.getItem('auth_token')).toBeNull();
    });
});
