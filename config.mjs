// 好きに編集：Zennは公式RSS。topicsは /topics/{topic}/feed 形式
export const FEEDS = [
    { name: "Zenn Trend", url: "https://zenn.dev/feed" },
    { name: "Zenn TypeScript", url: "https://zenn.dev/topics/typescript/feed" },
    { name: "Zenn Frontend", url: "https://zenn.dev/topics/frontend/feed" },

    // GitHub Trendingは公式RSSがないので外部RSS例（All Languages Daily）
    // 言語別が欲しいなら、このサービス内の言語ページを選んでください
    {
        name: "GitHub Trending (Daily)",
        url: "https://mshibanami.github.io/GitHubTrendingRSS/daily/all.xml",
    },
];

export const TAKE_PER_FEED = 3;

// 任意：キーワードで絞る（不要なら空配列に）
export const KEYWORDS = [
    // "react",
    // "typescript",
    // "frontend",
    // "next",
    // "vite",
    // "tailwind",
    // "docker",
    // "aws",
];
