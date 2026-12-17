import { TestBed } from '@angular/core/testing';
import { expect, it, vi } from 'vitest';
import { AuthService } from '../../../../services/auth.service';
import { ModuleService } from '../../../../services/module.service';
import { NotificationService } from '../../../../services/notification.service';
import { PopupService } from '../../../../services/popup.service';
import { UserService } from '../../../../services/user.service';
import { UsersEditorComponent } from './users-editor';

it.each([true, false])('allows setting full access only for administrators (%s)', async (fullAccess) => {
    const update = vi.fn().mockResolvedValue({});
    const show = vi.fn().mockResolvedValue({
        data: { name: 'Менеджер', email: 'manager@example.com', full_access: false },
    });

    TestBed.configureTestingModule({
        providers: [
            { provide: AuthService, useValue: { user: () => ({ full_access: fullAccess }) } },
            { provide: UserService, useValue: { show, update } },
            { provide: ModuleService, useValue: { index: async () => ({ data: [] }) } },
            { provide: PopupService, useValue: { resolve: vi.fn() } },
            { provide: NotificationService, useValue: { success: vi.fn() } },
        ],
    });

    const fixture = TestBed.createComponent(UsersEditorComponent);
    fixture.componentRef.setInput('id', 12);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const host: HTMLElement = fixture.nativeElement;
    const checkbox: HTMLInputElement | null = host.querySelector('app-checkbox-field input');
    expect(Boolean(checkbox)).toBe(fullAccess);
    checkbox?.click();
    host.querySelector<HTMLButtonElement>('.editor-actions .primary')!.click();
    await fixture.whenStable();

    const payload = update.mock.calls[0][1];
    if (fullAccess) {
        expect(payload.full_access).toBe(true);
    } else {
        expect(payload).not.toHaveProperty('full_access');
    }
});
