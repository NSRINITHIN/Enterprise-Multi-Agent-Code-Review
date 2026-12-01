# Quick Start Guide

Get up and running with the Enterprise Multi-Agent Code Review System in 5 minutes.

## Prerequisites

- Node.js 18+ installed
- npm or yarn
- GitHub account with personal access token
- Anthropic API key OR AWS Bedrock access

## Step 1: Clone and Install (2 min)

```bash
git clone https://github.com/NSRINITHIN/Enterprise-Multi-Agent-Code-Review.git
cd Enterprise-Multi-Agent-Code-Review
npm install
```

## Step 2: Configure Credentials (2 min)

```bash
cp .env.example .env
```

**Edit `.env` with your credentials:**

```env
# Required: Anthropic API key
ANTHROPIC_API_KEY=sk-ant-...

# Required: Claude model
ANTHROPIC_MODEL=claude-opus-4.5-20250805

# Required: GitHub token
GITHUB_TOKEN=ghp_...
```

**To get credentials:**

1. **Anthropic API Key**:
   - Visit https://console.anthropic.com/
   - Create new API key
   - Copy key to `.env`

2. **GitHub Token**:
   - Go to https://github.com/settings/tokens
   - Click "Generate new token"
   - Select `repo` scope
   - Copy token to `.env`

3. **GitHub Model** (optional, for AWS Bedrock):
   ```env
   AWS_ACCESS_KEY_ID=AKIA...
   AWS_SECRET_ACCESS_KEY=...
   AWS_REGION=us-east-1
   ```

## Step 3: Test Installation (1 min)

```bash
npm test
```

You should see all tests passing ✅

## Step 4: Run Your First Analysis

```bash
npm run dev -- octocat Hello-World 1
```

**Expected output:**
```
============================================================
Enterprise Multi-Agent Code Review System
============================================================
Arguments validated { owner: 'octocat', repo: 'Hello-World', prNumber: 1 }
Using Anthropic API for authentication
Using model claude-opus-4.5-20250805
Initializing orchestrator
Starting review of octocat/Hello-World#1
Generating reports
============================================================
✅ Code review completed successfully
============================================================
Generated reports:
  📄 JSON: ./reports/octocat_Hello-World_1.json
  📝 Markdown: ./reports/octocat_Hello-World_1.md
  🌐 HTML: ./reports/octocat_Hello-World_1.html

Overall Score: 85/100
Summary: Well-structured code with good practices
============================================================
```

## Step 5: View Your Report

Three report files have been generated:

- **`reports/octocat_Hello-World_1.json`** - Structured data for integration
- **`reports/octocat_Hello-World_1.md`** - View in any text editor
- **`reports/octocat_Hello-World_1.html`** - Open in web browser

## Analyze Your Own PR

```bash
npm run dev -- <OWNER> <REPO> <PR_NUMBER>
```

**Examples:**

```bash
# Analyze a specific PR
npm run dev -- microsoft vscode 123

# Analyze TypeScript PR
npm run dev -- torvalds linux 45678

# Your own repository
npm run dev -- your-username your-repo 1
```

## Understanding the Reports

### Overall Score (0-100)
- **90-100**: Excellent - Production ready
- **70-89**: Good - Minor improvements needed
- **50-69**: Fair - Several issues to address
- **Below 50**: Poor - Significant work required

### Three Analysis Areas

1. **Code Quality** (40% weight)
   - Security vulnerabilities
   - Performance issues
   - Maintainability concerns

2. **Test Coverage** (35% weight)
   - Missing tests
   - Untested edge cases
   - Assertion quality

3. **Refactoring** (25% weight)
   - Modernization opportunities
   - Design pattern improvements
   - Code clarity enhancements

## Common Commands

```bash
# Build TypeScript
npm run build

# Run tests
npm test

# View test coverage
npm test -- --coverage

# Clean build artifacts
npm run clean
```

## Troubleshooting

### "ANTHROPIC_API_KEY not found"
```bash
# Check if .env file exists
ls -la .env

# Make sure you've set the key
cat .env | grep ANTHROPIC_API_KEY
```

### "GITHUB_TOKEN not found"
```bash
# Verify GitHub token is in .env
grep GITHUB_TOKEN .env

# Token must start with "ghp_"
```

### "Invalid model specified"
Use one of these models:
- `claude-opus-4.5-20250805` (Anthropic API)
- `claude-sonnet-4-20250514` (Anthropic API)

### "PR not found"
Make sure:
1. Owner/repo are correct (case-sensitive)
2. PR number exists
3. Repository is public (GitHub token can't access private PRs without permission)

### Tests failing
```bash
# Clean and reinstall
rm -rf node_modules package-lock.json
npm install

# Run tests again
npm test
```

## Next Steps

1. **Review the Architecture**: Read `IMPLEMENTATION_GUIDE.md` for detailed component information

2. **Understand Each Agent**:
   - Code Quality: `src/agents/code-quality-analyzer.ts`
   - Test Coverage: `src/agents/test-coverage-analyzer.ts`
   - Refactoring: `src/agents/refactoring-suggester.ts`

3. **Customize Prompts**: Edit prompt templates in `src/prompts/` to focus on specific issues

4. **Adjust Rate Limits**: Configure in `.env` for your API tier:
   ```env
   MAX_REQUESTS_PER_MINUTE=20
   MAX_TOKENS_PER_MINUTE=60000
   MAX_CONCURRENT_REQUESTS=3
   ```

5. **Monitor Logs**: Use logger to debug:
   ```bash
   # Logs already show key information
   # Check for detailed logs in console output
   ```

## System Architecture (Simple Overview)

```
Your PR on GitHub
        ↓
    Orchestrator Agent
    (Main Coordinator)
        ↓
    ┌───┬───┬───┐
    ↓   ↓   ↓
  Code Quality  Test Coverage  Refactoring
  Analyzer      Analyzer       Suggester
    ↓   ↓   ↓
    └───┴───┴───┘
        ↓
   Aggregated Results
        ↓
   Three Report Formats
   (JSON, Markdown, HTML)
```

## Tips for Best Results

1. **Analyze recent PRs** - More context available for analysis
2. **Use clear commit messages** - Helps agents understand intent
3. **Keep PRs focused** - Better analysis of specific changes
4. **Check HTML reports** - Most readable for stakeholders
5. **Use JSON reports** - For integration with CI/CD systems

## Support

- **Installation Issues**: Check `README.md` for detailed setup
- **Implementation Details**: See `IMPLEMENTATION_GUIDE.md`
- **Rubric Verification**: Review `RUBRIC_CHECKLIST.md`
- **API Documentation**: Visit https://docs.anthropic.com/

## What's Next?

The system is ready to:
- ✅ Analyze GitHub pull requests
- ✅ Provide comprehensive code reviews
- ✅ Generate actionable recommendations
- ✅ Create multiple report formats
- ✅ Handle errors gracefully
- ✅ Respect rate limits

Enjoy using your Enterprise Multi-Agent Code Review System! 🚀

---

**Have questions?** Check the README or IMPLEMENTATION_GUIDE for more details.
