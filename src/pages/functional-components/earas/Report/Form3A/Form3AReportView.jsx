import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { FixedSizeList } from 'react-window';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  Paper,
  Snackbar,
  Stack,
  Typography,
  alpha
} from '@mui/material';
import AssessmentIcon from '@mui/icons-material/Assessment';
import CloseIcon from '@mui/icons-material/Close';
import DownloadIcon from '@mui/icons-material/Download';
import FilterAltIcon from '@mui/icons-material/FilterAlt';
import {
  exportForm3ASummaryToExcel,
  getCropDisplayName,
  getLandTypeDisplayName,
  getSeasonDisplayName
} from './form3ASummaryService';

const THEME_COLOR = '#05307a';
const THEME_COLOR_ALT = '#0b4ea2';
const CROP_HEADER_COLOR = '#0f4c81';
const IRRIGATED_HEADER_BG = '#0277bd';
const UNIRRIGATED_HEADER_BG = '#b45309';
const IRRIGATED_TEXT_COLOR = '#01579b';
const UNIRRIGATED_TEXT_COLOR = '#9a3412';
const ROW_HEIGHT = 40;
const HEADER_HEIGHT = 64;

const formatDisplayAreaOrDash = (value) => {
  if (value === null || value === undefined || value === '') return '--';
  const num = Number(value);
  if (!Number.isFinite(num) || num === 0) return '--';
  return num.toFixed(2);
};

const normalizeDistrictKey = (name) =>
  String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

const FIXED_COLUMNS = [
  { key: 'district', label: 'District', width: 150, align: 'left' },
  { key: 'taluk', label: 'Taluk', width: 150, align: 'left' },
  { key: 'block', label: 'Block', width: 150, align: 'left' },
  { key: 'zoneName', label: 'Zone Name', width: 160, align: 'left' },
  { key: 'panchayath', label: 'Panchayath', width: 185, align: 'left' },
  { key: 'clusterArea', label: 'Cluster Area', width: 115, align: 'right', numeric: true },
  { key: 'nucArea', label: 'NUC Area', width: 110, align: 'right', numeric: true },
  { key: 'ffsArea', label: 'FFS Area', width: 110, align: 'right', numeric: true },
  { key: 'cosArea', label: 'COS Area', width: 110, align: 'right', numeric: true, dividerAfter: true }
];

const FIXED_WIDTH = FIXED_COLUMNS.reduce((acc, col) => acc + col.width, 0);
const CROP_COL_WIDTH = 105;

const getFixedCellDisplay = (row, colKey) => {
  switch (colKey) {
    case 'district':
      return row.districtName ?? row.district ?? '—';
    case 'taluk':
      return row.talukName ?? row.taluk ?? '—';
    case 'block':
      return row.blockName ?? row.block ?? '—';
    case 'zoneName':
      return row.zoneName ?? row.zone ?? '—';
    case 'panchayath':
      return row.panchayathName ?? row.panchayath ?? row.panchayatName ?? row.panchayat ?? '—';
    case 'clusterArea':
      return formatDisplayAreaOrDash(row.clusterArea);
    case 'nucArea':
      return formatDisplayAreaOrDash(row.nucArea);
    case 'ffsArea':
      return formatDisplayAreaOrDash(row.ffsArea);
    case 'cosArea':
      return formatDisplayAreaOrDash(row.cosArea);
    default:
      return '—';
  }
};

const SummaryVirtualRow = memo(function SummaryVirtualRow({ index, style, data }) {
  const { rows, dynamicCropCols } = data;
  const row = rows[index] || {};
  const cropValues = Array.isArray(row.cropValues) ? row.cropValues : [];
  const isOdd = index % 2 === 1;

  return (
    <Box
      style={style}
      sx={{
        display: 'flex',
        alignItems: 'center',
        bgcolor: isOdd ? alpha(THEME_COLOR, 0.025) : '#fff',
        borderBottom: '1px solid #e5e7eb',
        '&:hover': {
          bgcolor: alpha(THEME_COLOR, 0.06)
        }
      }}
    >
      {FIXED_COLUMNS.map((col) => {
        const text = getFixedCellDisplay(row, col.key);
        return (
          <Box
            key={col.key}
            title={String(text)}
            sx={{
              width: col.width,
              minWidth: col.width,
              maxWidth: col.width,
              px: 1.25,
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: col.align === 'right' ? 'flex-end' : 'flex-start',
              borderRight: col.dividerAfter ? `2px solid ${alpha(THEME_COLOR, 0.35)}` : '1px solid #eef0f3',
              fontSize: '0.8rem',
              fontWeight: col.key === 'district' ? 600 : 400,
              fontVariantNumeric: col.numeric ? 'tabular-nums' : undefined,
              color: col.numeric && text === '--' ? 'text.disabled' : 'text.primary',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              boxSizing: 'border-box'
            }}
          >
            <Box
              component="span"
              sx={{
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {text}
            </Box>
          </Box>
        );
      })}

      {dynamicCropCols.map((col) => {
        const displayVal = formatDisplayAreaOrDash(cropValues[col.valueIndex]);
        const isZero = displayVal === '--';
        return (
          <Box
            key={col.key}
            sx={{
              width: col.width,
              minWidth: col.width,
              maxWidth: col.width,
              px: 1,
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: col.isIrrigated
                ? alpha('#0288d1', isOdd ? 0.075 : 0.045)
                : alpha('#ed6c02', isOdd ? 0.075 : 0.045),
              borderRight: col.isGroupEnd ? '1px solid #d1d5db' : '1px solid #e5e7eb',
              fontSize: '0.8rem',
              fontWeight: isZero ? 400 : 600,
              fontVariantNumeric: 'tabular-nums',
              color: isZero
                ? 'text.disabled'
                : col.isIrrigated
                  ? IRRIGATED_TEXT_COLOR
                  : UNIRRIGATED_TEXT_COLOR,
              boxSizing: 'border-box'
            }}
          >
            {displayVal}
          </Box>
        );
      })}
    </Box>
  );
});

SummaryVirtualRow.propTypes = {
  index: PropTypes.number.isRequired,
  style: PropTypes.object.isRequired,
  data: PropTypes.shape({
    rows: PropTypes.array.isRequired,
    dynamicCropCols: PropTypes.array.isRequired
  }).isRequired
};

function Form3AReportView({
  open,
  onClose,
  onChangeFilters,
  agriYear,
  scopeLabel,
  seasonId,
  landType,
  crops = [],
  rows = [],
  masterDistricts = [],
  loading = false,
  error = null,
  onRetry
}) {
  const tableContainerRef = useRef(null);
  const [listHeight, setListHeight] = useState(460);
  const [exporting, setExporting] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, severity: 'error', message: '' });

  const orderedRows = useMemo(() => {
    if (!Array.isArray(rows) || rows.length === 0) return [];
    if (!Array.isArray(masterDistricts) || masterDistricts.length === 0) return rows;

    const orderById = new Map();
    const orderByName = new Map();
    masterDistricts.forEach((dist, idx) => {
      const id = dist?.distId ?? dist?.id;
      const name = dist?.distNameEn || dist?.districtName || dist?.name || '';
      if (id != null && !orderById.has(String(id))) {
        orderById.set(String(id), idx);
      }
      const normName = normalizeDistrictKey(name);
      if (normName && !orderByName.has(normName)) {
        orderByName.set(normName, idx);
      }
    });

    const getDistrictRank = (row) => {
      const rowDistId = row?.districtId ?? row?.distId;
      if (rowDistId != null && orderById.has(String(rowDistId))) {
        return orderById.get(String(rowDistId));
      }
      const normRowName = normalizeDistrictKey(row?.districtName ?? row?.district);
      if (normRowName && orderByName.has(normRowName)) {
        return orderByName.get(normRowName);
      }
      return Number.MAX_SAFE_INTEGER;
    };

    return [...rows].sort((a, b) => getDistrictRank(a) - getDistrictRank(b));
  }, [rows, masterDistricts]);

  const { cropGroups, dynamicCropCols } = useMemo(() => {
    const groups = [];
    const cols = [];
    crops.forEach((crop, cropIdx) => {
      const cropName = getCropDisplayName(crop, cropIdx);
      groups.push({
        key: `crop_group_${cropIdx}`,
        cropName,
        width: CROP_COL_WIDTH * 2
      });
      cols.push(
        {
          key: `crop_${cropIdx}_irrigated`,
          subLabel: 'I',
          isIrrigated: true,
          valueIndex: cropIdx * 2,
          width: CROP_COL_WIDTH,
          isGroupEnd: false
        },
        {
          key: `crop_${cropIdx}_unirrigated`,
          subLabel: 'UI',
          isIrrigated: false,
          valueIndex: cropIdx * 2 + 1,
          width: CROP_COL_WIDTH,
          isGroupEnd: true
        }
      );
    });
    return { cropGroups: groups, dynamicCropCols: cols };
  }, [crops]);

  const totalTableWidth = useMemo(
    () => FIXED_WIDTH + dynamicCropCols.length * CROP_COL_WIDTH,
    [dynamicCropCols.length]
  );

  const itemData = useMemo(
    () => ({ rows: orderedRows, dynamicCropCols }),
    [orderedRows, dynamicCropCols]
  );

  const getRowKey = useCallback((index, data) => {
    const item = data.rows[index];
    return item?.id ?? item?.panchayathId ?? item?.panchayatId ?? index;
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const el = tableContainerRef.current;
    if (!el) return undefined;

    const updateHeight = () => {
      const available = el.clientHeight - HEADER_HEIGHT;
      if (available > 180) {
        setListHeight(available);
      }
    };

    updateHeight();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateHeight);
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateHeight);
    return () => window.removeEventListener('resize', updateHeight);
  }, [open, orderedRows.length, loading]);

  const handleDownloadExcel = async () => {
    if (exporting || loading || orderedRows.length === 0) return;

    setExporting(true);
    try {
      const filename = await exportForm3ASummaryToExcel({
        crops,
        rows: orderedRows,
        agriYear,
        seasonId,
        landType,
        scopeLabel
      });
      setSnackbar({
        open: true,
        severity: 'success',
        message: `Excel downloaded: ${filename}`
      });
    } catch (err) {
      setSnackbar({
        open: true,
        severity: 'error',
        message: err?.message || 'Failed to download Form 3A Summary Excel.'
      });
    } finally {
      setExporting(false);
    }
  };

  const seasonLabel = getSeasonDisplayName(seasonId);
  const landTypeLabel = getLandTypeDisplayName(landType);

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        fullWidth
        maxWidth="xl"
        PaperProps={{
          sx: {
            height: '92vh',
            borderRadius: 3,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column'
          }
        }}
      >
        {/* ── Report Header ── */}
        <Box
          sx={{
            background: `linear-gradient(120deg, ${THEME_COLOR} 0%, ${THEME_COLOR_ALT} 60%, #1a6fc4 100%)`,
            color: '#fff',
            px: { xs: 2, sm: 3 },
            py: 2,
            display: 'flex',
            flexDirection: { xs: 'column', lg: 'row' },
            alignItems: { xs: 'flex-start', lg: 'center' },
            justifyContent: 'space-between',
            gap: 2
          }}
        >
          <Stack spacing={1}>
            <Stack direction="row" spacing={1.25} alignItems="center">
              <AssessmentIcon sx={{ fontSize: 28 }} />
              <Typography variant="h5" sx={{ fontWeight: 800, color: '#fff' }}>
                Form 3A Summary Report
              </Typography>
            </Stack>

            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              {scopeLabel && (
                <Chip
                  label={scopeLabel}
                  size="small"
                  sx={{ bgcolor: 'rgba(255,255,255,0.24)', color: '#fff', fontWeight: 700 }}
                />
              )}
              <Chip
                label={`Agricultural Year: ${agriYear || '—'}`}
                size="small"
                sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff', fontWeight: 600 }}
              />
              <Chip
                label={`Season: ${seasonLabel || '—'}`}
                size="small"
                sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff', fontWeight: 600 }}
              />
              <Chip
                label={`Land Type: ${landTypeLabel || '—'}`}
                size="small"
                sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff', fontWeight: 600 }}
              />
              <Chip
                label={`Total Records: ${orderedRows.length.toLocaleString()}`}
                size="small"
                sx={{ bgcolor: 'rgba(255,255,255,0.28)', color: '#fff', fontWeight: 700 }}
              />
            </Stack>
          </Stack>

          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <Button
              variant="contained"
              size="small"
              startIcon={exporting ? <CircularProgress size={16} color="inherit" /> : <DownloadIcon />}
              disabled={loading || exporting || orderedRows.length === 0}
              onClick={handleDownloadExcel}
              sx={{
                textTransform: 'none',
                fontWeight: 700,
                bgcolor: '#fff',
                color: THEME_COLOR,
                '&:hover': { bgcolor: 'rgba(255,255,255,0.9)' },
                '&.Mui-disabled': { bgcolor: 'rgba(255,255,255,0.4)', color: alpha(THEME_COLOR, 0.6) }
              }}
            >
              {exporting ? 'Preparing Excel...' : 'Download Excel'}
            </Button>

            <Button
              variant="outlined"
              size="small"
              startIcon={<FilterAltIcon />}
              disabled={loading}
              onClick={onChangeFilters}
              sx={{
                textTransform: 'none',
                fontWeight: 600,
                color: '#fff',
                borderColor: 'rgba(255,255,255,0.55)',
                '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.12)' }
              }}
            >
              Change Filters
            </Button>

            <Button
              variant="outlined"
              size="small"
              startIcon={<CloseIcon />}
              onClick={onClose}
              sx={{
                textTransform: 'none',
                fontWeight: 600,
                color: '#fff',
                borderColor: 'rgba(255,255,255,0.55)',
                '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.12)' }
              }}
            >
              Close Report
            </Button>
          </Stack>
        </Box>

        {/* ── Report Body ── */}
        <DialogContent
          sx={{
            p: { xs: 1.5, sm: 2.5 },
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            bgcolor: '#f8fafc'
          }}
        >
          {error && (
            <Alert
              severity="error"
              sx={{ mb: 2, borderRadius: 2 }}
              action={
                onRetry && (
                  <Button color="inherit" size="small" onClick={onRetry} disabled={loading}>
                    Retry
                  </Button>
                )
              }
            >
              {error}
            </Alert>
          )}

          <Paper
            ref={tableContainerRef}
            elevation={0}
            sx={{
              flex: 1,
              borderRadius: 2.5,
              border: `1px solid ${alpha(THEME_COLOR, 0.14)}`,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              position: 'relative',
              bgcolor: '#fff'
            }}
          >
            {loading ? (
              <Box
                sx={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 2,
                  p: 4
                }}
              >
                <CircularProgress size={44} thickness={4} sx={{ color: THEME_COLOR }} />
                <Typography variant="subtitle1" sx={{ fontWeight: 700, color: THEME_COLOR }}>
                  Generating Form 3A Summary Report. Please wait...
                </Typography>
              </Box>
            ) : orderedRows.length === 0 ? (
              <Box
                sx={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  p: 4,
                  textAlign: 'center'
                }}
              >
                <Typography variant="subtitle1" color="text.secondary" sx={{ fontWeight: 600 }}>
                  {error ? 'Unable to display Form 3A summary report.' : 'No Form 3A report data available for the selected filters.'}
                </Typography>
              </Box>
            ) : (
              <Box sx={{ flex: 1, overflowX: 'auto', overflowY: 'hidden' }}>
                <Box sx={{ width: totalTableWidth, minWidth: '100%' }}>
                  {/* Grouped 2-Tier Sticky Table Header */}
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'stretch',
                      height: HEADER_HEIGHT,
                      bgcolor: THEME_COLOR,
                      color: '#fff',
                      borderBottom: `2px solid ${alpha('#fff', 0.2)}`
                    }}
                  >
                    {FIXED_COLUMNS.map((col) => (
                      <Box
                        key={col.key}
                        sx={{
                          width: col.width,
                          minWidth: col.width,
                          maxWidth: col.width,
                          px: 1.25,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: col.align === 'right' ? 'flex-end' : 'flex-start',
                          borderRight: col.dividerAfter
                            ? '2px solid rgba(255,255,255,0.45)'
                            : '1px solid rgba(255,255,255,0.14)',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          letterSpacing: 0.2,
                          whiteSpace: 'nowrap',
                          boxSizing: 'border-box'
                        }}
                      >
                        {col.label}
                      </Box>
                    ))}

                    {cropGroups.length > 0 && (
                      <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                        {/* Top Header Row: Crop Name spanning I + UI */}
                        <Box sx={{ display: 'flex', height: 34, bgcolor: CROP_HEADER_COLOR }}>
                          {cropGroups.map((group) => (
                            <Box
                              key={group.key}
                              title={group.cropName}
                              sx={{
                                width: group.width,
                                minWidth: group.width,
                                maxWidth: group.width,
                                px: 1,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                borderRight: '1px solid rgba(255,255,255,0.3)',
                                borderBottom: '1px solid rgba(255,255,255,0.22)',
                                fontSize: '0.78rem',
                                fontWeight: 700,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                boxSizing: 'border-box'
                              }}
                            >
                              <Box
                                component="span"
                                sx={{
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap'
                                }}
                              >
                                {group.cropName}
                              </Box>
                            </Box>
                          ))}
                        </Box>

                        {/* Sub-Header Row: I and UI */}
                        <Box sx={{ display: 'flex', height: 30 }}>
                          {dynamicCropCols.map((col) => (
                            <Box
                              key={col.key}
                              sx={{
                                width: col.width,
                                minWidth: col.width,
                                maxWidth: col.width,
                                px: 1,
                                bgcolor: col.isIrrigated ? IRRIGATED_HEADER_BG : UNIRRIGATED_HEADER_BG,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                borderRight: col.isGroupEnd
                                  ? '1px solid rgba(255,255,255,0.3)'
                                  : '1px solid rgba(255,255,255,0.2)',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                letterSpacing: 0.4,
                                whiteSpace: 'nowrap',
                                boxSizing: 'border-box'
                              }}
                            >
                              {col.subLabel}
                            </Box>
                          ))}
                        </Box>
                      </Box>
                    )}
                  </Box>

                  {/* Virtualized Rows */}
                  <FixedSizeList
                    height={listHeight}
                    width={totalTableWidth}
                    itemCount={orderedRows.length}
                    itemSize={ROW_HEIGHT}
                    itemData={itemData}
                    itemKey={getRowKey}
                    overscanCount={10}
                  >
                    {SummaryVirtualRow}
                  </FixedSizeList>
                </Box>
              </Box>
            )}
          </Paper>
        </DialogContent>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={snackbar.severity}
          variant="filled"
          onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
}

Form3AReportView.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onChangeFilters: PropTypes.func.isRequired,
  agriYear: PropTypes.string,
  scopeLabel: PropTypes.string,
  seasonId: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  landType: PropTypes.string,
  crops: PropTypes.array,
  rows: PropTypes.array,
  masterDistricts: PropTypes.array,
  loading: PropTypes.bool,
  error: PropTypes.string,
  onRetry: PropTypes.func
};

export default Form3AReportView;
