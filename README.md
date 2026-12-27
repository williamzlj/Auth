做成# 身份验证器 · 本地 TOTP

**一个 HTML 文件的两步验证（TOTP）验证器：离线可用、零后端、零第三方请求，附带独立二次加密的密码本。**

[简体中文](#中文) · [English](#english)

---

## 中文

### 它是什么

把两步验证（Google Authenticator 那类 6 位动态验证码）做成一个**单文件网页**：
下载 `index.html`，用浏览器打开即可。所有验证密钥先用主密码派生密钥、再用 AES-256-GCM 加密后只存在你自己浏览器的
`localStorage` 里。服务器（如果有）只负责把页面发给你，拿不到任何明文密钥。

- 线上演示：<https://williamzlj.github.io/Auth/>
- 使用说明页：<https://williamzlj.github.io/Auth/guide.html>
- 本地使用：双击 `index.html`（`file://` 也能跑；摄像头扫码需要 HTTPS）

### 为什么值得用

| 常见做法 | 本工具 |
| --- | --- |
| 手机 App，换机要重新扫码录入 | 单文件，拷走 HTML + 记得主密码就能在新设备继续用 |
| 云同步账号，密钥要交给第三方 | 没有账号也没有云：数据只在本机密文里 |
| 依赖 CDN 的在线工具，断网即废 | 全部逻辑与二维码库内嵌，断网可用、无任何外部请求 |
| 桌面录入体验差（手机键盘打 Base32） | 桌面端为主：键盘录入、扫码截图、TXT 批量导入、拖拽排序 |
| 只存验证码 | 额外内置**密码本**（站点/账号/密码或提示词），用独立专用密码再加密一层 |

一句话定位：**电脑上负责录入和整理，手机上扫码带走一份副本**，搬运过程全程密文、不过服务器。

### 功能

- **TOTP**：RFC 6238 / 4226，SHA1/SHA256/SHA512，6 或 8 位，周期可调
- **主密码解锁**：PBKDF2-SHA256（21 万次 + 16 字节随机盐）派生 AES-256-GCM 密钥；密码错误即解密失败
- **卡片式管理**：折叠/展开、逐个遮挡验证码、置顶、拖动排序、图标、搜索，状态全部记忆
- **导入**：手动密钥、`otpauth://` 链接、二维码图片上传、拖拽、剪贴板、摄像头扫码、TXT 批量
- **设备同步**（扫码备份）：把选中的条目打包成 `TOTP1.…` 密文，用**每次现生成的 8 位同步密码**加密，
  另一台设备扫码或粘贴导入；同步密码与主密码无关，主密码永不离开本机
- **文本传递**：任意文本 → 可选 gzip → `TXT1.…` 密文，两台设备之间安全搬运一段文字
- **密码本**：独立专用密码二次加密（`loginVault`），卡片遮挡、备注、一键生成强密码、重复密码提醒
- **备份**：加密备份导出/导入（合并去重）、明文 JSON 导出（危险操作，二次确认）
- **多语言**：简体中文 / 繁體中文 / English / 日本語 / 한국어，自动跟随浏览器语言并可随时切换
- **自动锁定**：关闭 / 1 / 5 / 15 分钟无操作回到锁屏
- **添加到主屏幕（PWA）**：在线版在手机浏览器里「添加到主屏幕」后带图标、无地址栏，断网也能打开（Service Worker 离线缓存页面外壳）

### 安全模型（请先读完再用）

- 密钥只以 AES-256-GCM 密文形式躺在 `localStorage`；解锁后密钥只在内存中。
- 为了"刷新不用重新输密码"，解锁后会把**主存档的加密密钥**（不是密码）以 base64 存在
  `localStorage["totp.session.v1"]`，锁定/清空即删除。这等价于本机持有主密钥，安全边界是本机与浏览器。
- 密码本的专用密码、密钥**绝不**写入任何持久化存储，离开密码本立即重新锁定。
- **没有找回**：忘记主密码 = 数据无法解密。唯一留底办法是先在"忘记密码 / 清空数据"流程里下载加密备份。
- 明文导出会得到全部密钥，请勿放到网盘或聊天记录里。
- `file://` 下所有本地网页共享同一个存储域，这是浏览器的既有边界，公用的电脑请用完锁定并清缓存。

### 快速开始

1. 下载本仓库的 `index.html`，双击打开（或访问演示地址）。
2. 设置主密码（至少 8 位；密码提示可选，会明文显示在锁屏）。
3. 点「＋ 添加账户」，粘贴站点给的 `otpauth://` 链接或 Base32 密钥，或上传二维码截图。
4. 想把数据带到手机上：点「同步」→ 勾选条目 → 记下 8 位同步密码 → 手机打开同一页面 →
   「导入账户」扫码 → 输入密码 → 合并导入。
   同步密码请另走渠道告知，不要和加密串发在同一个聊天里。
5. 手机上用在线版时，可在浏览器菜单里选「添加到主屏幕」，像 App 一样全屏打开，断网也能用。

### 已知限制

- 数据只存在**当前浏览器**：清缓存、换浏览器、换设备都不会自动带走，请保持两台设备各有一份。
- 同步密码是 8 位数字，密文若被长期留存存在离线爆破风险，这是用输入便利换来的取舍。
- 单个二维码容量有限，条目过多时请改用"复制加密串"。
- `file://` 下摄像头不可用，剪贴板读取可能被拒绝（都有手动粘贴兜底）。
- 本工具不提供任何账号找回、云备份或客服支持。

### 多语言

界面支持简体中文、繁體中文、English、日本語、한국어。首次打开跟随浏览器语言（非上述语言回落到英文），
在锁屏右上角或「设置」里可随时切换，选择会记住。

### 许可

[MIT](LICENSE)。自用、改造、二次分发都可以，风险自负。

---

## English

**A single-file, offline, zero-backend TOTP authenticator — with a separately encrypted password book.**

### What it is

Two-factor codes (the 6-digit kind Google Authenticator shows), packaged as **one HTML file**.
Open `index.html` in a browser and you are done. Every secret is encrypted with a key derived from your
master password (AES-256-GCM) and stored only in your own browser's `localStorage`. A web server — if any —
merely hands you the page and never sees your secrets.

- Live demo: <https://williamzlj.github.io/Auth/>
- User guide: <https://williamzlj.github.io/Auth/guide.html>
- Local use: double-click `index.html` (`file://` works; camera scanning needs HTTPS)

### Why this one

| Common setup | This tool |
| --- | --- |
| Phone app; new phone means re-enrolling everything | One HTML file: copy it, remember the master password, keep going |
| Cloud account, secrets held by a third party | No account, no cloud: ciphertext stays on your device |
| CDN-dependent web tools that die offline | Every library is inlined; works offline, makes zero external requests |
| Painful desktop entry (typing Base32 on a phone) | Desktop-first: keyboard entry, QR screenshots, TXT batch import, drag to reorder |
| Codes only | Also a **password book**, encrypted a second time with its own password |

In one line: **enter and organise on the desktop, scan a copy onto your phone** — the transfer is ciphertext
all the way and never touches a server.

### Features

- **TOTP**: RFC 6238 / 4226, SHA1/SHA256/SHA512, 6 or 8 digits, configurable period
- **Master password**: PBKDF2-SHA256 (210 000 iterations, 16-byte salt) → AES-256-GCM; a wrong password simply fails to decrypt
- **Card UI**: collapse/expand, per-card masking, pinning, drag-to-sort, icons, search — all state remembered
- **Import**: manual secret, `otpauth://` link, QR image upload, drag & drop, clipboard, camera scan, TXT batch
- **Device sync** (scan-to-backup): selected entries are packed into a `TOTP1.…` ciphertext encrypted with a
  **freshly generated 8-digit sync password**; the other device scans or pastes it. The sync password is unrelated
  to the master password, which never leaves the device
- **Text transfer**: any text → optional gzip → `TXT1.…` ciphertext, for moving a blob between devices
- **Password book**: second encryption layer with its own password (`loginVault`), masking, notes, strong-password
  generator, duplicate-password warnings
- **Backup**: encrypted export/import (merge + de-duplicate), plaintext JSON export (gated behind a warning)
- **Five languages**: 简体中文 / 繁體中文 / English / 日本語 / 한국어, auto-detected and switchable
- **Auto-lock**: off / 1 / 5 / 15 minutes of inactivity
- **Add to home screen (PWA)**: on the hosted site, add it to your phone's home screen for an icon and a standalone window; a service worker keeps the page shell available offline

### Security model (read this first)

- Secrets exist at rest only as AES-256-GCM ciphertext in `localStorage`; the key lives in memory while unlocked.
- To avoid retyping the password on every refresh, the **vault encryption key** (not the password) is kept as
  base64 in `localStorage["totp.session.v1"]` and deleted on lock/erase. Treat the device and the browser as the
  trust boundary.
- The password book's password and key are **never** persisted; leaving the view re-locks it.
- **No recovery**: forget the master password and the data is gone. Your only safety net is downloading the
  encrypted backup from the "forgot password / erase" flow before wiping.
- A plaintext export contains every secret — never keep it in cloud drives or chats.
- Under `file://`, all local pages share one storage origin. That is a browser boundary, not a bug; on shared
  machines lock the app and clear storage when done.

### Quick start

1. Grab `index.html` and open it (or use the demo link).
2. Set a master password (8+ characters; the hint is optional and shown in plaintext on the lock screen).
3. Click “＋ Add account”, paste the `otpauth://` link or Base32 secret, or upload a QR screenshot.
4. To carry data to your phone: “Sync” → pick entries → note the 8-digit sync password → open the same page on
   the phone → “Import” → scan → enter the password → merge. Send the password over a different channel than
   the code, and delete the messages afterwards.
5. On a phone, use the browser menu's “Add to Home Screen” with the hosted page to open it full-screen like an app — it also works offline once loaded.

### Known limitations

- Data lives in **the current browser only**; clearing site data, switching browsers or devices takes nothing with it.
  Keep a copy on two devices.
- The sync password is 8 digits; ciphertext kept around long-term is open to offline brute force. That is a
  deliberate trade for typed-in convenience.
- A single QR code has limited capacity; for many entries use “copy code” instead.
- Under `file://` the camera is unavailable and clipboard reads may be denied (manual paste always works).
- There is no account recovery, no cloud backup and no support desk.

### Languages

Simplified Chinese, Traditional Chinese, English, Japanese and Korean. The first launch follows the browser
language (anything else falls back to English); switch any time from the lock screen or Settings, and the choice
is remembered.

### License

[MIT](LICENSE). Use it, fork it, ship it — at your own risk.
