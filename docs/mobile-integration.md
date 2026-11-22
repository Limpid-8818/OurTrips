# 原生移动端接入与多端数据规范

`OurTrips` 采用 **云端无状态 API + 单请求空间快照 (`SpaceSnapshotDTO`) + 多端共享数据契约** 的架构。Web 端（`src/client/`）与 iOS 26 原生客户端（`ios/OurTrips/`）共用同一套 Cloudflare Workers + D1 + R2 后端，无需为移动端维护独立的网关或 BFF。

## 1. 多端架构概览

```text
+-------------------------------------------------------------------+
|                   Clients (Web SPA / iOS 26 Native)               |
|                                                                   |
|  - Auth Session: HttpOnly Cookie (Web) / Keychain Bearer (iOS)    |
|  - State Sync:   GET /api/spaces/:slug/snapshot                   |
|  - Media Upload: Client EXIF Parse -> Strip EXIF -> 2048px/480px  |
|  - Map Engine:   Mapbox 3D + Offline Vector Footprint Fallback    |
+-------------------------------------------------------------------+
                                  |
                                  | HTTPS JSON + Multipart Media
                                  v
+-------------------------------------------------------------------+
|             Cloudflare Workers (Hono + Drizzle ORM)               |
|                                                                   |
|  - Dual Auth Middleware (Cookie + Authorization: Bearer)          |
|  - Space RBAC Isolation (owner / admin / member)                  |
|  - Route Engine (Valhalla Car / OpenRailRouting Train / GreatArc) |
|  - Private Media Streaming & Same-Origin QQ Avatar Proxy          |
+-------------------------------------------------------------------+
                  |                               |
                  v                               v
      +-----------------------+       +-----------------------+
      | Cloudflare D1 SQLite  |       | Cloudflare R2 Bucket  |
      +-----------------------+       +-----------------------+
```

## 2. 移动端鉴权与会话管理

1. **Bearer Token 获取與持久化**：
   - 移动端在调用 `POST /api/auth/login` 与 `POST /api/auth/register` 时发送请求头 `X-Auth-Mode: bearer`。
   - 服务端返回 64 位会话令牌 `token`，客户端将其存储在系统安全凭据库中（iOS 端实现见 `ios/OurTrips/Core/Storage/KeychainStore.swift`）。
2. **统一请求注入与 `401` 全局失效处理**：
   - 所有 API 请求与私有图片下载均携带 `Authorization: Bearer <token>`（见 `ios/OurTrips/Core/Networking/APIClient.swift`）。
   - 当任何读/写接口返回 `401 Unauthorized` 时，客户端统一清空本地 Token 与当前空间状态，关闭所有活动弹窗并回到登录页（`AuthGateView`）。
3. **构建期后端地址绑定**：
   - iOS 客户端通过 `Info.plist` 中的 `OURTRIPS_API_ORIGIN`（由 `ios/Config/Backend.xcconfig` 及本地 `Backend.local.xcconfig` 在编译期注入）固定绑定后端源站，不在运行时提供服务器地址切换入口，且拒绝跨源站的邀请链接，防止令牌泄露。

## 3. 空间快照同步与状态隔离

1. **单请求加载空间全量结构化数据**：
   - 空间内的地点、旅程、路线几何坐标段、时刻记录、账单与成员体量适合单次下发。客户端切换空间或下拉刷新时直接调用 `GET /api/spaces/:slug/snapshot`。
2. **空间切换时的严格状态隔离**：
   - 当用户切换空间时，客户端必须立即递增空间会话版本号（如 `spaceSessionRevision`），清空旧空间的内存快照，并重置所有 Tab 的年份筛选器、选中地点/旅程和打开的抽屉。
   - 若新空间快照加载失败，界面必须展示错误重试占位页并禁用写操作入口（「记一笔」等），绝不能在新空间名称下残留展示旧空间的数据。

## 4. 跨时区日期、多币种花销与路线数据契约

Web 与 iOS 客户端在展示与编辑数据时必须遵循以下统一契约：

1. **跨时区日历日 (`dateKey`) 保真**：
   - 每条记录的 `dateKey` (`YYYY-MM-DD`) 代表记录发生地当时的日历日（截取自带时区偏移的 `occurredAt` 前 10 位）。
   - 客户端在日历归档、年度统计与编辑回显时，必须直接使用 `dateKey`，除非用户显式修改了日期选择器，否则保存编辑时不得用设备当前时区重新格式化覆盖原记录的 `occurredAt` 时区偏移。
2. **多币种花销独立聚合**：
   - 记录附带的花销（`moment.cost`）与独立账单（`BillDTO`）均包含 `currency` 字段。
   - `CNY` 与 `RMB` 统一归并为人民币（`CNY`），其余外币（如 `JPY`、`USD`、`EUR`、`HKD`）必须**按币种分别汇总展示**（无论在旅程详情、年度回顾统计卡还是组织空间同行贡献榜中），严禁将不同币种的数值直接相加。
3. **可选字段零臆造**：
   - 编辑已有记录时，若原记录的 `cost.verdict`（美食评价）或 `cost.people`（用餐人数）为 `nil`/`undefined`，客户端表单必须保持为空，不得默认填充为「好吃」或「2 人」。
4. **私有图片与 QQ 头像加载**：
   - `MediaDTO.url` 与 `MediaDTO.thumbUrl` 均为需鉴权的相对路径（`/api/spaces/:slug/media/:id/:variant`），原生端需使用携带 `Authorization: Bearer <token>` 的图片加载器（见 `ios/OurTrips/Core/Networking/AuthenticatedImageLoader.swift`）并配合内存 + 磁盘缓存。
   - 成员邮箱为纯数字 QQ 邮箱（`^[1-9]\d{4,10}@qq\.com$`）时，通过 `/api/avatar/qq/{qq}` 同源鉴权接口加载头像，失败时优雅回退至 `avatarColor` 首字母圆标。

## 5. 照片上传隐私脱敏流水线

无论在 Web 端（`src/client/lib/media.ts`）还是 iOS 端（`ios/OurTrips/Core/Utilities/PhotoUploadPipeline.swift`），用户选择相册照片后均按以下 4 步处理：

1. **本地提取 EXIF 元数据**：读取 GPS 经纬度（`latitude`、`longitude`）与原始拍摄时间（`DateTimeOriginal`）。
2. **重采样与剥离 EXIF**：在客户端将图片长边缩放至不超过 `2048px`，重新编码为不包含原始 EXIF GPS 字典的干净图像数据，并生成一张 `480×480` 居中裁剪缩略图。
3. **上传至私有 R2**：调用 `POST /api/spaces/:slug/media` 上传主图与缩略图，获取 `mediaId`。
4. **绑定至时刻记录**：将提取出的拍摄时间与坐标自动回填至「记一笔」表单，提交 `POST /api/spaces/:slug/moments`。
