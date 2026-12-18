import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormHelperText,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Typography,
  alpha
} from '@mui/material';
import AssessmentIcon from '@mui/icons-material/Assessment';
import {
  FORM3A_SUMMARY_LAND_TYPES,
  FORM3A_SUMMARY_SEASONS
} from './form3ASummaryService';

const THEME_COLOR = '#05307a';

function Form3AReportDialog({
  open,
  onClose,
  onViewReport,
  agriYear,
  scopeLabel,
  initialSeasonId = 1,
  initialLandType = 'WET',
  loading = false
}) {
  const [seasonId, setSeasonId] = useState(initialSeasonId ?? 1);
  const [landType, setLandType] = useState(initialLandType ?? 'WET');
  const [errors, setErrors] = useState({ seasonId: '', landType: '' });

  useEffect(() => {
    if (open) {
      setSeasonId(initialSeasonId ?? 1);
      setLandType(initialLandType ?? 'WET');
      setErrors({ seasonId: '', landType: '' });
    }
  }, [open, initialSeasonId, initialLandType]);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (loading) return;

    const nextErrors = {
      seasonId: !seasonId ? 'Season is required.' : '',
      landType: !landType ? 'Land Type is required.' : ''
    };

    if (nextErrors.seasonId || nextErrors.landType) {
      setErrors(nextErrors);
      return;
    }

    onViewReport({ seasonId: Number(seasonId), landType });
  };

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3,
          overflow: 'hidden'
        }
      }}
    >
      <form onSubmit={handleSubmit}>
        <DialogTitle
          sx={{
            bgcolor: THEME_COLOR,
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1.5,
            py: 2
          }}
        >
          <Stack direction="row" spacing={1.25} alignItems="center">
            <AssessmentIcon />
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#fff' }}>
              Form 3A Summary Report
            </Typography>
          </Stack>
          {agriYear && (
            <Chip
              label={agriYear}
              size="small"
              sx={{
                bgcolor: 'rgba(255,255,255,0.2)',
                color: '#fff',
                fontWeight: 700
              }}
            />
          )}
        </DialogTitle>

        <DialogContent sx={{ pt: 3, pb: 2 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
            Select the season and land type to generate the{' '}
            {scopeLabel ? `${scopeLabel} ` : ''}Form 3A Panchayath-wise summary report.
          </Typography>

          <Stack spacing={2.5}>
            <FormControl fullWidth size="small" required error={Boolean(errors.seasonId)}>
              <InputLabel id="form3a-summary-season-label">Season</InputLabel>
              <Select
                labelId="form3a-summary-season-label"
                id="form3a-summary-season"
                value={seasonId}
                label="Season"
                disabled={loading}
                onChange={(e) => {
                  setSeasonId(e.target.value);
                  if (errors.seasonId) setErrors((prev) => ({ ...prev, seasonId: '' }));
                }}
              >
                {FORM3A_SUMMARY_SEASONS.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </Select>
              {errors.seasonId && <FormHelperText>{errors.seasonId}</FormHelperText>}
            </FormControl>

            <FormControl fullWidth size="small" required error={Boolean(errors.landType)}>
              <InputLabel id="form3a-summary-landtype-label">Land Type</InputLabel>
              <Select
                labelId="form3a-summary-landtype-label"
                id="form3a-summary-landtype"
                value={landType}
                label="Land Type"
                disabled={loading}
                onChange={(e) => {
                  setLandType(e.target.value);
                  if (errors.landType) setErrors((prev) => ({ ...prev, landType: '' }));
                }}
              >
                {FORM3A_SUMMARY_LAND_TYPES.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </Select>
              {errors.landType && <FormHelperText>{errors.landType}</FormHelperText>}
            </FormControl>
          </Stack>
        </DialogContent>

        <DialogActions
          sx={{
            px: 3,
            py: 2,
            bgcolor: alpha(THEME_COLOR, 0.03),
            borderTop: (theme) => `1px solid ${theme.palette.divider}`
          }}
        >
          <Button
            onClick={onClose}
            disabled={loading}
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={loading}
            startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <Box component="span" />}
            sx={{
              textTransform: 'none',
              fontWeight: 700,
              bgcolor: THEME_COLOR,
              '&:hover': { bgcolor: '#0b4ea2' }
            }}
          >
            {loading ? 'Loading...' : 'View Report'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

Form3AReportDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onViewReport: PropTypes.func.isRequired,
  agriYear: PropTypes.string,
  scopeLabel: PropTypes.string,
  initialSeasonId: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  initialLandType: PropTypes.string,
  loading: PropTypes.bool
};

export default Form3AReportDialog;
