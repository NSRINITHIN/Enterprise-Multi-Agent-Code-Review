/**
 * Orchestrator
 *
 * Main coordination logic for multi-agent code review system.
 * Uses Claude Agent SDK to fetch PR data and invoke specialized subagents for analysis.
 */

import { query } from '@anthropic-ai/claude-agent-sdk';
import { ReviewReport, ReviewReportSchema, ReviewError } from './types/index.js';
import { orchestratorPrompt } from './prompts/index.js';
import {
  codeQualityAnalyzerAgent,
  testCoverageAnalyzerAgent,
  refactoringAnalyzerAgent,
} from './agents/index.js';
import { getMCPServerConfigs } from './config/mcp.config.js';
import { createLogger } from './utils/logger.js';

const logger = createLogger('Orchestrator');

export class Orchestrator {
  private model: string;

  constructor() {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new ReviewError('AUTH_FAILED', 'ANTHROPIC_API_KEY environment variable is required');
    }

    this.model = process.env.ANTHROPIC_MODEL || 'claude-opus-4.5-20250805';

    logger.info('Orchestrator initialized', { model: this.model });
  }

  /**
   * Review a pull request using multi-agent coordination via Claude Agent SDK
   */
  public async reviewPullRequest(
    owner: string,
    repo: string,
    prNumber: number,
  ): Promise<ReviewReport> {
    logger.info('Starting PR review', { owner, repo, prNumber });

    try {
      // Build the user prompt for the orchestrator
      const userPrompt = `${orchestratorPrompt}

Repository: ${owner}/${repo}
Pull Request Number: #${prNumber}

Please analyze this PR by:
1. Fetching the pull request details and changed files using the GitHub MCP tools
2. Invoking the code-quality-analyzer agent to identify security, performance, and maintainability issues
3. Invoking the test-coverage-analyzer agent to assess test gaps
4. Invoking the refactoring-suggester agent to suggest improvements
5. Aggregating all results into a comprehensive ReviewReport

Return your complete analysis as a valid JSON object matching the ReviewReport schema.`;

      logger.info('Invoking Claude Agent SDK with subagents', {
        agents: ['code-quality-analyzer', 'test-coverage-analyzer', 'refactoring-suggester'],
      });

      // Use Claude Agent SDK query() with registered subagents and MCP servers
      const events = await query({
        prompt: userPrompt,
        options: {
          model: this.model,
          mcpServers: getMCPServerConfigs() as any,
          allowedTools: ['Agent', 'mcp__github', 'mcp__eslint'],
          agents: [
            codeQualityAnalyzerAgent,
            testCoverageAnalyzerAgent,
            refactoringAnalyzerAgent,
          ] as any,
          maxTurns: 12,
        },
      });

      logger.info('Received response from Agent SDK');

      // Collect all events and extract the final text response
      let finalResponse = '';
      for await (const event of events) {
        if ((event as any).type === 'assistant' && (event as any).content) {
          // Extract text from assistant message
          for (const block of (event as any).content) {
            if (block.type === 'text') {
              finalResponse += block.text;
            }
          }
        }
        if ((event as any).type === 'agent_spawn') {
          logger.info('Agent spawned', { agent: (event as any).agent?.name });
        }
      }

      if (!finalResponse) {
        throw new ReviewError(
          'API_ERROR',
          'No text response from Agent SDK',
        );
      }

      // Parse JSON from response
      let report: ReviewReport;
      try {
        // Extract JSON from response
        const jsonMatch = finalResponse.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
          throw new Error('No JSON found in Agent SDK response');
        }

        const jsonStr = jsonMatch[0];
        const parsed = JSON.parse(jsonStr);

        // Validate against schema
        const validated = ReviewReportSchema.safeParse(parsed);
        if (!validated.success) {
          logger.error('Schema validation failed', validated.error);
          throw new ReviewError(
            'VALIDATION_ERROR',
            'Agent response did not match ReviewReport schema',
            { validationErrors: validated.error.errors },
          );
        }

        report = validated.data;
      } catch (error) {
        if (error instanceof ReviewError) throw error;
        throw new ReviewError(
          'VALIDATION_ERROR',
          `Failed to parse Agent SDK response: ${error instanceof Error ? error.message : 'Unknown error'}`,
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
