import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import RecommendationCard from "./RecommendationCard";
import RecommendationFilters from "./RecommendationFilters";
import { 
  getRecommendationsForScores, 
  submitRecommendationFeedback, 
  trackRecommendationShown,
  SpaceRecommendation 
} from "@/lib/spaceRecommendations";
import { SpaceScores } from "@/lib/spaceCalculations";

interface RecommendationsListProps {
  scores: SpaceScores;
  teamId?: string;
}

const RecommendationsList = ({ scores, teamId }: RecommendationsListProps) => {
  const { i18n } = useTranslation();
  const { toast } = useToast();
  const language = i18n.language as 'de' | 'en';
  
  const [recommendations, setRecommendations] = useState<SpaceRecommendation[]>([]);
  const [filteredRecommendations, setFilteredRecommendations] = useState<SpaceRecommendation[]>([]);
  const [selectedDimension, setSelectedDimension] = useState("all");
  const [selectedSeverity, setSelectedSeverity] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRecommendations();
  }, [scores, language]);

  useEffect(() => {
    filterRecommendations();
  }, [recommendations, selectedDimension, selectedSeverity]);

  const loadRecommendations = async () => {
    setLoading(true);
    try {
      const dimensionScores = [
        { dimension: scores.satisfaction.dimension, score: scores.satisfaction.score },
        { dimension: scores.performance.dimension, score: scores.performance.score },
        { dimension: scores.activity.dimension, score: scores.activity.score },
        { dimension: scores.communication.dimension, score: scores.communication.score },
        { dimension: scores.efficiency.dimension, score: scores.efficiency.score }
      ];

      const recs = await getRecommendationsForScores(dimensionScores, language);
      setRecommendations(recs);

      // Track that recommendations were shown
      if (teamId) {
        for (const rec of recs) {
          await trackRecommendationShown(rec.id, teamId);
        }
      }
    } catch (error) {
      console.error('Error loading recommendations:', error);
      toast({
        title: language === 'de' ? 'Fehler' : 'Error',
        description: language === 'de' 
          ? 'Empfehlungen konnten nicht geladen werden' 
          : 'Failed to load recommendations',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const filterRecommendations = () => {
    let filtered = [...recommendations];

    if (selectedDimension !== "all") {
      filtered = filtered.filter(rec => rec.dimension === selectedDimension);
    }

    if (selectedSeverity !== "all") {
      filtered = filtered.filter(rec => rec.severity_level === selectedSeverity);
    }

    // Sort by priority (higher priority first) and severity
    filtered.sort((a, b) => {
      const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
      if (a.priority !== b.priority) {
        return (b.priority || 0) - (a.priority || 0);
      }
      return (severityOrder[a.severity_level as keyof typeof severityOrder] || 99) - 
             (severityOrder[b.severity_level as keyof typeof severityOrder] || 99);
    });

    setFilteredRecommendations(filtered);
  };

  const handleFeedback = async (recommendationId: string, wasHelpful: boolean, notes?: string) => {
    try {
      if (!teamId) {
        toast({
          title: language === 'de' ? 'Fehler' : 'Error',
          description: language === 'de' 
            ? 'Team-ID nicht verfügbar' 
            : 'Team ID not available',
          variant: 'destructive'
        });
        return;
      }

      await submitRecommendationFeedback(recommendationId, teamId, wasHelpful, notes);
      
      toast({
        title: language === 'de' ? 'Danke!' : 'Thank you!',
        description: language === 'de' 
          ? 'Ihr Feedback wurde gespeichert' 
          : 'Your feedback has been saved'
      });
    } catch (error) {
      console.error('Error submitting feedback:', error);
      toast({
        title: language === 'de' ? 'Fehler' : 'Error',
        description: language === 'de' 
          ? 'Feedback konnte nicht gespeichert werden' 
          : 'Failed to save feedback',
        variant: 'destructive'
      });
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-muted-foreground">
            {language === 'de' ? 'Lade Empfehlungen...' : 'Loading recommendations...'}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <RecommendationFilters
        selectedDimension={selectedDimension}
        selectedSeverity={selectedSeverity}
        onDimensionChange={setSelectedDimension}
        onSeverityChange={setSelectedSeverity}
      />

      {filteredRecommendations.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              {language === 'de' 
                ? 'Keine Empfehlungen gefunden. Ihre Scores sind ausgezeichnet!' 
                : 'No recommendations found. Your scores are excellent!'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredRecommendations.map((rec) => (
            <RecommendationCard
              key={rec.id}
              recommendation={rec}
              language={language}
              onFeedback={handleFeedback}
              showActionItems={true}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default RecommendationsList;
