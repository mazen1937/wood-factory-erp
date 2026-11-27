/** Keep development defaults local; production must explicitly configure secrets. */
export function authTokenSecret(env: NodeJS.ProcessEnv = process.env): string {
  const secret = env.AUTH_TOKEN_SECRET ?? 'development-only-change-me';
  if (env.NODE_ENV === 'production' &&
      (secret.trim().length < 32 || /development-only|replace-with|change-me/i.test(secret))) {
    throw new Error('Production requires a unique AUTH_TOKEN_SECRET of at least 32 characters.');
  }
  return secret;
}

export function validateRuntimeSecurity(env: NodeJS.ProcessEnv = process.env): void {
  authTokenSecret(env);
  if (env.NODE_ENV !== 'production') return;
  if (!env.DATABASE_URL) throw new Error('Production requires an explicit DATABASE_URL.');
  if (env.BOOTSTRAP_ADMIN_PASSWORD &&
      (env.BOOTSTRAP_ADMIN_PASSWORD.length < 12 || /change-this|change-me|replace-with/i.test(env.BOOTSTRAP_ADMIN_PASSWORD))) {
    throw new Error('Remove bootstrap credentials after setup or configure a unique password of at least 12 characters.');
  }
}
