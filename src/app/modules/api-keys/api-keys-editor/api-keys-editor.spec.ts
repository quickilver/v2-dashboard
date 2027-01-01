import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ApiKeyService } from '../../../services/api-key.service';
import { NotificationService } from '../../../services/notification.service';
import { PopupService } from '../../../services/popup.service';
import { ApiKeysEditorComponent } from './api-keys-editor';

describe('API key with user authentication', () => {
    it('loads with_auth and saves changes from the information tab', async () => {
        const update = vi.fn().mockResolvedValue({});
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                {
                    provide: ApiKeyService,
                    useValue: {
                        methods: async () => [],
                        show: async () => ({
                            id: 8, title: 'Key', expired_at: '2031-12-31T12:00:00+00:00',
                            full_access: true, with_auth: true, methods: [],
                        }),
                        update,
                    },
                },
                { provide: NotificationService, useValue: { success: vi.fn(), error: vi.fn() } },
                { provide: PopupService, useValue: { resolve: vi.fn() } },
            ],
        });
        const fixture = TestBed.createComponent(ApiKeysEditorComponent);
        fixture.componentRef.setInput('id', 8);
        fixture.detectChanges();
        await fixture.componentInstance['load']();
        fixture.detectChanges();

        const host: HTMLElement = fixture.nativeElement;
        const field: HTMLElement = [...host.querySelectorAll<HTMLElement>('app-checkbox-field')]
            .find((element) => element.textContent?.includes('Работает только с авторизацией'))!;
        const calendar: HTMLInputElement = host.querySelector('app-calendar-field input')!;
        expect(calendar.value).not.toBe('');
        const noExpiry: HTMLButtonElement = [...host.querySelectorAll<HTMLButtonElement>('.expiry-presets button')]
            .find((button) => button.textContent?.trim() === 'Без срока')!;
        noExpiry.click();
        fixture.detectChanges();
        expect(calendar.value).toBe('');
        const checkbox: HTMLInputElement = field.querySelector('input[type="checkbox"]')!;
        expect(checkbox.checked).toBe(true);
        checkbox.click();
        fixture.detectChanges();
        const save: HTMLButtonElement = [...host.querySelectorAll<HTMLButtonElement>('button')]
            .find((button) => button.textContent?.trim() === 'Сохранить')!;
        save.click();
        await fixture.whenStable();
        expect(update).toHaveBeenCalledWith(8, expect.objectContaining({ with_auth: false, expired_at: null }));
    });
});
