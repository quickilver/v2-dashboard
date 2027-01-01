import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { ModuleService } from '../../services/module.service';
import { NavigationComponent } from './navigation';

describe('System navigation', () => {
    it('places API keys next to the journal only when available to the user', async () => {
        const available = vi.fn().mockResolvedValue({ data: [
            { path: '/catalog/', title: 'Каталог' },
            { path: '/logs/', title: 'Журнал' },
            { path: '/settings/', title: 'Настройки' },
            { path: '/api-keys/', title: 'API-ключи' },
        ] });
        TestBed.configureTestingModule({
            providers: [provideRouter([]), { provide: ModuleService, useValue: { available } }],
        });
        const fixture = TestBed.createComponent(NavigationComponent);
        const component = fixture.componentInstance;
        await component['loadNavigation']();
        expect(component['primaryItems']().map((item) => item.route)).toEqual(['/catalog']);
        expect(component['systemItems']().map((item) => item.route)).toEqual(['/logs', '/api-keys', '/settings']);
        expect(component['systemItems']()[1].icon).toBe('material/key');
        available.mockResolvedValue({ data: [{ path: '/logs/', title: 'Журнал' }] });
        await component['loadNavigation']();
        expect(component['systemItems']().map((item) => item.route)).toEqual(['/logs']);
    });
});
