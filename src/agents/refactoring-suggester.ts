/**
 * Refactoring Suggester Agent
 *
 * Specializes in identifying code improvement opportunities and modernization.
 */

export const refactoringAnalyzerAgent = {
  name: 'refactoring-suggester',
  description: `Specialized agent for identifying refactoring opportunities. Focuses on:
- Code modernization (using new language features, modern libraries, etc.)
- Design pattern improvements (applying established patterns)
- Code clarity and readability improvements
- Performance optimizations
- Maintainability enhancements

This agent suggests concrete refactoring steps that improve code quality while
maintaining functionality. It differs from code quality by focusing on structural
improvements rather than bug fixes.`,

  model: 'inherit',

  tools: [
    {
      type: 'use_mcp_tool',
      mcp_server_name: 'github',
    } as any,
  ],
};

export default refactoringAnalyzerAgent;
