/**
 * Refactoring Suggester Agent
 *
 * Specializes in identifying code improvement opportunities and modernization.
 */

import { refactoringAnalyzerPrompt } from '../prompts/refactoring-suggester.prompt.js';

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

  prompt: refactoringAnalyzerPrompt,

  model: 'inherit',

  tools: [
    'Read',
    'Grep',
    'Glob',
    'Skill',
    'mcp__github',
  ],
};

export default refactoringAnalyzerAgent;
