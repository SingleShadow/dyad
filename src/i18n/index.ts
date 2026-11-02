import i18n from "i18next";
import { initReactI18next } from "react-i18next";

// Import all English locale bundles (bundled with the app)
import enCommon from "./locales/en/common.json";
import enSettings from "./locales/en/settings.json";
import enChat from "./locales/en/chat.json";
import enHome from "./locales/en/home.json";
import enErrors from "./locales/en/errors.json";
import enPreview from "./locales/en/preview.json";

// Chinese Simplified
import zhCNCommon from "./locales/zh-CN/common.json";
import zhCNSettings from "./locales/zh-CN/settings.json";
import zhCNChat from "./locales/zh-CN/chat.json";
import zhCNHome from "./locales/zh-CN/home.json";
import zhCNErrors from "./locales/zh-CN/errors.json";
import zhCNPreview from "./locales/zh-CN/preview.json";

// Brazilian Portuguese
import ptBRCommon from "./locales/pt-BR/common.json";
import ptBRSettings from "./locales/pt-BR/settings.json";
import ptBRChat from "./locales/pt-BR/chat.json";
import ptBRHome from "./locales/pt-BR/home.json";
import ptBRErrors from "./locales/pt-BR/errors.json";
import ptBRPreview from "./locales/pt-BR/preview.json";

// Spanish
import esCommon from "./locales/es/common.json";
import esSettings from "./locales/es/settings.json";
import esChat from "./locales/es/chat.json";
import esHome from "./locales/es/home.json";
import esErrors from "./locales/es/errors.json";
import esPreview from "./locales/es/preview.json";

// Korean
import koCommon from "./locales/ko/common.json";
import koSettings from "./locales/ko/settings.json";
import koChat from "./locales/ko/chat.json";
import koHome from "./locales/ko/home.json";
import koErrors from "./locales/ko/errors.json";
import koPreview from "./locales/ko/preview.json";

// Turkish
import trCommon from "./locales/tr/common.json";
import trSettings from "./locales/tr/settings.json";
import trChat from "./locales/tr/chat.json";
import trHome from "./locales/tr/home.json";
import trErrors from "./locales/tr/errors.json";
import trPreview from "./locales/tr/preview.json";

// French
import frCommon from "./locales/fr/common.json";
import frSettings from "./locales/fr/settings.json";
import frChat from "./locales/fr/chat.json";
import frHome from "./locales/fr/home.json";
import frErrors from "./locales/fr/errors.json";

const resources = {
  en: {
    common: enCommon,
    settings: enSettings,
    chat: enChat,
    home: enHome,
    errors: enErrors,
    preview: enPreview,
  },
  "zh-CN": {
    common: zhCNCommon,
    settings: zhCNSettings,
    chat: zhCNChat,
    home: zhCNHome,
    errors: zhCNErrors,
    preview: zhCNPreview,
  },
  "pt-BR": {
    common: ptBRCommon,
    settings: ptBRSettings,
    chat: ptBRChat,
    home: ptBRHome,
    errors: ptBRErrors,
    preview: ptBRPreview,
  },
  es: {
    common: esCommon,
    settings: esSettings,
    chat: esChat,
    home: esHome,
    errors: esErrors,
    preview: esPreview,
  },
  ko: {
    common: koCommon,
    settings: koSettings,
    chat: koChat,
    home: koHome,
    errors: koErrors,
    preview: koPreview,
  },
  tr: {
    common: trCommon,
    settings: trSettings,
    chat: trChat,
    home: trHome,
    errors: trErrors,
    preview: trPreview,
  },
  fr: {
    common: frCommon,
    settings: frSettings,
    chat: frChat,
    home: frHome,
    errors: frErrors,
  },
};

i18n.use(initReactI18next).init({
  resources,
  lng: "en", // Default; overridden by user setting on startup
  fallbackLng: "en",
  defaultNS: "common",
  ns: ["common", "settings", "chat", "home", "errors", "preview"],
  interpolation: {
    escapeValue: false, // React already escapes rendered output
  },
});

export default i18n;
