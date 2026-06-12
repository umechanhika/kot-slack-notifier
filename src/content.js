/**
 * content.js
 * King of Time 打刻ページに注入されるスクリプト。
 * 出勤/退勤ボタンのクリックを検知し、background service worker へメッセージを送る。
 *
 * CORS 制約のため fetch は行わず、chrome.runtime.sendMessage で background に委譲する。
 */

(function () {
  /**
   * #buttons コンテナへのイベントデリゲーションで出勤/退勤クリックを検知する。
   * ボタン DOM が動的に差し替えられる場合も考慮して委譲方式にする。
   */
  const buttonsContainer = document.getElementById("buttons");

  if (!buttonsContainer) {
    console.error(
      "[KOT 打刻通知] #buttons が見つかりません。ページ構造が変わった可能性があります。"
    );
    return;
  }

  buttonsContainer.addEventListener("click", function (event) {
    const clockInEl = event.target.closest(".record-clock-in");
    const clockOutEl = event.target.closest(".record-clock-out");

    if (!clockInEl && !clockOutEl) {
      // 打刻ボタン以外のクリック
      return;
    }

    const action = clockInEl ? "clock_in" : "clock_out";

    // #employee_name から氏名を取得（取得できなければ空文字を渡す）
    const nameEl = document.getElementById("employee_name");
    const employeeName = nameEl ? nameEl.textContent.trim() : "";

    chrome.runtime.sendMessage(
      {
        type: "punch",
        action: action,
        employeeName: employeeName,
      },
      function (response) {
        if (chrome.runtime.lastError) {
          // background が起動していない等の場合
          console.error(
            "[KOT 打刻通知] sendMessage エラー:",
            chrome.runtime.lastError.message
          );
          return;
        }
        if (response && response.error) {
          console.error("[KOT 打刻通知] 送信失敗:", response.error);
        } else if (response && response.ok) {
          console.log("[KOT 打刻通知] 送信成功");
        }
      }
    );
  });

  console.log("[KOT 打刻通知] content script 読み込み完了");
})();
