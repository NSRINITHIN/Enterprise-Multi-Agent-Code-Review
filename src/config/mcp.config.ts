/**
 * MCP Server Configuration
 *
 * Configures Model Context Protocol servers for GitHub and ESLint integration.
 * These servers enable the orchestrator to interact with external tools.
 */

export interface MCPServerConfig {
  type: string;
  command: string;
  args: string[];
  env?: Record<string, string>;
}

/**
 * GitHub MCP Server Configuration
 *
 * Enables:
 * - Fetching pull request data
 * - Reading file contents
 * - Getting repository information
 *
 * @see https://github.com/modelcontextprotocol/servers/tree/main/src/github
 */
export const getGitHubMCPConfig = (): MCPServerConfig => {
  const githubToken = process.env.GITHUB_TOKEN;

  if (!githubToken) {
    throw new Error('GITHUB_TOKEN environment variable is required for GitHub MCP server');
  }

  return {
    type: 'stdio',
    command: 'npx',
    args: [
      '-y',
      '@modelcontextprotocol/server-github',
    ],
    env: {
      GITHUB_PERSONAL_ACCESS_TOKEN: githubToken,
    },
  };
};

/**
 * ESLint MCP Server Configuration
 *
 * Enables:
 * - Linting JavaScript/TypeScript code
 * - Getting linting rules and recommendations
 *
 * @see https://github.com/modelcontextprotocol/servers/tree/main/src/eslint
 */
export const getESLintMCPConfig = (): MCPServerConfig => {
  return {
    type: 'stdio',
    command: 'npx',
    args: [
      '-y',
      '@modelcontextprotocol/server-eslint',
    ],
  };
};

/**
 * Get all MCP server configurations
 */
export const getMCPServerConfigs = (): Record<string, MCPServerConfig> => {
  return {
    github: getGitHubMCPConfig(),
    eslint: getESLintMCPConfig(),
  };
};

export default {
  getGitHubMCPConfig,
  getESLintMCPConfig,
  getMCPServerConfigs,
};
