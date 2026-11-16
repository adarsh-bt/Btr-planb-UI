import React, { useState, useEffect, useMemo, useCallback } from 'react';
import axios from 'axios';
import {
  Grid,
  Typography,
  Card,
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  Button,
  TextField,
  InputAdornment,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  TableSortLabel,
  TablePagination,
  Snackbar,
  Stack,
  Divider,
  Tabs,
  Tab,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Badge
} from '@mui/material';
import {
  Search,
  CheckCircle,
  PendingActions,
  Clear,
  Visibility,
  FilterList,
  Refresh,
  Person,
  Cancel,
  CalendarToday,
  Info,
  Warning,
  DeleteForever,
  ContentCopy,
  LocationOn,
  Landscape,
  Hub,
  FactCheck,
  DirectionsCar,
  Agriculture,
  Layers,
  ExpandMore,
  WaterDrop
} from '@mui/icons-material';
import Breadcrumb from 'routes/Breadcrumb';
import authservice from 'pages/authentication/services/authservice';
import mainapi from 'api/mainapi';
import api from 'api/api';

function KeyplotDeletionRequests() {
  const BASE_URL = mainapi.BASE_URL;
  const role = authservice.getrole()?.trim();

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTaluk, setSelectedTaluk] = useState('');
  const [selectedZone, setSelectedZone] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [landTypeFilter, setLandTypeFilter] = useState('all');

  // Dialogs
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [viewDialog, setViewDialog] = useState(false);

  // Single Admin Confirmation: Approve & Permanently Delete Dialog state
  const [approveDeleteDialog, setApproveDeleteDialog] = useState(false);
  const [targetRequest, setTargetRequest] = useState(null);
  const [adminRemarks, setAdminRemarks] = useState('');
  const [processing, setProcessing] = useState(false);
  const [stepStatus, setStepStatus] = useState('');
  const [actionError, setActionError] = useState(null);

  // Rejection Dialog state
  const [rejectDialog, setRejectDialog] = useState(false);
  const [targetRejectRequest, setTargetRejectRequest] = useState(null);
  const [rejectRemarks, setRejectRemarks] = useState('');
  const [rejectSubmitting, setRejectSubmitting] = useState(false);

  // Live dependency & impact preview
  const [impactPreview, setImpactPreview] = useState(null);
  const [impactLoading, setImpactLoading] = useState(false);
  const [impactError, setImpactError] = useState(null);

  // Live cluster log data (NUC, Crops, Land Utilization, etc.)
  const [clusterLog, setClusterLog] = useState(null);
  const [clusterLogLoading, setClusterLogLoading] = useState(false);
  const [clusterLogError, setClusterLogError] = useState(null);
  const [activeTab, setActiveTab] = useState(0);

  // Server-side pagination
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalElements, setTotalElements] = useState(0);

  // Client-side sorting
  const [order, setOrder] = useState('desc');
  const [orderBy, setOrderBy] = useState('requestedAt');

  // Forces a refetch
  const [refreshKey, setRefreshKey] = useState(0);

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success'
  });

  // ---------------------------------------------------------------- data fetch
  const fetchDeletionRequests = useCallback(async () => {
    try {
      if (requests.length === 0) {
        setLoading(true);
      }
      setError(null);

      const agriYear = authservice.agriyear() || '2026-2027';

      const response = await api.get(
        `${BASE_URL}/user-access/zones/zone_keyplot_deletion_requests`,
        {
          params: {
            agriYear,
            page,
            size: rowsPerPage
          }
        }
      );

      const result = response.data || {};
      const content = Array.isArray(result.content) ? result.content : [];

      setRequests(content);
      setTotalElements(
        typeof result.totalElements === 'number'
          ? result.totalElements
          : content.length
      );
    } catch (err) {
      console.error('Error fetching keyplot deletion requests:', err);
      setError(
        err?.response?.data?.message ||
        err.message ||
        'Failed to fetch keyplot deletion requests'
      );
      setRequests([]);
      setTotalElements(0);
    } finally {
      setLoading(false);
    }
  }, [BASE_URL, page, rowsPerPage]);

  useEffect(() => {
    fetchDeletionRequests();
  }, [fetchDeletionRequests, refreshKey]);

  // ------------------------------------------------------------------ helpers
  const getStatusInfo = (row) => {
    const raw = (row?.status || '').toString().trim().toUpperCase();

    if (raw === 'REJECTED' || raw === 'REJECT') {
      return { key: 'rejected', label: 'Rejected', color: 'error', icon: <Cancel fontSize="small" /> };
    }
    if (raw === 'COMPLETED') {
      return { key: 'completed', label: 'Deletion Completed', color: 'success', icon: <CheckCircle fontSize="small" /> };
    }
    if (raw === 'IN_PROGRESS') {
      return { key: 'in_progress', label: 'Deletion In Progress', color: 'secondary', icon: <PendingActions fontSize="small" /> };
    }
    if (raw === 'FAILED') {
      return { key: 'failed', label: 'Deletion Failed', color: 'error', icon: <Warning fontSize="small" /> };
    }
    if (raw === 'APPROVED' || raw === 'APPROVE') {
      return { key: 'approved', label: 'Approved – Awaiting Execution', color: 'info', icon: <CheckCircle fontSize="small" /> };
    }
    if (raw === 'REQUESTED' || raw === 'REQUEST' || raw === 'PENDING') {
      return { key: 'pending', label: 'Pending Approval', color: 'warning', icon: <PendingActions fontSize="small" /> };
    }
    if (row?.approvedAt || row?.approvedBy) {
      return { key: 'approved', label: 'Approved – Awaiting Execution', color: 'info', icon: <CheckCircle fontSize="small" /> };
    }
    return { key: 'pending', label: 'Pending Approval', color: 'warning', icon: <PendingActions fontSize="small" /> };
  };

  const displayName = (name, id) => {
    if (name && name.trim()) return name.trim();
    if (id) return `${id.toString().slice(0, 8)}…`;
    return 'N/A';
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return 'N/A';
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const formatTime = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const copyToClipboard = (text, label) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setSnackbar({
      open: true,
      message: `${label || 'Copied'} copied to clipboard!`,
      severity: 'info'
    });
  };

  const cleanCropName = (name) => {
    if (!name) return '—';
    return name.replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
  };

  const getSeasonName = (seasonId) => {
    if (seasonId === 1 || seasonId === '1') return 'Autumn (Season 1)';
    if (seasonId === 2 || seasonId === '2') return 'Winter (Season 2)';
    if (seasonId === 3 || seasonId === '3') return 'Summer (Season 3)';
    return seasonId ? `Season ${seasonId}` : 'N/A';
  };

  const getClusterId = (req, preview = null) => {
    return (
      req?.impactSnapshot?.clusterMasterId ||
      req?.clusterId ||
      req?.cluster_id ||
      req?.impactSnapshot?.clusterId ||
      req?.impactSnapshot?.cluster_id ||
      preview?.clusterMasterId ||
      preview?.clusterId ||
      preview?.cluster_id ||
      null
    );
  };

  const totalCropArea = useMemo(() => {
    if (!clusterLog?.cropDetails || !Array.isArray(clusterLog.cropDetails)) return 0;
    return clusterLog.cropDetails.reduce((sum, item) => sum + (Number(item.cropArea) || 0), 0);
  }, [clusterLog]);

  const totalNucSummary = useMemo(() => {
    if (!clusterLog?.nucDetails || !Array.isArray(clusterLog.nucDetails)) {
      return { nucArea: 0, ffsArea: 0, cosArea: 0, totalArea: 0 };
    }
    let nucArea = 0;
    let ffsArea = 0;
    let cosArea = 0;
    clusterLog.nucDetails.forEach((n) => {
      nucArea += Number(n.nucArea) || 0;
      ffsArea += Number(n.ffsArea) || 0;
      cosArea += Number(n.cosArea) || 0;
    });
    return {
      nucArea,
      ffsArea,
      cosArea,
      totalArea: nucArea + ffsArea + cosArea
    };
  }, [clusterLog]);

  // ------------------------------------------------------------ filter options
  const taluks = useMemo(
    () => [...new Set(requests.map((r) => r.talukName).filter(Boolean))],
    [requests]
  );
  const zones = useMemo(
    () => [...new Set(requests.map((r) => r.zoneName).filter(Boolean))],
    [requests]
  );

  const filteredZones = selectedTaluk
    ? [
      ...new Set(
        requests
          .filter((r) => r.talukName === selectedTaluk)
          .map((r) => r.zoneName)
          .filter(Boolean)
      )
    ]
    : zones;

  // ------------------------------------------------------------------- sorting
  const handleRequestSort = (property) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  const createSortHandler = (property) => () => handleRequestSort(property);

  const descendingComparator = (a, b, key) => {
    let av = a?.[key];
    let bv = b?.[key];

    if (key === 'status') {
      av = getStatusInfo(a).label;
      bv = getStatusInfo(b).label;
    }

    if (av == null && bv == null) return 0;
    if (av == null) return 1;
    if (bv == null) return -1;

    if (typeof av === 'string' && typeof bv === 'string') {
      return bv.localeCompare(av);
    }
    if (bv < av) return -1;
    if (bv > av) return 1;
    return 0;
  };

  const getComparator = (dir, key) =>
    dir === 'desc'
      ? (a, b) => descendingComparator(a, b, key)
      : (a, b) => -descendingComparator(a, b, key);

  // ----------------------------------------------------------------- filtering
  const filteredRequests = useMemo(() => {
    return requests.filter((row) => {
      const q = searchQuery.trim().toLowerCase();

      const matchesSearch =
        !q ||
        row.requestNumber?.toLowerCase().includes(q) ||
        row.keyplotId?.toLowerCase().includes(q) ||
        row.impactSnapshot?.clusterNumber?.toString().includes(q) ||
        row.btrId?.toString().toLowerCase().includes(q) ||
        row.zoneName?.toLowerCase().includes(q) ||
        row.talukName?.toLowerCase().includes(q) ||
        row.districtName?.toLowerCase().includes(q) ||
        row.requestedByName?.toLowerCase().includes(q) ||
        row.reason?.toLowerCase().includes(q) ||
        getStatusInfo(row).label.toLowerCase().includes(q);

      const matchesTaluk = !selectedTaluk || row.talukName === selectedTaluk;
      const matchesZone = !selectedZone || row.zoneName === selectedZone;

      const currentStatusKey = getStatusInfo(row).key;
      const matchesStatus =
        statusFilter === 'all' ||
        currentStatusKey === statusFilter ||
        (statusFilter === 'pending' && currentStatusKey === 'requested');

      const matchesLandType =
        landTypeFilter === 'all' ||
        row.landType?.toUpperCase() === landTypeFilter.toUpperCase();

      return (
        matchesSearch &&
        matchesTaluk &&
        matchesZone &&
        matchesStatus &&
        matchesLandType
      );
    });
  }, [requests, searchQuery, selectedTaluk, selectedZone, statusFilter, landTypeFilter]);

  const sortedData = useMemo(() => {
    return [...filteredRequests].sort(getComparator(order, orderBy));
  }, [filteredRequests, order, orderBy]);

  // Status counts for metric cards
  const stats = useMemo(() => {
    const total = totalElements || requests.length;
    let pending = 0;
    let approved = 0;
    let inProgress = 0;
    let completed = 0;
    let failed = 0;
    let rejected = 0;
    let clustersImpacted = 0;

    requests.forEach((r) => {
      const s = getStatusInfo(r).key;
      if (s === 'pending' || s === 'requested') pending += 1;
      else if (s === 'approved') approved += 1;
      else if (s === 'in_progress') inProgress += 1;
      else if (s === 'completed') completed += 1;
      else if (s === 'failed') failed += 1;
      else if (s === 'rejected') rejected += 1;

      if (r.impactSnapshot?.hasCluster) {
        clustersImpacted += r.impactSnapshot?.totalClusterDetailsImpacted || 1;
      }
    });

    return { total, pending, approved, inProgress, completed, failed, rejected, clustersImpacted };
  }, [requests, totalElements]);

  // ------------------------------------------------------------------ handlers
  const fetchClusterLog = async (clusterId) => {
    if (!clusterId) {
      setClusterLog(null);
      return;
    }
    try {
      setClusterLogLoading(true);
      setClusterLogError(null);

      const endpoint = `/earas-form1-entry/common-api/cluster-log/${clusterId}`;
      const candidates = [];
      if (mainapi.FORM_API) {
        candidates.push(`${mainapi.FORM_API}${endpoint}`);
      }
      if (BASE_URL && BASE_URL !== mainapi.FORM_API) {
        candidates.push(`${BASE_URL}${endpoint}`);
      }
      if (!candidates.some((u) => u.includes(':8080'))) {
        candidates.push(`${endpoint}`);
      }

      const token = localStorage.getItem('token');
      const authHeader = token ? { Authorization: `Bearer ${token}` } : {};

      let logData = null;
      let lastErr = null;

      for (const url of candidates) {
        try {
          const res = await axios.get(url, { headers: authHeader, timeout: 8000 });
          if (res?.data) {
            logData = res.data?.payload || res.data?.data || res.data;
            break;
          }
        } catch (err) {
          lastErr = err;
        }
      }

      if (logData) {
        setClusterLog(logData);
      } else {
        throw lastErr || new Error('No data received from cluster-log endpoint');
      }
    } catch (err) {
      console.warn('Failed to fetch cluster-log:', err);
      setClusterLogError(
        err?.response?.data?.message || err.message || 'Unable to fetch cluster log details'
      );
    } finally {
      setClusterLogLoading(false);
    }
  };

  const resolveAndFetchClusterLog = async (row, previewData = null) => {
    let cId = getClusterId(row, previewData);

    if (!cId && row?.keyplotId) {
      try {
        const kpRes = await api.get(`/btr-service/key-plots/get-keyplot/${row.keyplotId}`);
        const kpData = kpRes?.data?.payload || kpRes?.data;
        cId = kpData?.clusterId || kpData?.cluster_id;
      } catch (err) {
        console.warn('Could not resolve clusterId from keyplot endpoint:', err);
      }
    }

    if (cId) {
      await fetchClusterLog(cId);
    } else {
      setClusterLog(null);
    }
  };

  const fetchImpactPreview = async (requestId, rowContext = null) => {
    if (!requestId) return;
    try {
      setImpactLoading(true);
      setImpactError(null);

      const token = localStorage.getItem('token');
      const authHeader = token ? { Authorization: `Bearer ${token}` } : {};
      const endpoint = `/btr-service/keyplot-deletion-requests/keyplot_deletion_impact_preview/${requestId}`;

      // Build candidate URLs: BTR_API, BASE_URL, and direct 8082 fallback
      const candidates = [];
      if (mainapi.BTR_API) {
        candidates.push(`${mainapi.BTR_API}${endpoint}`);
      }
      if (BASE_URL && BASE_URL !== mainapi.BTR_API) {
        candidates.push(`${BASE_URL}${endpoint}`);
      }
      if (!candidates.some((u) => u.includes(':8080'))) {
        candidates.push(`${BASE_URL}${endpoint}`);
      }

      let data = null;
      let lastError = null;

      for (const url of candidates) {
        try {
          const res = await axios.get(url, { headers: authHeader, timeout: 6000 });
          if (res?.data) {
            data = res.data;
            break;
          }
        } catch (err) {
          lastError = err;
        }
      }

      if (data) {
        setImpactPreview(data);
        resolveAndFetchClusterLog(rowContext || selectedRequest, data);
      } else {
        throw lastError || new Error('No response from impact preview service');
      }
    } catch (err) {
      console.warn('Failed to fetch impact preview:', err);
      setImpactError(
        err?.response?.data?.message || err.message || 'Unable to load real-time impact preview'
      );
      resolveAndFetchClusterLog(rowContext || selectedRequest);
    } finally {
      setImpactLoading(false);
    }
  };

  const handleViewDetails = (row) => {
    setSelectedRequest(row);
    setViewDialog(true);
    setImpactPreview(null);
    setImpactError(null);
    setClusterLog(null);
    setClusterLogError(null);
    setActiveTab(0);
    if (row?.requestId) {
      fetchImpactPreview(row.requestId, row);
    } else {
      resolveAndFetchClusterLog(row);
    }
  };

  // ------------------------------------------------------------- single confirmation workflow (approve & execute)
  const handleOpenApproveDeleteDialog = (row) => {
    setTargetRequest(row);
    setAdminRemarks('');
    setActionError(null);
    setStepStatus('');
    setApproveDeleteDialog(true);
    if (row?.requestId) {
      fetchImpactPreview(row.requestId, row);
    } else {
      resolveAndFetchClusterLog(row);
    }
  };

  const handleCloseApproveDeleteDialog = () => {
    if (processing) return; // Prevent closing while API sequence is in flight
    setApproveDeleteDialog(false);
    setTargetRequest(null);
    setAdminRemarks('');
    setActionError(null);
    setStepStatus('');
  };

  const handleConfirmApproveAndDelete = async () => {
    if (!targetRequest?.requestId) return;

    try {
      setProcessing(true);
      setStepStatus('Step 1/2: Approving deletion request…');
      setActionError(null);

      const approverId = authservice.userid();
      const token = localStorage.getItem('token');
      const authHeader = token ? { Authorization: `Bearer ${token}` } : {};

      // ==========================================
      // STEP 1: APPROVE DELETION REQUEST
      // Endpoint: POST /btr-service/admin-manage/{requestId}/approve
      // Payload: { adminId: string, adminRemark: string | null }
      // ==========================================
      const approveBody = {
        adminId: approverId,
        adminRemark: adminRemarks.trim() || null
      };

      try {
        await api.post(
          `/btr-service/admin-manage/${targetRequest.requestId}/approve`,
          approveBody,
          {
            headers: {
              ...authHeader,
              'Content-Type': 'application/json'
            }
          }
        );
      } catch (approveErr) {
        console.error('Step 1 Approval failed:', approveErr);
        const errMsg =
          approveErr?.response?.data?.message ||
          approveErr?.message ||
          'Failed to approve deletion request';

        setActionError(`Approval Failed: ${errMsg}`);
        setSnackbar({
          open: true,
          message: `Approval failed: ${errMsg}`,
          severity: 'error'
        });

        // Refresh list from backend - never proceed to execution if approval failed
        await fetchDeletionRequests();
        return;
      }

      // ==========================================
      // STEP 2: EXECUTE PERMANENT DELETION
      // Endpoint: POST /btr-service/admin-manage/{requestId}/execute
      // Only called after Step 1 succeeds
      // ==========================================
      setStepStatus('Step 2/2: Executing permanent deletion…');
      try {
        const executeRes = await api.post(
          `/btr-service/admin-manage/${targetRequest.requestId}/execute`,
          {},
          {
            headers: {
              ...authHeader
            }
          }
        );

        const successMsg =
          executeRes?.data?.message ||
          'KeyPlot approved and permanently deleted successfully.';

        // Complete workflow succeeded
        setApproveDeleteDialog(false);
        setTargetRequest(null);
        setAdminRemarks('');

        setSnackbar({
          open: true,
          message: successMsg,
          severity: 'success'
        });

        // Synchronize authoritative state from backend
        await fetchDeletionRequests();

        if (selectedRequest && selectedRequest.requestId === targetRequest.requestId) {
          setSelectedRequest((prev) => (prev ? { ...prev, status: 'COMPLETED' } : null));
        }
      } catch (executeErr) {
        console.error('Step 2 Execution failed after approval:', executeErr);
        const execErrMsg =
          executeErr?.response?.data?.message ||
          executeErr?.message ||
          'Backend deletion execution encountered an error.';

        // Partial failure: Approval succeeded, but execution failed
        const partialFailMessage = `Deletion approval succeeded, but permanent deletion failed. Please check the deletion audit for details. (${execErrMsg})`;

        setActionError(partialFailMessage);
        setSnackbar({
          open: true,
          message: partialFailMessage,
          severity: 'error'
        });

        // Refresh list to capture latest backend state (e.g. APPROVED or FAILED)
        // Do NOT mark as COMPLETED. Do NOT re-run approval. Do NOT auto-retry.
        await fetchDeletionRequests();

        if (selectedRequest && selectedRequest.requestId === targetRequest.requestId) {
          setSelectedRequest((prev) => (prev ? { ...prev, status: 'APPROVED' } : null));
        }
      }
    } finally {
      setProcessing(false);
      setStepStatus('');
    }
  };

  // ------------------------------------------------------------- rejection workflow
  const handleOpenRejectDialog = (row) => {
    setTargetRejectRequest(row);
    setRejectRemarks('');
    setRejectDialog(true);
  };

  const handleCloseRejectDialog = () => {
    if (rejectSubmitting) return;
    setRejectDialog(false);
    setTargetRejectRequest(null);
    setRejectRemarks('');
  };

  const handleConfirmReject = async () => {
    if (!targetRejectRequest?.requestId) return;

    if (!rejectRemarks.trim()) {
      setSnackbar({
        open: true,
        message: 'A rejection reason is required.',
        severity: 'warning'
      });
      return;
    }

    try {
      setRejectSubmitting(true);
      const approverId = authservice.userid();
      const token = localStorage.getItem('token');
      const authHeader = token ? { Authorization: `Bearer ${token}` } : {};

      let responseMsg = '';

      try {
        const rejectResponse = await api.post(
          `/btr-service/admin-manage/${targetRejectRequest.requestId}/reject`,
          {
            adminId: approverId,
            adminRemark: rejectRemarks.trim()
          },
          {
            headers: {
              ...authHeader,
              'Content-Type': 'application/json'
            }
          }
        );
        responseMsg = rejectResponse.data?.message;
      } catch (rejErr) {
        if (rejErr?.response?.status === 404) {
          const fallbackResponse = await api.post(
            `/user-access/zones/zone_keyplot_deletion_action`,
            {
              requestId: targetRejectRequest.requestId,
              requestNumber: targetRejectRequest.requestNumber,
              keyplotId: targetRejectRequest.keyplotId,
              btrId: targetRejectRequest.btrId,
              clusterId: getClusterId(targetRejectRequest, impactPreview),
              status: 'REJECTED',
              remarks: rejectRemarks.trim(),
              approvedRemark: rejectRemarks.trim(),
              actionBy: approverId,
              approvedBy: approverId
            },
            {
              headers: {
                ...authHeader,
                'Content-Type': 'application/json'
              }
            }
          );
          responseMsg = fallbackResponse.data?.message;
        } else {
          throw rejErr;
        }
      }

      handleCloseRejectDialog();

      setSnackbar({
        open: true,
        message: responseMsg || 'Keyplot deletion request rejected successfully.',
        severity: 'success'
      });

      await fetchDeletionRequests();

      if (selectedRequest && selectedRequest.requestId === targetRejectRequest.requestId) {
        setSelectedRequest((prev) =>
          prev
            ? {
                ...prev,
                status: 'REJECTED',
                reviewedBy: approverId,
                adminRemark: rejectRemarks.trim()
              }
            : null
        );
      }
    } catch (err) {
      console.error('Rejection failed:', err);
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        'Failed to reject deletion request';

      setSnackbar({
        open: true,
        message: errMsg,
        severity: 'error'
      });
    } finally {
      setRejectSubmitting(false);
    }
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedTaluk('');
    setSelectedZone('');
    setStatusFilter('all');
    setLandTypeFilter('all');
  };

  const handleTalukChange = (event) => {
    setSelectedTaluk(event.target.value);
    setSelectedZone('');
  };

  const handleRefresh = () => {
    setRefreshKey((k) => k + 1);
    fetchDeletionRequests();
    setSnackbar({
      open: true,
      message: 'Refreshing keyplot deletion requests…',
      severity: 'info'
    });
  };

  const handleChangePage = (event, newPage) => setPage(newPage);

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const columns = [
    { key: 'slNo', label: 'Sl No', sortable: false, minWidth: 70 },
    { key: 'requestNumber', label: 'Request No', sortable: true, minWidth: 160 },
    { key: 'landType', label: 'Land Type', sortable: true, minWidth: 120 },
    { key: 'zoneName', label: 'Zone', sortable: true, minWidth: 150 },
    { key: 'talukName', label: 'Taluk', sortable: true, minWidth: 140 },
    { key: 'districtName', label: 'District', sortable: true, minWidth: 140 },
    { key: 'reason', label: 'Reason', sortable: false, minWidth: 220 },
    { key: 'impact', label: 'Impact / Cluster', sortable: false, minWidth: 160 },
    { key: 'requestedByName', label: 'Requested By', sortable: true, minWidth: 160 },
    { key: 'requestedAt', label: 'Requested On', sortable: true, minWidth: 150 },
    { key: 'status', label: 'Status', sortable: true, minWidth: 130 },
    { key: 'action', label: 'Actions', sortable: false, minWidth: 110 }
  ];

  // Request Summary Card for Dialogs
  const RequestSummary = ({ row }) => {
    if (!row) return null;
    return (
      <Card variant="outlined" sx={{ mb: 3, borderRadius: 2, borderColor: '#e0e0e0' }}>
        <Box sx={{ p: 2, borderBottom: '1px solid #e0e0e0', bgcolor: '#f8fafc' }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="subtitle1" fontWeight={600} color="#05307a">
              Deletion Target Details
            </Typography>
            <Chip
              label={row.requestNumber || 'No Request #'}
              size="small"
              sx={{ bgcolor: '#05307a', color: 'white', fontWeight: 600, fontSize: '0.72rem' }}
            />
          </Stack>
        </Box>
        <Grid container spacing={2} sx={{ p: 2 }}>
          <Grid item xs={6} sm={4}>
            <Typography variant="caption" color="text.secondary" display="block">
              Zone
            </Typography>
            <Typography variant="body2" fontWeight={600}>
              {row.zoneName || '—'}
            </Typography>
          </Grid>
          <Grid item xs={6} sm={4}>
            <Typography variant="caption" color="text.secondary" display="block">
              Taluk / District
            </Typography>
            <Typography variant="body2">
              {row.talukName || '—'}, {row.districtName || '—'}
            </Typography>
          </Grid>
          <Grid item xs={6} sm={4}>
            <Typography variant="caption" color="text.secondary" display="block">
              Land Type
            </Typography>
            <Chip
              label={row.landType || '—'}
              size="small"
              color={row.landType === 'DRY' ? 'warning' : 'primary'}
              variant="outlined"
            />
          </Grid>
          {/* <Grid item xs={6} sm={4}>
            <Typography variant="caption" color="text.secondary" display="block">
              BTR ID
            </Typography>
            <Typography variant="body2" fontWeight={500}>
              {row.btrId ?? '—'}
            </Typography>
          </Grid> */}
          {row.impactSnapshot?.clusterNumber != null && (
            <Grid item xs={6} sm={4}>
              <Typography variant="caption" color="text.secondary" display="block">
                Cluster Number
              </Typography>
              <Typography variant="body2" fontWeight={600} color="#05307a">
                #{row.impactSnapshot.clusterNumber}
              </Typography>
            </Grid>
          )}
          {row.impactSnapshot && (
            <Grid item xs={12} sx={{ borderTop: '1px solid #f0f0f0', pt: 1.5 }}>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                <Typography variant="caption" color="text.secondary" sx={{ mr: 1 }}>
                  Impact:
                </Typography>
                {row.impactSnapshot.hasCluster ? (
                  <Chip
                    size="small"
                    color="error"
                    variant="outlined"
                    label={`Cluster #${row.impactSnapshot.clusterNumber ?? '—'} (${row.impactSnapshot.totalClusterDetailsImpacted ?? 1} detail(s) impacted)`}
                  />
                ) : (
                  <Chip size="small" color="success" variant="outlined" label="No Cluster Impact" />
                )}
                {row.impactSnapshot.isCustomNonBtrPlot && (
                  <Chip size="small" variant="filled" label="Custom Non-BTR" sx={{ bgcolor: '#eee' }} />
                )}
              </Stack>
            </Grid>
          )}
          <Grid item xs={12} sx={{ borderTop: '1px solid #f0f0f0', pt: 1.5 }}>
            <Typography variant="caption" color="text.secondary" display="block">
              Reason Provided by Requester
            </Typography>
            <Typography variant="body2" sx={{ fontStyle: 'italic', color: '#b71c1c' }}>
              &ldquo;{row.reason || 'No reason specified'}&rdquo;
            </Typography>
          </Grid>
        </Grid>
      </Card>
    );
  };

  // ------------------------------------------------------------- loading state
  if (loading) {
    return (
      <Grid container spacing={3}>
        <Breadcrumb />
        <Grid item xs={12}>
          <Card sx={{ p: 4, borderRadius: 3, boxShadow: '0 8px 32px rgba(0,0,0,0.08)' }}>
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                minHeight: 400,
                flexDirection: 'column',
                gap: 2
              }}
            >
              <CircularProgress size={60} thickness={4} />
              <Typography variant="h6" color="text.secondary">
                Loading Keyplot Deletion Requests...
              </Typography>
            </Box>
          </Card>
        </Grid>
      </Grid>
    );
  }

  return (
    <Grid container spacing={3}>
      <Breadcrumb />
      <Grid item xs={12}>
        {/* Header Title with Action */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
          <Box>
            <Typography variant="h3" sx={{ fontWeight: 700, color: '#05307a' }}>
              Keyplot Deletion Requests
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Review and manage keyplot deletion requests submitted for agricultural year{' '}
              <strong>{authservice.agriyear() || '2026-2027'}</strong>
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<Refresh />}
            onClick={handleRefresh}
            size="small"
            sx={{ bgcolor: '#05307a', '&:hover': { bgcolor: '#032050' } }}
          >
            Refresh Data
          </Button>
        </Box>

        {/* Top Metric Cards */}
        <Grid container spacing={2} sx={{ mb: 2.5 }}>
          <Grid item xs={6} sm={4} md={2.4}>
            <Card
              sx={{
                p: 2,
                borderRadius: 2,
                borderLeft: '5px solid #05307a',
                boxShadow: '0 2px 10px rgba(0,0,0,0.05)'
              }}
            >
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                TOTAL REQUESTS
              </Typography>
              <Typography variant="h4" fontWeight={700} color="#05307a" sx={{ mt: 0.5 }}>
                {stats.total}
              </Typography>
            </Card>
          </Grid>
          <Grid item xs={6} sm={4} md={2.4}>
            <Card
              sx={{
                p: 2,
                borderRadius: 2,
                borderLeft: '5px solid #ed6c02',
                boxShadow: '0 2px 10px rgba(0,0,0,0.05)'
              }}
            >
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                PENDING APPROVAL
              </Typography>
              <Typography variant="h4" fontWeight={700} color="#ed6c02" sx={{ mt: 0.5 }}>
                {stats.pending}
              </Typography>
            </Card>
          </Grid>
          <Grid item xs={6} sm={4} md={2.4}>
            <Card
              sx={{
                p: 2,
                borderRadius: 2,
                borderLeft: '5px solid #0288d1',
                boxShadow: '0 2px 10px rgba(0,0,0,0.05)'
              }}
            >
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                AWAITING EXECUTION
              </Typography>
              <Typography variant="h4" fontWeight={700} color="#0288d1" sx={{ mt: 0.5 }}>
                {stats.approved}
              </Typography>
            </Card>
          </Grid>
          <Grid item xs={6} sm={6} md={2.4}>
            <Card
              sx={{
                p: 2,
                borderRadius: 2,
                borderLeft: '5px solid #2e7d32',
                boxShadow: '0 2px 10px rgba(0,0,0,0.05)'
              }}
            >
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                COMPLETED
              </Typography>
              <Typography variant="h4" fontWeight={700} color="#2e7d32" sx={{ mt: 0.5 }}>
                {stats.completed}
              </Typography>
            </Card>
          </Grid>
          <Grid item xs={6} sm={6} md={2.4}>
            <Card
              sx={{
                p: 2,
                borderRadius: 2,
                borderLeft: '5px solid #d32f2f',
                boxShadow: '0 2px 10px rgba(0,0,0,0.05)'
              }}
            >
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                REJECTED
              </Typography>
              <Typography variant="h4" fontWeight={700} color="#d32f2f" sx={{ mt: 0.5 }}>
                {stats.rejected}
              </Typography>
            </Card>
          </Grid>
        </Grid>

        {/* Main Content Card */}
        <Card sx={{ p: 1, borderRadius: 3, boxShadow: '0 8px 32px rgba(0,0,0,0.08)' }}>
          {/* Error Message */}
          {error && (
            <Alert
              severity="error"
              sx={{ m: 2 }}
              action={
                <Button color="inherit" size="small" onClick={handleRefresh}>
                  Retry
                </Button>
              }
            >
              {error}
            </Alert>
          )}

          {/* Filters Bar */}
          <Box
            sx={{
              p: 2.5,
              mb: 2.5,
              mt: 1,
              bgcolor: '#f8f9fa',
              borderRadius: 2,
              border: '1px solid #e0e0e0'
            }}
          >
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search Request #, cluster #, zone, reason..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search fontSize="small" />
                      </InputAdornment>
                    )
                  }}
                />
              </Grid>

              <Grid item xs={12} sm={6} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Taluk</InputLabel>
                  <Select value={selectedTaluk} label="Taluk" onChange={handleTalukChange}>
                    <MenuItem value="">All Taluks</MenuItem>
                    {taluks.map((taluk) => (
                      <MenuItem key={taluk} value={taluk}>
                        {taluk}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Zone</InputLabel>
                  <Select
                    value={selectedZone}
                    label="Zone"
                    onChange={(e) => setSelectedZone(e.target.value)}
                    disabled={!selectedTaluk}
                  >
                    <MenuItem value="">All Zones</MenuItem>
                    {filteredZones.map((zone) => (
                      <MenuItem key={zone} value={zone}>
                        {zone}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6} md={1.5}>
                <FormControl fullWidth size="small">
                  <InputLabel>Land Type</InputLabel>
                  <Select
                    value={landTypeFilter}
                    label="Land Type"
                    onChange={(e) => setLandTypeFilter(e.target.value)}
                  >
                    <MenuItem value="all">All Types</MenuItem>
                    <MenuItem value="DRY">Dry</MenuItem>
                    <MenuItem value="WET">Wet</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6} md={1.5}>
                <FormControl fullWidth size="small">
                  <InputLabel>Status</InputLabel>
                  <Select
                    value={statusFilter}
                    label="Status"
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <MenuItem value="all">All Status</MenuItem>
                    <MenuItem value="pending">Pending Approval</MenuItem>
                    <MenuItem value="approved">Approved – Awaiting Execution</MenuItem>
                    <MenuItem value="in_progress">Deletion In Progress</MenuItem>
                    <MenuItem value="completed">Deletion Completed</MenuItem>
                    <MenuItem value="failed">Deletion Failed</MenuItem>
                    <MenuItem value="rejected">Rejected</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} md={2} sx={{ display: 'flex', gap: 1 }}>
                <Button
                  fullWidth
                  variant="outlined"
                  startIcon={<FilterList />}
                  onClick={handleClearFilters}
                  size="small"
                >
                  Clear
                </Button>
                <Button
                  fullWidth
                  variant="contained"
                  startIcon={<Refresh />}
                  onClick={handleRefresh}
                  size="small"
                  sx={{ bgcolor: '#05307a' }}
                >
                  Refresh
                </Button>
              </Grid>
            </Grid>

            {/* Filter Summary Row */}
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                mt: 2,
                pt: 1.5,
                borderTop: '1px solid #e0e0e0',
                flexWrap: 'wrap',
                gap: 1
              }}
            >
              <Typography variant="body2" color="text.secondary">
                Showing {filteredRequests.length} of {totalElements} deletion request(s) • Agricultural year{' '}
                <strong>{authservice.agriyear() || '2026-2027'}</strong>
              </Typography>
              {filteredRequests.length < requests.length && (
                <Chip
                  label={`${requests.length - filteredRequests.length} filtered out on this page`}
                  size="small"
                  variant="outlined"
                  color="secondary"
                />
              )}
            </Box>
          </Box>

          {/* Table or Empty State */}
          {filteredRequests.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 8, color: 'text.secondary' }}>
              <DeleteForever sx={{ fontSize: 48, color: '#9e9e9e', mb: 1.5 }} />
              <Typography variant="h6" gutterBottom>
                No Keyplot Deletion Requests Found
              </Typography>
              <Typography variant="body2" sx={{ mb: 3 }}>
                {searchQuery || selectedTaluk || selectedZone || statusFilter !== 'all' || landTypeFilter !== 'all'
                  ? 'Adjust your search queries or filter selections to widen results.'
                  : 'No keyplot deletion requests have been raised for this agricultural year.'}
              </Typography>
              <Button
                variant="contained"
                onClick={handleClearFilters}
                startIcon={<Clear />}
                sx={{ bgcolor: '#05307a' }}
              >
                Clear Filters
              </Button>
            </Box>
          ) : (
            <>
              <TableContainer
                component={Paper}
                variant="outlined"
                sx={{
                  borderRadius: 2,
                  overflowX: 'auto',
                  width: '100%',
                  maxWidth: '100%',
                  display: 'block',
                  border: '1px solid #e0e0e0',
                  boxShadow: 'none',
                  '&::-webkit-scrollbar': {
                    height: 8,
                    width: 8
                  },
                  '&::-webkit-scrollbar-track': {
                    backgroundColor: '#f1f5f9',
                    borderRadius: 4
                  },
                  '&::-webkit-scrollbar-thumb': {
                    backgroundColor: '#05307a',
                    borderRadius: 4,
                    '&:hover': {
                      backgroundColor: '#032050'
                    }
                  }
                }}
              >
                <Table sx={{ minWidth: 1450, tableLayout: 'auto' }}>
                  <TableHead sx={{ bgcolor: '#05307a' }}>
                    <TableRow>
                      {columns.map((column) => (
                        <TableCell
                          key={column.key}
                          sx={{
                            color: 'white',
                            fontWeight: 'bold',
                            py: 1.8,
                            px: 2,
                            whiteSpace: 'nowrap',
                            minWidth: column.minWidth,
                            borderRight: '1px solid rgba(255,255,255,0.1)',
                            '&:last-child': { borderRight: 'none' }
                          }}
                          align={column.key === 'action' ? 'center' : 'left'}
                        >
                          {column.sortable ? (
                            <TableSortLabel
                              active={orderBy === column.key}
                              direction={orderBy === column.key ? order : 'asc'}
                              onClick={createSortHandler(column.key)}
                              sx={{
                                color: 'white !important',
                                '& .MuiTableSortLabel-icon': {
                                  color: 'white !important'
                                }
                              }}
                            >
                              {column.label}
                            </TableSortLabel>
                          ) : (
                            column.label
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {sortedData.map((row, index) => {
                      const statusInfo = getStatusInfo(row);
                      const isPending =
                        statusInfo.key === 'pending' || statusInfo.key === 'requested';
                      const isApproved = statusInfo.key === 'approved';
                      const isInProgress = statusInfo.key === 'in_progress';
                      const hasCluster = row.impactSnapshot?.hasCluster;

                      return (
                        <TableRow
                          key={row.requestId || row.requestNumber || index}
                          hover
                          sx={{
                            '&:nth-of-type(even)': { bgcolor: '#fbfcfd' },
                            '&:hover': { bgcolor: '#e8f0fe' }
                          }}
                        >
                          {/* Sl No */}
                          <TableCell sx={{ whiteSpace: 'nowrap', width: 70 }}>
                            <Typography variant="body2" fontWeight="medium">
                              {page * rowsPerPage + index + 1}
                            </Typography>
                          </TableCell>

                          {/* Request No */}
                          <TableCell sx={{ whiteSpace: 'nowrap', minWidth: 160 }}>
                            <Stack direction="row" alignItems="center" spacing={0.5}>
                              <Typography variant="body2" fontWeight={600} color="#05307a">
                                {row.requestNumber || '—'}
                              </Typography>
                              {row.requestNumber && (
                                <Tooltip title="Copy Request Number">
                                  <IconButton
                                    size="small"
                                    onClick={() => copyToClipboard(row.requestNumber, 'Request Number')}
                                  >
                                    <ContentCopy sx={{ fontSize: 14 }} />
                                  </IconButton>
                                </Tooltip>
                              )}
                            </Stack>
                            {/* <Typography variant="caption" color="text.secondary">
                              BTR ID: {row.btrId ?? '—'}
                            </Typography> */}
                          </TableCell>

                          {/* Land Type */}
                          <TableCell sx={{ whiteSpace: 'nowrap', minWidth: 120 }}>
                            <Chip
                              label={row.landType || '—'}
                              size="small"
                              color={row.landType === 'DRY' ? 'warning' : 'primary'}
                              variant="outlined"
                              sx={{ fontWeight: 600, fontSize: '0.72rem' }}
                            />
                          </TableCell>

                          {/* Zone */}
                          <TableCell sx={{ whiteSpace: 'nowrap', minWidth: 150 }}>
                            <Typography variant="body2" fontWeight={500}>
                              {row.zoneName || '—'}
                            </Typography>
                          </TableCell>

                          {/* Taluk */}
                          <TableCell sx={{ whiteSpace: 'nowrap', minWidth: 140 }}>
                            <Chip label={row.talukName || '—'} size="small" variant="outlined" />
                          </TableCell>

                          {/* District */}
                          <TableCell sx={{ whiteSpace: 'nowrap', minWidth: 140 }}>
                            <Typography variant="body2">{row.districtName || '—'}</Typography>
                          </TableCell>

                          {/* Reason */}
                          <TableCell sx={{ minWidth: 220, maxWidth: 300 }}>
                            <Tooltip title={row.reason || 'No reason provided'}>
                              <Typography
                                variant="body2"
                                sx={{
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                  color: '#333'
                                }}
                              >
                                {row.reason || '—'}
                              </Typography>
                            </Tooltip>
                          </TableCell>

                          {/* Impact / Cluster */}
                          <TableCell sx={{ whiteSpace: 'nowrap', minWidth: 160 }}>
                            {hasCluster ? (
                              <Tooltip
                                title={`Cluster #${row.impactSnapshot?.clusterNumber ?? '—'} (${row.impactSnapshot?.totalClusterDetailsImpacted ?? 1} detail(s) impacted)`}
                              >
                                <Chip
                                  icon={<Hub sx={{ fontSize: '14px !important' }} />}
                                  label={`Cluster #${row.impactSnapshot?.clusterNumber ?? '—'}`}
                                  size="small"
                                  color="error"
                                  variant="outlined"
                                  sx={{ fontWeight: 500 }}
                                />
                              </Tooltip>
                            ) : (
                              <Chip
                                label="No Cluster"
                                size="small"
                                variant="outlined"
                                color="default"
                                sx={{ color: 'text.secondary' }}
                              />
                            )}
                          </TableCell>

                          {/* Requested By */}
                          <TableCell sx={{ whiteSpace: 'nowrap', minWidth: 160 }}>
                            <Typography variant="body2" fontWeight={500}>
                              {displayName(row.requestedByName, row.requestedBy)}
                            </Typography>
                          </TableCell>

                          {/* Requested On */}
                          <TableCell sx={{ whiteSpace: 'nowrap', minWidth: 150 }}>
                            <Typography variant="body2">{formatDate(row.requestedAt)}</Typography>
                            <Typography variant="caption" color="text.secondary">
                              {formatTime(row.requestedAt)}
                            </Typography>
                          </TableCell>

                          {/* Status */}
                          <TableCell sx={{ whiteSpace: 'nowrap', minWidth: 130 }}>
                            <Chip
                              icon={statusInfo.icon}
                              label={statusInfo.label}
                              color={statusInfo.color}
                              size="small"
                              variant={statusInfo.key === 'pending' ? 'outlined' : 'filled'}
                              sx={{ fontWeight: 600 }}
                            />
                          </TableCell>

                          {/* Actions */}
                          <TableCell align="center" sx={{ whiteSpace: 'nowrap', minWidth: 130 }}>
                            <Stack direction="row" spacing={0.5} justifyContent="center" alignItems="center">
                              <Tooltip title="View Request Details">
                                <IconButton
                                  size="small"
                                  color="primary"
                                  onClick={() => handleViewDetails(row)}
                                >
                                  <Visibility fontSize="small" />
                                </IconButton>
                              </Tooltip>

                              {isPending && (
                                <>
                                  <Tooltip title="Approve & Permanently Delete">
                                    <IconButton
                                      size="small"
                                      color="error"
                                      onClick={() => handleOpenApproveDeleteDialog(row)}
                                    >
                                      <DeleteForever fontSize="small" />
                                    </IconButton>
                                  </Tooltip>

                                  <Tooltip title="Reject Request">
                                    <IconButton
                                      size="small"
                                      color="default"
                                      onClick={() => handleOpenRejectDialog(row)}
                                    >
                                      <Cancel fontSize="small" sx={{ color: '#d32f2f' }} />
                                    </IconButton>
                                  </Tooltip>
                                </>
                              )}
                            </Stack>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>

              {/* Table Pagination */}
              <TablePagination
                component="div"
                count={totalElements}
                page={page}
                onPageChange={handleChangePage}
                rowsPerPage={rowsPerPage}
                onRowsPerPageChange={handleChangeRowsPerPage}
                rowsPerPageOptions={[10, 25, 50, 100]}
                sx={{
                  mt: 2,
                  '.MuiTablePagination-toolbar': {
                    justifyContent: 'center',
                    flexWrap: 'wrap'
                  }
                }}
              />
            </>
          )}
        </Card>
      </Grid>

      {/* ================= VIEW DETAILS DIALOG ================= */}
      <Dialog
        open={viewDialog}
        onClose={() => setViewDialog(false)}
        maxWidth="lg"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 3,
            boxShadow: '0 24px 64px rgba(0,0,0,0.2)',
            overflow: 'hidden'
          }
        }}
      >
        <DialogTitle
          sx={{
            bgcolor: '#05307a',
            color: 'white',
            fontWeight: 'bold',
            py: 2.2,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              Keyplot Deletion Request Details
            </Typography>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5 }}>
              <Chip
                label={selectedRequest?.requestNumber || 'Request'}
                size="small"
                sx={{
                  bgcolor: 'rgba(255,255,255,0.2)',
                  color: 'white',
                  height: 22,
                  fontSize: '0.72rem',
                  fontWeight: 600
                }}
              />
              {selectedRequest && (
                <Chip
                  label={getStatusInfo(selectedRequest).label}
                  size="small"
                  color={getStatusInfo(selectedRequest).color}
                  sx={{ height: 22, fontSize: '0.72rem', fontWeight: 600 }}
                />
              )}
            </Stack>
          </Box>
          <IconButton onClick={() => setViewDialog(false)} sx={{ color: 'white' }} size="small">
            <Clear fontSize="small" />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers sx={{ p: 3 }}>
          {selectedRequest && (
            <Stack spacing={2.5}>
              {/* Location Card */}
              <Card variant="outlined" sx={{ borderRadius: 2, borderColor: '#e0e0e0' }}>
                <Box sx={{ p: 2, borderBottom: '1px solid #e0e0e0', bgcolor: '#f8fafc', display: 'flex', alignItems: 'center', gap: 1 }}>
                  <LocationOn fontSize="small" sx={{ color: '#05307a' }} />
                  <Typography variant="subtitle1" fontWeight={600} color="#05307a">
                    Location & Jurisdiction
                  </Typography>
                </Box>
                <Grid container spacing={2} sx={{ p: 2 }}>
                  <Grid item xs={12} sm={4}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Zone
                    </Typography>
                    <Typography variant="body1" fontWeight={600}>
                      {selectedRequest.zoneName || '—'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Zone ID: {selectedRequest.zoneId ?? '—'}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Taluk
                    </Typography>
                    <Typography variant="body1" fontWeight={600}>
                      {selectedRequest.talukName || '—'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Taluk ID: {selectedRequest.talukId ?? '—'}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      District
                    </Typography>
                    <Typography variant="body1" fontWeight={600}>
                      {selectedRequest.districtName || '—'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      District ID: {selectedRequest.districtId ?? '—'}
                    </Typography>
                  </Grid>
                </Grid>
              </Card>

              {/* Plot & Target Details Card */}
              <Card variant="outlined" sx={{ borderRadius: 2, borderColor: '#e0e0e0' }}>
                <Box sx={{ p: 2, borderBottom: '1px solid #e0e0e0', bgcolor: '#f8fafc', display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Landscape fontSize="small" sx={{ color: '#05307a' }} />
                  <Typography variant="subtitle1" fontWeight={600} color="#05307a">
                    Plot Identification
                  </Typography>
                </Box>
                <Grid container spacing={2} sx={{ p: 2 }}>
                  <Grid item xs={6} sm={4}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Request Number
                    </Typography>
                    <Typography variant="body1" fontWeight={600} color="#05307a">
                      {selectedRequest.requestNumber || '—'}
                    </Typography>
                  </Grid>

                  <Grid item xs={6} sm={4}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      BTR ID
                    </Typography>
                    <Typography variant="body1" fontWeight={600}>
                      {selectedRequest.btrId ?? '—'}
                    </Typography>
                  </Grid>

                  <Grid item xs={6} sm={4}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Land Type
                    </Typography>
                    <Chip
                      label={selectedRequest.landType || '—'}
                      size="small"
                      color={selectedRequest.landType === 'DRY' ? 'warning' : 'primary'}
                      variant="outlined"
                      sx={{ fontWeight: 600, mt: 0.5 }}
                    />
                  </Grid>

                  <Grid item xs={6} sm={4}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Agricultural Year
                    </Typography>
                    <Typography variant="body2" fontWeight={500}>
                      {selectedRequest.agriYear || '—'}
                    </Typography>
                  </Grid>

                  <Grid item xs={6} sm={4}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Custom Non-BTR Plot
                    </Typography>
                    <Chip
                      label={selectedRequest.impactSnapshot?.isCustomNonBtrPlot ? 'Yes' : 'No'}
                      size="small"
                      variant="outlined"
                      color={selectedRequest.impactSnapshot?.isCustomNonBtrPlot ? 'secondary' : 'default'}
                    />
                  </Grid>

                  <Grid item xs={12} sm={4}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Plot Owner Name
                    </Typography>
                    <Typography variant="body2" fontWeight={500}>
                      {selectedRequest.impactSnapshot?.ownerName || 'Not recorded'}
                    </Typography>
                  </Grid>
                </Grid>
              </Card>

              {/* Impact Assessment & Live Dependency Preview Card */}
              <Card
                variant="outlined"
                sx={{
                  borderRadius: 2,
                  borderColor: selectedRequest.impactSnapshot?.hasCluster ? '#ffcdd2' : '#c8e6c9',
                  bgcolor: selectedRequest.impactSnapshot?.hasCluster ? '#fffbfb' : '#f9fdf9'
                }}
              >
                <Box
                  sx={{
                    p: 2,
                    borderBottom: '1px solid',
                    borderColor: selectedRequest.impactSnapshot?.hasCluster ? '#ffcdd2' : '#c8e6c9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 1
                  }}
                >
                  <Stack direction="row" spacing={1} alignItems="center">
                    <FactCheck
                      fontSize="small"
                      sx={{ color: selectedRequest.impactSnapshot?.hasCluster ? '#c62828' : '#2e7d32' }}
                    />
                    <Typography
                      variant="subtitle1"
                      fontWeight={600}
                      color={selectedRequest.impactSnapshot?.hasCluster ? '#c62828' : '#2e7d32'}
                    >
                      Impact Assessment & System Dependencies
                    </Typography>
                  </Stack>

                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={
                      impactLoading || clusterLogLoading ? (
                        <CircularProgress size={14} color="inherit" />
                      ) : (
                        <Refresh fontSize="small" />
                      )
                    }
                    onClick={() => {
                      if (selectedRequest?.requestId) {
                        fetchImpactPreview(selectedRequest.requestId, selectedRequest);
                      } else {
                        resolveAndFetchClusterLog(selectedRequest);
                      }
                    }}
                    disabled={impactLoading || clusterLogLoading}
                    sx={{ textTransform: 'none', py: 0.25, px: 1, fontSize: '0.75rem' }}
                  >
                    {impactLoading || clusterLogLoading ? 'Checking…' : 'Re-check Dependencies'}
                  </Button>
                </Box>

                {/* Base Cluster Status Row */}
                <Grid container spacing={2} sx={{ p: 2, pb: 1 }}>
                  <Grid item xs={6} sm={4}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Associated Cluster
                    </Typography>
                    <Chip
                      label={selectedRequest.impactSnapshot?.hasCluster ? 'Has Active Cluster' : 'No Cluster'}
                      size="small"
                      color={selectedRequest.impactSnapshot?.hasCluster ? 'error' : 'success'}
                      variant="filled"
                      sx={{ fontWeight: 600, mt: 0.5 }}
                    />
                  </Grid>

                  <Grid item xs={6} sm={4}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Cluster Number
                    </Typography>
                    <Typography variant="body1" fontWeight={700} color="#05307a">
                      {selectedRequest.impactSnapshot?.clusterNumber != null
                        ? `#${selectedRequest.impactSnapshot.clusterNumber}`
                        : 'None'}
                    </Typography>
                  </Grid>

                  {/* <Grid item xs={6} sm={3}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Cluster ID
                    </Typography>
                    <Typography variant="body1" fontWeight={600} color="#05307a">
                      {getClusterId(selectedRequest, impactPreview) || '—'}
                    </Typography>
                  </Grid> */}

                  <Grid item xs={6} sm={4}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Cluster Details Found
                    </Typography>
                    <Typography variant="body1" fontWeight={600} color="#c62828">
                      {impactPreview?.clusterDetailsFound ??
                        selectedRequest.impactSnapshot?.totalClusterDetailsImpacted ??
                        0}{' '}
                      detail row(s)
                    </Typography>
                  </Grid>
                </Grid>

                <Divider sx={{ mx: 2, my: 1 }} />

                {/* Live Data Check Section with Loader */}
                <Box sx={{ p: 2, pt: 1 }}>
                  {(impactLoading || clusterLogLoading) && !impactPreview && !clusterLog ? (
                    <Box
                      sx={{
                        p: 3,
                        textAlign: 'center',
                        bgcolor: 'rgba(5, 48, 122, 0.03)',
                        borderRadius: 2,
                        border: '1px dashed #90caf9',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 1.5
                      }}
                    >
                      <CircularProgress size={32} thickness={4} sx={{ color: '#05307a' }} />
                      <Typography variant="subtitle2" fontWeight={600} color="#05307a">
                        Checking related data dependencies…
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Analyzing Tour Diary visits, crop records, NUC data, and linked cluster entries
                      </Typography>
                    </Box>
                  ) : impactError && !impactPreview && !clusterLog ? (
                    <Alert
                      severity="warning"
                      sx={{ borderRadius: 1.5 }}
                      action={
                        <Button
                          color="inherit"
                          size="small"
                          onClick={() => {
                            if (selectedRequest?.requestId) {
                              fetchImpactPreview(selectedRequest.requestId, selectedRequest);
                            } else {
                              resolveAndFetchClusterLog(selectedRequest);
                            }
                          }}
                        >
                          Retry
                        </Button>
                      }
                    >
                      {impactError}
                    </Alert>
                  ) : impactPreview || clusterLog ? (
                    <Stack spacing={2}>
                      {/* Metric Mini Cards */}
                      <Grid container spacing={1.5}>
                        <Grid item xs={6} sm={3}>
                          <Paper
                            variant="outlined"
                            sx={{
                              p: 1.5,
                              borderRadius: 1.5,
                              textAlign: 'center',
                              bgcolor: impactPreview?.tourDiaryRecordsFound > 0 ? '#fff8e1' : '#f9fbf9',
                              borderColor: impactPreview?.tourDiaryRecordsFound > 0 ? '#ffe082' : '#e0e0e0'
                            }}
                          >
                            <Stack direction="row" justifyContent="center" alignItems="center" spacing={0.5} sx={{ mb: 0.5 }}>
                              <DirectionsCar
                                fontSize="small"
                                sx={{ color: impactPreview?.tourDiaryRecordsFound > 0 ? '#f57c00' : '#4caf50' }}
                              />
                              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                TOUR DIARY
                              </Typography>
                            </Stack>
                            <Typography
                              variant="h5"
                              fontWeight={700}
                              color={impactPreview?.tourDiaryRecordsFound > 0 ? '#e65100' : '#2e7d32'}
                            >
                              {impactPreview?.tourDiaryRecordsFound ?? 0}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              visit(s) found
                            </Typography>
                          </Paper>
                        </Grid>

                        <Grid item xs={6} sm={3}>
                          <Paper
                            variant="outlined"
                            sx={{
                              p: 1.5,
                              borderRadius: 1.5,
                              textAlign: 'center',
                              bgcolor: impactPreview?.clusterDetailsFound > 0 ? '#ffebee' : '#f9fbf9',
                              borderColor: impactPreview?.clusterDetailsFound > 0 ? '#ffcdd2' : '#e0e0e0'
                            }}
                          >
                            <Stack direction="row" justifyContent="center" alignItems="center" spacing={0.5} sx={{ mb: 0.5 }}>
                              <Hub
                                fontSize="small"
                                sx={{ color: impactPreview?.clusterDetailsFound > 0 ? '#d32f2f' : '#4caf50' }}
                              />
                              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                CLUSTER DETAILS
                              </Typography>
                            </Stack>
                            <Typography
                              variant="h5"
                              fontWeight={700}
                              color={impactPreview?.clusterDetailsFound > 0 ? '#c62828' : '#2e7d32'}
                            >
                              {impactPreview?.clusterDetailsFound ?? selectedRequest?.impactSnapshot?.totalClusterDetailsImpacted ?? 0}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              row(s) impacted
                            </Typography>
                          </Paper>
                        </Grid>

                        <Grid item xs={6} sm={3}>
                          <Paper
                            variant="outlined"
                            sx={{
                              p: 1.5,
                              borderRadius: 1.5,
                              textAlign: 'center',
                              bgcolor: (clusterLog?.cropDetails?.length > 0 || impactPreview?.cropRecordsFound > 0) ? '#fff3e0' : '#f9fbf9',
                              borderColor: (clusterLog?.cropDetails?.length > 0 || impactPreview?.cropRecordsFound > 0) ? '#ffcc80' : '#e0e0e0'
                            }}
                          >
                            <Stack direction="row" justifyContent="center" alignItems="center" spacing={0.5} sx={{ mb: 0.5 }}>
                              <Agriculture
                                fontSize="small"
                                sx={{ color: (clusterLog?.cropDetails?.length > 0 || impactPreview?.cropRecordsFound > 0) ? '#ef6c00' : '#4caf50' }}
                              />
                              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                CROP RECORDS
                              </Typography>
                            </Stack>
                            <Typography
                              variant="h5"
                              fontWeight={700}
                              color={(clusterLog?.cropDetails?.length > 0 || impactPreview?.cropRecordsFound > 0) ? '#e65100' : '#2e7d32'}
                            >
                              {clusterLogLoading ? '…' : (clusterLog?.cropDetails ? clusterLog.cropDetails.length : (impactPreview?.cropRecordsFound ?? 0))}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              record(s) found
                            </Typography>
                          </Paper>
                        </Grid>

                        <Grid item xs={6} sm={3}>
                          <Paper
                            variant="outlined"
                            sx={{
                              p: 1.5,
                              borderRadius: 1.5,
                              textAlign: 'center',
                              bgcolor: (clusterLog?.nucDetails?.length > 0 || impactPreview?.nucRecordsFound > 0) ? '#f3e5f5' : '#f9fbf9',
                              borderColor: (clusterLog?.nucDetails?.length > 0 || impactPreview?.nucRecordsFound > 0) ? '#e1bee7' : '#e0e0e0'
                            }}
                          >
                            <Stack direction="row" justifyContent="center" alignItems="center" spacing={0.5} sx={{ mb: 0.5 }}>
                              <Layers
                                fontSize="small"
                                sx={{ color: (clusterLog?.nucDetails?.length > 0 || impactPreview?.nucRecordsFound > 0) ? '#7b1fa2' : '#4caf50' }}
                              />
                              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                NUC RECORDS
                              </Typography>
                            </Stack>
                            <Typography
                              variant="h5"
                              fontWeight={700}
                              color={(clusterLog?.nucDetails?.length > 0 || impactPreview?.nucRecordsFound > 0) ? '#6a1b9a' : '#2e7d32'}
                            >
                              {clusterLogLoading ? '…' : (clusterLog?.nucDetails ? clusterLog.nucDetails.length : (impactPreview?.nucRecordsFound ?? 0))}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              record(s) found
                            </Typography>
                          </Paper>
                        </Grid>
                      </Grid>

                      {/* Detailed Dependency Tabs */}
                      <Box sx={{ mt: 1 }}>
                        <Box sx={{ borderBottom: 1, borderColor: '#e0e0e0', bgcolor: '#f4f7fb', borderRadius: '8px 8px 0 0' }}>
                          <Tabs
                            value={activeTab}
                            onChange={(e, val) => setActiveTab(val)}
                            textColor="primary"
                            indicatorColor="primary"
                            variant="scrollable"
                            scrollButtons="auto"
                            sx={{
                              minHeight: 40,
                              '& .MuiTab-root': {
                                textTransform: 'none',
                                fontWeight: 600,
                                fontSize: '0.82rem',
                                minHeight: 40,
                                py: 0.5,
                                px: 2
                              }
                            }}
                          >
                            <Tab
                              icon={<Agriculture sx={{ fontSize: 18 }} />}
                              iconPosition="start"
                              label={`Crop Records (${clusterLog?.cropDetails ? clusterLog.cropDetails.length : (impactPreview?.cropRecordsFound ?? 0)})`}
                            />
                            <Tab
                              icon={<Layers sx={{ fontSize: 18 }} />}
                              iconPosition="start"
                              label={`NUC Details (${clusterLog?.nucDetails ? clusterLog.nucDetails.length : (impactPreview?.nucRecordsFound ?? 0)})`}
                            />
                            <Tab
                              icon={<DirectionsCar sx={{ fontSize: 18 }} />}
                              iconPosition="start"
                              label={`Tour Diary (${impactPreview?.tourDiaryVisits?.length ?? impactPreview?.tourDiaryRecordsFound ?? 0})`}
                            />
                            {((clusterLog?.landUtilizationDetails && clusterLog.landUtilizationDetails.length > 0) ||
                              (clusterLog?.irrigationDetails && clusterLog.irrigationDetails.length > 0) ||
                              (clusterLog?.availablePlotDetails && clusterLog.availablePlotDetails.length > 0)) && (
                                <Tab
                                  icon={<FactCheck sx={{ fontSize: 18 }} />}
                                  iconPosition="start"
                                  label="Other Cluster Records"
                                />
                              )}
                          </Tabs>
                        </Box>

                        {/* TAB 0: CROPS */}
                        {activeTab === 0 && (
                          <Box sx={{ pt: 2 }}>
                            {clusterLogLoading ? (
                              <Box sx={{ p: 3, textAlign: 'center' }}>
                                <CircularProgress size={26} sx={{ color: '#05307a' }} />
                                <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
                                  Fetching cluster crop records from Form 1 log...
                                </Typography>
                              </Box>
                            ) : clusterLog?.cropDetails && clusterLog.cropDetails.length > 0 ? (
                              <Stack spacing={1.5}>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                                  <Typography variant="subtitle2" fontWeight={600} color="#05307a">
                                    Found {clusterLog.cropDetails.length} crop record(s) in this cluster
                                  </Typography>
                                  <Chip
                                    label={`Total Cultivated Area: ${totalCropArea.toFixed(2)} cent`}
                                    size="small"
                                    sx={{ bgcolor: '#e8f5e9', color: '#1b5e20', fontWeight: 600, border: '1px solid #a5d6a7' }}
                                  />
                                </Box>

                                <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 1.5, maxHeight: 320, overflow: 'auto', '&::-webkit-scrollbar': { height: 6, width: 6 }, '&::-webkit-scrollbar-thumb': { backgroundColor: '#05307a', borderRadius: 3 } }}>
                                  <Table size="small" stickyHeader sx={{ minWidth: 720 }}>
                                    <TableHead>
                                      <TableRow>
                                        <TableCell sx={{ bgcolor: '#05307a', color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }}>#</TableCell>
                                        <TableCell sx={{ bgcolor: '#05307a', color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Crop Name</TableCell>
                                        <TableCell sx={{ bgcolor: '#05307a', color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Type</TableCell>
                                        <TableCell sx={{ bgcolor: '#05307a', color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Growth Stage</TableCell>
                                        <TableCell sx={{ bgcolor: '#05307a', color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }} align="right">Area</TableCell>
                                        <TableCell sx={{ bgcolor: '#05307a', color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }} align="center">Irrigated</TableCell>
                                        <TableCell sx={{ bgcolor: '#05307a', color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Season</TableCell>
                                      </TableRow>
                                    </TableHead>
                                    <TableBody>
                                      {clusterLog.cropDetails.map((crop, cIdx) => (
                                        <TableRow key={crop.id || cIdx} hover sx={{ '&:nth-of-type(even)': { bgcolor: '#fbfcfd' } }}>
                                          <TableCell sx={{ fontSize: '0.78rem', py: 0.8, color: 'text.secondary' }}>{cIdx + 1}</TableCell>
                                          <TableCell sx={{ fontSize: '0.82rem', fontWeight: 600, color: '#1a237e' }}>
                                            {cleanCropName(crop.cropNameEn || crop.cropName)}
                                          </TableCell>
                                          <TableCell sx={{ fontSize: '0.78rem', py: 0.8 }}>
                                            <Chip
                                              label={crop.cropType || 'seasonal'}
                                              size="small"
                                              variant="outlined"
                                              sx={{ height: 20, fontSize: '0.7rem', textTransform: 'capitalize' }}
                                            />
                                          </TableCell>
                                          <TableCell sx={{ fontSize: '0.78rem', py: 0.8, color: 'text.secondary' }}>
                                            {crop.cropGrowthStage || 'No classification'}
                                          </TableCell>
                                          <TableCell sx={{ fontSize: '0.82rem', fontWeight: 600, py: 0.8 }} align="right">
                                            {crop.cropArea != null ? `${crop.cropArea} ${crop.unit || 'cent'}` : '—'}
                                          </TableCell>
                                          <TableCell align="center" sx={{ py: 0.8 }}>
                                            <Chip
                                              label={crop.isIrrigated ? 'Yes' : 'No'}
                                              size="small"
                                              color={crop.isIrrigated ? 'success' : 'default'}
                                              variant={crop.isIrrigated ? 'filled' : 'outlined'}
                                              sx={{ height: 20, fontSize: '0.7rem', fontWeight: 600 }}
                                            />
                                          </TableCell>
                                          <TableCell sx={{ fontSize: '0.78rem', py: 0.8 }}>
                                            <Chip
                                              label={getSeasonName(crop.seasonId)}
                                              size="small"
                                              variant="outlined"
                                              color="primary"
                                              sx={{ height: 20, fontSize: '0.7rem' }}
                                            />
                                          </TableCell>
                                        </TableRow>
                                      ))}
                                    </TableBody>
                                  </Table>
                                </TableContainer>
                              </Stack>
                            ) : (
                              <Box sx={{ p: 2, bgcolor: '#f0fdf4', borderRadius: 1.5, border: '1px solid #bbf7d0' }}>
                                <Typography variant="body2" color="#166534">
                                  ✓ No crop records recorded for this cluster.
                                </Typography>
                              </Box>
                            )}
                          </Box>
                        )}

                        {/* TAB 1: NUC DETAILS */}
                        {activeTab === 1 && (
                          <Box sx={{ pt: 2 }}>
                            {clusterLogLoading ? (
                              <Box sx={{ p: 3, textAlign: 'center' }}>
                                <CircularProgress size={26} sx={{ color: '#05307a' }} />
                                <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
                                  Fetching NUC entries from Form 1 log...
                                </Typography>
                              </Box>
                            ) : clusterLog?.nucDetails && clusterLog.nucDetails.length > 0 ? (
                              <Stack spacing={1.5}>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                                  <Typography variant="subtitle2" fontWeight={600} color="#05307a">
                                    Found {clusterLog.nucDetails.length} NUC block entry(s)
                                  </Typography>
                                  <Stack direction="row" spacing={1} flexWrap="wrap">
                                    <Chip
                                      label={`NUC: ${totalNucSummary.nucArea.toFixed(1)} cents`}
                                      size="small"
                                      sx={{ bgcolor: '#f3e5f5', color: '#6a1b9a', fontWeight: 600, border: '1px solid #e1bee7' }}
                                    />
                                    <Chip
                                      label={`FFS: ${totalNucSummary.ffsArea.toFixed(1)} cents`}
                                      size="small"
                                      sx={{ bgcolor: '#e1f5fe', color: '#0277bd', fontWeight: 600, border: '1px solid #b3e5fc' }}
                                    />
                                    <Chip
                                      label={`COS: ${totalNucSummary.cosArea.toFixed(1)} cents`}
                                      size="small"
                                      sx={{ bgcolor: '#fff3e0', color: '#e65100', fontWeight: 600, border: '1px solid #ffe0b2' }}
                                    />
                                    <Chip
                                      label={`Total: ${totalNucSummary.totalArea.toFixed(1)} cents`}
                                      size="small"
                                      sx={{ bgcolor: '#e8f5e9', color: '#1b5e20', fontWeight: 700, border: '1px solid #a5d6a7' }}
                                    />
                                  </Stack>
                                </Box>

                                <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 1.5, maxHeight: 320, overflow: 'auto', '&::-webkit-scrollbar': { height: 6, width: 6 }, '&::-webkit-scrollbar-thumb': { backgroundColor: '#05307a', borderRadius: 3 } }}>
                                  <Table size="small" stickyHeader sx={{ minWidth: 840 }}>
                                    <TableHead>
                                      <TableRow>
                                        <TableCell sx={{ bgcolor: '#05307a', color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }}>#</TableCell>
                                        <TableCell sx={{ bgcolor: '#05307a', color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Cluster Label</TableCell>
                                        <TableCell sx={{ bgcolor: '#05307a', color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }} align="right">NUC Area (cents)</TableCell>
                                        <TableCell sx={{ bgcolor: '#05307a', color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }} align="right">FFS Area (cents)</TableCell>
                                        <TableCell sx={{ bgcolor: '#05307a', color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }} align="right">COS Area (cents)</TableCell>
                                        <TableCell sx={{ bgcolor: '#05307a', color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }} align="right">Block Total (cents)</TableCell>
                                        <TableCell sx={{ bgcolor: '#05307a', color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Season</TableCell>
                                        <TableCell sx={{ bgcolor: '#05307a', color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Remark</TableCell>
                                      </TableRow>
                                    </TableHead>
                                    <TableBody>
                                      {clusterLog.nucDetails.map((nuc, nIdx) => {
                                        const blockTotal =
                                          (Number(nuc.nucArea) || 0) +
                                          (Number(nuc.ffsArea) || 0) +
                                          (Number(nuc.cosArea) || 0);
                                        return (
                                          <TableRow key={nuc.nucId || nIdx} hover sx={{ '&:nth-of-type(even)': { bgcolor: '#fbfcfd' } }}>
                                            <TableCell sx={{ fontSize: '0.78rem', py: 0.8, color: 'text.secondary' }}>{nIdx + 1}</TableCell>
                                            <TableCell sx={{ py: 0.8 }}>
                                              <Chip
                                                label={nuc.clusterLabel || '—'}
                                                size="small"
                                                sx={{ bgcolor: '#05307a', color: 'white', fontWeight: 700, height: 22, fontSize: '0.72rem' }}
                                              />
                                            </TableCell>
                                            <TableCell sx={{ fontSize: '0.82rem', fontWeight: 600, py: 0.8 }} align="right">
                                              {nuc.nucArea ?? 0}
                                            </TableCell>
                                            <TableCell sx={{ fontSize: '0.82rem', fontWeight: 600, py: 0.8 }} align="right">
                                              {nuc.ffsArea ?? 0}
                                            </TableCell>
                                            <TableCell sx={{ fontSize: '0.82rem', fontWeight: 600, py: 0.8 }} align="right">
                                              {nuc.cosArea ?? 0}
                                            </TableCell>
                                            <TableCell sx={{ fontSize: '0.82rem', fontWeight: 700, color: '#05307a', py: 0.8 }} align="right">
                                              {blockTotal}
                                            </TableCell>
                                            <TableCell sx={{ fontSize: '0.78rem', py: 0.8 }}>
                                              <Chip
                                                label={getSeasonName(nuc.seasonId)}
                                                size="small"
                                                variant="outlined"
                                                color="primary"
                                                sx={{ height: 20, fontSize: '0.7rem' }}
                                              />
                                            </TableCell>
                                            <TableCell sx={{ fontSize: '0.78rem', py: 0.8, color: nuc.remark ? 'text.primary' : 'text.secondary' }}>
                                              {nuc.remark || '—'}
                                            </TableCell>
                                          </TableRow>
                                        );
                                      })}
                                    </TableBody>
                                  </Table>
                                </TableContainer>
                              </Stack>
                            ) : (
                              <Box sx={{ p: 2, bgcolor: '#f0fdf4', borderRadius: 1.5, border: '1px solid #bbf7d0' }}>
                                <Typography variant="body2" color="#166534">
                                  ✓ No NUC records recorded for this cluster.
                                </Typography>
                              </Box>
                            )}
                          </Box>
                        )}

                        {/* TAB 2: TOUR DIARY */}
                        {activeTab === 2 && (
                          <Box sx={{ pt: 2 }}>
                            {Array.isArray(impactPreview?.tourDiaryVisits) && impactPreview.tourDiaryVisits.length > 0 ? (
                              <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 1.5, maxHeight: 320, overflow: 'auto', '&::-webkit-scrollbar': { height: 6, width: 6 }, '&::-webkit-scrollbar-thumb': { backgroundColor: '#05307a', borderRadius: 3 } }}>
                                <Table size="small" stickyHeader sx={{ minWidth: 620 }}>
                                  <TableHead>
                                    <TableRow>
                                      <TableCell sx={{ bgcolor: '#05307a', color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Action Date</TableCell>
                                      <TableCell sx={{ bgcolor: '#05307a', color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Entry Type</TableCell>
                                      <TableCell sx={{ bgcolor: '#05307a', color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Status</TableCell>
                                      <TableCell sx={{ bgcolor: '#05307a', color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Distance</TableCell>
                                      <TableCell sx={{ bgcolor: '#05307a', color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Remark</TableCell>
                                    </TableRow>
                                  </TableHead>
                                  <TableBody>
                                    {impactPreview.tourDiaryVisits.map((visit, vIdx) => (
                                      <TableRow key={vIdx} hover sx={{ '&:nth-of-type(even)': { bgcolor: '#fbfcfd' } }}>
                                        <TableCell sx={{ fontSize: '0.8rem', fontWeight: 500, whiteSpace: 'nowrap' }}>
                                          {formatDate(visit.actionDate)}
                                        </TableCell>
                                        <TableCell>
                                          <Chip
                                            label={visit.reportEntryType || 'SYSTEM'}
                                            size="small"
                                            variant="outlined"
                                            color={visit.reportEntryType === 'MANUAL' ? 'secondary' : 'default'}
                                            sx={{ height: 20, fontSize: '0.7rem', fontWeight: 600 }}
                                          />
                                        </TableCell>
                                        <TableCell>
                                          <Chip
                                            label={visit.status || 'RECORDED'}
                                            size="small"
                                            color="success"
                                            variant="filled"
                                            sx={{ height: 20, fontSize: '0.7rem', fontWeight: 600 }}
                                          />
                                        </TableCell>
                                        <TableCell sx={{ fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                                          {visit.distance != null ? `${visit.distance} km` : '—'}
                                        </TableCell>
                                        <TableCell sx={{ fontSize: '0.8rem', color: visit.remark ? 'text.primary' : 'text.secondary' }}>
                                          {visit.remark || '—'}
                                        </TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              </TableContainer>
                            ) : (
                              <Box sx={{ p: 1.5, bgcolor: '#f0fdf4', borderRadius: 1.5, border: '1px solid #bbf7d0' }}>
                                <Typography variant="body2" color="#166534">
                                  ✓ No Tour Diary visits recorded for this cluster.
                                </Typography>
                              </Box>
                            )}
                          </Box>
                        )}

                        {/* TAB 3: OTHER CLUSTER RECORDS */}
                        {activeTab === 3 && (
                          <Box sx={{ pt: 2 }}>
                            <Stack spacing={2}>
                              {clusterLog?.landUtilizationDetails && clusterLog.landUtilizationDetails.length > 0 && (
                                <Box>
                                  <Typography variant="subtitle2" fontWeight={600} color="#05307a" sx={{ mb: 1 }}>
                                    Land Utilization Details ({clusterLog.landUtilizationDetails.length})
                                  </Typography>
                                  <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 1.5, overflowX: 'auto' }}>
                                    <Table size="small" sx={{ minWidth: 500 }}>
                                      <TableHead sx={{ bgcolor: '#05307a' }}>
                                        <TableRow>
                                          <TableCell sx={{ color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }}>#</TableCell>
                                          <TableCell sx={{ color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Type / Description</TableCell>
                                          <TableCell sx={{ color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Area (cents)</TableCell>
                                          <TableCell sx={{ color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Remarks</TableCell>
                                        </TableRow>
                                      </TableHead>
                                      <TableBody>
                                        {clusterLog.landUtilizationDetails.map((lu, luIdx) => (
                                          <TableRow key={luIdx} hover>
                                            <TableCell sx={{ fontSize: '0.78rem' }}>{luIdx + 1}</TableCell>
                                            <TableCell sx={{ fontSize: '0.8rem', fontWeight: 500 }}>
                                              {lu.utilizationType || lu.description || lu.landTypeName || '—'}
                                            </TableCell>
                                            <TableCell sx={{ fontSize: '0.8rem', fontWeight: 600 }}>
                                              {lu.area != null ? `${lu.area} cents` : '—'}
                                            </TableCell>
                                            <TableCell sx={{ fontSize: '0.78rem' }}>{lu.remarks || '—'}</TableCell>
                                          </TableRow>
                                        ))}
                                      </TableBody>
                                    </Table>
                                  </TableContainer>
                                </Box>
                              )}

                              {clusterLog?.irrigationDetails && clusterLog.irrigationDetails.length > 0 && (
                                <Box>
                                  <Typography variant="subtitle2" fontWeight={600} color="#05307a" sx={{ mb: 1 }}>
                                    Irrigation Details ({clusterLog.irrigationDetails.length})
                                  </Typography>
                                  <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 1.5, overflowX: 'auto' }}>
                                    <Table size="small" sx={{ minWidth: 450 }}>
                                      <TableHead sx={{ bgcolor: '#05307a' }}>
                                        <TableRow>
                                          <TableCell sx={{ color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }}>#</TableCell>
                                          <TableCell sx={{ color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Source / Method</TableCell>
                                          <TableCell sx={{ color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Area (cents)</TableCell>
                                        </TableRow>
                                      </TableHead>
                                      <TableBody>
                                        {clusterLog.irrigationDetails.map((ir, irIdx) => (
                                          <TableRow key={irIdx} hover>
                                            <TableCell sx={{ fontSize: '0.78rem' }}>{irIdx + 1}</TableCell>
                                            <TableCell sx={{ fontSize: '0.8rem', fontWeight: 500 }}>
                                              {ir.source || ir.irrigationType || '—'}
                                            </TableCell>
                                            <TableCell sx={{ fontSize: '0.8rem', fontWeight: 600 }}>
                                              {ir.area != null ? `${ir.area} cents` : '—'}
                                            </TableCell>
                                          </TableRow>
                                        ))}
                                      </TableBody>
                                    </Table>
                                  </TableContainer>
                                </Box>
                              )}

                              {clusterLog?.availablePlotDetails && clusterLog.availablePlotDetails.length > 0 && (
                                <Box>
                                  <Typography variant="subtitle2" fontWeight={600} color="#05307a" sx={{ mb: 1 }}>
                                    Available Plot Details ({clusterLog.availablePlotDetails.length})
                                  </Typography>
                                  <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 1.5, overflowX: 'auto' }}>
                                    <Table size="small" sx={{ minWidth: 450 }}>
                                      <TableHead sx={{ bgcolor: '#05307a' }}>
                                        <TableRow>
                                          <TableCell sx={{ color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }}>#</TableCell>
                                          <TableCell sx={{ color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Plot Identification</TableCell>
                                          <TableCell sx={{ color: 'white', fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Status</TableCell>
                                        </TableRow>
                                      </TableHead>
                                      <TableBody>
                                        {clusterLog.availablePlotDetails.map((ap, apIdx) => (
                                          <TableRow key={apIdx} hover>
                                            <TableCell sx={{ fontSize: '0.78rem' }}>{apIdx + 1}</TableCell>
                                            <TableCell sx={{ fontSize: '0.8rem', fontWeight: 500 }}>
                                              {ap.plotNumber || ap.plotId || ap.id || '—'}
                                            </TableCell>
                                            <TableCell sx={{ fontSize: '0.78rem' }}>{ap.status || 'AVAILABLE'}</TableCell>
                                          </TableRow>
                                        ))}
                                      </TableBody>
                                    </Table>
                                  </TableContainer>
                                </Box>
                              )}
                            </Stack>
                          </Box>
                        )}
                      </Box>
                    </Stack>
                  ) : null}
                </Box>
              </Card>

              {/* Requester & Reason Card */}
              <Card variant="outlined" sx={{ borderRadius: 2, borderColor: '#e0e0e0' }}>
                <Box sx={{ p: 2, borderBottom: '1px solid #e0e0e0', bgcolor: '#f8fafc', display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Person fontSize="small" sx={{ color: '#05307a' }} />
                  <Typography variant="subtitle1" fontWeight={600} color="#05307a">
                    Requester Information
                  </Typography>
                </Box>
                <Box sx={{ p: 2 }}>
                  <Grid container spacing={2} sx={{ mb: 2 }}>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Requested By
                      </Typography>
                      <Typography variant="body1" fontWeight={600}>
                        {displayName(selectedRequest.requestedByName, selectedRequest.requestedBy)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ wordBreak: 'break-all' }}>
                        User ID: {selectedRequest.requestedBy || '—'}
                      </Typography>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Requested On
                      </Typography>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <CalendarToday fontSize="small" color="action" />
                        <Typography variant="body1" fontWeight={500}>
                          {formatDate(selectedRequest.requestedAt)} {formatTime(selectedRequest.requestedAt)}
                        </Typography>
                      </Stack>
                    </Grid>
                  </Grid>

                  <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.5 }}>
                    Reason for Deletion
                  </Typography>
                  <Paper
                    variant="outlined"
                    sx={{
                      p: 2,
                      bgcolor: '#fff8e1',
                      borderColor: '#ffe082',
                      borderRadius: 1.5,
                      minHeight: 60
                    }}
                  >
                    <Typography variant="body2" sx={{ color: '#5d4037', fontWeight: 500 }}>
                      {selectedRequest.reason || 'No reason provided by the requester'}
                    </Typography>
                  </Paper>
                </Box>
              </Card>

              {/* Approver / Decision Card */}
              <Card variant="outlined" sx={{ borderRadius: 2, borderColor: '#e0e0e0' }}>
                <Box sx={{ p: 2, borderBottom: '1px solid #e0e0e0', bgcolor: '#f8fafc' }}>
                  <Typography variant="subtitle1" fontWeight={600} color="#05307a">
                    Review & Approval Status
                  </Typography>
                </Box>
                <Box sx={{ p: 2 }}>
                  {['pending', 'requested'].includes(getStatusInfo(selectedRequest).key) ? (
                    <Alert severity="warning" sx={{ borderRadius: 1.5 }}>
                      This request is currently pending review by the authorized approver/admin.
                    </Alert>
                  ) : (
                    <Grid container spacing={2}>
                      <Grid item xs={12} sm={6}>
                        <Typography variant="caption" color="text.secondary" display="block">
                          Actioned By
                        </Typography>
                        <Typography variant="body1" fontWeight={600}>
                          {displayName(selectedRequest.reviewedByName || selectedRequest.approvedByName, selectedRequest.reviewedBy || selectedRequest.approvedBy)}
                        </Typography>
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <Typography variant="caption" color="text.secondary" display="block">
                          Actioned On
                        </Typography>
                        <Typography variant="body1" fontWeight={500}>
                          {formatDate(selectedRequest.reviewedAt || selectedRequest.approvedAt)} {formatTime(selectedRequest.reviewedAt || selectedRequest.approvedAt)}
                        </Typography>
                      </Grid>
                      {(selectedRequest.adminRemark || selectedRequest.approvedRemark) && (
                        <Grid item xs={12}>
                          <Typography variant="caption" color="text.secondary" display="block">
                            Approver Remarks
                          </Typography>
                          <Paper
                            variant="outlined"
                            sx={{
                              p: 1.5,
                              bgcolor: '#f5f5f5',
                              borderRadius: 1,
                              mt: 0.5
                            }}
                          >
                            <Typography variant="body2">{selectedRequest.adminRemark || selectedRequest.approvedRemark}</Typography>
                          </Paper>
                        </Grid>
                      )}
                    </Grid>
                  )}
                </Box>
              </Card>
            </Stack>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2, bgcolor: '#f8f9fa', borderTop: '1px solid #e0e0e0' }}>
          {selectedRequest &&
            ['pending', 'requested'].includes(getStatusInfo(selectedRequest).key) && (
              <>
                <Button
                  variant="contained"
                  color="error"
                  startIcon={<DeleteForever />}
                  onClick={() => {
                    const req = selectedRequest;
                    setViewDialog(false);
                    handleOpenApproveDeleteDialog(req);
                  }}
                  sx={{ minWidth: 240 }}
                >
                  Approve & Permanently Delete
                </Button>
                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<Cancel />}
                  onClick={() => {
                    const req = selectedRequest;
                    setViewDialog(false);
                    handleOpenRejectDialog(req);
                  }}
                >
                  Reject Request
                </Button>
              </>
            )}

          <Button onClick={() => setViewDialog(false)} variant="outlined">
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* ================= APPROVE & PERMANENTLY DELETE CONFIRMATION DIALOG ================= */}
      <Dialog
        open={approveDeleteDialog}
        onClose={() => !processing && handleCloseApproveDeleteDialog()}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 3,
            maxWidth: '640px',
            width: '100%',
            overflow: 'hidden'
          }
        }}
      >
        <DialogTitle
          sx={{
            bgcolor: '#c62828',
            color: 'white',
            py: 2,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <DeleteForever sx={{ fontSize: 28, color: 'white' }} />
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700, color: 'white' }}>
                Approve & Permanently Delete KeyPlot
              </Typography>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)' }}>
                {targetRequest?.requestNumber || 'Permanent KeyPlot Deletion'}
              </Typography>
            </Box>
          </Box>
          <IconButton
            onClick={handleCloseApproveDeleteDialog}
            sx={{ color: 'white' }}
            size="small"
            disabled={processing}
          >
            <Clear fontSize="small" />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers sx={{ p: 3 }}>
          <Alert
            severity="error"
            icon={<Warning fontSize="small" />}
            sx={{
              mb: 2.5,
              borderRadius: 2,
              '& .MuiAlert-message': { fontWeight: 500 }
            }}
          >
            <strong>Warning:</strong> This operation will permanently delete the selected KeyPlot and its associated records. This action cannot be undone.
          </Alert>

          <Paper
            variant="outlined"
            sx={{
              p: 2,
              mb: 2.5,
              bgcolor: '#fff8f8',
              borderColor: '#ffcdd2',
              borderRadius: 2
            }}
          >
            <Typography variant="subtitle2" fontWeight={700} color="#b71c1c" sx={{ mb: 1.5 }}>
              Deletion Target Information
            </Typography>

            <Grid container spacing={1.5}>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" display="block">
                  Request Number
                </Typography>
                <Typography variant="body2" fontWeight={600} color="#05307a">
                  {targetRequest?.requestNumber || '—'}
                </Typography>
              </Grid>

              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" display="block">
                  KeyPlot ID
                </Typography>
                <Typography
                  variant="body2"
                  fontWeight={500}
                  sx={{ fontFamily: 'monospace', fontSize: '0.8rem', wordBreak: 'break-all' }}
                >
                  {targetRequest?.keyplotId || '—'}
                </Typography>
              </Grid>

              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" display="block">
                  BTR ID
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {targetRequest?.btrId ?? '—'}
                </Typography>
              </Grid>

              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" display="block">
                  Cluster Number
                </Typography>
                <Typography
                  variant="body2"
                  fontWeight={600}
                  color={
                    targetRequest?.clusterNumber != null || targetRequest?.impactSnapshot?.clusterNumber != null
                      ? '#c62828'
                      : 'text.primary'
                  }
                >
                  {targetRequest?.clusterNumber != null
                    ? `Cluster #${targetRequest.clusterNumber}`
                    : targetRequest?.impactSnapshot?.clusterNumber != null
                    ? `Cluster #${targetRequest.impactSnapshot.clusterNumber}`
                    : 'No Associated Cluster'}
                </Typography>
              </Grid>

              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" display="block">
                  Zone & Taluk
                </Typography>
                <Typography variant="body2" fontWeight={500}>
                  {targetRequest?.zoneName || '—'}
                  {targetRequest?.talukName ? ` (${targetRequest.talukName})` : ''}
                </Typography>
              </Grid>

              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" display="block">
                  Agricultural Year
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {targetRequest?.agriYear || '—'}
                </Typography>
              </Grid>

              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" display="block">
                  Requested By
                </Typography>
                <Typography variant="body2" fontWeight={500}>
                  {displayName(targetRequest?.requestedByName, targetRequest?.requestedBy)}
                </Typography>
              </Grid>

              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" display="block">
                  Land Type
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {targetRequest?.landType || '—'}
                </Typography>
              </Grid>

              <Grid item xs={12}>
                <Typography variant="caption" color="text.secondary" display="block">
                  Request Reason
                </Typography>
                <Typography variant="body2" sx={{ fontStyle: 'italic', color: '#b71c1c' }}>
                  &ldquo;{targetRequest?.reason || 'No reason specified'}&rdquo;
                </Typography>
              </Grid>
            </Grid>
          </Paper>

          {/* Impact Snapshot Preview */}
          <Paper
            variant="outlined"
            sx={{
              p: 2,
              mb: 2.5,
              bgcolor: '#f8fafc',
              borderColor: '#90caf9',
              borderRadius: 2
            }}
          >
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
              <Hub color="primary" fontSize="small" />
              <Typography variant="subtitle2" fontWeight={700} color="#05307a">
                Deletion Impact Snapshot
              </Typography>
            </Stack>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1.5 }}>
              The following associated records will be permanently removed across Form Service and BTR Service:
            </Typography>
            <Grid container spacing={1}>
              <Grid item xs={6} sm={3}>
                <Box sx={{ p: 1, bgcolor: 'white', borderRadius: 1, border: '1px solid #e0e0e0', textAlign: 'center' }}>
                  <Typography variant="caption" color="text.secondary" fontWeight={600} display="block">
                    CROPS
                  </Typography>
                  <Typography variant="h6" fontWeight={700} color="#e65100">
                    {clusterLog?.cropDetails ? clusterLog.cropDetails.length : (impactPreview?.cropRecordsFound ?? 0)}
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Box sx={{ p: 1, bgcolor: 'white', borderRadius: 1, border: '1px solid #e0e0e0', textAlign: 'center' }}>
                  <Typography variant="caption" color="text.secondary" fontWeight={600} display="block">
                    NUC RECORDS
                  </Typography>
                  <Typography variant="h6" fontWeight={700} color="#6a1b9a">
                    {clusterLog?.nucDetails ? clusterLog.nucDetails.length : (impactPreview?.nucRecordsFound ?? 0)}
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Box sx={{ p: 1, bgcolor: 'white', borderRadius: 1, border: '1px solid #e0e0e0', textAlign: 'center' }}>
                  <Typography variant="caption" color="text.secondary" fontWeight={600} display="block">
                    CLUSTER DETAILS
                  </Typography>
                  <Typography variant="h6" fontWeight={700} color="#c62828">
                    {impactPreview?.clusterDetailsFound ?? targetRequest?.impactSnapshot?.totalClusterDetailsImpacted ?? 1}
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Box sx={{ p: 1, bgcolor: 'white', borderRadius: 1, border: '1px solid #e0e0e0', textAlign: 'center' }}>
                  <Typography variant="caption" color="text.secondary" fontWeight={600} display="block">
                    TOUR VISITS
                  </Typography>
                  <Typography variant="h6" fontWeight={700} color="#f57c00">
                    {impactPreview?.tourDiaryRecordsFound ?? 0}
                  </Typography>
                </Box>
              </Grid>
            </Grid>
          </Paper>

          {/* Admin Remarks Input */}
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            Admin Remarks (Optional)
          </Typography>
          <TextField
            fullWidth
            multiline
            rows={2}
            value={adminRemarks}
            onChange={(e) => setAdminRemarks(e.target.value)}
            placeholder="Add administrative remarks or approval notes (optional)..."
            variant="outlined"
            size="small"
            disabled={processing}
            sx={{ mb: 2, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
          />

          {actionError && (
            <Alert severity="error" sx={{ borderRadius: 2 }}>
              <strong>Operation Failed:</strong> {actionError}
            </Alert>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2, bgcolor: '#f8f9fa', borderTop: '1px solid #e0e0e0' }}>
          <Button
            onClick={handleCloseApproveDeleteDialog}
            variant="outlined"
            disabled={processing}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleConfirmApproveAndDelete}
            disabled={processing}
            startIcon={
              processing ? (
                <CircularProgress size={16} color="inherit" />
              ) : (
                <DeleteForever />
              )
            }
            sx={{ minWidth: 260 }}
          >
            {processing ? (stepStatus || 'Processing Deletion…') : 'Approve & Permanently Delete'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ================= REJECTION DIALOG ================= */}
      <Dialog
        open={rejectDialog}
        onClose={() => !rejectSubmitting && handleCloseRejectDialog()}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3, maxWidth: '560px', width: '100%' } }}
      >
        <DialogTitle
          sx={{
            bgcolor: '#d32f2f',
            color: 'white',
            py: 2,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Cancel sx={{ fontSize: 26, color: 'white' }} />
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Reject Deletion Request
              </Typography>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)' }}>
                {targetRejectRequest?.requestNumber || 'Deletion Request'}
              </Typography>
            </Box>
          </Box>
          <IconButton onClick={handleCloseRejectDialog} sx={{ color: 'white' }} size="small" disabled={rejectSubmitting}>
            <Clear fontSize="small" />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers sx={{ p: 3 }}>
          <Alert severity="warning" icon={<Info fontSize="small" />} sx={{ mb: 2.5, borderRadius: 2 }}>
            Rejecting keeps the keyplot intact in the system. A rejection reason is required.
          </Alert>

          {targetRejectRequest && (
            <Box sx={{ mb: 2.5 }}>
              <RequestSummary row={targetRejectRequest} />
            </Box>
          )}

          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            Rejection Reason *
          </Typography>
          <TextField
            fullWidth
            multiline
            rows={3}
            value={rejectRemarks}
            onChange={(e) => setRejectRemarks(e.target.value)}
            placeholder="State the reason why this deletion request is rejected..."
            variant="outlined"
            size="small"
            required
            disabled={rejectSubmitting}
            error={!rejectRemarks.trim()}
            helperText={!rejectRemarks.trim() ? 'A rejection reason is required' : ''}
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
          />
        </DialogContent>

        <DialogActions sx={{ p: 2, bgcolor: '#f8f9fa', borderTop: '1px solid #e0e0e0' }}>
          <Button onClick={handleCloseRejectDialog} variant="outlined" startIcon={<Clear />} disabled={rejectSubmitting}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleConfirmReject}
            disabled={rejectSubmitting || !rejectRemarks.trim()}
            startIcon={
              rejectSubmitting ? (
                <CircularProgress size={16} color="inherit" />
              ) : (
                <Cancel />
              )
            }
            sx={{ minWidth: 160 }}
          >
            {rejectSubmitting ? 'Rejecting…' : 'Reject Request'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar Notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          variant="filled"
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Grid>
  );
}

export default KeyplotDeletionRequests;
