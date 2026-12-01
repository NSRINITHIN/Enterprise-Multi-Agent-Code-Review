/**
 * Test Coverage Analyzer Agent
 *
 * Specializes in evaluating test completeness and suggesting specific test cases.
 */

import { testCoverageAnalyzerPrompt } from '../prompts/test-coverage-analyzer.prompt.js';

export const testCoverageAnalyzerAgent = {
  name: 'test-coverage-analyzer',
  description: `Specialized agent for analyzing test coverage. Focuses on:
- Identifying gaps in test coverage
- Comparing source files with test files
- Suggesting specific unit, integration, and e2e test cases
- Evaluating assertion quality
- Identifying untested edge cases and error paths

This agent examines code structure to estimate coverage and provide actionable
test suggestions that improve code reliability.`,

  prompt: testCoverageAnalyzerPrompt,

  model: 'inherit',

  tools: [
    'Read',
    'Grep',
    'Glob',
    'Skill',
    'mcp__github',
  ],
};

export default testCoverageAnalyzerAgent;
