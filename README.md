# kot-slack-notifier

[King of Time](https://www.kingtime.jp/) の出退勤打刻を Slack チャンネルへ自動通知する Chrome 拡張機能です。

## 概要

打刻ページで「出勤」「退勤」ボタンをクリックすると、設定した Slack チャンネルへ投稿されます。

**主な仕組み**

- `content.js` が打刻ボタンのクリックを検知
- `background.js`（Service Worker）が Slack の `chat.postMessage` API へ POST
- 設定値（トークン・チャンネル ID・投稿文）はすべて拡張機能のポップアップから登録し、`chrome.storage.sync` に保存

## インストール

1. このリポジトリをクローンまたは ZIP ダウンロードして展開する
2. Chrome で `chrome://extensions` を開く
3. 右上の「デベロッパーモード」を ON にする
4. 「パッケージ化されていない拡張機能を読み込む」をクリックし、リポジトリの**ルートディレクトリ**を選択する

## Slack の設定

1. [api.slack.com/apps](https://api.slack.com/apps) で新しい App を作成する
2. **OAuth & Permissions** → **User Token Scopes** に `chat:write` を追加する
3. ワークスペースにインストールし、`User OAuth Token`（`xoxp-` で始まる）をコピーする
4. 投稿先チャンネルをクリックし、チャンネル情報下部に表示される **Channel ID**（`C` で始まる）をコピーする
5. 拡張機能のポップアップを開き、**User Token** と **投稿先チャンネル ID** を入力する（自動保存されます）
6. 投稿文を設定し、「テスト送信」で疎通確認する

## ライセンス

[MIT](LICENSE)
