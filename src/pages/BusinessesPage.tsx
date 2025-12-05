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
    Rating,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Snackbar,
} from '@mui/material';
import {
    MoreVert as MoreVertIcon,
    Refresh as RefreshIcon,
    FileDownload as FileDownloadIcon,
    Add as AddIcon,
    FilterList as FilterListIcon,
    Business as BusinessIcon,
} from '@mui/icons-material';
import type { Business } from '../types';
import { mockBusinesses } from '../utils/mockData';
import { BusinessDetailsModal } from '../components/modals/BusinessDetailsModal';
import { ConfirmDialog } from '../components/modals/ConfirmDialog';
import { useParams, useNavigate } from 'react-router-dom';
import { storage } from '../utils/storage';

export const BusinessesPage = () => {
    const { status } = useParams<{ status: string }>();
    const navigate = useNavigate();
    const [businesses, setBusinesses] = useState<Business[]>(() => storage.getBusinesses(mockBusinesses));
    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
    const [showFilters, setShowFilters] = useState(false);
    const [statusFilter, setStatusFilter] = useState('all');
    const [appTypeFilter, setAppTypeFilter] = useState('all');
    const [typeFilter, setTypeFilter] = useState('all');

    useEffect(() => {
        if (status) {
            setStatusFilter(status);
            setShowFilters(true);
        } else {
            setStatusFilter('all');
        }
    }, [status]);

    const [searchQuery, setSearchQuery] = useState('');
    const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(null);
    const [detailsModalOpen, setDetailsModalOpen] = useState(false);
    const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null);
    const [addBusinessOpen, setAddBusinessOpen] = useState(false);
    const [snackbar, setSnackbar] = useState<{ open: boolean; message: string }>({ open: false, message: '' });
    const [newBusiness, setNewBusiness] = useState({ name: '', ownerEmail: '', type: 'Restaurant', appType: 'Pass', city: '' });
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
    const [editBusinessOpen, setEditBusinessOpen] = useState(false);
    const [editBusinessData, setEditBusinessData] = useState<Business | null>(null);

    const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, businessId: string) => {
        setAnchorEl(event.currentTarget);
        setSelectedBusinessId(businessId);
    };

    const handleMenuClose = (clearSelection = true) => {
        setAnchorEl(null);
        if (clearSelection) {
            setSelectedBusinessId(null);
        }
    };

    const handleToggleStatus = () => {
        if (selectedBusinessId) {
            // Cycle through statuses: active -> inactive -> pending -> active
            const nextStatus = (current: string) => {
                if (current === 'active') return 'inactive';
                if (current === 'inactive') return 'pending';
                return 'active';
            };

            // @ts-ignore - ignoring type check for mock update
            const updatedBusinesses = businesses.map(business =>
                business.id === selectedBusinessId
                    ? { ...business, status: nextStatus(business.status) }
                    : business
            );
            setBusinesses(updatedBusinesses);
            storage.setBusinesses(updatedBusinesses);
            setSnackbar({ open: true, message: 'Business status updated successfully!' });
            handleMenuClose();
        }
    };

    const handleApprove = () => {
        if (selectedBusinessId) {
            // @ts-ignore - ignoring type check for mock update
            const updatedBusinesses = businesses.map(business =>
                business.id === selectedBusinessId
                    ? { ...business, status: 'active' }
                    : business
            );
            setBusinesses(updatedBusinesses);
            storage.setBusinesses(updatedBusinesses);
            setSnackbar({ open: true, message: 'Business approved successfully!' });
            handleMenuClose();
        }
    };

    const handleDeleteBusiness = () => {
        if (selectedBusinessId) {
            setDeleteConfirmOpen(true);
            handleMenuClose(false); // Keep selectedBusinessId
        }
    };

    const handleConfirmDelete = () => {
        const businessIdToDelete = selectedBusinessId; // Store before clearing
        if (businessIdToDelete) {
            // @ts-ignore - ignoring type check for mock update
            const updatedBusinesses = businesses.filter(business => business.id !== businessIdToDelete);
            setBusinesses(updatedBusinesses);
            storage.setBusinesses(updatedBusinesses);
            setSnackbar({ open: true, message: 'Business deleted successfully!' });
        }
        setDeleteConfirmOpen(false);
        setSelectedBusinessId(null);
    };

    const handleViewDetails = () => {
        if (selectedBusinessId) {
            const business = businesses.find(b => b.id === selectedBusinessId);
            if (business) {
                setSelectedBusiness(business);
                setDetailsModalOpen(true);
            }
        }
        handleMenuClose();
    };

    const handleEditBusiness = () => {
        if (selectedBusinessId) {
            const business = businesses.find(b => b.id === selectedBusinessId);
            if (business) {
                setEditBusinessData(business);
                setEditBusinessOpen(true);
            }
        }
        handleMenuClose();
    };

    const handleViewAnalytics = () => {
        if (selectedBusinessId) {
            // Navigate to analytics page with business filter
            navigate(`/analytics?business=${selectedBusinessId}`);
        }
        handleMenuClose();
    };

    const handleRefresh = () => {
        // Simulate refresh - in real app, this would fetch from API
        setSnackbar({ open: true, message: 'Data refreshed!' });
    };

    const handleExportCSV = () => {
        const headers = ['Name', 'Owner Email', 'Type', 'App Type', 'City', 'Rating', 'Status', 'Created Date'];
        const csvContent = [
            headers.join(','),
            ...filteredBusinesses.map(business => [
                `"${business.name}"`,
                business.ownerEmail,
                business.type,
                business.appType,
                business.city,
                business.rating,
                business.status,
                new Date(business.createdDate).toLocaleDateString()
            ].join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'businesses_export.csv';
        a.click();
        URL.revokeObjectURL(url);
        setSnackbar({ open: true, message: 'CSV exported successfully!' });
    };

    const handleExportExcel = () => {
        const headers = ['Name', 'Owner Email', 'Type', 'App Type', 'City', 'Rating', 'Status', 'Created Date'];
        const csvContent = [
            headers.join('\t'),
            ...filteredBusinesses.map(business => [
                business.name,
                business.ownerEmail,
                business.type,
                business.appType,
                business.city,
                business.rating,
                business.status,
                new Date(business.createdDate).toLocaleDateString()
            ].join('\t'))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'application/vnd.ms-excel' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'businesses_export.xls';
        a.click();
        URL.revokeObjectURL(url);
        setSnackbar({ open: true, message: 'Excel file exported successfully!' });
    };

    const getStatusColor = (status: string) => {
        if (status === 'active') return 'success';
        if (status === 'pending') return 'warning';
        return 'error';
    };

    const getAppTypeColor = (appType: string) => {
        if (appType === 'Pass') return '#1976D2';
        if (appType === 'Care') return '#9C27B0';
        return '#FF9800';
    };

    const filteredBusinesses = businesses.filter((business) => {
        const matchesSearch = business.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            business.ownerEmail.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesStatus = statusFilter === 'all' || business.status === statusFilter;
        const matchesAppType = appTypeFilter === 'all' || business.appType === appTypeFilter;
        const matchesType = typeFilter === 'all' || business.type === typeFilter;

        return matchesSearch && matchesStatus && matchesAppType && matchesType;
    });

    return (
        <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Box>
                    <Typography variant="h4" sx={{ fontWeight: 600 }}>
                        Business Management
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Manage all platform businesses
                    </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button startIcon={<RefreshIcon />} variant="outlined" onClick={handleRefresh}>
                        Refresh
                    </Button>
                    <Button startIcon={<FileDownloadIcon />} variant="outlined" onClick={handleExportCSV}>
                        Export CSV
                    </Button>
                    <Button startIcon={<FileDownloadIcon />} variant="outlined" onClick={handleExportExcel}>
                        Export Excel
                    </Button>
                    <Button startIcon={<AddIcon />} variant="contained" onClick={() => setAddBusinessOpen(true)}>
                        Add Business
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
                            <InputLabel>Type</InputLabel>
                            <Select
                                value={typeFilter}
                                label="Type"
                                onChange={(e) => setTypeFilter(e.target.value)}
                            >
                                <MenuItem value="all">All</MenuItem>
                                <MenuItem value="Restaurant">Restaurant</MenuItem>
                                <MenuItem value="Cafe">Cafe</MenuItem>
                                <MenuItem value="Healthcare">Healthcare</MenuItem>
                                <MenuItem value="Beauty">Beauty</MenuItem>
                                <MenuItem value="Grocery">Grocery</MenuItem>
                            </Select>
                        </FormControl>
                        <FormControl fullWidth>
                            <InputLabel>App Type</InputLabel>
                            <Select
                                value={appTypeFilter}
                                label="App Type"
                                onChange={(e) => setAppTypeFilter(e.target.value)}
                            >
                                <MenuItem value="all">All</MenuItem>
                                <MenuItem value="Pass">Pass</MenuItem>
                                <MenuItem value="Care">Care</MenuItem>
                                <MenuItem value="Go">Go</MenuItem>
                            </Select>
                        </FormControl>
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
                                <MenuItem value="pending">Pending</MenuItem>
                            </Select>
                        </FormControl>
                        <Button
                            variant="outlined"
                            sx={{ minWidth: '120px' }}
                            onClick={() => {
                                setSearchQuery('');
                                setTypeFilter('all');
                                setAppTypeFilter('all');
                                setStatusFilter('all');
                            }}
                        >
                            Clear Filters
                        </Button>
                    </Stack>
                </Collapse>
            </Paper>

            <TableContainer component={Paper} sx={{ borderRadius: '12px' }}>
                <Table>
                    <TableHead>
                        <TableRow sx={{ backgroundColor: '#F5F5F5' }}>
                            <TableCell>Business</TableCell>
                            <TableCell>Owner Email</TableCell>
                            <TableCell>Type</TableCell>
                            <TableCell>App Type</TableCell>
                            <TableCell>City</TableCell>
                            <TableCell>Rating</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell>Created</TableCell>
                            <TableCell align="center">Actions</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {filteredBusinesses.map((business) => (
                            <TableRow key={business.id} hover>
                                <TableCell>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                        <Avatar sx={{ bgcolor: '#1976D2' }}>
                                            <BusinessIcon />
                                        </Avatar>
                                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                            {business.name}
                                        </Typography>
                                    </Box>
                                </TableCell>
                                <TableCell sx={{ whiteSpace: 'nowrap' }}>{business.ownerEmail}</TableCell>
                                <TableCell>
                                    <Chip label={business.type} size="small" variant="outlined" />
                                </TableCell>
                                <TableCell>
                                    <Chip
                                        label={business.appType}
                                        size="small"
                                        sx={{
                                            bgcolor: getAppTypeColor(business.appType),
                                            color: '#FFFFFF',
                                        }}
                                    />
                                </TableCell>
                                <TableCell>{business.city}</TableCell>
                                <TableCell>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                        <Rating value={business.rating} precision={0.1} size="small" readOnly />
                                        <Typography variant="body2" color="text.secondary">
                                            {business.rating.toFixed(1)}
                                        </Typography>
                                    </Box>
                                </TableCell>
                                <TableCell>
                                    <Chip
                                        label={business.status}
                                        color={getStatusColor(business.status)}
                                        size="small"
                                        sx={{ textTransform: 'capitalize' }}
                                    />
                                </TableCell>
                                <TableCell>{new Date(business.createdDate).toLocaleDateString()}</TableCell>
                                <TableCell align="center">
                                    <IconButton onClick={(e) => handleMenuOpen(e, business.id)}>
                                        <MoreVertIcon />
                                    </IconButton>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>

            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 2 }}>
                <Typography variant="body2" color="text.secondary">
                    Showing {filteredBusinesses.length} of {businesses.length} businesses
                </Typography>
            </Box>

            <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleMenuClose}>
                <MenuItem onClick={handleViewDetails}>View Details</MenuItem>
                <MenuItem onClick={handleEditBusiness}>Edit Business</MenuItem>
                <MenuItem onClick={handleApprove}>Approve</MenuItem>
                <MenuItem onClick={handleToggleStatus}>Toggle Status</MenuItem>
                <MenuItem onClick={handleViewAnalytics}>View Analytics</MenuItem>
                <MenuItem onClick={handleDeleteBusiness} sx={{ color: 'error.main' }}>
                    Delete Business
                </MenuItem>
            </Menu>

            <BusinessDetailsModal
                open={detailsModalOpen}
                onClose={() => {
                    setDetailsModalOpen(false);
                    setSelectedBusiness(null);
                }}
                business={selectedBusiness}
                onEdit={() => {
                    if (selectedBusiness) {
                        setEditBusinessData(selectedBusiness);
                        setEditBusinessOpen(true);
                        setDetailsModalOpen(false);
                        setSelectedBusiness(null);
                    }
                }}
            />

            {/* Add Business Dialog */}
            <Dialog open={addBusinessOpen} onClose={() => setAddBusinessOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle>Add New Business</DialogTitle>
                <DialogContent>
                    <Stack spacing={2} sx={{ mt: 1 }}>
                        <TextField
                            label="Business Name"
                            fullWidth
                            required
                            value={newBusiness.name}
                            onChange={(e) => setNewBusiness({ ...newBusiness, name: e.target.value })}
                        />
                        <TextField
                            label="Owner Email"
                            type="email"
                            fullWidth
                            required
                            value={newBusiness.ownerEmail}
                            onChange={(e) => setNewBusiness({ ...newBusiness, ownerEmail: e.target.value })}
                        />
                        <FormControl fullWidth>
                            <InputLabel>Type</InputLabel>
                            <Select 
                                label="Type"
                                value={newBusiness.type}
                                onChange={(e) => setNewBusiness({ ...newBusiness, type: e.target.value })}
                            >
                                <MenuItem value="Restaurant">Restaurant</MenuItem>
                                <MenuItem value="Cafe">Cafe</MenuItem>
                                <MenuItem value="Healthcare">Healthcare</MenuItem>
                                <MenuItem value="Beauty">Beauty</MenuItem>
                                <MenuItem value="Grocery">Grocery</MenuItem>
                            </Select>
                        </FormControl>
                        <FormControl fullWidth>
                            <InputLabel>App Type</InputLabel>
                            <Select 
                                label="App Type"
                                value={newBusiness.appType}
                                onChange={(e) => setNewBusiness({ ...newBusiness, appType: e.target.value })}
                            >
                                <MenuItem value="Pass">Pass</MenuItem>
                                <MenuItem value="Care">Care</MenuItem>
                                <MenuItem value="Go">Go</MenuItem>
                            </Select>
                        </FormControl>
                        <TextField
                            label="City"
                            fullWidth
                            value={newBusiness.city}
                            onChange={(e) => setNewBusiness({ ...newBusiness, city: e.target.value })}
                        />
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => {
                        setAddBusinessOpen(false);
                        setNewBusiness({ name: '', ownerEmail: '', type: 'Restaurant', appType: 'Pass', city: '' });
                    }}>Cancel</Button>
                    <Button variant="contained" onClick={() => {
                        if (!newBusiness.name || !newBusiness.ownerEmail) {
                            setSnackbar({ open: true, message: 'Please fill in name and email.' });
                            return;
                        }
                        const business: Business = {
                            id: `business_${Date.now()}`,
                            name: newBusiness.name,
                            ownerEmail: newBusiness.ownerEmail,
                            type: newBusiness.type as any,
                            appType: newBusiness.appType as any,
                            city: newBusiness.city || 'Damascus',
                            rating: 0,
                            status: 'pending',
                            createdDate: new Date().toISOString(),
                        };
                        const updatedBusinesses = [business, ...businesses];
                        setBusinesses(updatedBusinesses);
                        storage.setBusinesses(updatedBusinesses);
                        setNewBusiness({ name: '', ownerEmail: '', type: 'Restaurant', appType: 'Pass', city: '' });
                        setAddBusinessOpen(false);
                        setSnackbar({ open: true, message: 'Business added successfully!' });
                    }}>
                        Add Business
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Edit Business Dialog */}
            <Dialog open={editBusinessOpen} onClose={() => {
                setEditBusinessOpen(false);
                setEditBusinessData(null);
            }} maxWidth="sm" fullWidth>
                <DialogTitle>Edit Business</DialogTitle>
                <DialogContent>
                    {editBusinessData && (
                        <Stack spacing={2} sx={{ mt: 1 }}>
                            <TextField
                                label="Business Name"
                                fullWidth
                                value={editBusinessData.name}
                                onChange={(e) => setEditBusinessData({ ...editBusinessData, name: e.target.value })}
                                required
                            />
                            <TextField
                                label="Owner Email"
                                type="email"
                                fullWidth
                                value={editBusinessData.ownerEmail}
                                onChange={(e) => setEditBusinessData({ ...editBusinessData, ownerEmail: e.target.value })}
                                required
                            />
                            <FormControl fullWidth>
                                <InputLabel>Type</InputLabel>
                                <Select
                                    value={editBusinessData.type}
                                    label="Type"
                                    onChange={(e) => setEditBusinessData({ ...editBusinessData, type: e.target.value as any })}
                                >
                                    <MenuItem value="Restaurant">Restaurant</MenuItem>
                                    <MenuItem value="Cafe">Cafe</MenuItem>
                                    <MenuItem value="Healthcare">Healthcare</MenuItem>
                                    <MenuItem value="Beauty">Beauty</MenuItem>
                                    <MenuItem value="Grocery">Grocery</MenuItem>
                                </Select>
                            </FormControl>
                            <FormControl fullWidth>
                                <InputLabel>App Type</InputLabel>
                                <Select
                                    value={editBusinessData.appType}
                                    label="App Type"
                                    onChange={(e) => setEditBusinessData({ ...editBusinessData, appType: e.target.value as any })}
                                >
                                    <MenuItem value="Pass">Pass</MenuItem>
                                    <MenuItem value="Care">Care</MenuItem>
                                    <MenuItem value="Go">Go</MenuItem>
                                </Select>
                            </FormControl>
                            <TextField
                                label="City"
                                fullWidth
                                value={editBusinessData.city}
                                onChange={(e) => setEditBusinessData({ ...editBusinessData, city: e.target.value })}
                            />
                            <FormControl fullWidth>
                                <InputLabel>Status</InputLabel>
                                <Select
                                    value={editBusinessData.status}
                                    label="Status"
                                    onChange={(e) => setEditBusinessData({ ...editBusinessData, status: e.target.value as any })}
                                >
                                    <MenuItem value="active">Active</MenuItem>
                                    <MenuItem value="inactive">Inactive</MenuItem>
                                    <MenuItem value="pending">Pending</MenuItem>
                                </Select>
                            </FormControl>
                            <TextField
                                label="Rating"
                                type="number"
                                fullWidth
                                value={editBusinessData.rating}
                                onChange={(e) => setEditBusinessData({ ...editBusinessData, rating: parseFloat(e.target.value) || 0 })}
                                inputProps={{ min: 0, max: 5, step: 0.1 }}
                            />
                        </Stack>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => {
                        setEditBusinessOpen(false);
                        setEditBusinessData(null);
                    }}>Cancel</Button>
                    <Button
                        variant="contained"
                        onClick={() => {
                            if (editBusinessData) {
                                const updatedBusinesses = businesses.map(business =>
                                    business.id === editBusinessData.id ? editBusinessData : business
                                );
                                setBusinesses(updatedBusinesses);
                                storage.setBusinesses(updatedBusinesses);
                                setEditBusinessOpen(false);
                                setEditBusinessData(null);
                                setSnackbar({ open: true, message: 'Business updated successfully!' });
                            }
                        }}
                    >
                        Save Changes
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <ConfirmDialog
                open={deleteConfirmOpen}
                title="Delete Business"
                message={`Are you sure you want to delete this business? This action cannot be undone.`}
                confirmText="Delete"
                cancelText="Cancel"
                confirmColor="error"
                onConfirm={handleConfirmDelete}
                onCancel={() => {
                    setDeleteConfirmOpen(false);
                    setSelectedBusinessId(null);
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
