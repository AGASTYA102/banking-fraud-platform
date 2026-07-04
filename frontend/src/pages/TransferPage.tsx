import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Card,
  CardContent,
  Typography,
  Button,
  Box,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText
} from '@mui/material';
import {
  Send as TransferIcon,
  CheckCircle as SuccessIcon,
  Cancel as ErrorIcon,
  Warning as WarningIcon
} from '@mui/icons-material';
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

interface MlFactor {
  factor: string;
  impact: string;
  description: string;
}

const TransferPage: React.FC = () => {
  const navigate = useNavigate();

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [sourceAcct, setSourceAcct] = useState<string>('');
  const [destAcctNo, setDestAcctNo] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [description, setDescription] = useState<string>('');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Async Verification States
  const [verifying, setVerifying] = useState<boolean>(false);
  const [verifStatus, setVerifStatus] = useState<'pending' | 'success' | 'flagged'>('pending');
  const [verifProb, setVerifProb] = useState<number>(0);
  const [verifFactors, setVerifFactors] = useState<MlFactor[]>([]);

  useEffect(() => {
    const fetchAccounts = async () => {
      try {
        const res = await api.get('/accounts');
        if (res.data && res.data.success) {
          const activeAccounts = res.data.data.filter((a: Account) => a.state === 'ACTIVE');
          setAccounts(activeAccounts);
          if (activeAccounts.length > 0) {
            setSourceAcct(activeAccounts[0].accountNumber);
          }
        }
      } catch (err) {
        console.error('Error fetching accounts:', err);
      }
    };
    fetchAccounts();
  }, []);

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceAcct || !destAcctNo || !amount) return;

    setErrorMsg(null);
    setVerifying(true);
    setVerifStatus('pending');

    try {
      // 1. Submit transaction -> returns PENDING
      const res = await api.post('/transactions', {
        sourceAccountNumber: sourceAcct,
        destinationAccountNumber: destAcctNo,
        amount: parseFloat(amount),
        type: 'TRANSFER',
        description: description
      });

      if (res.data && res.data.success) {
        const txUuid = res.data.data.transactionId;
        
        // 2. Poll transaction details until status changes from PENDING
        pollTransactionStatus(txUuid);
      }
    } catch (err: any) {
      console.error('Transfer submission error:', err);
      setErrorMsg(err.response?.data?.message || 'Transaction failed. Ensure funds are available.');
      setVerifying(false);
    }
  };

  const pollTransactionStatus = (uuid: string) => {
    let attempts = 0;
    const interval = setInterval(async () => {
      attempts++;
      try {
        const res = await api.get(`/transactions/search?uuid=${uuid}`);
        if (res.data && res.data.success) {
          const tx = res.data.data;
          
          if (tx.status !== 'PENDING') {
            clearInterval(interval);
            setVerifying(false);
            
            if (tx.status === 'SUCCESS') {
              setVerifStatus('success');
            } else if (tx.status === 'FLAGGED') {
              setVerifStatus('flagged');
              // Query the fraud prediction details from the API if flagged
              fetchFraudDetails(uuid);
            }
          }
        }
      } catch (err) {
        console.error('Error polling transaction status:', err);
      }
      
      // Stop polling after 10 attempts (15 seconds) to prevent infinite loop
      if (attempts >= 10) {
        clearInterval(interval);
        setVerifying(false);
        setErrorMsg("Transaction is taking longer to verify. Please check history shortly.");
      }
    }, 1500);
  };

  const fetchFraudDetails = async (txUuid: string) => {
    try {
      // Fetch details from predictions or parse from notification alert
      const res = await api.get(`/transactions/fraud/predictions`); // Let's try to query prediction
      if (res.data && res.data.success) {
        const predictions = res.data.data.content;
        const matching = predictions.find((p: any) => p.transaction.transactionId === txUuid);
        if (matching) {
          setVerifProb(matching.probability);
          // Parse factors
          if (matching.factors) {
            const parsed: MlFactor[] = matching.factors.split('; ').map((f: string) => {
              const parts = f.split(': ');
              const titlePart = parts[0];
              const desc = parts[1] || '';
              
              const impactStart = titlePart.indexOf('(');
              const factorName = impactStart !== -1 ? titlePart.substring(0, impactStart).trim() : titlePart;
              const impact = impactStart !== -1 ? titlePart.substring(impactStart + 1, titlePart.indexOf(')')).trim() : 'HIGH';
              
              return { factor: factorName, impact, description: desc };
            });
            setVerifFactors(parsed);
          }
        }
      }
    } catch (err) {
      console.error('Failed to retrieve detailed fraud factors:', err);
    }
  };

  const handleCloseDialog = () => {
    setVerifStatus('pending');
    if (verifStatus === 'success') {
      navigate('/dashboard');
    } else if (verifStatus === 'flagged') {
      navigate('/alerts');
    }
  };

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <Navbar />
      <Sidebar />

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
        <Container maxWidth="sm" sx={{ mt: 4, mb: 4 }}>
          <Typography variant="h4" sx={{ mb: 4, fontWeight: 800, fontFamily: "'Outfit', sans-serif" }}>
            Transfer Portal
          </Typography>

          {errorMsg && (
            <Alert severity="error" onClose={() => setErrorMsg(null)} sx={{ mb: 3, borderRadius: '8px' }}>
              {errorMsg}
            </Alert>
          )}

          <Card className="glass-panel" sx={{ p: 2, backgroundColor: 'rgba(17,19,34,0.75)' }}>
            <CardContent>
              <form onSubmit={handleTransferSubmit}>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5 }}>
                  <FormControl fullWidth>
                    <InputLabel id="source-acct-label">Source Checking/Savings Account</InputLabel>
                    <Select
                      labelId="source-acct-label"
                      value={sourceAcct}
                      label="Source Checking/Savings Account"
                      onChange={(e) => setSourceAcct(e.target.value)}
                      required
                    >
                      {accounts.map(a => (
                        <MenuItem key={a.id} value={a.accountNumber}>
                          {a.type} - {a.accountNumber} (Available: ${a.balance.toLocaleString()})
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <TextField
                    label="Recipient Account Number"
                    fullWidth
                    required
                    value={destAcctNo}
                    onChange={(e) => setDestAcctNo(e.target.value)}
                    placeholder="e.g. ACCT12345678"
                    helperText="Demo note: Account numbers ending with '9' will simulate international routing."
                  />

                  <TextField
                    label="Amount ($)"
                    type="number"
                    fullWidth
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                  />

                  <TextField
                    label="Transaction Memo / Description"
                    fullWidth
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Rent, utilities, dining, etc."
                  />

                  <Button
                    type="submit"
                    variant="contained"
                    color="primary"
                    size="large"
                    startIcon={<TransferIcon />}
                    sx={{ mt: 1, py: 1.5, fontSize: '1rem', boxShadow: '0 0 10px 0 var(--primary-glow)' }}
                  >
                    Initiate Secure Transfer
                  </Button>
                </Box>
              </form>
            </CardContent>
          </Card>
        </Container>
      </Box>

      {/* SECURING DIALOG / ML VERIFICATION ANIMATION */}
      <Dialog
        open={verifying || verifStatus === 'success' || verifStatus === 'flagged'}
        slotProps={{
          paper: {
            sx: {
              backgroundColor: 'rgba(17, 19, 34, 0.95)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '450px',
              p: 2,
              textAlign: 'center'
            }
          }
        }}
      >
        <DialogTitle sx={{ fontWeight: 700, fontFamily: "'Outfit', sans-serif" }}>
          {verifying ? "AetherShield Security Check" : verifStatus === 'success' ? "Transfer Completed" : "Transaction Flagged"}
        </DialogTitle>
        <DialogContent sx={{ py: 3 }}>
          {verifying && (
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
              <CircularProgress size={60} color="secondary" />
              <Typography variant="body1">Running real-time XGBoost AI fraud scoring...</Typography>
              <Typography variant="caption" color="var(--text-muted)">Decoupled via asynchronous domain event processing</Typography>
            </Box>
          )}

          {verifStatus === 'success' && (
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2.5 }}>
              <SuccessIcon color="success" sx={{ fontSize: '5rem' }} />
              <Typography variant="h5" sx={{ fontWeight: 700, color: 'var(--success)' }}>Approved</Typography>
              <Typography variant="body1">The transaction was cleared by the ML classifier and routed successfully.</Typography>
              <Button onClick={handleCloseDialog} variant="contained" color="success" fullWidth sx={{ mt: 2 }}>
                Back to Dashboard
              </Button>
            </Box>
          )}

          {verifStatus === 'flagged' && (
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2.5 }}>
              <ErrorIcon color="error" sx={{ fontSize: '5rem' }} />
              <Typography variant="h5" sx={{ fontWeight: 700, color: 'var(--danger)' }}>Blocked & Locked</Typography>
              <Typography variant="body2" color="text.secondary">
                High-risk signature detected (Probability: {(verifProb * 100).toFixed(1)}%). 
                To prevent asset loss, your account has been temporarily frozen.
              </Typography>
              <Divider sx={{ width: '100%', borderColor: 'rgba(255,255,255,0.06)' }} />
              
              {verifFactors.length > 0 && (
                <Box sx={{ width: '100%', textAlign: 'left' }}>
                  <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 700 }}>Contributing Factors:</Typography>
                  <List dense disablePadding>
                    {verifFactors.map((f, i) => (
                      <ListItem key={i} sx={{ px: 0, py: 0.5 }}>
                        <ListItemIcon sx={{ minWidth: '24px' }}>
                          <WarningIcon color="warning" sx={{ fontSize: '1rem' }} />
                        </ListItemIcon>
                        <ListItemText 
                          primary={f.factor} 
                          slotProps={{
                            primary: { sx: { fontSize: '0.8rem', fontWeight: 600 } },
                            secondary: { sx: { fontSize: '0.75rem', color: 'var(--text-muted)' } }
                          }}
                          secondary={f.description}
                        />
                      </ListItem>
                    ))}
                  </List>
                </Box>
              )}
              
              <Button onClick={handleCloseDialog} variant="contained" color="error" fullWidth sx={{ mt: 2 }}>
                View Security Alerts
              </Button>
            </Box>
          )}
        </DialogContent>
      </Dialog>
    </Box>
  );
};

export default TransferPage;
