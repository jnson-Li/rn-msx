import Constants from "expo-constants";



const ENV = {
  nodeEnv: (Constants.expoConfig?.extra?.nodeEnv || process.env.NODE_ENV || "development"),
  version: process.env.DCS_VERSION || "2.1.6",
  buildNumber: process.env.DCS_BUILD_NUMBER,
  platform: process.env.DCS_PLATFORM || "all",
  appMode: Constants.expoConfig?.extra?.appMode || (process.env.DCS_APP_MODE ),
  baseUrl: Constants.expoConfig?.extra?.baseUrl || process.env.DCS_BASE_URL || "https://sitcardsapp.dcscc.com",
  dcsccUrl: Constants.expoConfig?.extra?.dcsccUrl || process.env.DCSCC_URL || "https://stg.dcscc.com",
  staticUrl: process.env.DCS_STATIC_URL || "https://sitcardsminio.dcscc.com/dcs-public/app/rn",
  appScheme: Constants.expoConfig?.extra?.appScheme || (process.env.DCS_SCHEME ),
};
console.log("envenv", {
  extra: Constants.expoConfig?.extra,
  nodeEnv: process.env.NODE_ENV,
  version: process.env.DCS_VERSION,
  buildNumber: process.env.DCS_BUILD_NUMBER,
  platform: process.env.DCS_PLATFORM,
  appMode: process.env.DCS_APP_MODE,
  baseUrl: Constants.expoConfig?.extra?.dcsccUrl || process.env.DCSCC_URL || "https://stg.dcscc.com",
  staticUrl: process.env.DCS_STATIC_URL,
  appScheme: process.env.DCS_SCHEME,
});

export {ENV};
