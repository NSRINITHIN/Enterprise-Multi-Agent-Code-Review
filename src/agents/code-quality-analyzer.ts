/**
 * Code Quality Analyzer Agent
 *
 * Specializes in analyzing code for security vulnerabilities, performance issues,
 * and maintainability concerns.
 */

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

  model: 'inherit',

  tools: [
    {
      type: 'use_mcp_tool',
      mcp_server_name: 'github',
    } as any,
    {
      type: 'use_mcp_tool',
      mcp_server_name: 'eslint',
    } as any,
    // Skill tool will be added by the orchestrator
  ],
};

export default codeQualityAnalyzerAgent;
