import { supabase } from '@/integrations/supabase/client';

/**
 * Database Migration Validation Framework
 * 
 * Validates migrations before deployment to prevent:
 * - Breaking RLS policies
 * - Invalid foreign keys
 * - Missing NOT NULL constraints
 * - Performance regressions
 */

export interface ValidationResult {
  passed: boolean;
  testName: string;
  message?: string;
  severity: 'error' | 'warning' | 'info';
}

export class MigrationValidator {
  private results: ValidationResult[] = [];

  /**
   * Test 1: Verify all tables have RLS enabled
   */
  async validateRLSEnabled(): Promise<ValidationResult> {
    const query = `
      SELECT 
        schemaname,
        tablename,
        rowsecurity as rls_enabled
      FROM pg_tables
      WHERE schemaname = 'public'
        AND tablename NOT IN ('schema_migrations', 'spatial_ref_sys')
      ORDER BY tablename;
    `;

    try {
      const { data, error } = await supabase.rpc('execute_validation_query' as any, { query_text: query }) as any;
      
      if (error) throw error;
      
      const parsedData = typeof data === 'string' ? JSON.parse(data) : data;
      const tablesWithoutRLS = parsedData ? parsedData.filter((table: any) => !table.rls_enabled) : [];
      
      if (tablesWithoutRLS.length > 0) {
        return {
          passed: false,
          testName: 'RLS Enabled Check',
          message: `Tables without RLS: ${tablesWithoutRLS.map((t: any) => t.tablename).join(', ')}`,
          severity: 'error',
        };
      }
      
      return {
        passed: true,
        testName: 'RLS Enabled Check',
        message: 'All public tables have RLS enabled',
        severity: 'info',
      };
    } catch (error: any) {
      return {
        passed: false,
        testName: 'RLS Enabled Check',
        message: error.message,
        severity: 'error',
      };
    }
  }

  /**
   * Test 2: Validate foreign key constraints
   */
  async validateForeignKeys(): Promise<ValidationResult> {
    const query = `
      SELECT
        tc.table_name,
        kcu.column_name,
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name,
        rc.delete_rule,
        rc.update_rule
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
      JOIN information_schema.referential_constraints AS rc
        ON tc.constraint_name = rc.constraint_name
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_schema = 'public';
    `;

    try {
      const { data, error } = await supabase.rpc('execute_validation_query' as any, { query_text: query }) as any;
      
      if (error) throw error;
      
      const parsedData = typeof data === 'string' ? JSON.parse(data) : data;
      const invalidKeys = parsedData ? parsedData.filter((fk: any) => 
        !fk.foreign_table_name || fk.delete_rule === 'NO ACTION'
      ) : [];
      
      if (invalidKeys.length > 0) {
        return {
          passed: false,
          testName: 'Foreign Key Validation',
          message: `Found ${invalidKeys.length} foreign keys with NO ACTION delete rule`,
          severity: 'warning',
        };
      }
      
      return {
        passed: true,
        testName: 'Foreign Key Validation',
        message: `Validated ${parsedData ? parsedData.length : 0} foreign key constraints`,
        severity: 'info',
      };
    } catch (error: any) {
      return {
        passed: false,
        testName: 'Foreign Key Validation',
        message: error.message,
        severity: 'error',
      };
    }
  }

  /**
   * Test 3: Check for missing indexes on foreign keys
   */
  async validateForeignKeyIndexes(): Promise<ValidationResult> {
    const query = `
      SELECT DISTINCT
        tc.table_name,
        kcu.column_name
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_schema = 'public'
        AND NOT EXISTS (
          SELECT 1
          FROM pg_indexes
          WHERE schemaname = 'public'
            AND tablename = tc.table_name
            AND indexdef LIKE '%' || kcu.column_name || '%'
        );
    `;

    try {
      const { data, error } = await supabase.rpc('execute_validation_query' as any, { query_text: query }) as any;
      
      if (error) throw error;
      
      const parsedData = typeof data === 'string' ? JSON.parse(data) : data;
      if (parsedData && parsedData.length > 0) {
        return {
          passed: false,
          testName: 'Foreign Key Index Check',
          message: `Missing indexes on foreign keys: ${parsedData.map((d: any) => `${d.table_name}.${d.column_name}`).join(', ')}`,
          severity: 'warning',
        };
      }
      
      return {
        passed: true,
        testName: 'Foreign Key Index Check',
        message: 'All foreign keys have indexes',
        severity: 'info',
      };
    } catch (error: any) {
      return {
        passed: false,
        testName: 'Foreign Key Index Check',
        message: error.message,
        severity: 'error',
      };
    }
  }

  /**
   * Test 4: Validate NOT NULL constraints on audit columns
   */
  async validateAuditColumns(): Promise<ValidationResult> {
    const query = `
      SELECT 
        table_name,
        column_name,
        is_nullable
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND column_name IN ('created_at', 'updated_at', 'created_by')
        AND is_nullable = 'YES';
    `;

    try {
      const { data, error } = await supabase.rpc('execute_validation_query' as any, { query_text: query }) as any;
      
      if (error) throw error;
      
      const parsedData = typeof data === 'string' ? JSON.parse(data) : data;
      const criticalNullable = parsedData ? parsedData.filter((col: any) => 
        col.column_name === 'created_at' || col.column_name === 'updated_at'
      ) : [];
      
      if (criticalNullable.length > 0) {
        return {
          passed: false,
          testName: 'Audit Column Validation',
          message: `Nullable audit columns found: ${criticalNullable.map((c: any) => `${c.table_name}.${c.column_name}`).join(', ')}`,
          severity: 'warning',
        };
      }
      
      return {
        passed: true,
        testName: 'Audit Column Validation',
        message: 'Audit columns properly configured',
        severity: 'info',
      };
    } catch (error: any) {
      return {
        passed: false,
        testName: 'Audit Column Validation',
        message: error.message,
        severity: 'error',
      };
    }
  }

  /**
   * Test 5: Check for tables without primary keys
   */
  async validatePrimaryKeys(): Promise<ValidationResult> {
    const query = `
      SELECT 
        t.table_name
      FROM information_schema.tables t
      LEFT JOIN information_schema.table_constraints tc
        ON t.table_name = tc.table_name
        AND tc.constraint_type = 'PRIMARY KEY'
        AND tc.table_schema = 'public'
      WHERE t.table_schema = 'public'
        AND t.table_type = 'BASE TABLE'
        AND tc.constraint_name IS NULL
        AND t.table_name NOT IN ('schema_migrations');
    `;

    try {
      const { data, error } = await supabase.rpc('execute_validation_query' as any, { query_text: query }) as any;
      
      if (error) throw error;
      
      const parsedData = typeof data === 'string' ? JSON.parse(data) : data;
      if (parsedData && parsedData.length > 0) {
        return {
          passed: false,
          testName: 'Primary Key Check',
          message: `Tables without primary keys: ${parsedData.map((t: any) => t.table_name).join(', ')}`,
          severity: 'error',
        };
      }
      
      return {
        passed: true,
        testName: 'Primary Key Check',
        message: 'All tables have primary keys',
        severity: 'info',
      };
    } catch (error: any) {
      return {
        passed: false,
        testName: 'Primary Key Check',
        message: error.message,
        severity: 'error',
      };
    }
  }

  /**
   * Test 6: Validate RLS policies exist for all tables
   */
  async validateRLSPolicies(): Promise<ValidationResult> {
    const query = `
      SELECT 
        t.tablename,
        COUNT(p.policyname) as policy_count
      FROM pg_tables t
      LEFT JOIN pg_policies p ON t.tablename = p.tablename
      WHERE t.schemaname = 'public'
        AND t.tablename NOT IN ('schema_migrations')
      GROUP BY t.tablename
      HAVING COUNT(p.policyname) = 0;
    `;

    try {
      const { data, error } = await supabase.rpc('execute_validation_query' as any, { query_text: query }) as any;
      
      if (error) throw error;
      
      const parsedData = typeof data === 'string' ? JSON.parse(data) : data;
      if (parsedData && parsedData.length > 0) {
        return {
          passed: false,
          testName: 'RLS Policy Check',
          message: `Tables without RLS policies: ${parsedData.map((t: any) => t.tablename).join(', ')}`,
          severity: 'error',
        };
      }
      
      return {
        passed: true,
        testName: 'RLS Policy Check',
        message: 'All tables have RLS policies',
        severity: 'info',
      };
    } catch (error: any) {
      return {
        passed: false,
        testName: 'RLS Policy Check',
        message: error.message,
        severity: 'error',
      };
    }
  }

  /**
   * Execute all validation tests
   */
  async runAllTests(): Promise<ValidationResult[]> {
    this.results = [];

    this.results.push(await this.validateRLSEnabled());
    this.results.push(await this.validateForeignKeys());
    this.results.push(await this.validateForeignKeyIndexes());
    this.results.push(await this.validateAuditColumns());
    this.results.push(await this.validatePrimaryKeys());
    this.results.push(await this.validateRLSPolicies());

    return this.results;
  }

  /**
   * Get validation summary
   */
  getSummary(): {
    total: number;
    passed: number;
    failed: number;
    errors: number;
    warnings: number;
  } {
    return {
      total: this.results.length,
      passed: this.results.filter(r => r.passed).length,
      failed: this.results.filter(r => !r.passed).length,
      errors: this.results.filter(r => r.severity === 'error').length,
      warnings: this.results.filter(r => r.severity === 'warning').length,
    };
  }
}
