import { z } from 'zod';

// Issue severity levels
export const SeveritySchema = z.enum(['high', 'medium', 'low']);
export type Severity = z.infer<typeof SeveritySchema>;

// Code Quality Analysis Result
export const CodeQualityIssueSchema = z.object({
  file: z.string().describe('File path where issue was found'),
  line: z.number().describe('Line number of the issue'),
  severity: SeveritySchema,
  type: z.string().describe('Type of issue (security, performance, maintainability, etc)'),
  description: z.string().describe('Detailed description of the issue'),
  suggestion: z.string().describe('Recommended fix or improvement'),
});

export const CodeQualityResultSchema = z.object({
  overallScore: z.number().min(0).max(100).describe('Overall code quality score 0-100'),
  issues: z.array(CodeQualityIssueSchema).describe('List of identified code quality issues'),
  summary: z.string().describe('Summary of code quality analysis'),
  highlights: z.array(z.string()).describe('Positive highlights and strengths'),
});

export type CodeQualityResult = z.infer<typeof CodeQualityResultSchema>;

// Test Coverage Analysis Result
export const TestSuggestionSchema = z.object({
  file: z.string().describe('Source file that needs test coverage'),
  testType: z.enum(['unit', 'integration', 'e2e']).describe('Type of test needed'),
  description: z.string().describe('Description of what should be tested'),
  priority: SeveritySchema.describe('Priority of adding this test'),
  estimatedCoverage: z.number().min(0).max(100).describe('Estimated coverage improvement'),
});

export const TestCoverageResultSchema = z.object({
  estimatedCoverage: z.number().min(0).max(100).describe('Estimated overall test coverage percentage'),
  currentGaps: z.array(z.string()).describe('Identified gaps in test coverage'),
  suggestions: z.array(TestSuggestionSchema).describe('Specific test suggestions'),
  summary: z.string().describe('Summary of test coverage analysis'),
  riskLevel: z.enum(['low', 'medium', 'high']).describe('Risk level if tests are not added'),
});

export type TestCoverageResult = z.infer<typeof TestCoverageResultSchema>;

// Refactoring Analysis Result
export const RefactoringOpportunitySchema = z.object({
  currentCode: z.string().describe('The code that could be refactored'),
  suggestedCode: z.string().describe('The improved code'),
  file: z.string().describe('File path'),
  line: z.number().describe('Line number'),
  category: z.enum(['modernization', 'design-pattern', 'clarity', 'performance', 'maintainability']),
  priority: SeveritySchema,
  explanation: z.string().describe('Why this refactoring is beneficial'),
  impact: z.string().describe('Expected impact of the refactoring'),
});

export const RefactoringResultSchema = z.object({
  opportunities: z.array(RefactoringOpportunitySchema).describe('List of refactoring opportunities'),
  summary: z.string().describe('Summary of refactoring suggestions'),
  estimatedEffort: z.enum(['low', 'medium', 'high']).describe('Estimated effort to implement'),
  overallImprovementScore: z.number().min(0).max(100).describe('Overall code improvement score 0-100'),
});

export type RefactoringResult = z.infer<typeof RefactoringResultSchema>;

// Pull Request Information
export const PullRequestSchema = z.object({
  owner: z.string(),
  repo: z.string(),
  number: z.number(),
  title: z.string(),
  description: z.string().optional(),
  files: z.array(z.object({
    path: z.string(),
    additions: z.number(),
    deletions: z.number(),
    patch: z.string().optional(),
  })),
  author: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type PullRequest = z.infer<typeof PullRequestSchema>;

// Final Review Report
export const ReviewReportSchema = z.object({
  prNumber: z.number(),
  repository: z.string(),
  timestamp: z.string(),
  codeQuality: CodeQualityResultSchema,
  testCoverage: TestCoverageResultSchema,
  refactoring: RefactoringResultSchema,
  overallScore: z.number().min(0).max(100),
  summary: z.string(),
  recommendations: z.array(z.string()),
});

export type ReviewReport = z.infer<typeof ReviewReportSchema>;

// Error Types
export const ReviewErrorCodeSchema = z.enum([
  'AUTH_FAILED',
  'API_ERROR',
  'VALIDATION_ERROR',
  'TIMEOUT',
  'RETRY_EXHAUSTED',
  'RATE_LIMIT',
  'UNKNOWN',
]);

export type ReviewErrorCode = z.infer<typeof ReviewErrorCodeSchema>;

export class ReviewError extends Error {
  constructor(
    public code: ReviewErrorCode,
    message: string,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'ReviewError';
  }
}
