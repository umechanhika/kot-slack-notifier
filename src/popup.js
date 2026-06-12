/**
 * popup.js
 * 設定の読み込み・自動保存と、テスト送信を担当する。
 * 投稿文はプレースホルダなし・入力した文章をそのまま使用する。
 */

const elUserToken   = document.getElementById("user-token");
const elChannel     = document.getElementById("channel");
const elMsgClockIn  = document.getElementById("msg-clock-in");
const elMsgClockOut = document.getElementById("msg-clock-out");
const elNotify      = document.getElementById("notify-enabled");
const elBtnTest     = document.getElementById("btn-test");
const elStatus      = document.getElementById("status");

const DEFAULT_MSG_CLOCK_IN  = "出勤しました。";
const DEFAULT_MSG_CLOCK_OUT = "退勤しました。";

/** ステータスメッセージを表示する */
function showStatus(message, isError = false) {
  elStatus.textContent = message;
  elStatus.className = isError ? "error" : "success";
  clearTimeout(elStatus._timer);
  elStatus._timer = setTimeout(() => {
    elStatus.className = "";
  }, 3000);
}

/** chrome.storage.sync から全設定を読み込んでフォームに反映する */
async function loadSettings() {
  const data = await chrome.storage.sync.get([
    "userToken",
    "channel",
    "messageClockIn",
    "messageClockOut",
    "notifyEnabled",
  ]);

  elUserToken.value = data.userToken || "";
  elChannel.value   = data.channel   || "";

  // メッセージ未設定時はデフォルト値を storage に保存してから表示する
  const msgClockIn  = data.messageClockIn  ?? DEFAULT_MSG_CLOCK_IN;
  const msgClockOut = data.messageClockOut ?? DEFAULT_MSG_CLOCK_OUT;
  elMsgClockIn.value  = msgClockIn;
  elMsgClockOut.value = msgClockOut;

  const toInit = {};
  if (data.messageClockIn  == null) toInit.messageClockIn  = DEFAULT_MSG_CLOCK_IN;
  if (data.messageClockOut == null) toInit.messageClockOut = DEFAULT_MSG_CLOCK_OUT;
  if (data.notifyEnabled   == null) toInit.notifyEnabled   = true;
  if (Object.keys(toInit).length > 0) await chrome.storage.sync.set(toInit);

  elNotify.checked = data.notifyEnabled ?? true;
}

/** 指定した storage キーに値を保存し「保存しました」を表示する */
async function saveField(key, value) {
  await chrome.storage.sync.set({ [key]: value });
  showStatus("保存しました");
}

/** debounce: ms ミリ秒間入力がなければ fn を呼ぶ */
function debounce(fn, ms) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

const debouncedSave = debounce(saveField, 800);

// 各テキスト入力欄の自動保存（800ms debounce）
elUserToken.addEventListener("input",   () => debouncedSave("userToken",      elUserToken.value.trim()));
elChannel.addEventListener("input",     () => debouncedSave("channel",         elChannel.value.trim()));
elMsgClockIn.addEventListener("input",  () => debouncedSave("messageClockIn",  elMsgClockIn.value));
elMsgClockOut.addEventListener("input", () => debouncedSave("messageClockOut", elMsgClockOut.value));

// 通知トグルは即時保存（debounce 不要）。ON/OFF の変化をトーストで通知する
elNotify.addEventListener("change", async () => {
  await chrome.storage.sync.set({ notifyEnabled: elNotify.checked });
  showStatus(elNotify.checked ? "打刻時の通知をONにしました" : "打刻時の通知をOFFにしました");
});

/**
 * テスト送信: background 経由で Slack へ POST し疎通を確認する。
 * 投稿文は background 側で "テスト投稿" 固定。通知トグルの影響を受けない。
 */
async function testSend() {
  elBtnTest.disabled = true;
  elBtnTest.textContent = "送信中…";

  const result = await new Promise((resolve) => {
    chrome.runtime.sendMessage(
      { type: "punch", _isTest: true },
      resolve
    );
  });

  elBtnTest.disabled = false;
  elBtnTest.textContent = "テスト送信";

  if (chrome.runtime.lastError) {
    showStatus(`エラー: ${chrome.runtime.lastError.message}`, true);
    return;
  }

  if (result && result.ok) {
    showStatus("テスト送信成功！Slack チャンネルを確認してください ✓");
  } else {
    showStatus(`テスト送信失敗: ${result?.error ?? "不明なエラー"}`, true);
  }
}

elBtnTest.addEventListener("click", testSend);

loadSettings();
