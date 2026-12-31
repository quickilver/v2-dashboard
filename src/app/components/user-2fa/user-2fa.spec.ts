import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { User2faComponent } from './user-2fa';
import { PasskeyService } from '../../services/passkey.service';
import { NotificationService } from '../../services/notification.service';

describe('User2faComponent', () => {
    it('enrolls the key and shows only newly generated recovery codes', async () => {
        const status = vi
            .fn()
            .mockResolvedValueOnce({ available: true, enabled: false, recovery_codes_remaining: 0 })
            .mockResolvedValue({ available: true, enabled: true, recovery_codes_remaining: 8 });
        const register = vi.fn().mockResolvedValue(['test-recovery-code']);
        TestBed.configureTestingModule({
            providers: [
                { provide: PasskeyService, useValue: { status, register, supported: () => true } },
                { provide: NotificationService, useValue: { success: vi.fn(), error: vi.fn() } },
            ],
        });
        const fixture = TestBed.createComponent(User2faComponent);
        const component = fixture.componentInstance;
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
        expect(fixture.nativeElement.textContent).toContain('Подключить ключ доступа');
        component.editing.set(true);
        component.password.set('test-password');
        await component.submit();
        fixture.detectChanges();
        expect(register).toHaveBeenCalledWith('test-password');
        expect(component.password()).toBe('');
        expect(fixture.nativeElement.textContent).toContain('test-recovery-code');
        expect(fixture.nativeElement.textContent).toContain('Подключён');
        component.codes.set([]);
        fixture.detectChanges();
        expect(fixture.nativeElement.textContent).not.toContain('test-recovery-code');
    });
});
