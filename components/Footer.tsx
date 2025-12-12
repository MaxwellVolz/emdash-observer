"use client";

import Box from '@mui/material/Box';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { MetricType } from '@/lib/types';

interface FooterProps {
  selectedMetrics: Set<MetricType>;
  onToggleMetric: (metric: MetricType) => void;
}

export default function Footer({ selectedMetrics, onToggleMetric }: FooterProps) {
  const handleToggle = (
    event: React.MouseEvent<HTMLElement>,
    metric: MetricType
  ) => {
    if (metric) {
      onToggleMetric(metric);
    }
  };

  return (
    <Box
      component="footer"
      sx={{
        p: 2,
        display: 'flex',
        justifyContent: 'center',
        borderTop: 1,
        borderColor: 'divider',
      }}
    >
      <ToggleButtonGroup
        value={Array.from(selectedMetrics)}
        size="large"
        color="primary"
      >
        <ToggleButton
          value="emdashRate"
          onClick={(e) => handleToggle(e, 'emdashRate')}
          selected={selectedMetrics.has('emdashRate')}
        >
          Em Dash
        </ToggleButton>
        <ToggleButton
          value="dashRate"
          onClick={(e) => handleToggle(e, 'dashRate')}
          selected={selectedMetrics.has('dashRate')}
        >
          Dash
        </ToggleButton>
        <ToggleButton
          value="anyDashRate"
          onClick={(e) => handleToggle(e, 'anyDashRate')}
          selected={selectedMetrics.has('anyDashRate')}
        >
          Both
        </ToggleButton>
      </ToggleButtonGroup>
    </Box>
  );
}
