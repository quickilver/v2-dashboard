import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { LogDetailsComponent } from './log-details';
import { LogService } from '../../../services/log.service';
import { NotificationService } from '../../../services/notification.service';
import { PopupService } from '../../../services/popup.service';

describe('Log details tabs', () => {
    it('uses shared editor tab buttons, retains count and switches content', () => {
        TestBed.configureTestingModule({
            providers: [
                { provide: LogService, useValue: {} },
                { provide: NotificationService, useValue: { error: vi.fn() } },
                { provide: PopupService, useValue: { resolve: vi.fn() } },
            ],
        });
        const fixture = TestBed.createComponent(LogDetailsComponent);
        fixture.componentInstance.log.set({
            id: 1, event: 'updated', model_type: 'Product', model_id: 1,
            user_id: null, api_key_id: null, api_key: null, user: null,
            old_values: { title: 'Old' }, new_values: { title: 'New' },
            created_at: '2026-12-31T10:00:00Z',
        });
        fixture.detectChanges();
        const host: HTMLElement = fixture.nativeElement;
        const buttons = host.querySelectorAll<HTMLButtonElement>('nav.tabs > button');
        expect(buttons.length).toBe(2);
        expect(buttons[0].classList.contains('is-active')).toBe(true);
        expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
        expect(buttons[1].querySelector('.tag')?.textContent?.trim()).toBe('1');
        buttons[1].click();
        fixture.detectChanges();
        expect(buttons[1].classList.contains('is-active')).toBe(true);
        expect(buttons[1].getAttribute('aria-pressed')).toBe('true');
        expect(host.querySelector('.log-changes')).not.toBeNull();
    });
});
