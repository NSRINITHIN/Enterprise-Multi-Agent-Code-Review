/**
 * Test Coverage Analyzer Agent
 *
 * Specializes in evaluating test completeness and suggesting specific test cases.
 */

import { Tool } from '@anthropic-ai/sdk/resources/messages.js';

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

  model: 'inherit',

  tools: [
    {
      type: 'use_mcp_tool',
      mcp_server_name: 'github',
    } as Tool & { type: 'use_mcp_tool'; mcp_server_name: string },
  ],
};

export default testCoverageAnalyzerAgent;
