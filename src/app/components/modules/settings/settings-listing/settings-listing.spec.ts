import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SettingModel } from '../../../../models/setting.model';
import { NotificationService } from '../../../../services/notification.service';
import { SettingGroupService } from '../../../../services/setting-group.service';
import { SettingService } from '../../../../services/setting.service';
import { SettingsListingComponent } from './settings-listing';

describe('SMTP notification recipients', () => {
    const recipientSetting: SettingModel = {
        id: 8,
        title: 'Email администратора для уведомлений',
        alias: 'smtp-admin-address',
        type: 'text',
        group_id: 1,
        options: null,
        value: 'admin@example.com',
        created_at: '',
        updated_at: '',
    };
    const update = vi.fn<(id: number, patch: Partial<SettingModel>) => Promise<void>>();
    const showError = vi.fn();
    let savedValue: string | null;

    beforeEach(() => {
        savedValue = recipientSetting.value;
        update.mockClear().mockImplementation(async () => {
            savedValue = 'admin@example.com, sales@example.com';
        });
        showError.mockClear();
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                {
                    provide: SettingService,
                    useValue: {
                        update,
                        index: async () => ({ data: [{ ...recipientSetting, value: savedValue }] }),
                    },
                },
                {
                    provide: SettingGroupService,
                    useValue: {
                        index: async () => ({ data: [{ id: 1, title: 'SMTP и уведомления', position: 0 }] }),
                    },
                },
                {
                    provide: NotificationService,
                    useValue: { error: showError, info: vi.fn(), success: vi.fn() },
                },
            ],
        });
    });

    async function enterAndSave(value: string): Promise<HTMLInputElement> {
        const fixture = TestBed.createComponent(SettingsListingComponent);
        fixture.detectChanges();
        await fixture.componentInstance.loadSettings();
        fixture.changeDetectorRef.markForCheck();
        fixture.detectChanges();

        const element: HTMLElement = fixture.nativeElement;
        const field: HTMLInputElement = element.querySelector('input')!;
        field.value = value;
        field.dispatchEvent(new Event('input'));
        element.querySelector<HTMLButtonElement>('.save-settings')!.click();
        await fixture.whenStable();
        fixture.detectChanges();

        return field;
    }

    it('saves several recipients and displays the canonical server value', async () => {
        const draft: string = 'admin@example.com, sales@example.com, ADMIN@example.com';
        const field = await enterAndSave(draft);

        expect(update).toHaveBeenCalledOnce();
        expect(update).toHaveBeenCalledWith(recipientSetting.id, expect.objectContaining({ value: draft }));
        expect(field.value).toBe('admin@example.com, sales@example.com');
        expect(showError).not.toHaveBeenCalled();
    });

    it('does not save a list containing a malformed address', async () => {
        await enterAndSave('admin@example.com, invalid');

        expect(update).not.toHaveBeenCalled();
        expect(showError).toHaveBeenCalledWith('Укажите корректные email получателей через запятую.');
    });
});
