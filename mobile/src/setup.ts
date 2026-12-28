// Runs before anything else: the web app's texts count with Intl.PluralRules as they load.
import { installPluralRules } from '@/domain/plural';

installPluralRules();
