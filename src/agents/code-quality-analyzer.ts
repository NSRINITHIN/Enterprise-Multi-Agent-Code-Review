/**
 * Code Quality Analyzer Agent
 *
 * Specializes in analyzing code for security vulnerabilities, performance issues,
 * and maintainability concerns.
 */

import { codeQualityAnalyzerPrompt } from '../prompts/code-quality-analyzer.prompt.js';

export const codeQualityAnalyzerAgent = {
  name: 'code-quality-analyzer',
  description: `Specialized agent for analyzing code quality. Focuses on identifying:
- Security vulnerabilities (SQL injection, XSS, auth flaws, etc.)
- Performance issues (inefficient algorithms, memory leaks, etc.)
- Maintainability concerns (code clarity, duplication, complexity, etc.)
- Best practices violations

This agent uses Claude Skills to leverage domain-specific knowledge for security
and code review patterns. It examines code files to identify issues and provides
actionable recommendations.`,

  prompt: codeQualityAnalyzerPrompt,

  model: 'inherit',

  tools: [
    'Read',
    'Grep',
    'Glob',
    'Skill',
    'mcp__github',
    'mcp__eslint',
  ],
};

export default codeQualityAnalyzerAgent;
