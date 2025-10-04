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
  const { i18n } = useTranslation();
  const language = i18n.language as 'de' | 'en';

  const dimensions = {
    all: language === 'de' ? 'Alle Dimensionen' : 'All Dimensions',
    satisfaction: language === 'de' ? 'Zufriedenheit' : 'Satisfaction',
    performance: language === 'de' ? 'Performance' : 'Performance',
    activity: language === 'de' ? 'Aktivität' : 'Activity',
    communication: language === 'de' ? 'Kommunikation' : 'Communication',
    efficiency: language === 'de' ? 'Effizienz' : 'Efficiency'
  };

  const severities = {
    all: language === 'de' ? 'Alle Prioritäten' : 'All Priorities',
    critical: language === 'de' ? 'Kritisch' : 'Critical',
    high: language === 'de' ? 'Hoch' : 'High',
    medium: language === 'de' ? 'Mittel' : 'Medium',
    low: language === 'de' ? 'Niedrig' : 'Low'
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="dimension-filter">
              {language === 'de' ? 'Dimension filtern' : 'Filter by Dimension'}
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
              {language === 'de' ? 'Priorität filtern' : 'Filter by Priority'}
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
