import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { LogService } from '../../../services/log.service';
import { NotificationService } from '../../../services/notification.service';
import { PopupService } from '../../../services/popup.service';
import { LogFiltersComponent } from './log-filters';

describe('Log API key filter', () => {
    it('selects a named key, preserves other filters and resets all of them', async () => {
        const resolve = vi.fn();
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                { provide: LogService, useValue: { apiKeys: async () => [
                    { id: 7, title: 'Postman' }, { id: 9, title: null },
                ] } },
                { provide: NotificationService, useValue: { error: vi.fn() } },
                { provide: PopupService, useValue: { resolve } },
            ],
        });
        const fixture = TestBed.createComponent(LogFiltersComponent);
        fixture.componentRef.setInput('filters', { event: 'created', user: null, apiKeyId: null });
        fixture.detectChanges();
        await fixture.componentInstance['loadKeys']();
        fixture.detectChanges();
        const host: HTMLElement = fixture.nativeElement;
        const select: HTMLSelectElement = [...host.querySelectorAll<HTMLSelectElement>('select')]
            .find((element) => element.options[0]?.textContent?.trim() === 'Все токены')!;
        expect(select.textContent).toContain('Postman (#7)');
        expect(select.textContent).toContain('API-ключ #9 (удалён)');
        select.value = '7';
        select.dispatchEvent(new Event('change'));
        fixture.detectChanges();
        const apply: HTMLButtonElement = [...host.querySelectorAll<HTMLButtonElement>('button')]
            .find((button) => button.textContent?.trim() === 'Применить')!;
        apply.click();
        expect(resolve).toHaveBeenLastCalledWith({ event: 'created', user: null, apiKeyId: 7 });
        const reset: HTMLButtonElement = host.querySelector('.filters-reset')!;
        reset.click();
        fixture.detectChanges();
        expect(fixture.componentInstance.filters()).toEqual({ event: null, user: null, apiKeyId: null });
    });
});
