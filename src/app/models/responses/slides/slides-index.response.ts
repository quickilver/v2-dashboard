import { MetaModel } from '../../meta.model';
import { Slide } from '../../slides/slide.model';

export interface SlidesIndexResponse {
    data: Slide[];
    meta: MetaModel;
}
