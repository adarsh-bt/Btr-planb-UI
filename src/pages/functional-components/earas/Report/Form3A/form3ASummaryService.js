import { useEffect, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import api from 'api/api';
import mainapi from 'api/mainapi';

export const FORM3A_SUMMARY_SEASONS = [
  { label: 'Autumn', value: 1 },
  { label: 'Winter', value: 2 },
  { label: 'Summer', value: 3 }
];

export const FORM3A_SUMMARY_LAND_TYPES = [
  { label: 'Wet', value: 'WET' },
  { label: 'Dry', value: 'DRY' }
];

export const FORM3A_SUMMARY_ENDPOINTS = {
  state: `${mainapi.FORM_API}/earas-form1-entry/api/progress-report/state/excel-summary`,
  district: `${mainapi.FORM_API}/earas-form1-entry/api/progress-report/district/excel-summary`,
  taluk: `${mainapi.FORM_API}/earas-form1-entry/api/progress-report/taluk/excel-summary`,
  zone: `${mainapi.FORM_API}/earas-form1-entry/api/progress-report/zone/excel-summary`
};

export const FORM3A_SUMMARY_ENDPOINT = FORM3A_SUMMARY_ENDPOINTS.state;

export function getSeasonDisplayName(seasonId) {
  const match = FORM3A_SUMMARY_SEASONS.find((s) => Number(s.value) === Number(seasonId));
  return match ? match.label : String(seasonId || '');
}

export function getLandTypeDisplayName(landType) {
  const match = FORM3A_SUMMARY_LAND_TYPES.find((l) => l.value === landType);
  return match ? match.label : String(landType || '');
}

export function getCropDisplayName(crop, index) {
  if (typeof crop === 'string') return crop.trim() || `Crop ${index + 1}`;
  if (crop && typeof crop === 'object') {
    return String(crop.cropName || crop.name || crop.title || `Crop ${index + 1}`).trim();
  }
  return `Crop ${index + 1}`;
}

export function formatAreaValue(value) {
  if (value === null || value === undefined || value === '') return '0.00';
  const num = Number(value);
  return Number.isFinite(num) ? num.toFixed(2) : '0.00';
}

export async function fetchForm3ASummary({
  level = 'state',
  agriYear,
  seasonId,
  landType,
  districtId,
  talukId,
  zoneId,
  signal
}) {
  if (!agriYear || !seasonId || !landType) {
    throw new Error('Agricultural Year, Season, and Land Type are required.');
  }

  const endpoint = FORM3A_SUMMARY_ENDPOINTS[level] || FORM3A_SUMMARY_ENDPOINTS.state;
  const params = { agriYear, seasonId, landType };

  if (level === 'district') {
    if (districtId == null || districtId === '') {
      throw new Error('District ID is required to load the District Form 3A Summary Report.');
    }
    params.districtId = districtId;
  } else if (level === 'taluk') {
    if (talukId == null || talukId === '') {
      throw new Error('Taluk ID is required to load the Taluk Form 3A Summary Report.');
    }
    params.talukId = talukId;
  } else if (level === 'zone') {
    if (zoneId == null || zoneId === '') {
      throw new Error('Zone ID is required to load the Zone Form 3A Summary Report.');
    }
    params.zoneId = zoneId;
  }

  try {
    const response = await api.get(endpoint, {
      params,
      timeout: 120000,
      signal
    });

    const payload =
      response?.data && response.data.data && !Array.isArray(response.data.data) && response.data.crops === undefined
        ? response.data.data
        : response?.data;

    if (!payload || typeof payload !== 'object') {
      return { crops: [], data: [] };
    }

    const crops = Array.isArray(payload.crops) ? payload.crops : [];
    const data = Array.isArray(payload.data) ? payload.data : [];

    return { crops, data };
  } catch (error) {
    if (error?.code === 'ERR_CANCELED' || error?.name === 'CanceledError') {
      throw error;
    }
    if (error?.response?.status === 401) {
      throw new Error('Session expired or unauthorized. Please log in again.');
    }
    if (error?.response?.status === 403) {
      throw new Error("You don't have permission to access the Form 3A Summary Report.");
    }
    if (!error?.response && error?.request) {
      throw new Error('Network error while fetching Form 3A Summary Report. Please check your connection.');
    }
    throw new Error(
      error?.response?.data?.message || error?.message || 'Failed to load Form 3A Summary Report.'
    );
  }
}

export async function exportForm3ASummaryToExcel({
  crops = [],
  rows = [],
  agriYear,
  seasonId,
  landType,
  scopeLabel
}) {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('No Form 3A summary data available to export.');
  }

  // Yield one frame so the UI renders the downloading state before synchronous workbook generation.
  await new Promise((resolve) => setTimeout(resolve, 40));

  const seasonName = getSeasonDisplayName(seasonId);
  const safeScope = scopeLabel ? String(scopeLabel).replace(/[^a-zA-Z0-9_-]/g, '_') : '';
  const safeYear = String(agriYear || 'Report').replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeSeason = String(seasonName || 'Season').replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeLand = String(landType || 'All').replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = safeScope
    ? `Form3A_Summary_${safeScope}_${safeYear}_${safeSeason}_${safeLand}.xlsx`
    : `Form3A_Summary_${safeYear}_${safeSeason}_${safeLand}.xlsx`;

  const topHeaders = [
    'District',
    'Taluk',
    'Block',
    'Zone Name',
    'Panchayath',
    'Cluster Area',
    'NUC Area',
    'FFS Area',
    'COS Area'
  ];
  const subHeaders = new Array(9).fill('');
  const merges = [];

  for (let c = 0; c < 9; c += 1) {
    merges.push({ s: { r: 0, c }, e: { r: 1, c } });
  }

  crops.forEach((crop, idx) => {
    const name = getCropDisplayName(crop, idx);
    const startCol = 9 + idx * 2;
    topHeaders.push(name, '');
    subHeaders.push('I', 'UI');
    merges.push({ s: { r: 0, c: startCol }, e: { r: 0, c: startCol + 1 } });
  });

  const aoa = [topHeaders, subHeaders];
  const fixedNumericStartCol = 5;
  const totalCols = topHeaders.length;

  for (let rIdx = 0; rIdx < rows.length; rIdx += 1) {
    const row = rows[rIdx] || {};
    const cropValues = Array.isArray(row.cropValues) ? row.cropValues : [];
    const excelRow = [
      row.districtName ?? row.district ?? '',
      row.talukName ?? row.taluk ?? '',
      row.blockName ?? row.block ?? '',
      row.zoneName ?? row.zone ?? '',
      row.panchayathName ?? row.panchayath ?? row.panchayatName ?? row.panchayat ?? '',
      Number(formatAreaValue(row.clusterArea)),
      Number(formatAreaValue(row.nucArea)),
      Number(formatAreaValue(row.ffsArea)),
      Number(formatAreaValue(row.cosArea))
    ];

    for (let cIdx = 0; cIdx < crops.length; cIdx += 1) {
      excelRow.push(Number(formatAreaValue(cropValues[cIdx * 2])));
      excelRow.push(Number(formatAreaValue(cropValues[cIdx * 2 + 1])));
    }

    aoa.push(excelRow);
  }

  const worksheet = XLSX.utils.aoa_to_sheet(aoa);
  worksheet['!merges'] = merges;
  worksheet['!cols'] = [
    { wch: 20 },
    { wch: 20 },
    { wch: 20 },
    { wch: 22 },
    { wch: 26 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    ...new Array(crops.length * 2).fill(0).map(() => ({ wch: 14 }))
  ];

  for (let r = 2; r < aoa.length; r += 1) {
    for (let c = fixedNumericStartCol; c < totalCols; c += 1) {
      const ref = XLSX.utils.encode_cell({ r, c });
      if (worksheet[ref] && typeof worksheet[ref].v === 'number') {
        worksheet[ref].z = '0.00';
      }
    }
  }

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Form 3A Summary');
  XLSX.writeFile(workbook, filename);

  return filename;
}

export function useForm3ASummary({
  level = 'state',
  agriYear,
  districtId,
  talukId,
  zoneId
}) {
  const [filterOpen, setFilterOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [params, setParams] = useState({ seasonId: 1, landType: 'WET' });
  const [summaryData, setSummaryData] = useState({ crops: [], data: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  useEffect(() => {
    return () => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, []);

  const loadSummary = async ({ seasonId: targetSeasonId, landType: targetLandType }) => {
    if (loading) return;

    if (abortRef.current) {
      abortRef.current.abort();
    }

    const controller = new AbortController();
    abortRef.current = controller;

    setParams({ seasonId: targetSeasonId, landType: targetLandType });
    setFilterOpen(false);
    setViewOpen(true);
    setLoading(true);
    setError(null);

    try {
      const result = await fetchForm3ASummary({
        level,
        agriYear,
        seasonId: targetSeasonId,
        landType: targetLandType,
        districtId,
        talukId,
        zoneId,
        signal: controller.signal
      });
      if (controller.signal.aborted) return;
      setSummaryData({ crops: result.crops, data: result.data });
    } catch (err) {
      if (controller.signal.aborted || err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError') {
        return;
      }
      setSummaryData({ crops: [], data: [] });
      setError(err?.message || 'Failed to load Form 3A Summary Report.');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  };

  const closeView = () => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    setLoading(false);
    setViewOpen(false);
  };

  const changeFilters = () => {
    if (loading) return;
    setFilterOpen(true);
  };

  return {
    filterOpen,
    setFilterOpen,
    viewOpen,
    params,
    summaryData,
    loading,
    error,
    loadSummary,
    closeView,
    changeFilters
  };
}
