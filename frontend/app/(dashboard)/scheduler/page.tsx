'use client';

import { useState } from 'react';
import { schedulerApi, meetingsApi } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { motion } from 'framer-motion';

export default function SchedulerPage() {
  const [nlInput, setNlInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<any>(null);
  const [meetingSummary, setMeetingSummary] = useState('');
  const [summaryResult, setSummaryResult] = useState<any>(null);

  const handleSchedule = async () => {
    if (!nlInput.trim()) return;

    try {
      setLoading(true);
      const response = await schedulerApi.book(nlInput);
      setSuggestions(response.data);
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to schedule meeting');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (suggestion: any) => {
    try {
      setLoading(true);
      const response = await schedulerApi.confirm({
        startDateTime: suggestion.start,
        endDateTime: suggestion.end,
        title: suggestions.intent.title || 'Meeting',
        description: suggestions.intent.description || '',
        attendees: suggestions.participants,
      });
      alert('Meeting scheduled successfully!');
      setSuggestions(null);
      setNlInput('');
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to confirm meeting');
    } finally {
      setLoading(false);
    }
  };

  const handleSummarize = async () => {
    if (!meetingSummary.trim()) return;

    try {
      setLoading(true);
      const response = await meetingsApi.summarize({
        transcript: meetingSummary,
        sendEmail: false,
      });
      setSummaryResult(response.data);
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to summarize meeting');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-4xl font-bold mb-2">AI Scheduler</h1>
        <p className="text-muted-foreground">Natural language scheduling and meeting management</p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Natural Language Scheduling */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="glass border-border/50">
            <CardHeader>
              <CardTitle>Schedule Meeting</CardTitle>
              <CardDescription>Type in natural language</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                value={nlInput}
                onChange={(e) => setNlInput(e.target.value)}
                placeholder="e.g., Book a meeting with John next Tuesday at 2pm"
                onKeyPress={(e) => e.key === 'Enter' && handleSchedule()}
              />
              <Button onClick={handleSchedule} disabled={loading} className="w-full">
                {loading ? 'Processing...' : 'Schedule'}
              </Button>

              {suggestions && (
                <div className="space-y-3 mt-4">
                  <h3 className="font-semibold">Suggested Times:</h3>
                  {suggestions.suggestions.map((suggestion: any, idx: number) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg bg-secondary/50 border border-border/50"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">
                            {new Date(suggestion.start).toLocaleString()}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Duration: {suggestion.duration} minutes
                          </p>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => handleConfirm(suggestion)}
                          disabled={loading}
                        >
                          Confirm
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Meeting Summary */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="glass border-border/50">
            <CardHeader>
              <CardTitle>Meeting Summary</CardTitle>
              <CardDescription>Generate summary from transcript</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <textarea
                value={meetingSummary}
                onChange={(e) => setMeetingSummary(e.target.value)}
                placeholder="Paste meeting transcript here..."
                className="w-full h-32 p-3 rounded-md border border-input bg-background text-foreground resize-none"
              />
              <Button onClick={handleSummarize} disabled={loading} className="w-full">
                {loading ? 'Generating...' : 'Generate Summary'}
              </Button>

              {summaryResult && (
                <div className="mt-4 space-y-3 p-4 rounded-lg bg-secondary/50 border border-border/50">
                  <h3 className="font-semibold">Summary</h3>
                  <p className="text-sm">{summaryResult.summary}</p>
                  
                  {summaryResult.actionItems && summaryResult.actionItems.length > 0 && (
                    <div className="mt-4">
                      <h4 className="font-medium mb-2">Action Items:</h4>
                      <ul className="list-disc list-inside space-y-1 text-sm">
                        {summaryResult.actionItems.map((item: any, idx: number) => (
                          <li key={idx}>{item.text}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}

