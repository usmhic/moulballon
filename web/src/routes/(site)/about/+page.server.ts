import type { PageServerLoad } from './$types';
import { SOURCE_URL } from '#lib/server/config.js';

export const load: PageServerLoad = () => ({ sourceUrl: SOURCE_URL });
