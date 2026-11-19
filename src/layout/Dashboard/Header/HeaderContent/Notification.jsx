import { useRef, useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

// material-ui
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import Avatar from '@mui/material/Avatar';
import Badge from '@mui/material/Badge';
import ClickAwayListener from '@mui/material/ClickAwayListener';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemAvatar from '@mui/material/ListItemAvatar';
import ListItemText from '@mui/material/ListItemText';
import ListItemSecondaryAction from '@mui/material/ListItemSecondaryAction';
import Paper from '@mui/material/Paper';
import Popper from '@mui/material/Popper';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import CircularProgress from '@mui/material/CircularProgress';
import Button from '@mui/material/Button';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';

// project import
import MainCard from 'components/MainCard';
import Transitions from 'components/@extended/Transitions';
import api from 'api/api';
import authservice from 'pages/authentication/services/authservice';

// assets
import BellOutlined from '@ant-design/icons/BellOutlined';
import CheckCircleOutlined from '@ant-design/icons/CheckCircleOutlined';
import CheckOutlined from '@ant-design/icons/CheckOutlined';
import SyncOutlined from '@ant-design/icons/SyncOutlined';
import WarningOutlined from '@ant-design/icons/WarningOutlined';
import EditOutlined from '@ant-design/icons/EditOutlined';
import CalendarOutlined from '@ant-design/icons/CalendarOutlined';
import FileDoneOutlined from '@ant-design/icons/FileDoneOutlined';
import InboxOutlined from '@ant-design/icons/InboxOutlined';

// Helper: relative time formatter
const formatNotificationTime = (dateStr) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMin / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short'
  });
};

const formatExactTime = (dateStr) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

// Helper: pick icon and colors based on notification and event type
const getNotificationMeta = (item) => {
  const eventType = (item?.eventType || '').toUpperCase();
  const type = (item?.notificationType || '').toUpperCase();

  if (eventType.includes('APPROVED')) {
    return {
      icon: <CheckCircleOutlined />,
      color: 'success.main',
      bgcolor: 'success.lighter'
    };
  }
  if (eventType.includes('RETURN') || eventType.includes('REJECT')) {
    return {
      icon: <WarningOutlined />,
      color: 'warning.main',
      bgcolor: 'warning.lighter'
    };
  }
  if (type.includes('CLUSTER')) {
    return {
      icon: <EditOutlined />,
      color: 'info.main',
      bgcolor: 'info.lighter'
    };
  }
  if (type.includes('TOUR')) {
    return {
      icon: <CalendarOutlined />,
      color: 'primary.main',
      bgcolor: 'primary.lighter'
    };
  }
  return {
    icon: <FileDoneOutlined />,
    color: 'secondary.main',
    bgcolor: 'grey.100'
  };
};

// ==============================|| HEADER CONTENT - NOTIFICATION ||============================== //

export default function Notification() {
  const theme = useTheme();
  const matchesXs = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();
  const location = useLocation();

  const anchorRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [totalUnread, setTotalUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // In-flight operation states
  const [markingReadIds, setMarkingReadIds] = useState([]);
  const [markingAllRead, setMarkingAllRead] = useState(false);

  // Snackbar notifications
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success'
  });

  // Fetch notifications from backend
  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const activeZone = authservice.getzone() || localStorage.getItem('activeZone');
      const activeAgriYear = authservice.agriyear() || localStorage.getItem('activeAgriYear') || '2026-2027';

      const params = {
        page: 0,
        size: 10
      };

      if (activeZone) {
        params.zoneId = activeZone;
      }
      if (activeAgriYear) {
        params.agriYear = activeAgriYear;
      }

      const response = await api.get('/user-access/api/notifications', { params });
      const data = response.data?.payload || response.data || {};

      const unread = typeof data.totalUnreadMessages === 'number' ? data.totalUnreadMessages : 0;
      const content =
        data.notifications?.content ||
        (Array.isArray(data.notifications) ? data.notifications : []);
      setNotifications(content);
      setTotalUnread(unread);
    } catch (err) {
      console.error('Error fetching notifications:', err);
      setError(err?.response?.data?.message || err?.message || 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial fetch and 60-second periodic polling
  useEffect(() => {
    fetchNotifications();

    const interval = setInterval(() => {
      fetchNotifications();
    }, 60000);

    return () => clearInterval(interval);
  }, [fetchNotifications]);

  // Reactive listeners when zone or agriYear changes
  useEffect(() => {
    const handleContextChange = () => {
      fetchNotifications();
    };

    window.addEventListener('zoneChanged', handleContextChange);
    window.addEventListener('agriYearChanged', handleContextChange);
    window.addEventListener('storage', handleContextChange);

    return () => {
      window.removeEventListener('zoneChanged', handleContextChange);
      window.removeEventListener('agriYearChanged', handleContextChange);
      window.removeEventListener('storage', handleContextChange);
    };
  }, [fetchNotifications]);

  // Refetch when route path changes
  useEffect(() => {
    fetchNotifications();
  }, [location.pathname, fetchNotifications]);

  const handleToggle = () => {
    setOpen((prevOpen) => {
      const nextOpen = !prevOpen;
      if (nextOpen) {
        fetchNotifications();
      }
      return nextOpen;
    });
  };

  const handleClose = (event) => {
    if (anchorRef.current && anchorRef.current.contains(event?.target)) {
      return;
    }
    setOpen(false);
  };

  // Operation A: Mark an individual notification as read
  const handleMarkAsRead = async (notificationId) => {
    if (markingReadIds.includes(notificationId)) return;

    setMarkingReadIds((prev) => [...prev, notificationId]);

    try {
      const activeZone = authservice.getzone() || localStorage.getItem('activeZone');
      const activeAgriYear = authservice.agriyear() || localStorage.getItem('activeAgriYear') || '2026-2027';

      const params = {};
      if (activeZone) params.zoneId = activeZone;
      if (activeAgriYear) params.agriYear = activeAgriYear;

      // Call API: PATCH /user-access/api/notifications/{notificationId}/read
      await api.patch(
        `/user-access/api/notifications/${notificationId}/read`,
        null,
        { params }
      );

      // On success: update that notification's status in UI and decrement count
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === notificationId
            ? { ...n, isRead: true, readAt: n.readAt || new Date().toISOString() }
            : n
        )
      );
      setTotalUnread((prev) => Math.max(0, prev - 1));
    } catch (err) {
      console.error(`Failed to mark notification ${notificationId} as read:`, err);
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        'Failed to mark notification as read';

      setSnackbar({
        open: true,
        message: errMsg,
        severity: 'error'
      });
      // Do not change notification status in UI if API fails
    } finally {
      setMarkingReadIds((prev) => prev.filter((id) => id !== notificationId));
    }
  };

  // Operation B: Mark all notifications as read
  const handleMarkAllRead = async () => {
    if (markingAllRead || totalUnread === 0) return;

    setMarkingAllRead(true);

    try {
      const activeZone = authservice.getzone() || localStorage.getItem('activeZone');
      const activeAgriYear = authservice.agriyear() || localStorage.getItem('activeAgriYear') || '2026-2027';

      const params = {};
      if (activeZone) params.zoneId = activeZone;
      if (activeAgriYear) params.agriYear = activeAgriYear;

      // Call API: PATCH /user-access/api/notifications/read-all
      await api.patch('/user-access/api/notifications/read-all', null, { params });

      // After successful response: update all currently visible applicable notifications to read
      const nowIso = new Date().toISOString();
      setNotifications((prev) =>
        prev.map((n) => ({
          ...n,
          isRead: true,
          readAt: n.readAt || nowIso
        }))
      );
      setTotalUnread(0);

      setSnackbar({
        open: true,
        message: 'All notifications marked as read',
        severity: 'success'
      });
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        'Failed to mark all notifications as read';

      setSnackbar({
        open: true,
        message: errMsg,
        severity: 'error'
      });
      // Do not change notification status in UI if API fails
    } finally {
      setMarkingAllRead(false);
    }
  };

  // Click on notification item body: marks as read and navigates if actionUrl exists
  const handleItemClick = (item) => {
    if (!item.isRead) {
      handleMarkAsRead(item.id);
    }
    if (item.actionUrl) {
      setOpen(false);
      navigate(item.actionUrl);
    }
  };

  return (
    <Box sx={{ flexShrink: 0, ml: 0.75 }}>
      <Tooltip title={totalUnread > 0 ? `${totalUnread} unread notifications` : 'Notifications'}>
        <IconButton
          color="secondary"
          variant="light"
          sx={{
            color: 'white',
            bgcolor: open ? 'rgba(255, 255, 255, 0.25)' : 'transparent',
            '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.15)' },
            transition: 'background-color 0.2s'
          }}
          aria-label="notifications"
          ref={anchorRef}
          aria-controls={open ? 'notification-popper' : undefined}
          aria-haspopup="true"
          onClick={handleToggle}
        >
          <Badge
            badgeContent={totalUnread}
            color="error"
            max={99}
            sx={{
              '& .MuiBadge-badge': {
                fontWeight: 700,
                fontSize: '0.72rem',
                minWidth: 18,
                height: 18,
                padding: '0 4px',
                boxShadow: '0 0 0 2px rgba(255,255,255,0.8)'
              }
            }}
          >
            <BellOutlined style={{ fontSize: '1.25rem' }} />
          </Badge>
        </IconButton>
      </Tooltip>

      <Popper
        placement={matchesXs ? 'bottom' : 'bottom-end'}
        open={open}
        anchorEl={anchorRef.current}
        role={undefined}
        transition
        disablePortal
        popperOptions={{
          modifiers: [{ name: 'offset', options: { offset: [matchesXs ? -5 : 0, 9] } }]
        }}
        sx={{ zIndex: (th) => th.zIndex.drawer + 1 }}
      >
        {({ TransitionProps }) => (
          <Transitions type="grow" position={matchesXs ? 'top' : 'top-right'} in={open} {...TransitionProps}>
            <Paper
              sx={{
                boxShadow: theme.customShadows.z1,
                width: '100%',
                minWidth: { xs: 300, sm: 380, md: 440 },
                maxWidth: { xs: 340, sm: 460 },
                borderRadius: 2,
                overflow: 'hidden'
              }}
            >
              <ClickAwayListener onClickAway={handleClose}>
                <MainCard
                  title={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography variant="h5" sx={{ fontWeight: 600 }}>
                        Notifications
                      </Typography>
                      {totalUnread > 0 && (
                        <Chip
                          label={`${totalUnread} new`}
                          size="small"
                          color="error"
                          sx={{ height: 20, fontSize: '0.7rem', fontWeight: 700 }}
                        />
                      )}
                    </Box>
                  }
                  elevation={0}
                  border={false}
                  content={false}
                  secondary={
                    <Stack direction="row" spacing={0.75} alignItems="center">
                      <Tooltip title={totalUnread > 0 ? 'Mark all notifications as read' : 'No unread notifications'}>
                        <span>
                          <Button
                            size="small"
                            variant="text"
                            color="primary"
                            disabled={totalUnread === 0 || markingAllRead}
                            onClick={handleMarkAllRead}
                            startIcon={
                              markingAllRead ? (
                                <CircularProgress size={12} color="inherit" />
                              ) : (
                                <CheckCircleOutlined style={{ fontSize: '0.9rem' }} />
                              )
                            }
                            sx={{
                              fontSize: '0.75rem',
                              textTransform: 'none',
                              fontWeight: 600,
                              py: 0.25,
                              px: 1,
                              minWidth: 'auto',
                              borderRadius: 1
                            }}
                          >
                            {markingAllRead ? 'Marking…' : 'Mark all read'}
                          </Button>
                        </span>
                      </Tooltip>

                      <Tooltip title="Refresh notifications">
                        <span>
                          <IconButton
                            size="small"
                            onClick={fetchNotifications}
                            disabled={loading || markingAllRead}
                            sx={{ color: 'text.secondary' }}
                          >
                            <SyncOutlined spin={loading} style={{ fontSize: '0.95rem' }} />
                          </IconButton>
                        </span>
                      </Tooltip>
                    </Stack>
                  }
                >
                  <List
                    component="nav"
                    sx={{
                      p: 0,
                      maxHeight: 420,
                      overflowY: 'auto',
                      '&::-webkit-scrollbar': { width: 6 },
                      '&::-webkit-scrollbar-thumb': {
                        backgroundColor: 'rgba(0,0,0,0.15)',
                        borderRadius: 3
                      }
                    }}
                  >
                    {/* Loading State */}
                    {loading && notifications.length === 0 && (
                      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 4, gap: 1 }}>
                        <CircularProgress size={28} />
                        <Typography variant="caption" color="text.secondary">
                          Loading notifications…
                        </Typography>
                      </Box>
                    )}

                    {/* Error State */}
                    {!loading && error && notifications.length === 0 && (
                      <Box sx={{ p: 3, textAlign: 'center' }}>
                        <Typography variant="body2" color="error" sx={{ mb: 1 }}>
                          {error}
                        </Typography>
                        <Button size="small" variant="outlined" onClick={fetchNotifications}>
                          Retry
                        </Button>
                      </Box>
                    )}

                    {/* Empty State */}
                    {!loading && !error && notifications.length === 0 && (
                      <Box sx={{ py: 5, px: 2, textAlign: 'center' }}>
                        <InboxOutlined style={{ fontSize: '2.5rem', color: '#b0bec5', marginBottom: 8 }} />
                        <Typography variant="subtitle2" color="text.secondary" fontWeight={600}>
                          No notifications yet
                        </Typography>
                        <Typography variant="caption" color="text.secondary" display="block">
                          You&apos;re all caught up! Updates will appear here.
                        </Typography>
                      </Box>
                    )}

                    {/* Notifications List */}
                    {notifications.map((item, index) => {
                      const meta = getNotificationMeta(item);
                      const isUnread = !item.isRead;
                      const isItemMarking = markingReadIds.includes(item.id);
                      const clusterNo = [
                        item.clusterNo,
                        item.payload?.clusterNo,
                        item.clusterNumber,
                        item.payload?.clusterNumber
                      ].find((val) => val !== null && val !== undefined && val !== '');
                      const remarksText = item.payload?.remarks || item.payload?.remark || item.remarks || item.remark;

                      return (
                        <Box key={item.id || item.eventId || index}>
                          <ListItemButton
                            onClick={() => handleItemClick(item)}
                            sx={{
                              py: 1.25,
                              px: 2,
                              pr: 9, // Room for secondary action (time + mark as read button)
                              borderLeft: isUnread ? '3.5px solid' : '3.5px solid transparent',
                              borderColor: isUnread ? 'primary.main' : 'transparent',
                              bgcolor: isUnread ? 'rgba(24, 144, 255, 0.04)' : 'transparent',
                              '&:hover': {
                                bgcolor: isUnread ? 'rgba(24, 144, 255, 0.08)' : 'grey.100'
                              },
                              transition: 'background-color 0.15s ease'
                            }}
                          >
                            <ListItemAvatar sx={{ minWidth: 46 }}>
                              <Avatar
                                sx={{
                                  color: meta.color,
                                  bgcolor: meta.bgcolor,
                                  width: 36,
                                  height: 36,
                                  fontSize: '1rem'
                                }}
                              >
                                {meta.icon}
                              </Avatar>
                            </ListItemAvatar>

                            <ListItemText
                              primary={
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.25, flexWrap: 'wrap' }}>
                                  <Typography
                                    variant="subtitle2"
                                    sx={{
                                      fontWeight: isUnread ? 700 : 500,
                                      color: 'text.primary',
                                      fontSize: '0.85rem'
                                    }}
                                  >
                                    {item.title}
                                  </Typography>
                                  {clusterNo != null && (
                                    <Chip
                                      label={`Cluster #${clusterNo}`}
                                      size="small"
                                      sx={{
                                        height: 19,
                                        fontSize: '0.65rem',
                                        fontWeight: 700,
                                        bgcolor: '#e6f4ff',
                                        color: '#0958d9',
                                        border: '1px solid #91caff',
                                        borderRadius: 1
                                      }}
                                    />
                                  )}
                                  {isUnread && (
                                    <Box
                                      sx={{
                                        width: 7,
                                        height: 7,
                                        borderRadius: '50%',
                                        bgcolor: 'primary.main',
                                        flexShrink: 0
                                      }}
                                    />
                                  )}
                                </Box>
                              }
                              secondary={
                                <Box>
                                  <Typography
                                    variant="body2"
                                    color="text.secondary"
                                    sx={{
                                      fontSize: '0.8rem',
                                      lineHeight: 1.35,
                                      wordBreak: 'break-word'
                                    }}
                                  >
                                    {item.message}
                                  </Typography>

                                  {/* Optional payload remarks */}
                                  {remarksText && (
                                    <Typography
                                      variant="caption"
                                      sx={{
                                        display: 'block',
                                        mt: 0.5,
                                        p: 0.5,
                                        px: 1,
                                        bgcolor: 'rgba(237, 108, 2, 0.08)',
                                        color: 'warning.dark',
                                        borderRadius: 1,
                                        fontStyle: 'italic',
                                        fontSize: '0.74rem'
                                      }}
                                    >
                                      &ldquo;{remarksText}&rdquo;
                                    </Typography>
                                  )}

                                  <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 0.75 }} flexWrap="wrap">
                                    {item.sourceService && (
                                      <Chip
                                        label={item.sourceService}
                                        size="small"
                                        variant="outlined"
                                        sx={{
                                          height: 18,
                                          fontSize: '0.65rem',
                                          fontWeight: 600,
                                          borderRadius: 1
                                        }}
                                      />
                                    )}
                                    {item.notificationType && (
                                      <Chip
                                        label={item.notificationType.replace(/_/g, ' ')}
                                        size="small"
                                        sx={{
                                          height: 18,
                                          fontSize: '0.63rem',
                                          bgcolor: 'grey.100',
                                          color: 'text.secondary',
                                          borderRadius: 1
                                        }}
                                      />
                                    )}
                                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                                      {formatNotificationTime(item.createdAt)}
                                    </Typography>
                                  </Stack>
                                </Box>
                              }
                            />

                            <ListItemSecondaryAction
                              sx={{
                                top: 12,
                                right: 12,
                                transform: 'none',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'flex-end',
                                gap: 0.5
                              }}
                            >
                              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem' }}>
                                {formatExactTime(item.createdAt)}
                              </Typography>

                              {isUnread ? (
                                <Tooltip title="Mark as read">
                                  <span>
                                    <IconButton
                                      size="small"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleMarkAsRead(item.id);
                                      }}
                                      disabled={isItemMarking}
                                      sx={{
                                        p: 0.4,
                                        color: 'primary.main',
                                        bgcolor: 'rgba(24, 144, 255, 0.08)',
                                        '&:hover': { bgcolor: 'rgba(24, 144, 255, 0.18)' },
                                        borderRadius: 1
                                      }}
                                    >
                                      {isItemMarking ? (
                                        <CircularProgress size={12} color="inherit" />
                                      ) : (
                                        <CheckOutlined style={{ fontSize: '0.75rem' }} />
                                      )}
                                    </IconButton>
                                  </span>
                                </Tooltip>
                              ) : (
                                <Tooltip title="Read">
                                  <CheckCircleOutlined style={{ fontSize: '0.8rem', color: '#b0bec5' }} />
                                </Tooltip>
                              )}
                            </ListItemSecondaryAction>
                          </ListItemButton>
                          {index < notifications.length - 1 && <Divider component="li" />}
                        </Box>
                      );
                    })}
                  </List>

                  {/* Footer */}
                  {notifications.length > 0 && (
                    <Box
                      sx={{
                        p: 1.25,
                        textAlign: 'center',
                        borderTop: '1px solid',
                        borderColor: 'divider',
                        bgcolor: 'grey.50'
                      }}
                    >
                      <Typography variant="caption" color="text.secondary">
                        Showing latest {notifications.length} {notifications.length === 1 ? 'notification' : 'notifications'}
                      </Typography>
                    </Box>
                  )}
                </MainCard>
              </ClickAwayListener>
            </Paper>
          </Transitions>
        )}
      </Popper>

      {/* Snackbar Alert */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert
          onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
          severity={snackbar.severity}
          variant="filled"
          sx={{ width: '100%', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
