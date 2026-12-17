import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { expect, it } from 'vitest';
import { environment } from '../../environments/environment';
import { OurWorkService } from './our-work.service';

it('posts files under the repeated photos[] form key', async () => {
    TestBed.configureTestingModule({
        providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http: HttpTestingController = TestBed.inject(HttpTestingController);
    const service: OurWorkService = TestBed.inject(OurWorkService);
    const files: File[] = [new File(['a'], 'first.jpg'), new File(['b'], 'second.jpg')];

    const response = service.addPhotos(8, files);
    const request = http.expectOne(`${environment.apiUrl}/our_works/8/photos`);
    expect(request.request.method).toBe('POST');
    const data: FormData = request.request.body;
    expect(
        data.getAll('photos[]').map((file) => (file instanceof File ? file.name : file)),
    ).toEqual(['first.jpg', 'second.jpg']);
    request.flush({ data: { id: 8 } });
    await response;
    http.verify();
});
