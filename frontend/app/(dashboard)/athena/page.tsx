'use client';

import { useQuery } from '@tanstack/react-query';
import { analyticsApi } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';

export default function AthenaPage() {
  const { data: healthCheck, isLoading: healthLoading } = useQuery({
    queryKey: ['productivity-health-check'],
    queryFn: () => analyticsApi.getProductivityHealthCheck(),
    retry: 1,
  });

  const { data: sentimentTrends, isLoading: sentimentLoading } = useQuery({
    queryKey: ['sentiment-trends-30'],
    queryFn: () => analyticsApi.getSentimentTrends(30),
    retry: 1,
  });

  const { data: actionItems, isLoading: actionItemsLoading } = useQuery({
    queryKey: ['action-items'],
    queryFn: () => analyticsApi.getActionItems(),
    retry: 1,
  });

  // Get first user's data or use defaults
  const userData = healthCheck?.users?.[0] || {
    productivity_score: 75,
    engagement_score: 80,
    avg_sentiment: 0.3,
  };

  const radarData = [
    { subject: 'Productivity', value: userData.productivity_score || 75, fullMark: 100 },
    { subject: 'Engagement', value: userData.engagement_score || 80, fullMark: 100 },
    { subject: 'Sentiment', value: ((userData.avg_sentiment || 0.3) + 1) * 50, fullMark: 100 },
  ];

  // Format sentiment trends for chart
  const chartData = sentimentTrends?.trends?.map((t: any) => ({
    date: t.date?.substring(5) || t.date, // Show only MM-DD
    sentiment: parseFloat(t.avg_sentiment) || 0,
  })) || [];

  // Get action items array
  const actionItemsList = Array.isArray(actionItems) ? actionItems : (actionItems?.action_items || []);

  return (
    <div className="p-8 space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-4xl font-bold mb-2">Athena Analytics</h1>
        <p className="text-muted-foreground">Organizational intelligence and insights</p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sentiment Trends Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="glass border-border/50">
            <CardHeader>
              <CardTitle>Sentiment Trends</CardTitle>
              <CardDescription>Last 30 days</CardDescription>
            </CardHeader>
            <CardContent>
              {sentimentLoading ? (
                <div className="animate-pulse h-64 bg-secondary rounded"></div>
              ) : chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="date" className="text-xs" tick={{ fontSize: 10 }} />
                    <YAxis className="text-xs" domain={[-1, 1]} tick={{ fontSize: 10 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--popover))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="sentiment"
                      stroke="hsl(var(--primary))"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-64 flex items-center justify-center text-muted-foreground">
                  <p>Loading sentiment data...</p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Productivity Radar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="glass border-border/50">
            <CardHeader>
              <CardTitle>Health Metrics</CardTitle>
              <CardDescription>Multi-dimensional analysis</CardDescription>
            </CardHeader>
            <CardContent>
              {healthLoading ? (
                <div className="animate-pulse h-64 bg-secondary rounded"></div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <RadarChart data={radarData}>
                    <PolarGrid className="stroke-muted" />
                    <PolarAngleAxis dataKey="subject" className="text-xs" tick={{ fontSize: 12 }} />
                    <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 10 }} />
                    <Radar
                      name="Metrics"
                      dataKey="value"
                      stroke="hsl(var(--primary))"
                      fill="hsl(var(--primary))"
                      fillOpacity={0.6}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Action Items */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-2"
        >
          <Card className="glass border-border/50">
            <CardHeader>
              <CardTitle>Action Items</CardTitle>
              <CardDescription>Extracted from conversations ({actionItemsList.length} items)</CardDescription>
            </CardHeader>
            <CardContent>
              {actionItemsLoading ? (
                <div className="animate-pulse h-32 bg-secondary rounded"></div>
              ) : actionItemsList.length > 0 ? (
                <div className="space-y-3">
                  {actionItemsList.slice(0, 8).map((item: any, idx: number) => (
                    <motion.div
                      key={item.id || idx}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      className="p-4 rounded-lg bg-secondary/50 border border-border/50"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="font-medium">{item.extracted_text || item.text}</p>
                          <p className="text-sm text-muted-foreground mt-1">
                            {item.assignee_name && `Assigned to: ${item.assignee_name}`}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-1 text-xs rounded-full ${
                            item.status === 'completed'
                              ? 'bg-green-500/20 text-green-400'
                              : item.status === 'in_progress'
                              ? 'bg-blue-500/20 text-blue-400'
                              : 'bg-yellow-500/20 text-yellow-400'
                          }`}
                        >
                          {item.status || 'pending'}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p>Loading action items...</p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
