export const DirectiveType = {
  Quiz: "quiz",
  Steps: "steps",
  Compare: "compare",
  Tip: "tip",
  Warning: "warning",
  Takeaway: "takeaway",
} as const;

export type DirectiveKind = (typeof DirectiveType)[keyof typeof DirectiveType];

export const TopicFilterTag = {
  All: "all",
  DotNet: "dotnet",
  React: "react",
  Architecture: "architecture",
  Security: "security",
  Sql: "sql",
  Testing: "testing",
} as const;

export interface QuizOption {
  id: string;
  label: string;
  isCorrect: boolean;
}

export interface QuizDirectiveData {
  title: string;
  question: string;
  options: QuizOption[];
  explanation: string;
}

export interface CodeStepItem {
  id: string;
  label: string;
  startLine: number;
  endLine: number;
  explanation: string;
}

export interface CodeStepperData {
  title: string;
  filename: string;
  language: string;
  code: string;
  steps: CodeStepItem[];
}

export interface CompareSide {
  label: string;
  language: string;
  code: string;
  summary: string;
}

export interface CompareDirectiveData {
  title: string;
  antiPattern: CompareSide;
  recommended: CompareSide;
}

export interface CalloutDirectiveData {
  kind: "tip" | "warning" | "takeaway";
  title: string;
  body: string;
}

export interface TocHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

export type InlineNode =
  | { type: "text"; value: string }
  | { type: "strong"; children: InlineNode[] }
  | { type: "em"; children: InlineNode[] }
  | { type: "code"; value: string }
  | { type: "link"; href: string; children: InlineNode[] };

export type MarkdownBlockNode =
  | { type: "heading"; level: 1 | 2 | 3 | 4; id: string; text: string; children: InlineNode[] }
  | { type: "paragraph"; children: InlineNode[] }
  | { type: "blockquote"; children: InlineNode[] }
  | { type: "list"; ordered: boolean; items: InlineNode[][] }
  | { type: "code"; language: string; filename?: string; code: string }
  | { type: "mermaid"; code: string }
  | { type: "hr" }
  | { type: "quiz"; data: QuizDirectiveData }
  | { type: "steps"; data: CodeStepperData }
  | { type: "compare"; data: CompareDirectiveData }
  | { type: "callout"; data: CalloutDirectiveData };
