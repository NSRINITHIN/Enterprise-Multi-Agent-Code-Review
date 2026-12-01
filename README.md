# Enterprise Multi-Agent Code Review System

A sophisticated multi-agent code review system using Claude AI and the Model Context Protocol (MCP). This system analyzes GitHub pull requests using three specialized AI agents working in coordination.

## 🎯 Overview

The system leverages Claude's Agent SDK to orchestrate three specialized subagents:

1. **Code Quality Analyzer** - Identifies security vulnerabilities, performance issues, and maintainability concerns
2. **Test Coverage Analyzer** - Evaluates test completeness and suggests specific test cases
3. **Refactoring Suggester** - Identifies modernization opportunities and design pattern improvements

Each agent uses MCP to interact with GitHub and ESLint for real-time code analysis.

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│          Orchestrator (Main Agent)                      │
│  - Fetches PR data via GitHub MCP                       │
│  - Coordinates three subagents                          │
│  - Aggregates results into ReviewReport                 │
└─────────────────────────────────────────────────────────┘
         ↓          ↓            ↓
    ┌────────┬──────────┬─────────────┐
    │        │          │             │
    ↓        ↓          ↓             ↓
  GitHub   ESLint   Skill 1      Skill 2
   MCP      MCP     (Security)  (Best Practices)
```

## 📋 Key Features

- **Multi-Agent Coordination**: Three specialized agents analyze different aspects of code
- **Structured Output**: Zod-validated JSON schemas ensure consistent, parseable results
- **MCP Integration**: GitHub and ESLint MCP servers for external tool access
- **Production Ready**: Error handling, retry logic, rate limiting
- **Multiple Report Formats**: JSON, Markdown, and HTML reports
- **CLI Application**: User-friendly command-line interface with validation
- **Comprehensive Testing**: Unit tests for all schemas and utilities

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn
- GitHub Personal Access Token (for GitHub MCP)
- Anthropic API Key or AWS Bedrock credentials

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/NSRINITHIN/Enterprise-Multi-Agent-Code-Review.git
   cd Enterprise-Multi-Agent-Code-Review
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```

   Edit `.env` with your credentials:
   ```env
   ANTHROPIC_API_KEY=your_anthropic_api_key_here
   ANTHROPIC_MODEL=claude-opus-4.5-20250805
   GITHUB_TOKEN=your_github_personal_access_token_here
   ```

### Usage

#### Analyze a Pull Request

```bash
npm run dev -- <owner> <repo> <prNumber>
```

**Example:**
```bash
npm run dev -- octocat Hello-World 1
```

This will:
1. Fetch the PR details from GitHub
2. Invoke all three subagents for analysis
3. Generate three report formats in `./reports/`:
   - `{owner}_{repo}_{pr}.json` - Structured JSON report
   - `{owner}_{repo}_{pr}.md` - Markdown report
   - `{owner}_{repo}_{pr}.html` - HTML report

#### Run Tests

```bash
npm test
```

#### Build TypeScript

```bash
npm run build
```

## 📊 Report Formats

### JSON Report
Complete structured data with all findings:
```json
{
  "prNumber": 1,
  "repository": "octocat/Hello-World",
  "timestamp": "2024-12-01T13:33:00Z",
  "codeQuality": { ... },
  "testCoverage": { ... },
  "refactoring": { ... },
  "overallScore": 82,
  "summary": "..."
}
```

### Markdown Report
Human-readable format with:
- Overall score and summary
- Detailed issue lists with file locations
- Test coverage gaps and suggestions
- Refactoring opportunities with priority
- Final recommendations

### HTML Report
Formatted web-viewable report with:
- Color-coded severity indicators
- Score visualization with progress bars
- Interactive sections for each analysis type
- Professional styling

## 🔧 Configuration

### Environment Variables

```env
# Anthropic API
ANTHROPIC_API_KEY=<your-api-key>
ANTHROPIC_MODEL=claude-opus-4.5-20250805

# GitHub Integration
GITHUB_TOKEN=<your-token>

# Rate Limiting
MAX_REQUESTS_PER_MINUTE=30
MAX_TOKENS_PER_MINUTE=90000
MAX_CONCURRENT_REQUESTS=5

# Retry Configuration
MAX_RETRIES=3
INITIAL_RETRY_DELAY_MS=1000
```

### Models

**Anthropic API:**
```
claude-opus-4.5-20250805
claude-sonnet-4-20250514
```

**AWS Bedrock:**
```
anthropic.claude-3-opus-20240229-v1:0
```

## 📁 Project Structure

```
enterprise-code-review/
├── src/
│   ├── agents/                 # Subagent definitions
│   │   ├── code-quality-analyzer.ts
│   │   ├── test-coverage-analyzer.ts
│   │   ├── refactoring-suggester.ts
│   │   └── index.ts
│   ├── config/                 # MCP configuration
│   │   └── mcp.config.ts
│   ├── prompts/                # Agent prompt templates
│   │   ├── orchestrator.prompt.ts
│   │   ├── code-quality-analyzer.prompt.ts
│   │   ├── test-coverage-analyzer.prompt.ts
│   │   ├── refactoring-suggester.prompt.ts
│   │   └── index.ts
│   ├── types/                  # Zod schemas
│   │   └── index.ts
│   ├── utils/                  # Utilities
│   │   ├── error-handler.ts    # Retry with exponential backoff
│   │   ├── rate-limiter.ts     # Token bucket rate limiting
│   │   ├── logger.ts
│   │   ├── report-generator.ts
│   │   └── index.ts
│   ├── orchestrator.ts         # Main coordination logic
│   └── main.ts                 # CLI entry point
├── tests/
│   └── schemas.test.ts         # Schema validation tests
├── reports/                    # Generated reports
├── .claude/
│   └── skills/                 # Claude skills
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
```

## 🧪 Testing

### Run All Tests
```bash
npm test
```

### Run Tests with UI
```bash
npm test -- --ui
```

### Test Coverage
```bash
npm test -- --coverage
```

## 🔐 Security

- **No Hardcoded Secrets**: All credentials loaded from environment variables
- **Input Validation**: Command-line arguments and environment variables validated
- **Error Handling**: Comprehensive error handling with meaningful messages
- **Rate Limiting**: Prevents API throttling with sliding window implementation
- **Retry Logic**: Exponential backoff with jitter for resilience

## 🤝 Integration

### GitHub MCP Server

The system uses the official GitHub MCP server to:
- Fetch pull request metadata
- Read file contents
- Access repository information

### ESLint MCP Server

Provides linting analysis for JavaScript/TypeScript code.

### Claude Skills

Agents leverage Claude Skills for specialized domain knowledge:
- `security-analysis` - Security vulnerability detection
- `javascript-best-practices` - JavaScript patterns and practices
- `code-review-best-practices` - General code review guidelines

## 📈 Performance Considerations

- **Rate Limiting**: Configurable limits prevent API throttling
- **Timeout Protection**: Operations timeout after 30 seconds to prevent hanging
- **Retry Logic**: Exponential backoff handles transient failures
- **Sliding Window**: Smooth rate limiting vs. fixed time buckets

## 🐛 Troubleshooting

### "ANTHROPIC_API_KEY not found"
Solution: Set the environment variable in `.env` or export it:
```bash
export ANTHROPIC_API_KEY=your_key
```

### "GITHUB_TOKEN not found"
Solution: Create a personal access token and add to `.env`:
1. Go to GitHub → Settings → Developer settings → Personal access tokens
2. Generate new token with `repo` scope
3. Add to `.env` as `GITHUB_TOKEN=token`

### "Invalid model specified"
Solution: Use a valid model identifier:
- For Anthropic API: `claude-opus-4.5-20250805`
- For AWS Bedrock: `anthropic.claude-3-opus-20240229-v1:0`

### "Rate limit exceeded"
Solution: Adjust rate limiting configuration in `.env`:
```env
MAX_REQUESTS_PER_MINUTE=20
MAX_TOKENS_PER_MINUTE=60000
MAX_CONCURRENT_REQUESTS=3
```

## 📚 Documentation

### Agents

Each agent has a specific purpose and prompt template:

- **Code Quality Analyzer**: `src/agents/code-quality-analyzer.ts`
  - Analyzes security, performance, maintainability
  - Returns `CodeQualityResult`

- **Test Coverage Analyzer**: `src/agents/test-coverage-analyzer.ts`
  - Estimates coverage and identifies gaps
  - Returns `TestCoverageResult`

- **Refactoring Suggester**: `src/agents/refactoring-suggester.ts`
  - Identifies modernization opportunities
  - Returns `RefactoringResult`

### Schemas

All data is validated using Zod schemas in `src/types/index.ts`:

- `CodeQualityResultSchema`
- `TestCoverageResultSchema`
- `RefactoringResultSchema`
- `ReviewReportSchema`

### Utilities

- **error-handler.ts**: `withRetry()`, `withTimeout()`, `withRetryAndTimeout()`
- **rate-limiter.ts**: Token bucket rate limiting with sliding window
- **logger.ts**: Structured logging with levels
- **report-generator.ts**: Multi-format report generation

## 🎓 Example Workflow

1. **Trigger Analysis**
   ```bash
   npm run dev -- udacity cd14715-simple-todo-app 1
   ```

2. **Orchestrator Fetches PR**
   - Connects to GitHub via MCP
   - Retrieves PR #1 details

3. **Agents Analyze**
   - Code Quality Analyzer: Checks for security/performance issues
   - Test Coverage Analyzer: Evaluates test completeness
   - Refactoring Suggester: Identifies improvements

4. **Orchestrator Aggregates**
   - Combines results from all agents
   - Calculates overall score
   - Generates recommendations

5. **Reports Generated**
   - `reports/udacity_cd14715-simple-todo-app_1.json`
   - `reports/udacity_cd14715-simple-todo-app_1.md`
   - `reports/udacity_cd14715-simple-todo-app_1.html`

## 📄 License

This project is provided as part of the Udacity AI Engineering course.

## 🤖 Built With

- [Claude AI](https://www.anthropic.com/claude)
- [Claude Agent SDK](https://github.com/anthropics/anthropic-sdk-python)
- [Model Context Protocol](https://modelcontextprotocol.io)
- [TypeScript](https://www.typescriptlang.org/)
- [Zod](https://zod.dev/)
- [Vitest](https://vitest.dev/)

## 📞 Support

For issues and questions:
1. Check the [Troubleshooting](#troubleshooting) section
2. Review [Configuration](#-configuration) guide
3. Check environment variables are set correctly
4. Run tests to verify setup: `npm test`

---

**Version**: 1.0.0
**Last Updated**: December 1, 2024