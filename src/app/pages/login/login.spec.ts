import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { vi } from 'vitest';
import { AuthService } from '../../services/auth.service';
import { IconService } from '../../services/icon.service';
import { NotificationService } from '../../services/notification.service';
import { LoginComponent } from './login';
import { PasskeyService } from '../../services/passkey.service';

describe('LoginComponent', () => {
    const login = vi.fn();
    const navigate = vi.fn();
    const completePasskey = vi.fn();
    const passkeyOptions = vi.fn();
    const assertPasskey = vi.fn();
    const error = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
        login.mockResolvedValue({});
        navigate.mockResolvedValue(true);
        TestBed.configureTestingModule({
            providers: [
                {
                    provide: AuthService,
                    useValue: {
                        login,
                        passkeyOptions,
                        completePasskey,
                        user: () => ({ name: 'Test' }),
                    },
                },
                {
                    provide: PasskeyService,
                    useValue: { assert: assertPasskey, supported: () => true },
                },
                { provide: Router, useValue: { navigate } },
                { provide: IconService, useValue: { getContent: async () => '' } },
                { provide: NotificationService, useValue: { success: vi.fn(), error } },
            ],
        });
    });

    it('keeps login, password visibility and recovery help functional', async () => {
        const fixture = TestBed.createComponent(LoginComponent);
        fixture.detectChanges();
        const host: HTMLElement = fixture.nativeElement;
        const password: HTMLInputElement = host.querySelector('#login-password')!;
        expect(password.type).toBe('password');
        host.querySelector<HTMLButtonElement>('.login-password-toggle')!.click();
        fixture.detectChanges();
        expect(password.type).toBe('text');
        host.querySelector<HTMLButtonElement>('.login-recovery')!.click();
        fixture.detectChanges();
        expect(host.querySelector('.login-recovery-help')?.textContent).toContain('администратору');

        fixture.componentInstance.email.set('test@example.com');
        fixture.componentInstance.password.set('test-password');
        fixture.componentInstance.remember.set(false);
        await fixture.componentInstance.onSubmit();
        expect(login).toHaveBeenCalledWith('test@example.com', 'test-password', false);
        expect(navigate).toHaveBeenCalledWith(['/']);
    });

    it('positions the road highlight at the pointer relative to the map', () => {
        const fixture = TestBed.createComponent(LoginComponent);
        fixture.detectChanges();
        const map: HTMLElement = fixture.nativeElement.querySelector('.login-map-interaction');
        vi.spyOn(map, 'getBoundingClientRect').mockReturnValue(new DOMRect(30, 20, 800, 600));
        map.dispatchEvent(new MouseEvent('pointermove', { clientX: 280, clientY: 210 }));
        expect(map.style.getPropertyValue('--map-x')).toBe('250px');
        expect(map.style.getPropertyValue('--map-y')).toBe('190px');
    });

    it('logs in with a key without requiring email or password', async () => {
        passkeyOptions.mockResolvedValue({ ticket: 'ticket', options: { challenge: 'abc' } });
        assertPasskey.mockResolvedValue({ id: 'key' });
        completePasskey.mockResolvedValue({});
        const fixture = TestBed.createComponent(LoginComponent);
        fixture.detectChanges();
        expect(fixture.nativeElement.textContent).toContain('Войти с ключом доступа');
        await fixture.componentInstance.loginWithPasskey();
        expect(login).not.toHaveBeenCalled();
        expect(passkeyOptions).toHaveBeenCalledWith();
        expect(assertPasskey).toHaveBeenCalledWith({ challenge: 'abc' });
        expect(completePasskey).toHaveBeenCalledWith('ticket', { id: 'key' }, true);
        expect(navigate).toHaveBeenCalledWith(['/']);
    });

    it('does not send an empty form', async () => {
        const fixture = TestBed.createComponent(LoginComponent);
        fixture.detectChanges();
        await fixture.componentInstance.onSubmit();
        expect(error).toHaveBeenCalled();
        expect(login).not.toHaveBeenCalled();
    });
});
