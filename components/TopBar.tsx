"use client";

import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Switch from '@mui/material/Switch';
import FormControlLabel from '@mui/material/FormControlLabel';

interface TopBarProps {
  showAbsolute: boolean;
  onToggleAbsolute: (checked: boolean) => void;
}

export default function TopBar({ showAbsolute, onToggleAbsolute }: TopBarProps) {
  return (
    <AppBar position="static" elevation={1}>
      <Toolbar>
        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="h4" component="h1" fontWeight="bold">
            Em Dash Observer
          </Typography>
          <Typography variant="body2" color="text.secondary">
            12-12-05 — 5-31-25 • 19.5yr • 22.3B comments
          </Typography>
        </Box>

        <FormControlLabel
          control={
            <Switch
              checked={showAbsolute}
              onChange={(e) => onToggleAbsolute(e.target.checked)}
            />
          }
          label="% / #"
        />
      </Toolbar>
    </AppBar>
  );
}
