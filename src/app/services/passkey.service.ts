import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { PasskeyStatusResponse } from '../models/responses/auth/passkey-status.response';

@Injectable({ providedIn: 'root' })
export class PasskeyService {
    private readonly http = inject(HttpClient);
    private readonly url: string = `${environment.apiUrl}/profile/passkey`;

    supported(): boolean {
        return (
            typeof window !== 'undefined' &&
            window.isSecureContext &&
            typeof PublicKeyCredential !== 'undefined' &&
            typeof PublicKeyCredential.parseCreationOptionsFromJSON === 'function' &&
            typeof PublicKeyCredential.parseRequestOptionsFromJSON === 'function'
        );
    }

    async status(): Promise<PasskeyStatusResponse> {
        return firstValueFrom(this.http.get<PasskeyStatusResponse>(this.url));
    }

    async assert(options: PublicKeyCredentialRequestOptionsJSON): Promise<PublicKeyCredentialJSON> {
        if (!this.supported()) throw new Error('В этом браузере ключи доступа недоступны.');
        const credential: Credential | null = await navigator.credentials.get({
            publicKey: PublicKeyCredential.parseRequestOptionsFromJSON(options),
        });
        if (!(credential instanceof PublicKeyCredential))
            throw new Error('Подтверждение отменено.');
        return credential.toJSON();
    }

    async register(password: string): Promise<string[]> {
        if (!this.supported()) throw new Error('В этом браузере ключи доступа недоступны.');
        const challenge = await firstValueFrom(
            this.http.post<{ ticket: string; options: PublicKeyCredentialCreationOptionsJSON }>(
                `${this.url}/register-options`,
                { password },
            ),
        );
        const credential: Credential | null = await navigator.credentials.create({
            publicKey: PublicKeyCredential.parseCreationOptionsFromJSON(challenge.options),
        });
        if (!(credential instanceof PublicKeyCredential))
            throw new Error('Создание ключа отменено.');
        const result = await firstValueFrom(
            this.http.post<{ recovery_codes: string[] }>(`${this.url}/register`, {
                ticket: challenge.ticket,
                credential: credential.toJSON(),
            }),
        );
        return result.recovery_codes;
    }

    async disable(password: string, recoveryCode?: string): Promise<void> {
        const challenge = await firstValueFrom(
            this.http.post<{ ticket: string; options: PublicKeyCredentialRequestOptionsJSON }>(
                `${this.url}/disable-options`,
                { password },
            ),
        );
        const confirmation = recoveryCode
            ? { recovery_code: recoveryCode }
            : { credential: await this.assert(challenge.options) };
        await firstValueFrom(
            this.http.post(`${this.url}/disable`, { ticket: challenge.ticket, ...confirmation }),
        );
    }
}
