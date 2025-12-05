import { useState, useEffect } from 'react';
import {
    Box,
    Typography,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Chip,
    IconButton,
    Button,
    Avatar,
    Menu,
    MenuItem,
    TextField,
    Select,
    FormControl,
    InputLabel,
    Stack,
    Collapse,
    CircularProgress,
    Alert,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Snackbar,
} from '@mui/material';
import {
    MoreVert as MoreVertIcon,
    CheckCircle as CheckCircleIcon,
    Cancel as CancelIcon,
    Refresh as RefreshIcon,
    FileDownload as FileDownloadIcon,
    Add as AddIcon,
    FilterList as FilterListIcon,
} from '@mui/icons-material';
import type { User } from '../types';
import { mockUsers } from '../utils/mockData';
import { usersAPI } from '../services/api';
import { UserDetailsModal } from '../components/modals/UserDetailsModal';
import { ConfirmDialog } from '../components/modals/ConfirmDialog';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { storage } from '../utils/storage';

export const UsersPage = () => {
    const { status } = useParams<{ status: string }>();
    const navigate = useNavigate();
    const location = useLocation();
    const [users, setUsers] = useState<User[]>(() => storage.getUsers(mockUsers));
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
    const [showFilters, setShowFilters] = useState(false);
    const [statusFilter, setStatusFilter] = useState('all');
    const [verifiedFilter, setVerifiedFilter] = useState('all');

    const [searchQuery, setSearchQuery] = useState('');
    const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
    const [addUserOpen, setAddUserOpen] = useState(false);
    const [snackbar, setSnackbar] = useState<{ open: boolean; message: string }>({ open: false, message: '' });
    const [newUser, setNewUser] = useState({ name: '', email: '', phone: '', governorate: '' });
    const [detailsModalOpen, setDetailsModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [editUserOpen, setEditUserOpen] = useState(false);
    const [editUserData, setEditUserData] = useState<User | null>(null);
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

    useEffect(() => {
        // Handle status from URL pathname
        const pathStatus = location.pathname.split('/').pop();
        
        if (pathStatus === 'active') {
            setStatusFilter('active');
            setShowFilters(true);
        } else if (pathStatus === 'inactive') {
            setStatusFilter('inactive');
            setShowFilters(true);
        } else {
            // For /users route (no status parameter), show all users
            setStatusFilter('all');
        }
        // Load users from localStorage instantly - no API call needed
        // fetchUsers(); // Commented out to use localStorage only for faster loading
    }, [location.pathname, status]);

    const fetchUsers = async () => {
        // Don't show loading for API calls - use localStorage data instantly
        // Only try to sync with API in background
        try {
            const response = await Promise.race([
                usersAPI.getAll(),
                new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 2000))
            ]) as any;
            
            if (response?.data?.data?.users) {
                setUsers(response.data.data.users);
                storage.setUsers(response.data.data.users);
            }
        } catch (err: any) {
            // Silently fail - users are already loaded from localStorage
            console.log('API sync failed, using localStorage data');
        }
    };

    const handleExportCSV = () => {
        const headers = ['Name', 'Email', 'Phone', 'Governorate', 'Status', 'Verified', 'Wallet Balance', 'Points', 'Joined Date'];
        const csvContent = [
            headers.join(','),
            ...filteredUsers.map(user => [
                user.name,
                user.email,
                user.phone,
                user.governorate,
                user.status,
                user.verified ? 'Yes' : 'No',
                user.walletBalance,
                user.points,
                new Date(user.joinedDate).toLocaleDateString()
            ].join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'users_export.csv';
        a.click();
        URL.revokeObjectURL(url);
        setSnackbar({ open: true, message: 'CSV exported successfully!' });
    };

    const handleExportExcel = () => {
        // For simplicity, export as CSV with .xls extension (Excel can open it)
        const headers = ['Name', 'Email', 'Phone', 'Governorate', 'Status', 'Verified', 'Wallet Balance', 'Points', 'Joined Date'];
        const csvContent = [
            headers.join('\t'),
            ...filteredUsers.map(user => [
                user.name,
                user.email,
                user.phone,
                user.governorate,
                user.status,
                user.verified ? 'Yes' : 'No',
                user.walletBalance,
                user.points,
                new Date(user.joinedDate).toLocaleDateString()
            ].join('\t'))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'application/vnd.ms-excel' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'users_export.xls';
        a.click();
        URL.revokeObjectURL(url);
        setSnackbar({ open: true, message: 'Excel file exported successfully!' });
    };

    const handleAddUser = () => {
        if (!newUser.name || !newUser.email) {
            setSnackbar({ open: true, message: 'Please fill in name and email.' });
            return;
        }
        const user: User = {
            id: `user_${Date.now()}`,
            name: newUser.name,
            email: newUser.email,
            phone: newUser.phone || '+964 XXX XXX XXXX',
            governorate: newUser.governorate || 'Baghdad',
            status: 'active',
            verified: false,
            walletBalance: 0,
            points: 0,
            joinedDate: new Date().toISOString(),
        };
        const updatedUsers = [user, ...users];
        setUsers(updatedUsers);
        storage.setUsers(updatedUsers);
        setNewUser({ name: '', email: '', phone: '', governorate: '' });
        setAddUserOpen(false);
        setSnackbar({ open: true, message: 'User added successfully!' });
    };

    const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, userId: string) => {
        setAnchorEl(event.currentTarget);
        setSelectedUserId(userId);
    };

    const handleMenuClose = (clearSelection = true) => {
        setAnchorEl(null);
        if (clearSelection) {
            setSelectedUserId(null);
        }
    };

    const handleToggleStatus = () => {
        if (selectedUserId) {
            const updatedUsers = users.map(user =>
                user.id === selectedUserId
                    ? { ...user, status: user.status === 'active' ? 'inactive' : 'active' }
                    : user
            );
            setUsers(updatedUsers);
            storage.setUsers(updatedUsers);
            setSnackbar({ open: true, message: 'User status updated successfully!' });
            handleMenuClose();
        }
    };

    const handleDeleteUser = () => {
        if (selectedUserId) {
            // Keep selectedUserId for the delete confirmation
            setDeleteConfirmOpen(true);
            handleMenuClose(false); // Close menu but keep selectedUserId
        }
    };

    const handleConfirmDelete = () => {
        const userIdToDelete = selectedUserId; // Store it before clearing
        if (userIdToDelete) {
            const updatedUsers = users.filter(user => user.id !== userIdToDelete);
            setUsers(updatedUsers);
            storage.setUsers(updatedUsers);
            setSnackbar({ open: true, message: 'User deleted successfully!' });
        }
        setDeleteConfirmOpen(false);
        setSelectedUserId(null);
    };

    const getStatusColor = (status: string) => {
        return status === 'active' ? 'success' : 'error';
    };

    const filteredUsers = users.filter((user) => {
        const matchesSearch = user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            user.email.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesStatus = statusFilter === 'all' || user.status === statusFilter;
        const matchesVerified = verifiedFilter === 'all' ||
            (verifiedFilter === 'verified' && user.verified) ||
            (verifiedFilter === 'unverified' && !user.verified);

        return matchesSearch && matchesStatus && matchesVerified;
    });

    return (
        <Box>
            {error && (
                <Alert severity="warning" sx={{ mb: 2 }} onClose={() => setError(null)}>
                    {error}
                </Alert>
            )}

            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Box>
                    <Typography variant="h4" sx={{ fontWeight: 600 }}>
                        {statusFilter === 'active' ? 'Active Users' : statusFilter === 'inactive' ? 'Inactive Users' : 'User Management'}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        {statusFilter === 'active' ? 'View all active platform users' : statusFilter === 'inactive' ? 'View all inactive platform users' : 'Manage all platform users'}
                    </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button 
                        startIcon={<RefreshIcon />} 
                        variant="outlined" 
                        onClick={() => {
                            // Reload from localStorage instantly
                            const storedUsers = storage.getUsers(mockUsers);
                            setUsers(storedUsers);
                            setSnackbar({ open: true, message: 'Users refreshed!' });
                            // Optionally try to sync with API in background
                            fetchUsers();
                        }} 
                        disabled={loading}
                    >
                        Refresh
                    </Button>
                    <Button startIcon={<FileDownloadIcon />} variant="outlined" onClick={handleExportCSV}>
                        Export CSV
                    </Button>
                    <Button startIcon={<FileDownloadIcon />} variant="outlined" onClick={handleExportExcel}>
                        Export Excel
                    </Button>
                    <Button startIcon={<AddIcon />} variant="contained" onClick={() => setAddUserOpen(true)}>
                        Add User
                    </Button>
                </Box>
            </Box>

            <Paper sx={{ p: 2, mb: 2, borderRadius: '12px' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <FilterListIcon /> Filters
                    </Typography>
                    <Button onClick={() => setShowFilters(!showFilters)}>
                        {showFilters ? 'Hide' : 'Show'} Filters
                    </Button>
                </Box>

                <Collapse in={showFilters}>
                    <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mt: 2 }}>
                        <TextField
                            fullWidth
                            label="Search"
                            placeholder="Search by name or email..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                        <FormControl fullWidth>
                            <InputLabel>Status</InputLabel>
                            <Select
                                value={statusFilter}
                                label="Status"
                                onChange={(e) => setStatusFilter(e.target.value)}
                            >
                                <MenuItem value="all">All</MenuItem>
                                <MenuItem value="active">Active</MenuItem>
                                <MenuItem value="inactive">Inactive</MenuItem>
                            </Select>
                        </FormControl>
                        <FormControl fullWidth>
                            <InputLabel>Verified</InputLabel>
                            <Select
                                value={verifiedFilter}
                                label="Verified"
                                onChange={(e) => setVerifiedFilter(e.target.value)}
                            >
                                <MenuItem value="all">All</MenuItem>
                                <MenuItem value="verified">Verified</MenuItem>
                                <MenuItem value="unverified">Unverified</MenuItem>
                            </Select>
                        </FormControl>
                        <Button
                            variant="outlined"
                            sx={{ minWidth: '120px' }}
                            onClick={() => {
                                setSearchQuery('');
                                setStatusFilter('all');
                                setVerifiedFilter('all');
                            }}
                        >
                            Clear Filters
                        </Button>
                    </Stack>
                </Collapse>
            </Paper>

            {loading && (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                    <CircularProgress />
                </Box>
            )}

            {!loading && (
                <TableContainer component={Paper} sx={{ borderRadius: '12px' }}>
                    <Table>
                        <TableHead>
                            <TableRow sx={{ backgroundColor: '#F5F5F5' }}>
                                <TableCell>User</TableCell>
                                <TableCell>Email</TableCell>
                                <TableCell>Phone</TableCell>
                                <TableCell>Governorate</TableCell>
                                <TableCell>Status</TableCell>
                                <TableCell>Verified</TableCell>
                                <TableCell>Wallet</TableCell>
                                <TableCell>Points</TableCell>
                                <TableCell>Joined</TableCell>
                                <TableCell align="center">Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {filteredUsers.map((user) => (
                                <TableRow key={user.id} hover>
                                    <TableCell>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                            <Avatar sx={{ bgcolor: '#1976D2' }}>
                                                {user.name.charAt(0).toUpperCase()}
                                            </Avatar>
                                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                                {user.name}
                                            </Typography>
                                        </Box>
                                    </TableCell>
                                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{user.email}</TableCell>
                                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{user.phone}</TableCell>
                                    <TableCell>
                                        <Chip label={user.governorate} size="small" variant="outlined" />
                                    </TableCell>
                                    <TableCell>
                                        <Chip
                                            label={user.status}
                                            color={getStatusColor(user.status)}
                                            size="small"
                                            sx={{ textTransform: 'capitalize' }}
                                        />
                                    </TableCell>
                                    <TableCell>
                                        {user.verified ? (
                                            <CheckCircleIcon color="success" />
                                        ) : (
                                            <CancelIcon color="error" />
                                        )}
                                    </TableCell>
                                    <TableCell>${user.walletBalance.toLocaleString()}</TableCell>
                                    <TableCell>{user.points}</TableCell>
                                    <TableCell>{new Date(user.joinedDate).toLocaleDateString()}</TableCell>
                                    <TableCell align="center">
                                        <IconButton onClick={(e) => handleMenuOpen(e, user.id)}>
                                            <MoreVertIcon />
                                        </IconButton>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}

            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 2 }}>
                <Typography variant="body2" color="text.secondary">
                    Showing {filteredUsers.length} of {users.length} users
                </Typography>
            </Box>

            <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleMenuClose}>
                <MenuItem onClick={() => {
                    if (selectedUserId) {
                        const user = users.find(u => u.id === selectedUserId);
                        if (user) {
                            setSelectedUser(user);
                            setDetailsModalOpen(true);
                        }
                    }
                    handleMenuClose(true);
                }}>View Details</MenuItem>
                <MenuItem onClick={() => {
                    if (selectedUserId) {
                        const user = users.find(u => u.id === selectedUserId);
                        if (user) {
                            setEditUserData(user);
                            setEditUserOpen(true);
                        }
                    }
                    handleMenuClose(true);
                }}>Edit User</MenuItem>
                <MenuItem onClick={() => {
                    handleToggleStatus();
                    handleMenuClose(true);
                }}>Toggle Status</MenuItem>
                <MenuItem onClick={() => {
                    const userId = selectedUserId;
                    handleMenuClose(true);
                    if (userId) {
                        navigate(`/transactions?user=${userId}`);
                    }
                }}>View Transactions</MenuItem>
                <MenuItem onClick={handleDeleteUser} sx={{ color: 'error.main' }}>
                    Delete User
                </MenuItem>
            </Menu>

            <UserDetailsModal
                open={detailsModalOpen}
                onClose={() => {
                    setDetailsModalOpen(false);
                    setSelectedUser(null);
                }}
                user={selectedUser}
                onEdit={() => {
                    if (selectedUser) {
                        setEditUserData(selectedUser);
                        setEditUserOpen(true);
                        setDetailsModalOpen(false);
                        setSelectedUser(null);
                    }
                }}
            />

            {/* Add User Dialog */}
            <Dialog open={addUserOpen} onClose={() => setAddUserOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle>Add New User</DialogTitle>
                <DialogContent>
                    <Stack spacing={2} sx={{ mt: 1 }}>
                        <TextField
                            label="Name"
                            fullWidth
                            value={newUser.name}
                            onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                            required
                        />
                        <TextField
                            label="Email"
                            type="email"
                            fullWidth
                            value={newUser.email}
                            onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                            required
                        />
                        <TextField
                            label="Phone"
                            fullWidth
                            value={newUser.phone}
                            onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })}
                        />
                        <TextField
                            label="Governorate"
                            fullWidth
                            value={newUser.governorate}
                            onChange={(e) => setNewUser({ ...newUser, governorate: e.target.value })}
                        />
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setAddUserOpen(false)}>Cancel</Button>
                    <Button variant="contained" onClick={handleAddUser}>Add User</Button>
                </DialogActions>
            </Dialog>

            {/* Edit User Dialog */}
            <Dialog open={editUserOpen} onClose={() => {
                setEditUserOpen(false);
                setEditUserData(null);
            }} maxWidth="sm" fullWidth>
                <DialogTitle>Edit User</DialogTitle>
                <DialogContent>
                    {editUserData && (
                        <Stack spacing={2} sx={{ mt: 1 }}>
                            <TextField
                                label="Name"
                                fullWidth
                                value={editUserData.name}
                                onChange={(e) => setEditUserData({ ...editUserData, name: e.target.value })}
                                required
                            />
                            <TextField
                                label="Email"
                                type="email"
                                fullWidth
                                value={editUserData.email}
                                onChange={(e) => setEditUserData({ ...editUserData, email: e.target.value })}
                                required
                            />
                            <TextField
                                label="Phone"
                                fullWidth
                                value={editUserData.phone}
                                onChange={(e) => setEditUserData({ ...editUserData, phone: e.target.value })}
                            />
                            <TextField
                                label="Governorate"
                                fullWidth
                                value={editUserData.governorate}
                                onChange={(e) => setEditUserData({ ...editUserData, governorate: e.target.value })}
                            />
                            <FormControl fullWidth>
                                <InputLabel>Status</InputLabel>
                                <Select
                                    value={editUserData.status}
                                    label="Status"
                                    onChange={(e) => setEditUserData({ ...editUserData, status: e.target.value as any })}
                                >
                                    <MenuItem value="active">Active</MenuItem>
                                    <MenuItem value="inactive">Inactive</MenuItem>
                                </Select>
                            </FormControl>
                        </Stack>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => {
                        setEditUserOpen(false);
                        setEditUserData(null);
                    }}>Cancel</Button>
                    <Button variant="contained" onClick={() => {
                        if (editUserData) {
                            const updatedUsers = users.map(user =>
                                user.id === editUserData.id ? editUserData : user
                            );
                            setUsers(updatedUsers);
                            storage.setUsers(updatedUsers);
                            setEditUserOpen(false);
                            setEditUserData(null);
                            setSnackbar({ open: true, message: 'User updated successfully!' });
                        }
                    }}>Save Changes</Button>
                </DialogActions>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <ConfirmDialog
                open={deleteConfirmOpen}
                title="Delete User"
                message={`Are you sure you want to delete this user? This action cannot be undone.`}
                confirmText="Delete"
                cancelText="Cancel"
                confirmColor="error"
                onConfirm={handleConfirmDelete}
                onCancel={() => {
                    setDeleteConfirmOpen(false);
                    setSelectedUserId(null);
                }}
            />

            {/* Snackbar for notifications */}
            <Snackbar
                open={snackbar.open}
                autoHideDuration={3000}
                onClose={() => setSnackbar({ ...snackbar, open: false })}
                message={snackbar.message}
            />
        </Box>
    );
};
