import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
    const apiUrl: string = environment.apiUrl.replace(/\/+$/, '');
    if (
        req.url !== apiUrl &&
        !req.url.startsWith(apiUrl + '/') &&
        !req.url.startsWith(apiUrl + '?')
    ) {
        return next(req);
    }

    const authService = inject(AuthService);
    const token: string | null = authService.getToken();
    const headers: Record<string, string> = {};

    if (environment.apiKey) headers['Authorization'] = `Bearer ${environment.apiKey}`;
    if (token) headers['User-Auth'] = token.replace(/^Bearer\s+/i, '');

    const request = req.clone({ setHeaders: headers });

    return next(request).pipe(
        catchError((error: HttpErrorResponse) => {
            if (error.status === 401 && !req.url.includes('/login')) {
                authService.logout();
            }

            return throwError(() => error);
        }),
    );
};
