import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { SettingsListingComponent } from './settings-listing';
import { SettingService } from '../../../../services/setting.service';
import { SettingGroupService } from '../../../../services/setting-group.service';
import { NotificationService } from '../../../../services/notification.service';
import { PopupService } from '../../../../services/popup.service';
import { SettingModel } from '../../../../models/setting.model';
import { TelegramInstructionsComponent } from '../telegram-instructions/telegram-instructions';

describe('Telegram settings', () => {
    const check = vi.fn();
    const update = vi.fn();
    const success = vi.fn();
    const error = vi.fn();
    const open = vi.fn();
    const resolve = vi.fn();
    const settings: SettingModel[] = [
        {
            id: 1,
            title: 'Токен бота',
            alias: 'telegram-bot-token',
            type: 'password',
            group_id: 7,
            options: null,
            value: null,
            created_at: '',
            updated_at: '',
        },
        {
            id: 2,
            title: 'ID чата (Chat ID)',
            alias: 'telegram-chat-id',
            type: 'text',
            group_id: 7,
            options: null,
            value: '-100123',
            created_at: '',
            updated_at: '',
        },
    ];

    beforeEach(() => {
        vi.clearAllMocks();
        check.mockResolvedValue({ message: 'Тестовое сообщение отправлено в Telegram.' });
        update.mockResolvedValue({});
        open.mockResolvedValue(undefined);
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                {
                    provide: SettingService,
                    useValue: {
                        index: async () => ({ data: settings }),
                        checkTelegram: check,
                        update,
                    },
                },
                {
                    provide: SettingGroupService,
                    useValue: {
                        index: async () => ({ data: [{ id: 7, title: 'Telegram', position: 7 }] }),
                    },
                },
                { provide: NotificationService, useValue: { success, error, info: vi.fn() } },
                { provide: PopupService, useValue: { open, resolve } },
            ],
        });
    });

    it('shows Telegram fields, blocks unsaved checks, then tests saved settings', async () => {
        const fixture = TestBed.createComponent(SettingsListingComponent);
        fixture.detectChanges();
        await fixture.componentInstance.loadSettings();
        fixture.detectChanges();
        const host: HTMLElement = fixture.nativeElement;
        expect(host.textContent).toContain('Telegram');
        expect(host.querySelector('input[type="password"]')).not.toBeNull();

        const testButton: HTMLButtonElement = [
            ...host.querySelectorAll<HTMLButtonElement>('button'),
        ].find((button) => button.textContent?.trim() === 'Проверка')!;
        fixture.componentInstance.onValueChange(settings[0], '123:test');
        fixture.detectChanges();
        expect(testButton.disabled).toBe(true);
        await fixture.componentInstance.checkTelegram();
        expect(check).not.toHaveBeenCalled();

        await fixture.componentInstance.onSave();
        fixture.detectChanges();
        expect(update).toHaveBeenCalledWith(
            1,
            expect.objectContaining({ value: '123:test', type: 'password' }),
        );
        expect(testButton.disabled).toBe(false);
        testButton.click();
        await fixture.whenStable();
        expect(check).toHaveBeenCalledTimes(1);
        expect(success).toHaveBeenLastCalledWith('Тестовое сообщение отправлено в Telegram.');
        const tokenField: HTMLInputElement = host.querySelector('input[type="password"]')!;
        expect(tokenField.value).toBe('');
    });

    it('opens the actual instructions popup and displays a safe error', async () => {
        const fixture = TestBed.createComponent(SettingsListingComponent);
        fixture.detectChanges();
        await fixture.componentInstance.loadSettings();
        fixture.detectChanges();
        const host: HTMLElement = fixture.nativeElement;
        const instructionButton: HTMLButtonElement = [
            ...host.querySelectorAll<HTMLButtonElement>('button'),
        ].find((button) => button.textContent?.trim() === 'Инструкция')!;
        instructionButton.click();
        expect(open).toHaveBeenCalledWith(
            'Подключение Telegram',
            TelegramInstructionsComponent,
            undefined,
            'telegram-instructions-dialog',
        );

        check.mockRejectedValueOnce(
            new HttpErrorResponse({ status: 422, error: { message: 'Укажите токен.' } }),
        );
        await fixture.componentInstance.checkTelegram();
        expect(error).toHaveBeenCalledWith('Укажите токен.');

        const instructions = TestBed.createComponent(TelegramInstructionsComponent);
        instructions.detectChanges();
        const popup: HTMLElement = instructions.nativeElement;
        expect(popup.textContent).toContain('BotFather');
        expect(popup.textContent).toContain('getUpdates');
        popup.querySelector<HTMLButtonElement>('button')!.click();
        expect(resolve).toHaveBeenCalledTimes(1);
    });
});
