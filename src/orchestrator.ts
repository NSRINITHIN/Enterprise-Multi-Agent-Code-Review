/**
 * Orchestrator
 *
 * Main coordination logic for multi-agent code review system.
 * Uses Claude Agent SDK to fetch PR data and invoke specialized subagents for analysis.
 */

import { query } from '@anthropic-ai/claude-agent-sdk';
import { zodToJsonSchema } from 'zod-to-json-schema';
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

      // Convert ReviewReportSchema to JSON Schema for structured output
      // @ts-ignore - Complex Zod schema causes type instantiation issues
      const outputJsonSchema = zodToJsonSchema(ReviewReportSchema);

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
          outputFormat: {
            type: 'json_schema' as any,
            schema: outputJsonSchema as any,
          },
        },
      });

      logger.info('Received response from Agent SDK');

      // Collect all events and extract the final result
      let report: ReviewReport | null = null;

      for await (const event of events) {
        const eventAny = event as any;

        // Log agent spawning
        if (eventAny.type === 'agent_spawn') {
          logger.info('Agent spawned', { agent: eventAny.agent?.name });
        }

        // Handle the final result event
        if (eventAny.type === 'result' && eventAny.subtype === 'success') {
          logger.info('Received final result from Agent SDK');

          try {
            let resultData: ReviewReport | null = null;

            // Try multiple locations to extract the result
            // 1. First try structured_output (SDK returns this when outputFormat is used)
            if (eventAny.structured_output) {
              logger.info('Using structured_output from result event');
              resultData = eventAny.structured_output;
            }
            // 2. Try message.content blocks (SDK places text responses here)
            else if (eventAny.message?.content && Array.isArray(eventAny.message.content)) {
              logger.info('Extracting from message.content blocks');
              for (const block of eventAny.message.content) {
                if (block.type === 'text') {
                  logger.info('Found text block in message.content');
                  const jsonMatch = block.text.match(/\{[\s\S]*\}/);
                  if (jsonMatch) {
                    resultData = JSON.parse(jsonMatch[0]);
                    break;
                  }
                }
              }
            }
            // 3. Try result.text as fallback
            else if (eventAny.result?.text) {
              logger.info('Parsing result text from result event');
              const jsonMatch = eventAny.result.text.match(/\{[\s\S]*\}/);
              if (jsonMatch) {
                resultData = JSON.parse(jsonMatch[0]);
              }
            }
            // 4. Try direct content blocks
            else if (eventAny.content && Array.isArray(eventAny.content)) {
              logger.info('Extracting from direct content blocks');
              for (const block of eventAny.content) {
                if (block.type === 'text') {
                  logger.info('Found text block in content');
                  const jsonMatch = block.text.match(/\{[\s\S]*\}/);
                  if (jsonMatch) {
                    resultData = JSON.parse(jsonMatch[0]);
                    break;
                  }
                }
              }
            }

            if (!resultData) {
              logger.error('Could not extract result from event', {
                eventKeys: Object.keys(eventAny),
                hasStructuredOutput: !!eventAny.structured_output,
                hasMessageContent: !!eventAny.message?.content,
                hasResultText: !!eventAny.result?.text,
                hasContent: !!eventAny.content,
              });
              throw new Error('No valid result data found in Agent SDK response');
            }

            // Validate against schema
            const validated = ReviewReportSchema.safeParse(resultData);
            if (!validated.success) {
              logger.error('Schema validation failed', {
                errors: validated.error.errors,
                receivedData: JSON.stringify(resultData).substring(0, 500),
              });
              throw new ReviewError(
                'VALIDATION_ERROR',
                'Agent response did not match ReviewReport schema',
                { validationErrors: validated.error.errors },
              );
            }

            report = validated.data;
            logger.info('Successfully validated and parsed review report');
          } catch (error) {
            if (error instanceof ReviewError) throw error;
            throw new ReviewError(
              'VALIDATION_ERROR',
              `Failed to parse Agent SDK result: ${error instanceof Error ? error.message : 'Unknown error'}`,
            );
          }
        }
      }

      if (!report) {
        throw new ReviewError(
          'API_ERROR',
          'No result received from Agent SDK. Check logs for event details.',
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
