import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  Box,
  Divider,
  List,
  ListItem,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Pagination,
  Alert
} from '@mui/material';
import {
  AccountBalance as BalanceIcon,
  CompareArrows as TxIcon,
  AddCard as AddCardIcon,
  Warning as WarningIcon
} from '@mui/icons-material';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import Navbar from '../components/Navbar';
import Sidebar, { drawerWidth } from '../components/Sidebar';
import api from '../services/api';

interface Account {
  id: number;
  accountNumber: string;
  balance: number;
  type: string;
  state: string;
}

interface Transaction {
  id: number;
  transactionId: string;
  sourceAccount: Account | null;
  destinationAccount: Account | null;
  amount: number;
  type: string;
  status: string;
  description: string;
  timestamp: string;
}

const Dashboard: React.FC = () => {
  const navigate = useNavigate();

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  
  // Dialog Open States
  const [openCreateAcct, setOpenCreateAcct] = useState<boolean>(false);
  const [newAcctType, setNewAcctType] = useState<string>('CHECKING');
  const [newAcctDeposit, setNewAcctDeposit] = useState<string>('500');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchDashboardData = async () => {
    try {
      setErrorMsg(null);
      // Fetch Accounts
      const acctRes = await api.get('/accounts');
      if (acctRes.data && acctRes.data.success) {
        setAccounts(acctRes.data.data);
      }

      // Fetch Paginated Transactions
      const txRes = await api.get(`/transactions/history?page=${page - 1}&size=5`);
      if (txRes.data && txRes.data.success) {
        setTransactions(txRes.data.data.content);
        setTotalPages(txRes.data.data.totalPages);
      }
    } catch (err: any) {
      console.error('Error fetching dashboard data:', err);
      setErrorMsg(err.response?.data?.message || 'Failed to fetch dashboard information');
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [page]);

  const handleCreateAccount = async () => {
    try {
      const res = await api.post(`/accounts?type=${newAcctType}&initialDeposit=${newAcctDeposit}`);
      if (res.data && res.data.success) {
        setOpenCreateAcct(false);
        fetchDashboardData(); // Refresh list
      }
    } catch (err: any) {
      console.error('Error creating account:', err);
      setErrorMsg(err.response?.data?.message || 'Failed to create new account');
    }
  };

  // Calculate Net Worth
  const totalBalance = accounts.reduce((acc, curr) => acc + curr.balance, 0);

  // Mock balance progression chart data based on transactions
  const getChartData = () => {
    if (accounts.length === 0) return [];
    
    // Start with current balance and subtract back in time
    let current = totalBalance;
    const history = [{ date: 'Today', Balance: current }];
    
    const sortedTx = [...transactions].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
    
    sortedTx.forEach((tx, idx) => {
      if (idx > 5) return;
      const isOutgoing = tx.sourceAccount && accounts.some(a => a.accountNumber === tx.sourceAccount?.accountNumber);
      if (isOutgoing) {
        current += tx.amount; // Add back since it was debited
      } else {
        current -= tx.amount; // Subtract since it was credited
      }
      const date = new Date(tx.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' });
      history.unshift({ date, Balance: parseFloat(current.toFixed(2)) });
    });
    
    // Fallback if no transactions
    if (history.length === 1) {
      history.unshift(
        { date: 'Wk 1', Balance: parseFloat((totalBalance * 0.95).toFixed(2)) },
        { date: 'Wk 2', Balance: parseFloat((totalBalance * 1.02).toFixed(2)) },
        { date: 'Wk 3', Balance: parseFloat((totalBalance * 0.98).toFixed(2)) }
      );
    }
    
    return history;
  };

  const getStatusChip = (status: string) => {
    switch (status.toUpperCase()) {
      case 'SUCCESS':
        return <Chip label="SUCCESS" size="small" color="success" sx={{ fontWeight: 600, fontSize: '0.7rem' }} />;
      case 'PENDING':
        return <Chip label="PENDING" size="small" color="warning" sx={{ fontWeight: 600, fontSize: '0.7rem' }} />;
      case 'FLAGGED':
        return <Chip label="FLAGGED" size="small" color="error" icon={<WarningIcon />} sx={{ fontWeight: 600, fontSize: '0.7rem' }} />;
      default:
        return <Chip label="FAILED" size="small" color="error" sx={{ fontWeight: 600, fontSize: '0.7rem' }} />;
    }
  };

  const getAccountStatusColor = (state: string) => {
    return state.toUpperCase() === 'ACTIVE' ? 'var(--success)' : 'var(--danger)';
  };

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <Navbar />
      <Sidebar />

      {/* Main Content Pane */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 4,
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          mt: 8,
          backgroundColor: '#070913',
          minHeight: '100vh'
        }}
      >
        <Container maxWidth="lg" sx={{ mt: 2, mb: 4 }}>
          {errorMsg && (
            <Alert severity="error" onClose={() => setErrorMsg(null)} sx={{ mb: 3, borderRadius: '8px' }}>
              {errorMsg}
            </Alert>
          )}

          {/* Top Row Cards */}
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Card className="glass-panel" sx={{ height: '100%' }}>
                <CardContent sx={{ p: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box>
                    <Typography variant="subtitle2" color="var(--text-secondary)" sx={{ fontWeight: 500, mb: 1 }}>
                      Total Net Asset Value
                    </Typography>
                    <Typography variant="h3" sx={{ fontWeight: 800, fontFamily: "'Outfit', sans-serif" }}>
                      ${totalBalance.toLocaleString([], { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Typography>
                  </Box>
                  <Box sx={{ p: 2, borderRadius: '12px', backgroundColor: 'rgba(147, 51, 234, 0.1)', color: 'var(--primary)' }}>
                    <BalanceIcon sx={{ fontSize: '3rem' }} />
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Card className="glass-panel" sx={{ height: '100%', display: 'flex', alignItems: 'center' }}>
                <CardContent sx={{ p: 4, width: '100%', display: 'flex', gap: 2 }}>
                  <Button
                    variant="contained"
                    color="primary"
                    startIcon={<AddCardIcon />}
                    onClick={() => setOpenCreateAcct(true)}
                    fullWidth
                    sx={{ py: 2, fontSize: '0.95rem', boxShadow: '0 0 10px 0 var(--primary-glow)' }}
                  >
                    Open Account
                  </Button>
                  <Button
                    variant="outlined"
                    color="secondary"
                    startIcon={<TxIcon />}
                    onClick={() => navigate('/transfers')}
                    fullWidth
                    sx={{ py: 2, fontSize: '0.95rem' }}
                  >
                    Transfer Funds
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Middle Row Layout */}
          <Grid container spacing={4} sx={{ mb: 4 }}>
            {/* Accounts Panel */}
            <Grid size={{ xs: 12, md: 5 }}>
              <Typography variant="h5" sx={{ mb: 2, fontWeight: 700, fontFamily: "'Outfit', sans-serif" }}>
                My Accounts
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {accounts.length === 0 ? (
                  <Card className="glass-panel">
                    <CardContent sx={{ p: 4, textAlign: 'center' }}>
                      <Typography variant="body2" color="var(--text-secondary)">No accounts found. Click Open Account to start.</Typography>
                    </CardContent>
                  </Card>
                ) : (
                  accounts.map((acct) => (
                    <Card key={acct.id} className="glass-panel" sx={{ borderLeft: `4px solid ${getAccountStatusColor(acct.state)}` }}>
                      <CardContent sx={{ p: 3 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                          <Typography variant="subtitle1" sx={{ fontWeight: 700, fontFamily: "'Outfit', sans-serif" }}>
                            {acct.type}
                          </Typography>
                          <Chip 
                            label={acct.state} 
                            size="small" 
                            sx={{ 
                              backgroundColor: acct.state === 'ACTIVE' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', 
                              color: acct.state === 'ACTIVE' ? 'var(--success)' : 'var(--danger)',
                              fontWeight: 600,
                              fontSize: '0.65rem'
                            }} 
                          />
                        </Box>
                        <Typography variant="body2" color="var(--text-muted)" sx={{ mb: 2, fontFamily: 'monospace' }}>
                          {acct.accountNumber}
                        </Typography>
                        <Typography variant="h5" sx={{ fontWeight: 800 }}>
                          ${acct.balance.toLocaleString([], { minimumFractionDigits: 2 })}
                        </Typography>
                      </CardContent>
                    </Card>
                  ))
                )}
              </Box>
            </Grid>

            {/* Area Chart panel */}
            <Grid size={{ xs: 12, md: 7 }}>
              <Typography variant="h5" sx={{ mb: 2, fontWeight: 700, fontFamily: "'Outfit', sans-serif" }}>
                Asset Performance & Flow
              </Typography>
              <Card className="glass-panel" sx={{ p: 3, height: '350px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={getChartData()} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="var(--primary)" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={12} tickLine={false} />
                    <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'rgba(17, 19, 34, 0.95)', 
                        border: '1px solid rgba(255,255,255,0.08)',
                        borderRadius: '8px',
                        color: 'var(--text-primary)' 
                      }} 
                    />
                    <Area type="monotone" dataKey="Balance" stroke="var(--primary)" strokeWidth={2} fillOpacity={1} fill="url(#colorBalance)" />
                  </AreaChart>
                </ResponsiveContainer>
              </Card>
            </Grid>
          </Grid>

          {/* Transactions Table Row */}
          <Typography variant="h5" sx={{ mb: 2, fontWeight: 700, fontFamily: "'Outfit', sans-serif" }}>
            Recent Activity
          </Typography>
          <Card className="glass-panel" sx={{ p: 2 }}>
            {transactions.length === 0 ? (
              <Box sx={{ p: 4, textAlign: 'center' }}>
                <Typography variant="body2" color="var(--text-secondary)">No transactions recorded.</Typography>
              </Box>
            ) : (
              <>
                <List>
                  {transactions.map((tx) => {
                    const isOutgoing = tx.sourceAccount && accounts.some(a => a.accountNumber === tx.sourceAccount?.accountNumber);
                    return (
                      <React.Fragment key={tx.id}>
                        <ListItem sx={{ py: 2, justifyContent: 'space-between', display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: { xs: 'flex-start', sm: 'center' }, gap: 2 }}>
                          <Box sx={{ flexGrow: 1 }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                              {tx.description || tx.type}
                            </Typography>
                            <Typography variant="caption" color="var(--text-muted)">
                              UUID: {tx.transactionId.substring(0, 8)}... | {new Date(tx.timestamp).toLocaleString()}
                            </Typography>
                          </Box>
                          
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, width: { xs: '100%', sm: 'auto' }, justifyContent: 'space-between' }}>
                            {getStatusChip(tx.status)}
                            <Typography variant="h6" sx={{ fontWeight: 700, color: isOutgoing ? 'var(--text-primary)' : 'var(--success)' }}>
                              {isOutgoing ? '-' : '+'}${tx.amount.toLocaleString([], { minimumFractionDigits: 2 })}
                            </Typography>
                          </Box>
                        </ListItem>
                        <Divider sx={{ borderColor: 'rgba(255, 255, 255, 0.05)' }} />
                      </React.Fragment>
                    );
                  })}
                </List>
                
                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <Box sx={{ mt: 3, display: 'flex', justifyContent: 'center' }}>
                    <Pagination 
                      count={totalPages} 
                      page={page} 
                      onChange={(_, p) => setPage(p)}
                      color="primary"
                    />
                  </Box>
                )}
              </>
            )}
          </Card>
        </Container>
      </Box>

      {/* Create Account Dialog */}
      <Dialog 
        open={openCreateAcct} 
        onClose={() => setOpenCreateAcct(false)}
        slotProps={{
          paper: {
            sx: {
              backgroundColor: 'rgba(17, 19, 34, 0.95)',
              backdropFilter: 'blur(16px)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '450px'
            }
          }
        }}
      >
        <DialogTitle sx={{ fontWeight: 700, fontFamily: "'Outfit', sans-serif" }}>Open New Account</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 3, pt: 2 }}>
          {errorMsg && (
            <Alert severity="error" onClose={() => setErrorMsg(null)} sx={{ borderRadius: '8px' }}>
              {errorMsg}
            </Alert>
          )}
          <FormControl fullWidth>
            <InputLabel id="acct-type-label">Account Type</InputLabel>
            <Select
              labelId="acct-type-label"
              value={newAcctType}
              label="Account Type"
              onChange={(e) => setNewAcctType(e.target.value)}
            >
              <MenuItem value="CHECKING">CHECKING ACCOUNT</MenuItem>
              <MenuItem value="SAVINGS">SAVINGS ACCOUNT</MenuItem>
            </Select>
          </FormControl>
          <TextField
            label="Initial Deposit ($)"
            type="number"
            fullWidth
            value={newAcctDeposit}
            onChange={(e) => setNewAcctDeposit(e.target.value)}
            helperText="Enter initial credit amount (minimum $0.00)"
          />
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 1 }}>
          <Button onClick={() => setOpenCreateAcct(false)} color="inherit">Cancel</Button>
          <Button onClick={handleCreateAccount} variant="contained" color="primary">Create Account</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Dashboard;
