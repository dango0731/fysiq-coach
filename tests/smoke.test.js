/**
 * スモークテスト(簡易の自動回帰テスト)
 * ------------------------------------------------------------
 * このアプリはビルドツールやフレームワークを使わない素のHTML/CSS/JSなので、
 * ユニットテストフレームワークの代わりに jsdom で実際のDOMを再現し、
 * 「主要なタブが例外無く描画できるか」「公開前に削除すべき個人情報が
 * コードに残っていないか」を機械的に確認する最小限のテストです。
 *
 * 実行方法:  npm test   (内部で `node tests/smoke.test.js` を呼びます)
 */
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf-8');
const js = fs.readFileSync(path.join(ROOT, 'assets/js/app.js'), 'utf-8');

// 日付依存のロジック(マラソン練習ブロックの週判定など)を決定的にテストするため、
// Dateを固定日時に差し替える。
class MockDate extends Date {
  constructor(...args) { if (args.length === 0) super(2026, 10, 18, 12, 0, 0); else super(...args); }
  static now() { return new MockDate().getTime(); }
}

let failed = false;
const errors = [];

const dom = new JSDOM(html, {
  runScripts: 'outside-only',
  url: 'https://example.com/',
  beforeParse(window) {
    window.Date = MockDate;
    window.onerror = (msg, _src, _line, _col, err) => { errors.push({ msg, stack: err && err.stack }); };
    window.navigator.vibrate = () => {};
    // jsdomは scrollTo を実装していない(タブ切替時に呼ばれる)のでスタブする
    window.scrollTo = () => {};
    window.Element.prototype.scrollTo = function (opts) {
      if (typeof opts === 'object' && opts !== null) this.scrollTop = opts.top ?? this.scrollTop;
    };
    // Chart.js はCDNから読み込む前提のため、オフラインのテスト環境用に最小スタブを用意する
    function ChartStub() { return { destroy() {}, update() {}, data: { datasets: [] } }; }
    ChartStub.defaults = { color: '', font: {}, plugins: { legend: {} } };
    window.Chart = ChartStub;
  }
});
const { window } = dom;

try {
  window.eval(js);
} catch (e) {
  console.error('[FAIL] app.js の読み込み自体が例外を投げました:', e.message);
  process.exit(1);
}

function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }

function check(label, condition) {
  if (condition) {
    console.log(`[PASS] ${label}`);
  } else {
    console.log(`[FAIL] ${label}`);
    failed = true;
  }
}

(async () => {
  await wait(500);
  check('初期描画でJSエラーが発生しない', errors.length === 0);
  errors.length = 0;

  for (const tab of ['home', 'history', 'pr', 'weekly', 'goals']) {
    window.eval(`switchTab('${tab}');`);
    await wait(50);
  }
  check('全タブを切り替えてもJSエラーが発生しない', errors.length === 0);
  if (errors.length) console.log(JSON.stringify(errors.slice(-3), null, 2));

  // 公開版のコードに、置き換え忘れの個人名(開発時のニックネーム)が残っていないことを確認する。
  // これは「安全確認」ステップで行った個人情報除去が今後も維持されることを保証するための回帰テスト。
  const leaked = /(?<![A-Za-z])kei(?![A-Za-z])/.test(js);
  check('個人名(開発時ニックネーム)がコードに残っていない', !leaked);

  check('ALL DONE', true);
  process.exit(failed ? 1 : 0);
})();
