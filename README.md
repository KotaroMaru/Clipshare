# ClipShare

Windows と Mac の間で、テキスト・URL・ファイル・画像をリアルタイムに共有できる Web アプリです。
ブラウザを開くだけで、ユニバーサルクリップボードのように使えます。

---

## できること

| 機能 | 説明 |
|---|---|
| テキスト・URL 送信 | 入力欄に打ち込んで送信。URL は自動でリンクに |
| ドラッグ&ドロップ | ファイルや画像をそのまま画面にドロップ |
| クリップボードから送信 | ボタン1つで、今コピーしているものを送信 |
| リアルタイム同期 | 片方で送ったものが、もう片方の画面に即座に表示 |
| ワンクリックコピー | 受け取った内容をボタン1つでクリップボードに |

---

## セットアップ手順

### 必要なもの

- [Node.js](https://nodejs.org/ja)（v18 以上）
- ブラウザ（Chrome / Edge 推奨）
- 無料アカウント: [Supabase](https://supabase.com)（データの保存先）、[Vercel](https://vercel.com)（公開サーバー）、[GitHub](https://github.com)（コードの置き場所）

---

### ステップ 1: Supabase のプロジェクトを作る

Supabase は**データベース（データの保存場所）とリアルタイム同期**を無料で提供するサービスです。

1. [supabase.com](https://supabase.com) にアクセスして「Start your project」
2. GitHub アカウントでサインアップ
3. 「New project」をクリック
4. 以下を入力して「Create new project」

   | 項目 | 入力内容 |
   |---|---|
   | Name | `clipshare`（任意） |
   | Database Password | 任意のパスワード（メモしておく） |
   | Region | Northeast Asia (Tokyo) |

5. プロジェクトの作成が完了するまで **1〜2 分**待つ

---

### ステップ 2: データベースのテーブルを作る

Supabase の「SQL Editor」を使って、データを保存する**棚（テーブル）**を作ります。
SQL が初めてでも、コピー&ペーストするだけで大丈夫です。

1. 左サイドバーの「**SQL Editor**」をクリック
2. 「New query」をクリック
3. 以下を**まるごとコピー**して貼り付け、「**Run**」ボタンを押す

```sql
-- アイテムを保存するテーブルを作成
create table items (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('text', 'url', 'file', 'image')),
  content text,
  file_url text,
  file_name text,
  file_size bigint,
  created_at timestamptz default now()
);

-- リアルタイム同期を有効化
alter publication supabase_realtime add table items;

-- セキュリティ設定（個人利用なので全操作を許可）
alter table items enable row level security;
create policy "allow all" on items
  for all using (true) with check (true);
```

画面下部に「**Success. No rows returned**」と表示されれば成功です。

---

### ステップ 3: ファイル保存用のストレージを作る

画像やファイルをアップロードするための**フォルダ（バケット）**を作ります。

1. 左サイドバーの「**Storage**」をクリック
2. 「**New bucket**」をクリック
3. 以下を設定して「Save」

   | 項目 | 設定 |
   |---|---|
   | Name | `files`（この名前のまま） |
   | Public bucket | **オン**にする（重要） |

> Public をオンにしないとファイルのダウンロードができません。

---

### ステップ 4: 接続キーを取得する

アプリが Supabase に接続するための「鍵」を取得します。

1. 左サイドバーの「**Project Settings**」（歯車アイコン）をクリック
2. 「**API**」をクリック
3. 以下の 2 つをコピーしてメモ帳などに控えておく

   | 項目 | 場所 | 例 |
   |---|---|---|
   | **Project URL** | 上部に表示 | `https://abcdefg.supabase.co` |
   | **anon public** キー | 「Project API keys」の中 | `eyJhbGci...`（長い文字列） |

---

### ステップ 5: アプリをローカルで動かす

```bash
# プロジェクトのフォルダに移動
cd clipshare

# 依存パッケージをインストール（初回のみ）
npm install
```

次に、`.env.local` ファイルをテキストエディタで開き、ステップ 4 でメモした値に書き換えます。

```
VITE_SUPABASE_URL=https://abcdefg.supabase.co    ← Project URL に書き換え
VITE_SUPABASE_ANON_KEY=eyJhbGci...               ← anon public キーに書き換え
```

```bash
# 開発サーバーを起動
npm run dev
```

ブラウザで `http://localhost:5173` を開いてアプリが表示されれば成功です。

---

### ステップ 6: Vercel で公開する（Windows・Mac 間で使うために必要）

ローカルだけでは同じ PC の中でしか動きません。
Vercel に公開することで、**どのデバイスからでも同じ URL でアクセス**できるようになります。

#### 6-1. GitHub にコードをアップロード

```bash
# clipshare フォルダの中で実行
git init
git add .
git commit -m "first commit"
```

[GitHub](https://github.com) で新しいリポジトリを作成し、表示される手順（`git remote add ...` と `git push ...`）に従ってプッシュしてください。

#### 6-2. Vercel でデプロイ

1. [vercel.com](https://vercel.com) にアクセスして GitHub アカウントでサインアップ
2. ダッシュボードで「**Add New Project**」をクリック
3. 先ほど作った GitHub リポジトリを選択して「**Import**」
4. 「**Environment Variables**」を開いて以下の 2 つを追加する

   | Name | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | ステップ 4 の Project URL |
   | `VITE_SUPABASE_ANON_KEY` | ステップ 4 の anon public キー |

5. 「**Deploy**」をクリック

デプロイが完了すると `https://clipshare-xxxx.vercel.app` のような URL が発行されます。
**この URL を Windows・Mac の両方でブックマーク**すれば、いつでも使えます。

---

## 使い方

### テキスト・URL を送る

1. 画面上部の入力欄にテキストか URL を入力
2. 「送信」ボタン、または **Enter キー**を押す
3. 相手の画面にリアルタイムで表示される

> **Shift + Enter** で改行できます。

### ファイル・画像を送る

画面の**どこにでもファイルをドラッグ&ドロップ**するだけで自動的にアップロードされます。

### クリップボードの内容をそのまま送る

1. 送りたいテキストや画像を通常どおりコピー（Ctrl+C / Cmd+C）
2. 「クリップボードから送信」ボタンをクリック
3. ブラウザから許可を求められたら「**許可**」を選ぶ

### 受け取った内容を使う

| ボタン | 動作 |
|---|---|
| **コピー** | クリップボードにコピー（ボタンが一瞬「コピーした！」に変わる） |
| **開く** | URL を新しいタブで開く |
| **ダウンロード** | ファイル・画像をこの PC に保存 |
| **削除** | そのアイテムを削除（全デバイスから消える） |

フッターの「**すべて削除**」で一括削除もできます。

---

## トラブルシューティング

**「クリップボードから送信」が動かない**

`navigator.clipboard.read()` は HTTPS 環境でのみ動作します。
Vercel の URL（`https://...`）か `localhost` でアクセスしてください。
Chrome でアクセス許可が必要な場合: アドレスバー左の鍵アイコン → 「サイトの設定」→「クリップボード」→「許可」

**リアルタイムで同期されない**

ヘッダーの接続状態が「接続中...」のままの場合、Supabase の Realtime が有効になっているか確認してください。
SQL Editor で以下を再実行してみてください：
```sql
alter publication supabase_realtime add table items;
```

**ファイルがアップロードできない / 画像が表示されない**

Supabase Storage のバケット `files` が **Public** で作成されているか確認してください。
（Storage → `files` バケット → Settings → Public bucket がオン）

---

## 技術スタック

| レイヤー | 技術 |
|---|---|
| フロントエンド | React + Vite + TypeScript |
| スタイリング | Tailwind CSS |
| ホスティング | Vercel |
| データベース | Supabase (PostgreSQL) |
| リアルタイム同期 | Supabase Realtime |
| ファイルストレージ | Supabase Storage |
# Clipshare
