import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SpaceScores } from "@/lib/spaceCalculations";
import { 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  Radar, 
  ResponsiveContainer,
  Tooltip
} from "recharts";

interface SpaceScoreChartProps {
  scores: SpaceScores;
  title?: string;
  description?: string;
}

const SpaceScoreChart = ({ scores, title = "SPACE Dimensionen", description }: SpaceScoreChartProps) => {
  const chartData = [
    {
      dimension: "Satisfaction",
      score: scores.satisfaction.score,
      fullMark: 100,
    },
    {
      dimension: "Performance",
      score: scores.performance.score,
      fullMark: 100,
    },
    {
      dimension: "Activity",
      score: scores.activity.score,
      fullMark: 100,
    },
    {
      dimension: "Communication",
      score: scores.communication.score,
      fullMark: 100,
    },
    {
      dimension: "Efficiency",
      score: scores.efficiency.score,
      fullMark: 100,
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={400}>
          <RadarChart data={chartData}>
            <PolarGrid stroke="hsl(var(--border))" />
            <PolarAngleAxis 
              dataKey="dimension" 
              tick={{ fill: "hsl(var(--foreground))", fontSize: 12 }}
            />
            <PolarRadiusAxis 
              angle={90} 
              domain={[0, 100]}
              tick={{ fill: "hsl(var(--muted-foreground))" }}
            />
            <Radar
              name="Score"
              dataKey="score"
              stroke="hsl(var(--primary))"
              fill="hsl(var(--primary))"
              fillOpacity={0.6}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "var(--radius)",
              }}
              labelStyle={{ color: "hsl(var(--foreground))" }}
            />
          </RadarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};

export default SpaceScoreChart;
