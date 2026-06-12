/**
 * background.js (service worker)
 * content.js から受け取った打刻情報を元に投稿文を選択し、
 * Slack chat.postMessage API へ POST する。
 * 設定値はすべて chrome.storage.sync から取得する（ベタ書き定数なし）。
 *
 * フォールバック実装禁止方針:
 *   - fetch の !ok レスポンスはエラーとして扱い、握り潰さない
 *   - 必須設定（userToken / channel）が未設定の場合もエラーとして返す
 */

/**
 * Slack chat.postMessage API でメッセージを投稿する。
 * @param {string} text
 * @param {string} token
 * @param {string} channel
 * @returns {Promise<{ok: true} | {error: string}>}
 */
async function postToSlack(text, token, channel) {
  const response = await fetch("https://slack.com/api/chat.postMessage", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify({ channel, text }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "(レスポンス本文取得失敗)");
    const msg = `POST 失敗: HTTP ${response.status} ${response.statusText} / body: ${body}`;
    console.error("[KOT 打刻通知]", msg);
    return { error: msg };
  }

  const json = await response.json().catch(() => null);
  if (json && !json.ok) {
    const msg = `Slack API エラー: ${json.error}`;
    console.error("[KOT 打刻通知]", msg);
    return { error: msg };
  }

  return { ok: true };
}

chrome.runtime.onMessage.addListener(function (message, _sender, sendResponse) {
  if (message.type !== "punch") return false;

  (async () => {
    let settings;
    try {
      settings = await chrome.storage.sync.get([
        "userToken",
        "channel",
        "messageClockIn",
        "messageClockOut",
        "notifyEnabled",
      ]);
    } catch (err) {
      const msg = `storage 読み取りエラー: ${err.message}`;
      console.error("[KOT 打刻通知]", msg);
      sendResponse({ error: msg });
      return;
    }

    // 通知 OFF かつ実打刻の場合は投稿せずに終了（意図的な no-op）
    if (!message._isTest && settings.notifyEnabled === false) {
      sendResponse({ ok: true });
      return;
    }

    // 必須設定チェック（フォールバック禁止方針に従いエラーとして返す）
    if (!settings.userToken?.trim()) {
      const msg = "User Token が設定されていません。ポップアップで設定してください。";
      console.error("[KOT 打刻通知]", msg);
      sendResponse({ error: msg });
      return;
    }
    if (!settings.channel?.trim()) {
      const msg = "Channel ID が設定されていません。ポップアップで設定してください。";
      console.error("[KOT 打刻通知]", msg);
      sendResponse({ error: msg });
      return;
    }

    // 投稿文の決定（プレースホルダなし・保存値をそのまま使用）
    // テスト投稿は固定文字列。実打刻は action に応じた保存値を使用。
    let text;
    if (message._isTest) {
      text = "テスト投稿";
    } else if (message.action === "clock_in") {
      text = settings.messageClockIn ?? "";
    } else {
      text = settings.messageClockOut ?? "";
    }

    console.log("[KOT 打刻通知] 送信:", JSON.stringify(text), "→ chat.postMessage");

    const result = await postToSlack(
      text,
      settings.userToken.trim(),
      settings.channel.trim()
    );
    sendResponse(result);
  })();

  return true; // sendResponse を非同期で呼ぶため true を返す
});

console.log("[KOT 打刻通知] background service worker 起動");
