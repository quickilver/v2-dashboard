import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import type { SettingGroupModel } from '../../../../models/setting-group.model';
import type { SettingModel } from '../../../../models/setting.model';
import { NotificationService } from '../../../../services/notification.service';
import { SettingGroupService } from '../../../../services/setting-group.service';
import { SettingService } from '../../../../services/setting.service';
import { SettingsListingComponent } from './settings-listing';

describe('SettingsListingComponent', () => {
    it('renders the group card and saves the selected price type from its sidebar', async () => {
        const setting: SettingModel = {
            id: 1,
            title: 'Тип цены по умолчанию',
            alias: 'order-default-price-id',
            type: 'select',
            group_id: 1,
            options: { items: [{ label: 'Розничная', value: 1 }, { label: 'Оптовая', value: 2 }] },
            value: '1',
            created_at: '',
            updated_at: '',
        };
        const group: SettingGroupModel = {
            id: 1,
            title: 'Сайт',
            position: 1,
            created_at: '',
            updated_at: '',
        };
        const update = vi.fn().mockResolvedValue(setting);
        const success = vi.fn();
        const error = vi.fn();

        await TestBed.configureTestingModule({
            imports: [SettingsListingComponent],
            providers: [
                provideHttpClient(),
                provideRouter([]),
                { provide: SettingService, useValue: { index: async () => ({ data: [setting] }), update } },
                { provide: SettingGroupService, useValue: { index: async () => ({ data: [group] }) } },
                { provide: NotificationService, useValue: { success, error } },
            ],
        }).compileComponents();

        const fixture = TestBed.createComponent(SettingsListingComponent);
        fixture.detectChanges();
        await vi.waitFor(() => expect(fixture.componentInstance.groups()).toHaveLength(1));
        fixture.detectChanges();
        expect(error).not.toHaveBeenCalled();

        const page: HTMLElement = fixture.nativeElement;
        expect(page.querySelector('h1')?.textContent?.trim()).toBe('Настройки');
        expect(page.querySelector('.settings-groups button')?.getAttribute('aria-controls')).toBe('settings-group-1');
        expect(page.querySelector('#settings-group-1 h2')?.textContent).toBe('Сайт');
        expect(page.querySelector('#settings-group-1 header')?.textContent).toContain('1 параметр');

        const select: HTMLSelectElement = page.querySelector('select')!;
        expect(select.value).toBe('1');
        select.value = '2';
        select.dispatchEvent(new Event('change'));
        fixture.detectChanges();
        page.querySelector<HTMLButtonElement>('.settings-sidebar .save-settings')!.click();
        await fixture.whenStable();

        expect(update).toHaveBeenCalledOnce();
        expect(update).toHaveBeenCalledWith(1, expect.objectContaining({ alias: setting.alias, value: '2' }));
        expect(success).toHaveBeenCalledWith('Настройки сохранены');
    });
});
