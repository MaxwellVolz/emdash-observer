"use client";

import { useMemo } from 'react';
import { LineChart } from '@mui/x-charts/LineChart';
import { ChartsReferenceLine } from '@mui/x-charts/ChartsReferenceLine';
import { DashDataPoint, MetricType } from '@/lib/types';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

interface DashChartProps {
  data: DashDataPoint[];
  showAbsolute: boolean;
  selectedMetrics: Set<MetricType>;
}

export default function DashChart({ data, showAbsolute, selectedMetrics }: DashChartProps) {
  // Event markers for AI model releases
  const events = [
    { date: new Date('2022-11-30'), label: 'ChatGPT', color: '#10b981' },
    { date: new Date('2023-02-27'), label: 'LLaMA 1 (Meta)', color: '#f59e0b' },
    { date: new Date('2023-03-21'), label: 'Bard (Google)', color: '#3b82f6' }
  ];

  // Transform data for MUI Charts
  const chartData = useMemo(() => {
    return data.map(d => {
      const emdashVal = showAbsolute ? d.emdash : d.emdashRate;
      const dashVal = showAbsolute ? d.dash : d.dashRate;
      const anyDashVal = showAbsolute ? d.emdash + d.dash + d.both : d.anyDashRate;

      return {
        date: new Date(d.date),
        // For rates, use null instead of 0 to omit from plot
        emdashValue: !showAbsolute && emdashVal === 0 ? null : emdashVal,
        dashValue: !showAbsolute && dashVal === 0 ? null : dashVal,
        anyDashValue: !showAbsolute && anyDashVal === 0 ? null : anyDashVal,
        count: d.count,
        dateString: d.date,
      };
    });
  }, [data, showAbsolute]);

  // Get metric label
  const getMetricLabel = (metric: MetricType) => {
    const prefix = showAbsolute ? 'Count of ' : 'Rate of ';
    switch (metric) {
      case 'emdashRate': return prefix + 'Em Dashes';
      case 'dashRate': return prefix + 'Regular Dashes';
      case 'anyDashRate': return prefix + 'Any Dash Usage';
    }
  };

  // Get metric color
  const getMetricColor = (metric: MetricType) => {
    const colors = {
      emdashRate: '#3b82f6',
      dashRate: '#10b981',
      anyDashRate: '#8b5cf6'
    };
    return colors[metric];
  };

  // Build series array based on selected metrics
  const series = useMemo(() => {
    const seriesArray = [];

    if (selectedMetrics.has('emdashRate')) {
      seriesArray.push({
        dataKey: 'emdashValue',
        label: getMetricLabel('emdashRate'),
        color: getMetricColor('emdashRate'),
        showMark: false,
        curve: 'linear' as const,
      });
    }

    if (selectedMetrics.has('dashRate')) {
      seriesArray.push({
        dataKey: 'dashValue',
        label: getMetricLabel('dashRate'),
        color: getMetricColor('dashRate'),
        showMark: false,
        curve: 'linear' as const,
      });
    }

    if (selectedMetrics.has('anyDashRate')) {
      seriesArray.push({
        dataKey: 'anyDashValue',
        label: getMetricLabel('anyDashRate'),
        color: getMetricColor('anyDashRate'),
        showMark: false,
        curve: 'linear' as const,
      });
    }

    return seriesArray;
  }, [selectedMetrics, showAbsolute]);

  return (
    <Box sx={{ width: '100%', height: '100%', position: 'relative' }}>
      <Box sx={{ textAlign: 'center', pt: 1, pb: 0.5 }}>
        <Typography variant="h6" sx={{ fontSize: 14, fontWeight: 500 }}>
          {showAbsolute ? 'Total occurrences' : 'Percentage of total comments'}
        </Typography>
      </Box>
      <LineChart
        xAxis={[
          {
            dataKey: 'date',
            scaleType: 'time',
            valueFormatter: (date: Date) => {
              // For axis labels, show year only
              // For tooltips, this will show full date
              return date.toLocaleDateString('en-US', {
                weekday: 'short',
                year: 'numeric',
                month: 'short',
                day: 'numeric'
              });
            },
          }
        ]}
        yAxis={[
          {
            min: showAbsolute ? undefined : 0,
            max: showAbsolute ? undefined : 1.0,
            valueFormatter: (value: number) => {
              if (showAbsolute) {
                // Format large numbers with K/M notation
                if (value >= 1000000) {
                  return `${(value / 1000000).toFixed(1)}M`;
                } else if (value >= 1000) {
                  return `${(value / 1000).toFixed(0)}K`;
                }
                return value.toFixed(0);
              } else {
                // Rate values - show 2 decimal places
                return value.toFixed(2);
              }
            }
          }
        ]}
        series={series}
        dataset={chartData}
        grid={{ vertical: true, horizontal: true }}
        sx={{
          '& .MuiLineElement-root': {
            strokeWidth: 2,
          },
        }}
        margin={{ top: 20, right: 20, bottom: 60, left: 20 }}
        slotProps={{
          popper: {
            sx: {
              '& .MuiChartsTooltip-root': {
                backgroundColor: 'rgba(0, 0, 0, 0.9)',
              },
            },
          },
        }}
        tooltip={{
          trigger: 'axis',
        }}
      >
        {/* Reference lines for AI model releases */}
        {events.map((event, index) => (
          <ChartsReferenceLine
            key={index}
            x={event.date}
            lineStyle={{
              stroke: event.color,
              strokeWidth: 2,
              strokeDasharray: '5 5',
              opacity: 0.7,
            }}
          />
        ))}
      </LineChart>

      {/* Legend for AI model releases */}
      <Box
        sx={{
          position: 'absolute',
          top: 100,
          left: 400,
          bgcolor: 'rgba(0, 0, 0, 0.6)',
          borderRadius: 1,
          p: 1,
          minWidth: 190,
          zIndex: 10,
        }}
      >
        <Box sx={{ fontWeight: 'bold', fontSize: 11, color: '#fff', mb: 1 }}>
          AI Model Releases
        </Box>
        {events.map((event, i) => (
          <Box key={i} sx={{ display: 'flex', alignItems: 'center', mb: 0.5 }}>
            <Box
              sx={{
                width: 20,
                height: 0,
                borderTop: `2px dashed ${event.color}`,
                mr: 1,
              }}
            />
            <Box sx={{ fontSize: 10, color: event.color }}>
              {event.label}
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
