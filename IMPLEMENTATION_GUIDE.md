# Implementation Guide

This document provides a comprehensive overview of the Enterprise Multi-Agent Code Review System implementation.

## Project Overview

The system consists of a main orchestrator agent that coordinates three specialized subagents to perform comprehensive code reviews on GitHub pull requests. The orchestrator uses the Claude Agent SDK with Model Context Protocol (MCP) servers to interact with external systems.

## Architecture Components

### 1. MCP Configuration (`src/config/mcp.config.ts`)

Configures two MCP servers:

**GitHub MCP Server**
- Fetches pull request details
- Reads file contents
- Accesses repository information
- Authentication: `GITHUB_TOKEN` environment variable

**ESLint MCP Server**
- Provides linting analysis
- Identifies code style issues
- Validates code quality rules

### 2. Agent Definitions (`src/agents/`)

Three specialized subagent definitions:

#### Code Quality Analyzer (`code-quality-analyzer.ts`)
- **Purpose**: Security, performance, and maintainability analysis
- **Tools**: GitHub MCP, ESLint MCP, Skill tool
- **Output**: `CodeQualityResult`
- **Focus Areas**:
  - Security vulnerabilities (SQL injection, XSS, auth flaws)
  - Performance issues (N+1 queries, inefficient algorithms)
  - Code maintainability concerns
  - Best practices violations

#### Test Coverage Analyzer (`test-coverage-analyzer.ts`)
- **Purpose**: Evaluate test completeness
- **Tools**: GitHub MCP
- **Output**: `TestCoverageResult`
- **Focus Areas**:
  - Identifying coverage gaps
  - Suggesting specific test cases
  - Assessing assertion quality
  - Identifying untested edge cases

#### Refactoring Suggester (`refactoring-suggester.ts`)
- **Purpose**: Identify improvement opportunities
- **Tools**: GitHub MCP
- **Output**: `RefactoringResult`
- **Focus Areas**:
  - Code modernization
  - Design pattern improvements
  - Code clarity enhancements
  - Performance optimizations

### 3. Prompts (`src/prompts/`)

Targeted prompt templates for each agent:

#### Orchestrator Prompt (`orchestrator.prompt.ts`)
- Instructs the main agent to:
  1. Fetch PR data using GitHub MCP
  2. Invoke all three subagents
  3. Aggregate results
  4. Calculate overall score
  5. Generate recommendations

#### Subagent Prompts
Each subagent has a detailed prompt that:
- Specifies the analysis focus
- Defines severity levels
- Provides output format requirements
- References Zod schemas
- Includes evaluation criteria

### 4. Zod Schemas (`src/types/index.ts`)

Type-safe data structures with validation:

```typescript
// Individual result schemas
- CodeQualityResultSchema
- TestCoverageResultSchema
- RefactoringResultSchema

// Aggregated report
- ReviewReportSchema

// Supporting types
- SeveritySchema: 'high' | 'medium' | 'low'
- ReviewError: Custom error type with error codes
```

### 5. Orchestrator (`src/orchestrator.ts`)

Main coordination logic using Claude Agent SDK:

```typescript
class Orchestrator {
  async reviewPullRequest(owner, repo, prNumber): Promise<ReviewReport>
}
```

**Workflow**:
1. Create Anthropic client
2. Convert ReviewReportSchema to JSON schema
3. Send request with orchestrator prompt
4. Parse and validate response
5. Return structured ReviewReport

### 6. Utilities

#### Error Handler (`src/utils/error-handler.ts`)
- `withRetry()`: Exponential backoff with jitter
  - Configurable max retries
  - Backoff multiplier
  - Max delay cap
  - Random jitter to prevent thundering herd

- `withTimeout()`: Promise.race timeout wrapper
  - Configurable timeout duration
  - Rejects with ReviewError on timeout

- `withRetryAndTimeout()`: Combined wrapper

#### Rate Limiter (`src/utils/rate-limiter.ts`)
Token bucket algorithm with sliding window:

- `acquire()`: Main entry point
  - Wait for concurrent slot
  - Wait for rate limit
  - Record request
  - Increment active count

- `canProceed()`: Check if request can proceed
  - Prunes old records (>60 seconds)
  - Checks three limits:
    - Concurrent requests
    - Requests per minute
    - Tokens per minute

- `waitForSlot()`: Wait for concurrent capacity
- `waitForRateLimit()`: Wait for rate limit availability
- `release()`: Free up resources and process queue

#### Logger (`src/utils/logger.ts`)
Structured logging with levels:
- DEBUG
- INFO
- WARN
- ERROR

#### Report Generator (`src/utils/report-generator.ts`)
Generates reports in three formats:

**JSON**: Complete structured data
```json
{
  "prNumber": number,
  "repository": string,
  "timestamp": string,
  "codeQuality": CodeQualityResult,
  "testCoverage": TestCoverageResult,
  "refactoring": RefactoringResult,
  "overallScore": number,
  "summary": string,
  "recommendations": string[]
}
```

**Markdown**: Human-readable format with sections

**HTML**: Web-viewable report with styling

### 7. CLI Application (`src/main.ts`)

Entry point with comprehensive validation:

**Argument Validation**:
- Requires 3 arguments: owner, repo, prNumber
- Validates PR number is positive integer
- Provides helpful usage messages

**Authentication Validation**:
- Checks for ANTHROPIC_API_KEY OR AWS credentials
- Verifies AWS_REGION if using AWS
- Logs authentication method

**Model Validation**:
- Ensures ANTHROPIC_MODEL is set
- Provides examples for both Anthropic API and AWS Bedrock

**Workflow**:
1. Parse and validate arguments
2. Load and validate environment
3. Create Orchestrator instance
4. Run reviewPullRequest()
5. Generate reports
6. Output success message

### 8. Testing (`tests/schemas.test.ts`)

Comprehensive test suite with Vitest:

**Test Coverage**:
- Valid data acceptance for each schema
- Invalid data rejection
- Edge cases (boundary values, empty arrays)
- JSON schema generation
- Type validation for enums

**Example Test**:
```typescript
it('should accept valid code quality data', () => {
  const validData = { ... };
  const result = CodeQualityResultSchema.safeParse(validData);
  expect(result.success).toBe(true);
});
```

## Data Flow

```
User Input (CLI args)
    ↓
Validation (args, auth, model)
    ↓
Orchestrator.reviewPullRequest()
    ↓
Claude API Request with orchestrator prompt
    ↓
Main Agent fetches PR via GitHub MCP
    ↓
Main Agent invokes subagents in sequence
    ├─→ Code Quality Analyzer
    │   ├─→ GitHub MCP (fetch code)
    │   └─→ ESLint MCP (lint code)
    │
    ├─→ Test Coverage Analyzer
    │   └─→ GitHub MCP (fetch test files)
    │
    └─→ Refactoring Suggester
        └─→ GitHub MCP (fetch code)
    ↓
Main Agent aggregates results
    ↓
JSON parsed and validated against ReviewReportSchema
    ↓
ReportGenerator creates 3 formats
    ├─→ JSON file
    ├─→ Markdown file
    └─→ HTML file
    ↓
Success message with file paths
```

## Key Design Decisions

### 1. Explicit Subagent Invocation
Prompts use explicit language like "Invoke the code-quality-analyzer" rather than implicit instructions. This ensures reliable subagent invocation.

### 2. Structured Output with Zod
All outputs are validated against Zod schemas, ensuring type safety and consistent parsing across the system.

### 3. Sliding Window Rate Limiting
Token bucket with sliding window provides smooth rate limiting superior to fixed time buckets, preventing API throttling.

### 4. Exponential Backoff with Jitter
Retry logic includes jitter to prevent thundering herd problem when multiple requests fail simultaneously.

### 5. MCP for External Integration
Model Context Protocol provides standard interface to GitHub and ESLint, abstracting implementation details.

### 6. Separated Concerns
- Agents focus on analysis
- Orchestrator coordinates
- Utils handle cross-cutting concerns
- Prompts drive behavior

## Configuration

### Environment Variables

```env
# Required
ANTHROPIC_API_KEY=<key>
ANTHROPIC_MODEL=<model>
GITHUB_TOKEN=<token>

# Optional
AWS_ACCESS_KEY_ID=<key>
AWS_SECRET_ACCESS_KEY=<secret>
AWS_REGION=<region>

# Rate Limiting
MAX_REQUESTS_PER_MINUTE=30
MAX_TOKENS_PER_MINUTE=90000
MAX_CONCURRENT_REQUESTS=5

# Retry
MAX_RETRIES=3
INITIAL_RETRY_DELAY_MS=1000
```

### Models

**Anthropic API**:
- `claude-opus-4.5-20250805` (latest)
- `claude-sonnet-4-20250514`

**AWS Bedrock**:
- `anthropic.claude-3-opus-20240229-v1:0`

## Running the System

### Setup
```bash
npm install
cp .env.example .env
# Edit .env with your credentials
```

### Analyze a PR
```bash
npm run dev -- owner repo prNumber
npm run dev -- octocat Hello-World 1
```

### Run Tests
```bash
npm test
npm test -- --ui
npm test -- --coverage
```

### Build
```bash
npm run build
```

## Scoring Algorithm

Overall score calculation:
```
overallScore = (codeQuality × 0.4) +
               (testCoverage × 0.35) +
               (refactoring × 0.25)
```

Weights:
- Code Quality: 40% (critical for security/performance)
- Test Coverage: 35% (critical for reliability)
- Refactoring: 25% (improves maintainability)

## Error Handling

### ReviewError Codes
- `AUTH_FAILED`: Authentication not configured
- `API_ERROR`: API communication error
- `VALIDATION_ERROR`: Schema validation failed
- `TIMEOUT`: Operation timed out
- `RETRY_EXHAUSTED`: All retries failed
- `RATE_LIMIT`: Rate limit exceeded
- `UNKNOWN`: Unexpected error

### Retry Strategy
1. Try operation
2. If fails and retries remain:
   - Calculate exponential backoff
   - Add jitter
   - Sleep
   - Retry
3. If all retries exhausted, throw error

## Extension Points

The system is designed for extension:

### Adding New Subagents
1. Create agent definition in `src/agents/`
2. Create prompt template in `src/prompts/`
3. Create result schema in `src/types/`
4. Add to orchestrator's agents array

### Adding New Report Formats
1. Add generator method in `ReportGenerator`
2. Call from `generate()` method
3. Return file path

### Custom MCP Servers
1. Configure in `src/config/mcp.config.ts`
2. Update agent tools
3. Update orchestrator allowed tools

## Performance Characteristics

- **Cold Start**: ~5-10 seconds (MCP server startup)
- **API Call**: ~10-30 seconds (depending on PR size)
- **Report Generation**: <1 second
- **Total**: ~20-40 seconds per PR

### Optimization Opportunities
- Cache MCP server connections
- Parallel agent execution
- Incremental analysis for large PRs

## Security Considerations

1. **No Secrets in Code**: All credentials from environment
2. **Input Validation**: All CLI arguments validated
3. **Error Messages**: User-friendly, no stack traces in output
4. **API Throttling**: Rate limiter prevents abuse
5. **Timeout Protection**: Operations bounded in time

## Monitoring and Logging

Logger provides structured output:
```
2024-12-01T13:33:00Z INFO [Orchestrator] Starting PR review
2024-12-01T13:33:05Z DEBUG [Main] Report generated successfully
```

Rate limiter stats available via `getStats()`:
```javascript
{
  activeRequests: 1,
  recordedRequests: 5,
  totalTokens: 25000,
  waitingRequests: 2
}
```

## Testing Strategy

### Unit Tests
- Schema validation
- Utility functions
- Error handling

### Integration Tests (Manual)
```bash
npm run dev -- octocat Hello-World 1
```

### Expected Behavior
1. Fetches PR #1 from octocat/Hello-World
2. Analyzes code, tests, refactoring
3. Generates 3 reports
4. All reports contain populated data

## Deployment Considerations

For production deployment:

1. **Environment Setup**
   - Use secrets manager for credentials
   - Set appropriate rate limits
   - Configure logging level

2. **Monitoring**
   - Track API call latency
   - Monitor error rates
   - Alert on timeout spikes

3. **Scaling**
   - Consider caching PR data
   - Implement queue for async processing
   - Use connection pooling for MCP

4. **CI/CD**
   - Run tests on every commit
   - Build before deployment
   - Verify environment variables

## Troubleshooting Guide

| Issue | Cause | Solution |
|-------|-------|----------|
| ANTHROPIC_API_KEY not found | Missing env var | Set in .env or export |
| Auth failed | Invalid token | Verify token is correct and has repo scope |
| Rate limit errors | Limits too low | Adjust MAX_* in .env |
| Timeout errors | PR too large | Increase timeout or split analysis |
| Schema validation error | Response format wrong | Check prompt instructions |
| MCP connection failed | Server not running | Verify MCP packages installed |

---

For more information, see [README.md](README.md)
