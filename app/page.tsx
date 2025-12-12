"use client";

import { useEffect, useState } from 'react';
import DashChart from '@/components/DashChart';
import TopBar from '@/components/TopBar';
import Footer from '@/components/Footer';
import { DashData, MetricType } from '@/lib/types';
import { loadDashData } from '@/lib/data';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';

export default function Home() {
  const [data, setData] = useState<DashData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAbsolute, setShowAbsolute] = useState(true);
  const [selectedMetrics, setSelectedMetrics] = useState<Set<MetricType>>(
    new Set(['emdashRate'])
  );

  useEffect(() => {
    loadDashData()
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', gap: 2 }} suppressHydrationWarning>
        <CircularProgress />
        <Typography>Loading data...</Typography>
      </Box>
    );
  }

  if (error || !data) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }} suppressHydrationWarning>
        <Typography color="error">Error: {error || 'No data available'}</Typography>
      </Box>
    );
  }

  const toggleMetric = (metric: MetricType) => {
    setSelectedMetrics(prev => {
      const newSet = new Set(prev);
      if (newSet.has(metric)) {
        // Don't allow deselecting if it's the only one
        if (newSet.size > 1) {
          newSet.delete(metric);
        }
      } else {
        newSet.add(metric);
      }
      return newSet;
    });
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
      <TopBar
        showAbsolute={showAbsolute}
        onToggleAbsolute={setShowAbsolute}
      />

      {/* Chart Area */}
      <Box sx={{ flexGrow: 1, minHeight: 0, p: 1 }}>
        <DashChart data={data.data} showAbsolute={showAbsolute} selectedMetrics={selectedMetrics} />
      </Box>

      <Footer selectedMetrics={selectedMetrics} onToggleMetric={toggleMetric} />
    </Box>
  );
}
