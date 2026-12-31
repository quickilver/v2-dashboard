import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthLoginResponse } from '../models/responses/auth/auth-login.response';
import { PasskeyChallengeResponse } from '../models/responses/auth/passkey-challenge.response';
import { ProfileUpdateModel } from '../models/profile-update.model';
import { UserModel } from '../models/user.model';

@Injectable({
    providedIn: 'root',
})
export class AuthService {
    private readonly apiUrl: string = `${environment.apiUrl}/login`;
    private readonly profileUrl: string = `${environment.apiUrl}/profile`;
    private readonly tokenKey = 'auth_token';
    private readonly userKey = 'auth_user';

    readonly isAuthenticated = signal<boolean>(false);
    readonly user = signal<UserModel | null>(null);

    constructor(private http: HttpClient) {
        this.loadFromStorage();
    }

    async login(
        email: string,
        password: string,
        remember: boolean = true,
    ): Promise<AuthLoginResponse> {
        const response = await firstValueFrom(
            this.http.post<AuthLoginResponse>(this.apiUrl, { email, password }),
        );
        this.setSession(response, remember);
        return response;
    }

    async passkeyOptions(): Promise<PasskeyChallengeResponse> {
        return firstValueFrom(
            this.http.post<PasskeyChallengeResponse>(`${this.apiUrl}/passkey/options`, {}),
        );
    }

    async completePasskey(
        ticket: string,
        credential: PublicKeyCredentialJSON,
        remember: boolean,
    ): Promise<AuthLoginResponse> {
        const response = await firstValueFrom(
            this.http.post<AuthLoginResponse>(`${this.apiUrl}/passkey`, { ticket, credential }),
        );
        this.setSession(response, remember);
        return response;
    }

    async loadProfile(): Promise<UserModel> {
        const token: string | null = this.getToken();
        const response = await firstValueFrom(this.http.get<{ data: UserModel }>(this.profileUrl));
        return this.setProfile(response.data, token);
    }

    async updateProfile(profile: ProfileUpdateModel): Promise<UserModel> {
        const token: string | null = this.getToken();
        const response = await firstValueFrom(
            this.http.patch<{ data: UserModel }>(this.profileUrl, profile),
        );
        return this.setProfile(response.data, token);
    }

    private setProfile(user: UserModel, token: string | null): UserModel {
        if (!token || token !== this.getToken()) {
            throw new Error('Сессия пользователя изменилась');
        }

        this.activeStorage()?.setItem(this.userKey, JSON.stringify(user));
        this.user.set(user);
        return user;
    }

    logout(): void {
        this.clearSessionStorage();
        this.isAuthenticated.set(false);
        this.user.set(null);
    }

    getToken(): string | null {
        return this.activeStorage()?.getItem(this.tokenKey) ?? null;
    }

    private activeStorage(): Storage | null {
        if (typeof window === 'undefined') return null;
        return window.sessionStorage.getItem(this.tokenKey)
            ? window.sessionStorage
            : window.localStorage;
    }

    private clearSessionStorage(): void {
        if (typeof window === 'undefined') return;
        for (const storage of [window.localStorage, window.sessionStorage]) {
            storage.removeItem(this.tokenKey);
            storage.removeItem(this.userKey);
        }
    }

    private setSession(response: AuthLoginResponse, remember: boolean): void {
        const token: string = `${response.token_type} ${response.access_token}`;
        this.clearSessionStorage();
        const storage: Storage = remember ? window.localStorage : window.sessionStorage;
        storage.setItem(this.tokenKey, token);
        storage.setItem(this.userKey, JSON.stringify(response.user));
        this.isAuthenticated.set(true);
        this.user.set(response.user);
    }

    private loadFromStorage(): void {
        const storage: Storage | null = this.activeStorage();
        if (!storage) return;

        const token: string | null = storage.getItem(this.tokenKey);
        const userData: string | null = storage.getItem(this.userKey);

        if (token && userData) {
            try {
                const user = JSON.parse(userData) as UserModel;
                this.isAuthenticated.set(true);
                this.user.set(user);
            } catch {
                this.logout();
            }
        }
    }
}
