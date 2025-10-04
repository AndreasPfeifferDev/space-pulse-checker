import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useTranslation } from "react-i18next";

interface RecommendationFiltersProps {
  selectedDimension: string;
  selectedSeverity: string;
  onDimensionChange: (dimension: string) => void;
  onSeverityChange: (severity: string) => void;
}

const RecommendationFilters = ({
  selectedDimension,
  selectedSeverity,
  onDimensionChange,
  onSeverityChange
}: RecommendationFiltersProps) => {
  const { t } = useTranslation();

  const dimensions = {
    all: t('recommendations.allDimensions'),
    satisfaction: t('sprint.dimensionSatisfaction'),
    performance: t('sprint.dimensionPerformance'),
    activity: t('sprint.dimensionActivity'),
    communication: t('sprint.dimensionCommunication'),
    efficiency: t('sprint.dimensionEfficiency')
  };

  const severities = {
    all: t('recommendations.allPriorities'),
    critical: t('recommendations.severityCritical'),
    high: t('recommendations.severityHigh'),
    medium: t('recommendations.severityMedium'),
    low: t('recommendations.severityLow')
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="dimension-filter">
              {t('recommendations.dimension')}
            </Label>
            <Select value={selectedDimension} onValueChange={onDimensionChange}>
              <SelectTrigger id="dimension-filter" className="bg-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover z-50">
                {Object.entries(dimensions).map(([key, label]) => (
                  <SelectItem key={key} value={key}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="severity-filter">
              {t('recommendations.priority')}
            </Label>
            <Select value={selectedSeverity} onValueChange={onSeverityChange}>
              <SelectTrigger id="severity-filter" className="bg-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover z-50">
                {Object.entries(severities).map(([key, label]) => (
                  <SelectItem key={key} value={key}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default RecommendationFilters;
