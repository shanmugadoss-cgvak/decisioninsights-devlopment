import { parseEnv } from './env';

/** The validated build-time configuration. `config/` is the only code that reads import.meta.env. */
export const config = parseEnv(import.meta.env);
