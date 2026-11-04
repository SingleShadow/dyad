// 手工构建主进程 bundle（Windows 上没有可用的 forge start）。
//
// 完全复刻 @electron-forge/plugin-vite 的 main 目标配置，再合并仓库里的
// vite.main.config.mts。关键点（缺一不可）：
//   * external 必须含 electron / electron/common / electron/main
//   * resolve.conditions = ["node"]（否则 electron-log 等包解析到浏览器版本）
//   * resolve.mainFields = ["module", "jsnext:main", "jsnext"]
//   * build.outDir = .vite/build，emptyOutDir = false，lib cjs 输出
//   * define 注入 MAIN_WINDOW_VITE_DEV_SERVER_URL，让主进程加载本地 vite
//
// 用法：
//   $env:TEMP="<repo>\.tmp-temp"; $env:TMP=$env:TEMP
//   npx vite build --config vite.main.build.mts
import path from "node:path";
import { builtinModules } from "node:module";
import { defineConfig, mergeConfig } from "vite";
import mainConfig from "./vite.main.config.mts";

// 端口必须与 start-dyad.ps1 起的 vite 端口一致：主进程 bundle 里烧死了这个 URL
// （forge getBuildDefine 的行为，编译期常量，运行时改不了）。5173 常被同工作区的
// 其它 vite 项目占用，若指向 5173 会把别的项目加载进 Dyad 窗口，故固定 5174。
const DEV_SERVER_URL = process.env.DYAD_VITE_URL || "http://localhost:5174";
const RENDERER_NAME = "main_window";

const forgeExternals = [
  "electron",
  "electron/common",
  "electron/main",
  ...builtinModules.flatMap((m) => [m, `node:${m}`]),
];

export default defineConfig(async () => {
  const forgeEnv = {
    command: "build" as const,
    mode: "development",
    root: __dirname,
    forgeConfig: { renderer: [{ name: RENDERER_NAME }] },
    forgeConfigSelf: { entry: "src/main_bootstrap.ts" },
  };

  const userConfig =
    typeof mainConfig === "function"
      ? await (mainConfig as (e: unknown) => unknown)(forgeEnv)
      : mainConfig;

  const forgeBase = {
    root: __dirname,
    mode: "development",
    clearScreen: false,
    define: {
      [`${RENDERER_NAME.toUpperCase()}_VITE_DEV_SERVER_URL`]:
        JSON.stringify(DEV_SERVER_URL),
      [`${RENDERER_NAME.toUpperCase()}_VITE_NAME`]: JSON.stringify(RENDERER_NAME),
    },
    resolve: {
      conditions: ["node"],
      mainFields: ["module", "jsnext:main", "jsnext"],
    },
    build: {
      copyPublicDir: false,
      emptyOutDir: false,
      outDir: path.resolve(__dirname, ".vite/build"),
      minify: false,
      sourcemap: true,
      lib: {
        entry: "src/main_bootstrap.ts",
        fileName: () => "[name].js",
        formats: ["cjs" as const],
      },
      rollupOptions: {
        external: forgeExternals,
        output: { inlineDynamicImports: false },
      },
    },
  };

  return mergeConfig(forgeBase, userConfig as Record<string, unknown>);
});
