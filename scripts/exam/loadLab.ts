import { registerHooks } from 'node:module';

// The app's own files import each other without «.ts», which Vite resolves and Node does not.
registerHooks({
  resolve(specifier, context, next) {
    try { return next(specifier, context); } catch (e) {
      if (specifier.startsWith('.') && !/\.\w+$/.test(specifier)) return next(`${specifier}.ts`, context);
      throw e;
    }
  },
});
export const lab = (path: string) => import(new URL(`../../src/features/btec-lab/${path}.ts`, import.meta.url).href);
