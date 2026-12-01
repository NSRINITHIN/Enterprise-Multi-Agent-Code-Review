/**
 * Schema Validation Tests
 *
 * Tests for Zod schemas used throughout the application.
 */

import { describe, it, expect } from 'vitest';
import { zodToJsonSchema } from 'zod-to-json-schema';
import {
  CodeQualityResultSchema,
  TestCoverageResultSchema,
  RefactoringResultSchema,
  ReviewReportSchema,
  SeveritySchema,
} from '../src/types/index.js';

describe('Severity Schema', () => {
  it('should accept valid severity values', () => {
    expect(() => SeveritySchema.parse('high')).not.toThrow();
    expect(() => SeveritySchema.parse('medium')).not.toThrow();
    expect(() => SeveritySchema.parse('low')).not.toThrow();
  });

  it('should reject invalid severity values', () => {
    expect(() => SeveritySchema.parse('critical')).toThrow();
    expect(() => SeveritySchema.parse('info')).toThrow();
  });
});

describe('Code Quality Result Schema', () => {
  it('should accept valid code quality data', () => {
    const validData = {
      overallScore: 85,
      issues: [
        {
          file: 'src/index.ts',
          line: 10,
          severity: 'high',
          type: 'security',
          description: 'SQL injection vulnerability',
          suggestion: 'Use parameterized queries',
        },
      ],
      summary: 'Code has security issues',
      highlights: ['Good error handling'],
    };

    const result = CodeQualityResultSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  it('should reject data with invalid score', () => {
    const invalidData = {
      overallScore: 150, // Score > 100
      issues: [],
      summary: 'Test',
      highlights: [],
    };

    const result = CodeQualityResultSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });

  it('should reject data with missing required fields', () => {
    const invalidData = {
      overallScore: 85,
      // Missing: issues, summary, highlights
    };

    const result = CodeQualityResultSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });

  it('should accept empty issues array', () => {
    const validData = {
      overallScore: 95,
      issues: [],
      summary: 'No issues found',
      highlights: [],
    };

    const result = CodeQualityResultSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });
});

describe('Test Coverage Result Schema', () => {
  it('should accept valid test coverage data', () => {
    const validData = {
      estimatedCoverage: 75,
      currentGaps: ['Error handling not tested'],
      suggestions: [
        {
          file: 'src/api.ts',
          testType: 'unit',
          description: 'Test error handling',
          priority: 'high',
          estimatedCoverage: 10,
        },
      ],
      summary: 'Coverage is good but needs edge cases',
      riskLevel: 'low',
    };

    const result = TestCoverageResultSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  it('should reject invalid risk level', () => {
    const invalidData = {
      estimatedCoverage: 50,
      currentGaps: [],
      suggestions: [],
      summary: 'Test',
      riskLevel: 'critical', // Invalid risk level
    };

    const result = TestCoverageResultSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });

  it('should validate test type enum', () => {
    const validData = {
      estimatedCoverage: 60,
      currentGaps: [],
      suggestions: [
        {
          file: 'src/test.ts',
          testType: 'integration',
          description: 'Integration test',
          priority: 'medium',
          estimatedCoverage: 20,
        },
      ],
      summary: 'Test',
      riskLevel: 'medium',
    };

    const result = TestCoverageResultSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });
});

describe('Refactoring Result Schema', () => {
  it('should accept valid refactoring data', () => {
    const validData = {
      opportunities: [
        {
          currentCode: 'var x = 1;',
          suggestedCode: 'const x = 1;',
          file: 'src/old.ts',
          line: 5,
          category: 'modernization',
          priority: 'low',
          explanation: 'Use const instead of var',
          impact: 'Better scoping',
        },
      ],
      summary: 'Some modernization opportunities',
      estimatedEffort: 'low',
      overallImprovementScore: 30,
    };

    const result = RefactoringResultSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  it('should validate category enum', () => {
    const validData = {
      opportunities: [
        {
          currentCode: 'code',
          suggestedCode: 'better code',
          file: 'src/file.ts',
          line: 1,
          category: 'design-pattern',
          priority: 'medium',
          explanation: 'Apply factory pattern',
          impact: 'Better structure',
        },
      ],
      summary: 'Refactoring opportunities',
      estimatedEffort: 'medium',
      overallImprovementScore: 50,
    };

    const result = RefactoringResultSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  it('should reject invalid effort level', () => {
    const invalidData = {
      opportunities: [],
      summary: 'Test',
      estimatedEffort: 'extreme', // Invalid
      overallImprovementScore: 50,
    };

    const result = RefactoringResultSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });
});

describe('Review Report Schema', () => {
  it('should accept complete valid review report', () => {
    const validReport = {
      prNumber: 123,
      repository: 'owner/repo',
      timestamp: new Date().toISOString(),
      codeQuality: {
        overallScore: 80,
        issues: [],
        summary: 'Good quality',
        highlights: ['Well structured'],
      },
      testCoverage: {
        estimatedCoverage: 70,
        currentGaps: [],
        suggestions: [],
        summary: 'Good coverage',
        riskLevel: 'low',
      },
      refactoring: {
        opportunities: [],
        summary: 'No major refactoring needed',
        estimatedEffort: 'low',
        overallImprovementScore: 20,
      },
      overallScore: 75,
      summary: 'Well-written code with good test coverage',
      recommendations: ['Add type safety', 'Improve error handling'],
    };

    const result = ReviewReportSchema.safeParse(validReport);
    expect(result.success).toBe(true);
  });

  it('should validate overall score range', () => {
    const invalidReport = {
      prNumber: 123,
      repository: 'owner/repo',
      timestamp: new Date().toISOString(),
      codeQuality: {
        overallScore: 50,
        issues: [],
        summary: 'Test',
        highlights: [],
      },
      testCoverage: {
        estimatedCoverage: 50,
        currentGaps: [],
        suggestions: [],
        summary: 'Test',
        riskLevel: 'medium',
      },
      refactoring: {
        opportunities: [],
        summary: 'Test',
        estimatedEffort: 'low',
        overallImprovementScore: 25,
      },
      overallScore: 150, // Invalid: > 100
      summary: 'Test',
      recommendations: [],
    };

    const result = ReviewReportSchema.safeParse(invalidReport);
    expect(result.success).toBe(false);
  });
});

describe('Zod to JSON Schema Conversion', () => {
  it('should convert CodeQualityResultSchema to valid JSON schema', () => {
    const jsonSchema = zodToJsonSchema(CodeQualityResultSchema);
    expect(jsonSchema).toBeDefined();
    expect(jsonSchema.type).toBe('object');
    expect(jsonSchema.properties).toBeDefined();
  });

  it('should convert ReviewReportSchema to valid JSON schema', () => {
    const jsonSchema = zodToJsonSchema(ReviewReportSchema);
    expect(jsonSchema).toBeDefined();
    expect(jsonSchema.type).toBe('object');
    expect(jsonSchema.required).toContain('prNumber');
    expect(jsonSchema.required).toContain('repository');
    expect(jsonSchema.required).toContain('overallScore');
  });

  it('should mark required properties correctly', () => {
    const jsonSchema = zodToJsonSchema(CodeQualityResultSchema);
    expect(jsonSchema.required).toContain('overallScore');
    expect(jsonSchema.required).toContain('issues');
    expect(jsonSchema.required).toContain('summary');
  });
});

describe('Edge Cases', () => {
  it('should accept boundary values (score of 0)', () => {
    const validData = {
      overallScore: 0,
      issues: [],
      summary: 'Critical issues',
      highlights: [],
    };

    const result = CodeQualityResultSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  it('should accept boundary values (score of 100)', () => {
    const validData = {
      overallScore: 100,
      issues: [],
      summary: 'Perfect code',
      highlights: ['Everything'],
    };

    const result = CodeQualityResultSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  it('should handle empty recommendations array', () => {
    const validReport = {
      prNumber: 1,
      repository: 'owner/repo',
      timestamp: new Date().toISOString(),
      codeQuality: {
        overallScore: 100,
        issues: [],
        summary: 'Perfect',
        highlights: ['All good'],
      },
      testCoverage: {
        estimatedCoverage: 100,
        currentGaps: [],
        suggestions: [],
        summary: 'Full coverage',
        riskLevel: 'low',
      },
      refactoring: {
        opportunities: [],
        summary: 'No refactoring needed',
        estimatedEffort: 'low',
        overallImprovementScore: 0,
      },
      overallScore: 100,
      summary: 'Perfect PR',
      recommendations: [],
    };

    const result = ReviewReportSchema.safeParse(validReport);
    expect(result.success).toBe(true);
  });
});
