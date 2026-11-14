import path from "path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { posthogHiddenSourcemapsPlugin } from "./src/lib/posthog_sourcemaps";

const ReactCompilerConfig = {};

// https://vite.dev/config/
export default defineConfig({
  // 仓库内的临时/缓存目录必须排除在文件监视之外。
  //
  // 实测问题：主进程用 mkdtemp(os.tmpdir(), "dyad-template-") 建模板 staging 目录，
  // 而 start-dyad.ps1 为绕开 esbuild 的临时目录权限问题把 TEMP 指进了仓库的
  // .tmp-temp。于是点 Approve Plan 应用模板时，vite 监视到
  // .tmp-temp/dyad-template-*/app/index.html 与 tsconfig.json 变化，打印
  // "page reload" / "forcing full-reload"，把 Dyad 自己的界面刷成白屏。
  server: {
    watch: {
      ignored: [
        "**/.tmp-temp/**",
        "**/.tmp-logs/**",
        "**/.tmp-dl/**",
        "**/.tmp-bootstrap/**",
        "**/.npm-cache/**",
        "**/.electron-cache/**",
        "**/.vite/**",
        "**/userData/**",
      ],
    },
  },
  plugins: [
    react({
      babel: {
        plugins: [["babel-plugin-react-compiler", ReactCompilerConfig]],
      },
    }),
    tailwindcss(),
    ...posthogHiddenSourcemapsPlugin(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
