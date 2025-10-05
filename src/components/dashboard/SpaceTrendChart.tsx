import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { useTranslation } from "react-i18next";

interface TrendDataPoint {
  sprint_date: string;
  satisfaction: number;
  performance: number;
  activity: number;
  communication: number;
  efficiency: number;
}

interface SpaceTrendChartProps {
  data: TrendDataPoint[];
  title?: string;
  description?: string;
}

const SpaceTrendChart = ({ 
  data, 
  title, 
  description
}: SpaceTrendChartProps) => {
  const { t } = useTranslation();
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={400}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis 
              dataKey="sprint_date" 
              stroke="hsl(var(--muted-foreground))"
              tick={{ fill: "hsl(var(--foreground))", fontSize: 12 }}
            />
            <YAxis 
              domain={[0, 100]}
              stroke="hsl(var(--muted-foreground))"
              tick={{ fill: "hsl(var(--foreground))", fontSize: 12 }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "var(--radius)",
              }}
              labelStyle={{ color: "hsl(var(--foreground))" }}
            />
            <Legend 
              wrapperStyle={{ color: "hsl(var(--foreground))" }}
            />
            <Line 
              type="monotone" 
              dataKey="satisfaction" 
              stroke="hsl(142 76% 36%)" 
              name={t('dashboardComponents.trendChart.satisfaction')}
              strokeWidth={2}
            />
            <Line 
              type="monotone" 
              dataKey="performance" 
              stroke="hsl(221 83% 53%)" 
              name={t('dashboardComponents.trendChart.performance')}
              strokeWidth={2}
            />
            <Line 
              type="monotone" 
              dataKey="activity" 
              stroke="hsl(262 83% 58%)" 
              name={t('dashboardComponents.trendChart.activity')}
              strokeWidth={2}
            />
            <Line 
              type="monotone" 
              dataKey="communication" 
              stroke="hsl(39 97% 50%)" 
              name={t('dashboardComponents.trendChart.communication')}
              strokeWidth={2}
            />
            <Line 
              type="monotone" 
              dataKey="efficiency" 
              stroke="hsl(336 76% 47%)" 
              name={t('dashboardComponents.trendChart.efficiency')}
              strokeWidth={2}
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};

export default SpaceTrendChart;
