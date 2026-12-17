import type { MetaModel } from '../../meta.model';
import type { OurWork } from '../../our-works/our-work.model';

export interface OurWorksIndexResponse {
    data: OurWork[];
    meta: MetaModel;
}
