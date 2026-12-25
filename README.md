# 墨靈小築・水墨養寵

在文人書房的宣紙上，照料由硯台滴墨化生的小墨靈：餵食、撫摸、修習琴棋書畫，墨靈會由墨點長成幼靈、少靈，最後依修習方向化為雲狐、青鸞、玄龜或墨麒麟。

- React + TypeScript + Vite + Tailwind CSS
- 墨靈與場景為水墨風插畫，動畫以逐格拆件與 CSS 製作
- 資料只存在瀏覽器（localStorage / IndexedDB），沒有自己的後端或 AI 服務
- 音樂：YouTube 官方嵌入播放器，貼連結即播、收藏存在本機；也可匯入本機音檔
- 可選用 Google 帳號登入（Google Identity Services，純前端短期權杖），讀取自己的 YouTube 播放清單、喜歡的影片，並同步收藏到私人清單。程式只含公開的 OAuth 用戶端 ID，沒有任何金鑰或用戶端密鑰。隱私權說明見 `public/privacy.html`

## 本機執行

```bash
npm install
npm run dev
```

## 建置

```bash
npm run build
```
