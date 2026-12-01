/**
 * Main CLI Entry Point
 *
 * Validates arguments and configuration, runs the review orchestrator,
 * and generates comprehensive reports.
 */

import dotenv from 'dotenv';
import { Orchestrator } from './orchestrator.js';
import { ReportGenerator } from './utils/report-generator.js';
import { ReviewError } from './types/index.js';
import { createLogger, LogLevel } from './utils/logger.js';

// Load environment variables
dotenv.config();

const logger = createLogger('Main');
logger.setLevel(LogLevel.INFO);

/**
 * Parse and validate command-line arguments
 */
function parseArguments(): { owner: string; repo: string; prNumber: number } {
  const args = process.argv.slice(2);

  if (args.length < 3) {
    console.error('Usage: npm run dev -- <owner> <repo> <prNumber>');
    console.error('Example: npm run dev -- octocat Hello-World 1');
    process.exit(1);
  }

  const [owner, repo, prNumberStr] = args;

  // Validate PR number is a positive integer
  const prNumber = parseInt(prNumberStr, 10);
  if (Number.isNaN(prNumber) || prNumber <= 0) {
    console.error('Error: PR number must be a valid positive integer');
    console.error(`Received: ${prNumberStr}`);
    process.exit(1);
  }

  return { owner, repo, prNumber };
}

/**
 * Validate authentication configuration
 */
function validateAuthentication(): void {
  const hasAnthropicKey = !!process.env.ANTHROPIC_API_KEY;
  const hasAWSKeys =
    !!process.env.AWS_ACCESS_KEY_ID &&
    !!process.env.AWS_SECRET_ACCESS_KEY;

  if (!hasAnthropicKey && !hasAWSKeys) {
    console.error('Error: No authentication configured');
    console.error('Please set either:');
    console.error('  - ANTHROPIC_API_KEY (for Anthropic API)');
    console.error('  - AWS_ACCESS_KEY_ID + AWS_SECRET_ACCESS_KEY (for AWS Bedrock)');
    console.error('\nSee .env.example for configuration details');
    process.exit(1);
  }

  if (hasAnthropicKey) {
    logger.info('Using Anthropic API for authentication');
  } else if (hasAWSKeys) {
    const region = process.env.AWS_REGION;
    if (!region) {
      console.error('Error: AWS_REGION is required when using AWS credentials');
      process.exit(1);
    }
    logger.info('Using AWS Bedrock for authentication', { region });
  }
}

/**
 * Validate model configuration
 */
function validateModel(): void {
  const model = process.env.ANTHROPIC_MODEL;

  if (!model) {
    console.error('Error: ANTHROPIC_MODEL environment variable is required');
    console.error('Examples:');
    console.error('  - For Anthropic API: claude-opus-4.5-20250805');
    console.error('  - For AWS Bedrock: anthropic.claude-3-opus-20240229-v1:0');
    console.error('\nSet in .env file or as environment variable');
    process.exit(1);
  }

  logger.info('Using model', { model });
}

/**
 * Main application logic
 */
async function main(): Promise<void> {
  try {
    logger.info('='.repeat(60));
    logger.info('Enterprise Multi-Agent Code Review System');
    logger.info('='.repeat(60));

    // Validate arguments
    logger.info('Validating command-line arguments');
    const { owner, repo, prNumber } = parseArguments();
    logger.info('Arguments validated', { owner, repo, prNumber });

    // Validate authentication
    logger.info('Validating authentication configuration');
    validateAuthentication();

    // Validate model
    logger.info('Validating model configuration');
    validateModel();

    // Create orchestrator and run review
    logger.info('Initializing orchestrator');
    const orchestrator = new Orchestrator();

    logger.info(`Starting review of ${owner}/${repo}#${prNumber}`);
    const report = await orchestrator.reviewPullRequest(owner, repo, prNumber);

    // Generate reports in all formats
    logger.info('Generating reports');
    const reportGenerator = new ReportGenerator('./reports');
    const { jsonPath, mdPath, htmlPath } = await reportGenerator.generate(report);

    // Success output
    logger.info('='.repeat(60));
    logger.info('✅ Code review completed successfully');
    logger.info('='.repeat(60));
    logger.info('Generated reports:');
    logger.info(`  📄 JSON: ${jsonPath}`);
    logger.info(`  📝 Markdown: ${mdPath}`);
    logger.info(`  🌐 HTML: ${htmlPath}`);
    logger.info(`\nOverall Score: ${report.overallScore}/100`);
    logger.info(`Summary: ${report.summary}`);
    logger.info('='.repeat(60));
  } catch (error) {
    if (error instanceof ReviewError) {
      console.error(`\n❌ Review Error [${error.code}]: ${error.message}`);
      if (error.details) {
        console.error('Details:', JSON.stringify(error.details, null, 2));
      }
    } else {
      const message = error instanceof Error ? error.message : 'Unknown error';
      console.error(`\n❌ Error: ${message}`);
      if (error instanceof Error && error.stack) {
        logger.error('Stack trace', { stack: error.stack });
      }
    }
    process.exit(1);
  }
}

// Run the application
main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
