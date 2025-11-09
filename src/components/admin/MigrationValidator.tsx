import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { CheckCircle2, XCircle, AlertTriangle, Loader2, Database } from 'lucide-react';
import { MigrationValidator } from '@/lib/migration-validator';
import { useTranslation } from 'react-i18next';

export const MigrationValidatorUI = () => {
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const { t } = useTranslation();

  const runValidation = async () => {
    setRunning(true);
    try {
      const validator = new MigrationValidator();
      const testResults = await validator.runAllTests();
      setResults(testResults);
    } catch (error) {
      console.error('Validation error:', error);
    } finally {
      setRunning(false);
    }
  };

  const getIcon = (severity: string, passed: boolean) => {
    if (!passed) {
      return severity === 'error' ? (
        <XCircle className="h-5 w-5 text-destructive" />
      ) : (
        <AlertTriangle className="h-5 w-5 text-yellow-500" />
      );
    }
    return <CheckCircle2 className="h-5 w-5 text-green-500" />;
  };

  const summary = results.length > 0 ? {
    total: results.length,
    passed: results.filter(r => r.passed).length,
    failed: results.filter(r => !r.passed).length,
    errors: results.filter(r => r.severity === 'error').length,
    warnings: results.filter(r => r.severity === 'warning').length,
  } : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="h-5 w-5" />
          Database Migration Validation
        </CardTitle>
        <CardDescription>
          Run automated tests to validate database schema integrity, RLS policies, and performance optimizations
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-4">
          <Button onClick={runValidation} disabled={running}>
            {running && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {running ? 'Running Tests...' : 'Run Validation Tests'}
          </Button>
          
          {summary && (
            <div className="flex gap-4 text-sm">
              <span className="text-muted-foreground">
                Total: <span className="font-semibold text-foreground">{summary.total}</span>
              </span>
              <span className="text-green-600">
                Passed: <span className="font-semibold">{summary.passed}</span>
              </span>
              {summary.errors > 0 && (
                <span className="text-destructive">
                  Errors: <span className="font-semibold">{summary.errors}</span>
                </span>
              )}
              {summary.warnings > 0 && (
                <span className="text-yellow-600">
                  Warnings: <span className="font-semibold">{summary.warnings}</span>
                </span>
              )}
            </div>
          )}
        </div>

        {results.length > 0 && (
          <div className="space-y-2">
            {results.map((result, index) => (
              <Alert 
                key={index} 
                variant={result.passed ? 'default' : result.severity === 'error' ? 'destructive' : 'default'}
                className={!result.passed && result.severity === 'warning' ? 'border-yellow-500' : ''}
              >
                <div className="flex items-start gap-2">
                  {getIcon(result.severity, result.passed)}
                  <div className="flex-1">
                    <AlertTitle>{result.testName}</AlertTitle>
                    <AlertDescription>{result.message}</AlertDescription>
                  </div>
                </div>
              </Alert>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
