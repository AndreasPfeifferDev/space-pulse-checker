import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SpaceDimensionScore } from "@/lib/spaceCalculations";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { useTranslation } from "react-i18next";

interface SpaceScoreCardProps {
  dimension: SpaceDimensionScore;
  showTrend?: boolean;
}

const SpaceScoreCard = ({ dimension, showTrend = false }: SpaceScoreCardProps) => {
  const { t } = useTranslation();
  
  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600 dark:text-green-400";
    if (score >= 60) return "text-blue-600 dark:text-blue-400";
    if (score >= 40) return "text-yellow-600 dark:text-yellow-400";
    return "text-destructive";
  };

  const getBadgeVariant = (score: number) => {
    if (score >= 80) return "default";
    if (score >= 60) return "secondary";
    if (score >= 40) return "outline";
    return "destructive";
  };

  const getTrendIcon = () => {
    if (!dimension.trend || dimension.trend === 0) return <Minus className="h-4 w-4" />;
    if (dimension.trend > 0) return <TrendingUp className="h-4 w-4 text-green-600" />;
    return <TrendingDown className="h-4 w-4 text-destructive" />;
  };

  const getTrendText = () => {
    if (!dimension.trend || dimension.trend === 0) return t('dashboardComponents.trendStable');
    const sign = dimension.trend > 0 ? "+" : "";
    return `${sign}${dimension.trend.toFixed(1)}%`;
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="text-lg">
              {t(`dashboardComponents.dimensions.${dimension.dimension}`)}
            </CardTitle>
            <CardDescription>
              {t(`dashboardComponents.scoreCategories.${
                dimension.score >= 80 ? 'excellent' : 
                dimension.score >= 60 ? 'good' : 
                dimension.score >= 40 ? 'needsImprovement' : 
                'critical'
              }`)}
            </CardDescription>
          </div>
          <Badge variant={getBadgeVariant(dimension.score)}>
            {t(`dashboardComponents.scoreCategories.${
              dimension.score >= 80 ? 'excellent' : 
              dimension.score >= 60 ? 'good' : 
              dimension.score >= 40 ? 'needsImprovement' : 
              'critical'
            }`)}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className="flex items-baseline gap-2">
            <span className={`text-4xl font-bold ${getScoreColor(dimension.score)}`}>
              {dimension.score}
            </span>
            <span className="text-muted-foreground">/100</span>
          </div>
          
          {showTrend && dimension.trend !== undefined && (
            <div className="flex items-center gap-2 text-sm">
              {getTrendIcon()}
              <span className="text-muted-foreground">{getTrendText()}</span>
            </div>
          )}

          {dimension.color && (
            <div 
              className="h-2 rounded-full" 
              style={{ 
                background: `linear-gradient(to right, ${dimension.color} ${dimension.score}%, hsl(var(--muted)) ${dimension.score}%)` 
              }}
            />
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default SpaceScoreCard;
