import { useState } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { ThumbsUp, ThumbsDown, AlertCircle, AlertTriangle, Info } from "lucide-react";
import { SpaceRecommendation } from "@/lib/spaceRecommendations";
import { useTranslation } from "react-i18next";

interface RecommendationCardProps {
  recommendation: SpaceRecommendation;
  language: 'de' | 'en';
  onFeedback?: (recommendationId: string, wasHelpful: boolean, notes?: string) => void;
  showActionItems?: boolean;
}

const RecommendationCard = ({ 
  recommendation, 
  language, 
  onFeedback,
  showActionItems = true 
}: RecommendationCardProps) => {
  const { t, i18n } = useTranslation();
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackNotes, setFeedbackNotes] = useState("");
  const [completedActions, setCompletedActions] = useState<Set<number>>(new Set());

  const title = language === 'de' ? recommendation.title_de : recommendation.title_en;
  const description = language === 'de' ? recommendation.description_de : recommendation.description_en;
  const actionItems = language === 'de' ? recommendation.action_items_de : recommendation.action_items_en;

  const getSeverityIcon = () => {
    switch (recommendation.severity_level) {
      case 'critical':
        return <AlertCircle className="h-5 w-5 text-destructive" />;
      case 'high':
        return <AlertTriangle className="h-5 w-5 text-yellow-600" />;
      case 'medium':
        return <Info className="h-5 w-5 text-blue-600" />;
      default:
        return <Info className="h-5 w-5 text-muted-foreground" />;
    }
  };

  const getSeverityBadge = () => {
    const severityLabels = {
      critical: t('recommendations.severityCritical'),
      high: t('recommendations.severityHigh'),
      medium: t('recommendations.severityMedium'),
      low: t('recommendations.severityLow')
    };

    const variants: Record<string, "destructive" | "default" | "secondary" | "outline"> = {
      critical: 'destructive',
      high: 'default',
      medium: 'secondary',
      low: 'outline'
    };

    return (
      <Badge variant={variants[recommendation.severity_level]}>
        {severityLabels[recommendation.severity_level as keyof typeof severityLabels]}
      </Badge>
    );
  };

  const handleFeedback = (wasHelpful: boolean) => {
    if (onFeedback) {
      onFeedback(recommendation.id, wasHelpful, feedbackNotes || undefined);
      setShowFeedback(false);
      setFeedbackNotes("");
    }
  };

  const toggleActionItem = (index: number) => {
    const newCompleted = new Set(completedActions);
    if (newCompleted.has(index)) {
      newCompleted.delete(index);
    } else {
      newCompleted.add(index);
    }
    setCompletedActions(newCompleted);
  };

  const dimensionLabels = {
    satisfaction: t('sprint.dimensionSatisfaction'),
    performance: t('sprint.dimensionPerformance'),
    activity: t('sprint.dimensionActivity'),
    communication: t('sprint.dimensionCommunication'),
    efficiency: t('sprint.dimensionEfficiency')
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 flex-1">
            {getSeverityIcon()}
            <div className="flex-1">
              <CardTitle className="text-lg">{title}</CardTitle>
              <CardDescription className="mt-1">
                {dimensionLabels[recommendation.dimension as keyof typeof dimensionLabels]} • {recommendation.category}
              </CardDescription>
            </div>
          </div>
          {getSeverityBadge()}
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <p className="text-sm text-foreground">{description}</p>

        {showActionItems && actionItems && actionItems.length > 0 && (
          <div className="space-y-3 pt-4 border-t">
            <h4 className="text-sm font-semibold">
              {t('recommendations.actionItems')}:
            </h4>
            <div className="space-y-2">
              {actionItems.map((item, index) => (
                <div key={index} className="flex items-start gap-3">
                  <Checkbox
                    id={`action-${recommendation.id}-${index}`}
                    checked={completedActions.has(index)}
                    onCheckedChange={() => toggleActionItem(index)}
                  />
                  <label
                    htmlFor={`action-${recommendation.id}-${index}`}
                    className={`text-sm leading-relaxed cursor-pointer ${
                      completedActions.has(index) ? 'line-through text-muted-foreground' : ''
                    }`}
                  >
                    {item}
                  </label>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground pt-2">
              {completedActions.size} {t('recommendations.completedOf')} {actionItems.length}
            </p>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex-col gap-3 items-stretch">
        {!showFeedback ? (
          <div className="flex gap-2 justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFeedback(true)}
            >
              {t('recommendations.giveFeedback')}
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <Textarea
              placeholder={t('recommendations.feedbackNotesPlaceholder')}
              value={feedbackNotes}
              onChange={(e) => setFeedbackNotes(e.target.value)}
              className="min-h-[80px]"
            />
            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setShowFeedback(false);
                  setFeedbackNotes("");
                }}
              >
                {t('common.cancel')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleFeedback(false)}
              >
                <ThumbsDown className="h-4 w-4 mr-1" />
                {t('recommendations.notHelpful')}
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={() => handleFeedback(true)}
              >
                <ThumbsUp className="h-4 w-4 mr-1" />
                {t('recommendations.helpful')}
              </Button>
            </div>
          </div>
        )}
      </CardFooter>
    </Card>
  );
};

export default RecommendationCard;
