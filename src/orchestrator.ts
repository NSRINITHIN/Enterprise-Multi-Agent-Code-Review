/**
 * Orchestrator
 *
 * Main coordination logic for multi-agent code review system.
 * Fetches PR data and invokes specialized subagents for analysis.
 */

import Anthropic from '@anthropic-ai/sdk';
import { zodToJsonSchema } from 'zod-to-json-schema';
import { ReviewReport, ReviewReportSchema, ReviewError } from './types/index.js';
import { orchestratorPrompt } from './prompts/index.js';
import {
  codeQualityAnalyzerAgent,
  testCoverageAnalyzerAgent,
  refactoringAnalyzerAgent,
} from './agents/index.js';
import { createLogger } from './utils/logger.js';

const logger = createLogger('Orchestrator');

export class Orchestrator {
  private client: Anthropic;
  private model: string;

  constructor() {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new ReviewError('AUTH_FAILED', 'ANTHROPIC_API_KEY environment variable is required');
    }

    this.client = new Anthropic({ apiKey });
    this.model = process.env.ANTHROPIC_MODEL || 'claude-opus-4.5-20250805';

    logger.info('Orchestrator initialized', { model: this.model });
  }

  /**
   * Review a pull request using multi-agent coordination
   */
  public async reviewPullRequest(
    owner: string,
    repo: string,
    prNumber: number,
  ): Promise<ReviewReport> {
    logger.info('Starting PR review', { owner, repo, prNumber });

    try {
      // Convert ReviewReportSchema to JSON Schema for structured output
      // @ts-ignore - Complex Zod schema causes type instantiation issues
      const jsonSchema = zodToJsonSchema(ReviewReportSchema);

      // Prepare the agent configuration
      const agents = [
        {
          name: codeQualityAnalyzerAgent.name,
          description: codeQualityAnalyzerAgent.description,
        },
        {
          name: testCoverageAnalyzerAgent.name,
          description: testCoverageAnalyzerAgent.description,
        },
        {
          name: refactoringAnalyzerAgent.name,
          description: refactoringAnalyzerAgent.description,
        },
      ];

      // Build the message request with structured output
      const response = await this.client.messages.create({
        model: this.model,
        max_tokens: 16000,
        system: orchestratorPrompt,
        tools: [
          {
            type: 'use_mcp_tool',
            mcp_server_name: 'github',
          },
          {
            type: 'use_mcp_tool',
            mcp_server_name: 'eslint',
          },
          {
            type: 'bash',
          },
        ] as any,
        messages: [
          {
            role: 'user',
            content: `Please review the following GitHub pull request:
Repository: ${owner}/${repo}
PR Number: ${prNumber}

Analyze this PR by:
1. Fetching the pull request details using GitHub MCP tools
2. Invoking the code-quality-analyzer agent
3. Invoking the test-coverage-analyzer agent
4. Invoking the refactoring-suggester agent
5. Aggregating results into a comprehensive review report

Return your analysis as a structured JSON report.`,
          },
        ],
      } as any);

      logger.info('Received response from Claude', { stopReason: response.stop_reason });

      // Extract text content from response
      let reportText = '';
      for (const block of response.content) {
        if (block.type === 'text') {
          reportText = block.text;
          break;
        }
      }

      if (!reportText) {
        throw new ReviewError(
          'API_ERROR',
          'No text content in response',
        );
      }

      // Parse JSON from response
      let report: ReviewReport;
      try {
        // Try to find JSON in the response
        const jsonMatch = reportText.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
          throw new Error('No JSON found in response');
        }

        const jsonStr = jsonMatch[0];
        const parsed = JSON.parse(jsonStr);

        // Validate against schema
        const validated = ReviewReportSchema.safeParse(parsed);
        if (!validated.success) {
          logger.error('Schema validation failed', validated.error);
          throw new ReviewError(
            'VALIDATION_ERROR',
            'Response did not match ReviewReport schema',
            { validationErrors: validated.error.errors },
          );
        }

        report = validated.data;
      } catch (error) {
        if (error instanceof ReviewError) throw error;
        throw new ReviewError(
          'VALIDATION_ERROR',
          `Failed to parse orchestrator response: ${error instanceof Error ? error.message : 'Unknown error'}`,
        );
      }

      logger.info('Successfully generated review report', {
        prNumber: report.prNumber,
        score: report.overallScore,
      });

      return report;
    } catch (error) {
      if (error instanceof ReviewError) throw error;

      const message = error instanceof Error ? error.message : 'Unknown error';
      logger.error('Orchestrator error', { error: message });

      throw new ReviewError(
        'API_ERROR',
        `Failed to review pull request: ${message}`,
      );
    }
  }
}

export default Orchestrator;
