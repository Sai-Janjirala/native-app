export const API_BASE_URL = (process?.env?.EXPO_PUBLIC_API_URL || 'https://native-app-x5bs.onrender.com/api').replace(/\s+/g, '');

if (__DEV__) {
  console.log(`[api] Using API base URL: ${API_BASE_URL}`);
}
