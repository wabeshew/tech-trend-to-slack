import Parser from "rss-parser";
import { FEEDS, KEYWORDS, TAKE_PER_FEED } from "./config.mjs";
import "dotenv/config";

const parser = new Parser();
const webhook = process.env.SLACK_WEBHOOK_URL;

if (!webhook) {
    throw new Error(
        "Missing SLACK_WEBHOOK_URL (GitHub Secretsに登録してください)"
    );
}

/**
 * Promiseにタイムアウトを設定
 * @param {Promise} promise - 待機するPromise
 * @param {number} ms - タイムアウト時間（ミリ秒）
 * @param {string} timeoutMsg - タイムアウト時のエラーメッセージ
 * @returns {Promise} タイムアウト付きPromise
 */
function withTimeout(promise, ms, timeoutMsg) {
    const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error(timeoutMsg)), ms)
    );
    return Promise.race([promise, timeoutPromise]);
}

/**
 * 配列から先頭n個の要素を取得
 * @param {Array} items - 対象の配列
 * @param {number} n - 取得する要素数
 * @returns {Array} 先頭n個の要素
 */
function pick(items, n) {
    return items.slice(0, n);
}

/**
 * RSSアイテムがキーワードに一致するかチェック
 * @param {Object} item - RSSアイテム
 * @param {string} [item.title] - アイテムのタイトル
 * @param {string} [item.contentSnippet] - アイテムのコンテンツ
 * @returns {boolean} キーワードに一致する場合true
 */
function includeByKeyword(item) {
    if (KEYWORDS.length === 0) return true;
    const hay = `${item.title ?? ""} ${
        item.contentSnippet ?? ""
    }`.toLowerCase();
    return KEYWORDS.some((k) => hay.includes(k.toLowerCase()));
}

/**
 * Markdown用に文字列をエスケープ
 * @param {string} s - エスケープする文字列
 * @returns {string} エスケープされた文字列
 */
function mdEscape(s) {
    return (s ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

/**
 * 単一フィードを取得し、エラーハンドリング付きで結果を返す
 * @param {Object} feed - フィード設定オブジェクト
 * @param {string} feed.name - フィード名
 * @param {string} feed.url - フィードURL
 * @returns {Promise<Object>} { feed, items, error } オブジェクト
 */
async function fetchFeedSafely(feed) {
    const feedTimeoutMs = 10000; // 10秒タイムアウト
    try {
        const parsed = await withTimeout(
            parser.parseURL(feed.url),
            feedTimeoutMs,
            `Feed timeout: ${feed.name} exceeded ${feedTimeoutMs}ms`
        );
        const items = (parsed.items ?? []).filter(includeByKeyword);
        return { feed, items, error: null };
    } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        console.error(`Feed fetch failed [${feed.name}]: ${errorMsg}`);
        return { feed, items: [], error: errorMsg };
    }
}

/**
 * Slackにメッセージを投稿
 * @param {string} text - 投稿するメッセージ
 * @throws {Error} Webhook呼び出しが失敗した場合
 */
async function postSlack(text) {
    const res = await fetch(webhook, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
    });
    if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new Error(`Slack webhook failed: ${res.status} ${body}`);
    }
}

/**
 * メイン処理：RSSフィードを取得してSlackに投稿
 */
async function main() {
    const lines = [];
    const nowJst = new Date().toLocaleString("ja-JP", {
        timeZone: "Asia/Tokyo",
    });

    lines.push(`🧭 *今日のTech Trend* (${nowJst})`);
    lines.push("");

    const feedResults = await Promise.all(FEEDS.map(fetchFeedSafely));
    const failedFeeds = [];

    for (const result of feedResults) {
        if (result.error) {
            failedFeeds.push({ name: result.feed.name, error: result.error });
            continue;
        }

        const top = pick(result.items, TAKE_PER_FEED);

        if (top.length === 0) continue;

        lines.push(`*【${result.feed.name}】*`);
        for (const it of top) {
            const title = mdEscape(it.title);
            const link = it.link ?? "";
            lines.push(`• ${title}`);
            lines.push(`  ${link}`);
        }
        lines.push("");
    }

    // 失敗したフィードがあれば追加
    if (failedFeeds.length > 0) {
        lines.push("_⚠️ Failed to fetch:_");
        for (const { name, error } of failedFeeds) {
            lines.push(`• ${name}: ${error}`);
        }
        lines.push("");
    }

    // 何もなければ軽く通知だけ（運用で気づける）
    const text = lines.join("\n").trim() || "🧭 今日のTech Trend: 該当なし";
    await postSlack(text);
}

main().catch(async (e) => {
    const errorStack = String(e?.stack ?? e);
    console.error(`Main execution failed: ${errorStack}`);

    // 失敗時もSlackに出す（運用が楽）
    const msg = `❌ *Trend failed*\n${errorStack}`;
    try {
        await postSlack(msg);
    } catch (slackError) {
        console.error(`Failed to post error to Slack: ${slackError}`);
    }
    process.exit(1);
});
