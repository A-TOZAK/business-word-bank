(() => {
const categories = [
  { id: "marketing", label: "マーケティング", icon: "target", color: "#1f6fb2", bg: "#e6f2fb", desc: "市場・顧客・広告に関する考え方と指標" },
  { id: "sales", label: "営業", icon: "handshake", color: "#287a5b", bg: "#e8f5ee", desc: "商談からクロージングまでの営業活動" },
  { id: "creative", label: "クリエイティブ", icon: "palette", color: "#b7791f", bg: "#fff6dd", desc: "デザイン・コピー・ブランディング" },
  { id: "web", label: "Web・IT", icon: "globe", color: "#167a92", bg: "#e7f8fb", desc: "サイト制作・解析・技術の基礎用語" },
  { id: "ai", label: "AI・生成AI", icon: "sparkles", color: "#9333ea", bg: "#f3e8ff", desc: "プロンプト・LLM・AIツールの基礎用語" },
  { id: "dev", label: "開発・エンジニア", icon: "code", color: "#1f2d3d", bg: "#e7ebf0", desc: "コーディング・サーバー・Gitの基礎用語" },
  { id: "legal", label: "法律・契約", icon: "scale", color: "#b5433d", bg: "#fff0ee", desc: "契約・著作権・広告規制など守るべきルール" },
  { id: "finance", label: "数値・会計", icon: "chart", color: "#6b5bbf", bg: "#f0edff", desc: "売上・利益・分析に使う数字の言葉" },
  { id: "general", label: "ビジネス一般", icon: "compass", color: "#5a6675", bg: "#eef1f5", desc: "プロジェクト・思考フレームの共通語" }
];

window.BWB_DATA = {
  categories,
  terms: [],
  prompts: [],
  config: {
    title: "ビジネスワードバンク",
    editionLabel: "v1",
    referenceNote: "一般的なビジネス・マーケティングの基礎知識をもとに作成。実務では必ず一次情報（公式ガイドライン・法令・各サービスの最新仕様）を確認してください。",
    githubRepo: "A-TOZAK/business-word-bank"
  }
};
})();
