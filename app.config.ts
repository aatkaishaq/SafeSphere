import type { ExpoConfig } from 'expo/config';
import appJson from './app.json';

const config: ExpoConfig = {
  ...(appJson.expo as ExpoConfig),
  android: {
    ...appJson.expo.android,
  },
};

export default config;
