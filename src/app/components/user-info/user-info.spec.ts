import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { expect, it, vi } from 'vitest';
import { AuthService } from '../../services/auth.service';
import { UserInfoComponent } from './user-info';

it('opens the dashboard homepage from the user icon without logging out', async () => {
    const logout = vi.fn();
    TestBed.configureTestingModule({
        providers: [
            provideRouter([
                { path: '', component: UserInfoComponent },
                { path: 'settings', component: UserInfoComponent },
            ]),
            { provide: AuthService, useValue: { user: signal({ name: 'Пользователь' }), logout } },
        ],
    });
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/settings');
    const fixture = TestBed.createComponent(UserInfoComponent);
    fixture.detectChanges();

    const link = (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>(
        'a[aria-label="На главную"]',
    )!;
    expect(link.getAttribute('href')).toBe('/');
    link.click();
    await fixture.whenStable();
    expect(router.url).toBe('/');
    expect(logout).not.toHaveBeenCalled();
});
