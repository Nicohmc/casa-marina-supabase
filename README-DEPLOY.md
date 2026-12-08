# Casa Marina v14.1 - GitHub Pages 部署準備包

這是網站**公開前端程式**，不是資料庫備份。原始 Google Sheets 與 Supabase 資料沒有放在這個 ZIP。
本版和已驗證可同步的 v14.1 相同；新增部署用範例設定檔及說明。

## 1. 先在本機確認

打開 `supabase/client-config.js`，將 `sb_publishable_REPLACE_ME` 換成你自己的 **Supabase Publishable key**。
注意：此檔案會公開，僅能使用 Publishable key，不能使用 Secret、service_role、Database Password。
Project URL 已指定為目前的 Casa Marina Supabase 專案。

## 2. 建立新的 GitHub Repository

建議另建立 `casa-marina-supabase-test`，不要覆蓋現有正式網站。將本資料夾內的
`index.html`、`js/`、`assets/`、`tools/`、`supabase/`、`.nojekyll` 上傳到 Repository 根目錄。
上傳前檢查沒有包含原始 .xlsx、任何私人匯入資料、密碼、secret/service_role key。

## 3. 啟用 GitHub Pages

GitHub repository > Settings > Pages > Build and deployment > Source: Deploy from a branch
選 `main` / `(root)` > Save。網站網址通常是：
`https://你的GitHub帳號.github.io/casa-marina-supabase-test/`

## 4. 設定密碼重設回呼

Supabase dashboard > Authentication > URL Configuration > Redirect URLs
新增：`https://你的GitHub帳號.github.io/casa-marina-supabase-test/tools/reset-password.html`
保留原本的 localhost Redirect URL 供本機測試。
若使用 GitHub Pages 自訂網域，請改填實際正式網域的完整網址。

## 5. 驗證

1. 用無痕視窗打開 Pages 網址，看是否要求 Supabase 登入。
2. 用原本帳號登入，確認 23 本書、每日單字、倒數日、待辦、收款。
3. 從 GitHub Pages 新增測試待辦，回到本機 Live Server 重新整理，確認同步。
4. 刪除測試待辦，確認兩端一致。
5. 如使用 Email 密碼重設，檢查正式網址是否允許 redirect。

## 注意

- GitHub Pages 站點前端內容公開，**登入畫面不是程式碼保密機制**；資料隱私依賴 Supabase RLS 與帳號權限。
- 本機同步測試成功不代表已正式檢驗所有權限邊界；正式上線前建議用另一個測試帳號驗證無法讀取你的資料。
- 舊 Google Sheets 在 2026-12-08 比 12/5 快照多 3 筆，尚未補入。
- 不要同時在 GAS 舊站和 Supabase 新站修改同一筆資料。
- 此部署包已移除 HTML 中三個未使用的舊 GAS 網址常數（仍保留一個原站預設工具捷徑），但正式切換前仍請用瀏覽器 Network 面板確認沒有資料請求發到 script.google.com。
- 此測試包不會自動更動你 GitHub 上的任何儲存庫。
