const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

if (!configuredApiUrl && __DEV__) {
  throw new Error('Defina EXPO_PUBLIC_API_URL no .env');
}

export const API_URL = configuredApiUrl ?? '';
