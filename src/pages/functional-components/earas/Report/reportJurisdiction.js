import { useEffect, useMemo, useState } from 'react';
import AuthService from 'pages/authentication/services/authservice';

export const TALUK_ROLES = [
  'Field Inspector',
  'Taluk Level Data Viewer',
  'Taluk Level Approver',
  'Taluk Statistical Officer'
];

export const DISTRICT_ROLES = [
  'District Level Data Viewer',
  'District Level Approver'
];

export const DIRECTORATE_ROLES = [
  'State Level Approver',
  'State Level Viewer',
  'Other Users',
  'EARAS Admin',
  'Super Admin',
  'IT Admin'
];

export const FDC_ROLES = ['Field Data Collector'];

export function readStoredOfficeInfo() {
  try {
    const raw = sessionStorage.getItem('userOfficeInfo');
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export async function ensureUserOfficeInfo() {
  const existing = readStoredOfficeInfo();
  if (
    existing &&
    (existing.officeType ||
      existing.districtOfficeId ||
      existing.districtId ||
      existing.talukOfficeId ||
      existing.talukId ||
      existing.zoneId)
  ) {
    return existing;
  }

  try {
    const info = await AuthService.getUserOfficeInfo();
    if (info && typeof info === 'object') {
      sessionStorage.setItem('userOfficeInfo', JSON.stringify(info));
      return info;
    }
  } catch (err) {
    console.error('Error loading user office info for report scope:', err);
  }
  return existing;
}

export function normalizeJurisdictionName(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/\bdistrict\b/gi, '')
    .replace(/\btaluk\b/gi, '')
    .replace(/\boffice\b/gi, '')
    .replace(/\bstatistical\b/gi, '')
    .replace(/[^a-z0-9]/gi, '');
}

function getNormalizedRoles() {
  const tokenRole = AuthService.getrole();
  const des = AuthService.getdesignation() || localStorage.getItem('des') || '';
  const roleList = Array.isArray(tokenRole)
    ? tokenRole
    : tokenRole
      ? [tokenRole]
      : [];

  return {
    roles: roleList.map((r) => String(r).trim()).filter(Boolean),
    des: String(des).trim()
  };
}

export function getReportJurisdiction(locationState = {}, officeInfoOverride = null) {
  const officeInfo = officeInfoOverride || readStoredOfficeInfo();
  const { roles, des } = getNormalizedRoles();
  const loggedUser =
    AuthService.getusername() || localStorage.getItem('user') || 'System User';

  const primaryRole = roles[0] || des || 'State Level Approver';
  const matchesRoleList = (list) =>
    roles.some((r) => list.some((item) => item.toLowerCase() === r.toLowerCase())) ||
    list.some((item) => item.toLowerCase() === des.toLowerCase());

  const officeTypeRaw = String(
    officeInfo.officeType || locationState?.officeType || ''
  ).toUpperCase();

  let level = 'directorate';
  let officeType = 'DIRECTORATE';

  if (
    matchesRoleList(FDC_ROLES) ||
    des.toLowerCase().includes('field data collector') ||
    officeTypeRaw === 'FIELD_DATA_COLLECTOR'
  ) {
    level = 'field_data_collector';
    officeType = 'FIELD_DATA_COLLECTOR';
  } else if (matchesRoleList(DIRECTORATE_ROLES)) {
    level = 'directorate';
    officeType = 'DIRECTORATE';
  } else if (
    matchesRoleList(TALUK_ROLES) ||
    officeTypeRaw === 'TALUK' ||
    des.toLowerCase().includes('taluk')
  ) {
    level = 'taluk';
    officeType = 'TALUK';
  } else if (
    matchesRoleList(DISTRICT_ROLES) ||
    officeTypeRaw === 'DISTRICT' ||
    des.toLowerCase().includes('district')
  ) {
    level = 'district';
    officeType = 'DISTRICT';
  } else if (officeTypeRaw === 'DIRECTORATE') {
    level = 'directorate';
    officeType = 'DIRECTORATE';
  }

  const rawDis = localStorage.getItem('dis');
  const numericDis =
    rawDis && rawDis !== 'undefined' && rawDis !== 'null' && !Number.isNaN(Number(rawDis))
      ? Number(rawDis)
      : null;

  const districtId =
    officeInfo.districtOfficeId ??
    officeInfo.districtId ??
    numericDis ??
    null;

  const districtName =
    officeInfo.districtName ||
    localStorage.getItem('userDistrict') ||
    (!numericDis && rawDis && rawDis !== 'undefined' && rawDis !== 'null' ? rawDis : '') ||
    '';

  const talukId = officeInfo.talukOfficeId ?? officeInfo.talukId ?? null;
  const talukName = officeInfo.talukName || localStorage.getItem('userTaluk') || '';
  const zoneId = officeInfo.zoneId ?? AuthService.getzone() ?? null;
  const zoneName = officeInfo.zoneName || '';

  return {
    user: loggedUser,
    role: primaryRole,
    roles,
    level, // 'directorate' | 'district' | 'taluk' | 'field_data_collector'
    officeType, // 'DIRECTORATE' | 'DISTRICT' | 'TALUK' | 'FIELD_DATA_COLLECTOR'
    districtId,
    districtName,
    talukId,
    talukName,
    zoneId,
    zoneName,
    hasOfficeInfo: Boolean(
      officeInfo &&
      (officeInfo.officeType ||
        officeInfo.districtOfficeId ||
        officeInfo.districtId ||
        officeInfo.talukOfficeId ||
        officeInfo.talukId ||
        officeInfo.zoneId)
    )
  };
}

export function useReportJurisdiction(locationState = {}) {
  const stateOfficeType = locationState?.officeType || '';
  const [officeInfo, setOfficeInfo] = useState(() => readStoredOfficeInfo());
  const [ready, setReady] = useState(() => {
    const initial = getReportJurisdiction({ officeType: stateOfficeType }, readStoredOfficeInfo());
    if (initial.level === 'directorate') return true;
    return initial.hasOfficeInfo;
  });

  useEffect(() => {
    let active = true;
    const initial = getReportJurisdiction({ officeType: stateOfficeType }, officeInfo);
    if (initial.level === 'directorate' || initial.hasOfficeInfo) {
      setReady(true);
      return undefined;
    }

    ensureUserOfficeInfo().then((fetched) => {
      if (!active) return;
      setOfficeInfo(fetched || {});
      setReady(true);
    });

    return () => {
      active = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const jurisdiction = useMemo(
    () => getReportJurisdiction({ officeType: stateOfficeType }, officeInfo),
    [officeInfo, stateOfficeType]
  );

  return { jurisdiction, officeInfo, ready };
}

export function matchesAssignedDistrict(candidate, jurisdiction) {
  if (!jurisdiction || jurisdiction.level === 'directorate') return true;
  if (!candidate) return false;

  const targetId = jurisdiction.districtId;
  const targetName = normalizeJurisdictionName(jurisdiction.districtName);

  if (typeof candidate === 'object') {
    const candidateIds = [
      candidate.districtId,
      candidate.districtOfficeId,
      candidate.distId,
      candidate.id
    ]
      .filter((v) => v !== null && v !== undefined && v !== '')
      .map((v) => String(v));

    if (targetId !== null && targetId !== undefined && targetId !== '') {
      if (candidateIds.includes(String(targetId))) return true;
    }

    const candidateNames = [
      candidate.districtName,
      candidate.district,
      candidate.distNameEn,
      candidate.name
    ]
      .filter(Boolean)
      .map(normalizeJurisdictionName);

    if (targetName && candidateNames.includes(targetName)) return true;
    return false;
  }

  const candidateStr = String(candidate);
  if (targetId != null && candidateStr === String(targetId)) return true;
  return Boolean(targetName && normalizeJurisdictionName(candidateStr) === targetName);
}

export function matchesAssignedTaluk(candidate, jurisdiction) {
  if (!jurisdiction || jurisdiction.level === 'directorate' || jurisdiction.level === 'district') {
    return true;
  }
  if (!candidate) return false;

  const targetId = jurisdiction.talukId;
  const targetName = normalizeJurisdictionName(jurisdiction.talukName);

  if (typeof candidate === 'object') {
    const candidateIds = [
      candidate.talukId,
      candidate.talukOfficeId,
      candidate.desTalukId,
      candidate.id
    ]
      .filter((v) => v !== null && v !== undefined && v !== '')
      .map((v) => String(v));

    if (targetId !== null && targetId !== undefined && targetId !== '') {
      if (candidateIds.includes(String(targetId))) return true;
    }

    const candidateNames = [
      candidate.talukName,
      candidate.taluk,
      candidate.talukNameEn,
      candidate.name
    ]
      .filter(Boolean)
      .map(normalizeJurisdictionName);

    if (targetName && candidateNames.includes(targetName)) return true;
    return false;
  }

  const candidateStr = String(candidate);
  if (targetId != null && candidateStr === String(targetId)) return true;
  return Boolean(targetName && normalizeJurisdictionName(candidateStr) === targetName);
}

export function canAccessDistrictRow(row, jurisdiction) {
  if (!jurisdiction || jurisdiction.level === 'directorate') return true;
  if (jurisdiction.level === 'district') {
    return matchesAssignedDistrict(row, jurisdiction);
  }
  return false;
}
