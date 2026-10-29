// 手工构建 preload bundle（与 forge 的 preload 目标等价）。
//
// 关键点：
//   * rollupOptions.input = src/preload.ts（preload 用 input 而不是 lib）
//   * output 单文件 cjs：inlineDynamicImports、entryFileNames "[name].js"
//   * external 含 electron / electron/common / electron/renderer 与 node 内建
//
// preload 里 import 了 src/ipc/preload/channels.ts，而该文件从 contracts
// 推导出合法 IPC 通道白名单 —— 所以主进程新增通道后必须同时重建 preload，
// 否则渲染进程调用会得到 "Invalid channel: xxx"。
//
// 用法：
//   $env:TEMP="<repo>\.tmp-temp"; $env:TMP=$env:TEMP
//   npx vite build --config vite.preload.build.mts
import path from "node:path";
import { builtinModules } from "node:module";
import { defineConfig } from "vite";

const forgeExternals = [
  "electron",
  "electron/common",
  "electron/main",
  "electron/renderer",
  ...builtinModules.flatMap((m) => [m, `node:${m}`]),
];

export default defineConfig({
  root: __dirname,
  mode: "development",
  clearScreen: false,
  build: {
    copyPublicDir: false,
    emptyOutDir: false,
    outDir: path.resolve(__dirname, ".vite/build"),
    minify: false,
    sourcemap: true,
    rollupOptions: {
      external: forgeExternals,
      input: "src/preload.ts",
      output: {
        format: "cjs",
        inlineDynamicImports: true,
        entryFileNames: "[name].js",
        chunkFileNames: "[name].js",
        assetFileNames: "[name].[ext]",
      },
    },
  },
});
