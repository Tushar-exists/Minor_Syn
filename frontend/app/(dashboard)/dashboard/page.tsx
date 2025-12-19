'use client';

import { useQuery } from '@tanstack/react-query';
import { analyticsApi } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { motion } from 'framer-motion';

export default function DashboardPage() {
  const { data: healthCheck, isLoading: healthLoading, error: healthError } = useQuery({
    queryKey: ['productivity-health-check'],
    queryFn: () => analyticsApi.getProductivityHealthCheck(),
    retry: 1,
  });

  const { data: sentimentTrends, isLoading: sentimentLoading } = useQuery({
    queryKey: ['sentiment-trends'],
    queryFn: () => analyticsApi.getSentimentTrends(7),
    retry: 1,
  });

  // Get first user's data or use defaults
  const userData = healthCheck?.users?.[0] || {
    productivity_score: 75,
    engagement_score: 80,
    burnout_risk: 20,
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="p-8">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-4xl font-bold mb-2">Dashboard</h1>
        <p className="text-muted-foreground">Welcome to your organizational intelligence hub</p>
      </motion.div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {/* Productivity Card */}
        <motion.div variants={itemVariants}>
          <Card className="glass border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span className="text-2xl">📈</span>
                Productivity Score
              </CardTitle>
              <CardDescription>This week's average</CardDescription>
            </CardHeader>
            <CardContent>
              {healthLoading ? (
                <div className="animate-pulse h-20 bg-secondary rounded"></div>
              ) : (
                <div className="text-5xl font-bold text-primary">
                  {Math.round(userData.productivity_score)}
                  <span className="text-lg text-muted-foreground ml-1">%</span>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Engagement Card */}
        <motion.div variants={itemVariants}>
          <Card className="glass border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span className="text-2xl">🔥</span>
                Engagement
              </CardTitle>
              <CardDescription>Team engagement level</CardDescription>
            </CardHeader>
            <CardContent>
              {healthLoading ? (
                <div className="animate-pulse h-20 bg-secondary rounded"></div>
              ) : (
                <div className="text-5xl font-bold text-primary">
                  {Math.round(userData.engagement_score)}
                  <span className="text-lg text-muted-foreground ml-1">%</span>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Burnout Risk Card */}
        <motion.div variants={itemVariants}>
          <Card className="glass border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span className="text-2xl">⚠️</span>
                Burnout Risk
              </CardTitle>
              <CardDescription>Current risk level</CardDescription>
            </CardHeader>
            <CardContent>
              {healthLoading ? (
                <div className="animate-pulse h-20 bg-secondary rounded"></div>
              ) : (
                <div className="text-5xl font-bold">
                  <span className={userData.burnout_risk > 50 ? 'text-destructive' : 'text-green-500'}>
                    {Math.round(userData.burnout_risk)}
                    <span className="text-lg text-muted-foreground ml-1">%</span>
                  </span>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Sentiment Trends */}
        <motion.div variants={itemVariants} className="lg:col-span-3">
          <Card className="glass border-border/50">
            <CardHeader>
              <CardTitle>Sentiment Trends (Last 7 Days)</CardTitle>
              <CardDescription>Team sentiment over time</CardDescription>
            </CardHeader>
            <CardContent>
              {sentimentLoading ? (
                <div className="animate-pulse h-40 bg-secondary rounded"></div>
              ) : sentimentTrends?.trends && sentimentTrends.trends.length > 0 ? (
                <div className="space-y-2">
                  {sentimentTrends.trends.slice(-7).map((trend: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between p-2 rounded bg-secondary/50">
                      <span className="text-sm font-medium">{formatDate(trend.date)}</span>
                      <div className="flex items-center gap-4">
                        <div className="w-48 bg-muted rounded-full h-3">
                          <div
                            className="bg-gradient-to-r from-primary to-purple-500 h-3 rounded-full transition-all"
                            style={{
                              width: `${Math.max(10, ((parseFloat(trend.avg_sentiment) + 1) / 2) * 100)}%`,
                            }}
                          ></div>
                        </div>
                        <span className="text-sm font-medium w-16 text-right">
                          {parseFloat(trend.avg_sentiment).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p>Loading sentiment data...</p>
                  <p className="text-sm mt-2">Refresh the page if data doesn't appear</p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </div>
  );
}
