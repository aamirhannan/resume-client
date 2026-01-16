import { useState, type ChangeEvent } from 'react';
import {
  Box,
  Paper,
  Typography,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  type SelectChangeEvent,
  createTheme,
  ThemeProvider,
  CssBaseline,
  CircularProgress,
  Snackbar,
  Alert
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import ContentPasteIcon from '@mui/icons-material/ContentPaste';
import axios from 'axios';
import { z } from 'zod';

// Zod Schema for validation and sanitization
const applicationSchema = z.object({
  role: z.string().min(1, 'Please select a role'),
  jobDescription: z.string()
    .min(10, 'Job Description is too short (min 10 chars)')
    .transform((val) => val.replace(/<[^>]*>?/gm, '').trim()), // Basic HTML tag stripping
  targetEmail: z.string()
    .email('Please enter a valid target email address')
    .transform((val) => val.trim().toLowerCase()),
  senderEmail: z.string().min(1, 'Sender email is missing from local storage'),
  appPassword: z.string().min(1, 'App password is missing from local storage')
});

// Create a custom theme to match the "premium" feel
const theme = createTheme({
  palette: {
    primary: {
      main: '#2563eb', // blue-600
    },
    background: {
      default: '#f8fafc', // slate-50
    }
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h4: {
      fontWeight: 700,
    }
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 12, // Rounded buttons
          textTransform: 'none', // Normal case
          fontSize: '1rem',
          fontWeight: 600,
          padding: '10px 24px',
        }
      }
    },
    MuiPaper: {
      styleOverrides: {
        rounded: {
          borderRadius: 16,
        }
      }
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 12,
        }
      }
    }
  }
});

function App() {
  const [jobDescription, setJobDescription] = useState('');
  const [role, setRole] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success' as 'success' | 'error'
  });

  const handleRoleChange = (event: SelectChangeEvent) => {
    setRole(event.target.value as string);
  };

  // Intelligent Role & Email Analysis
  const analyzeJobDescription = (text: string) => {
    // 1. Email Extraction
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
    const emailMatch = text.match(emailRegex);
    if (emailMatch) {
      setEmail(emailMatch[0]);
    }

    // 2. Role Recognition (Heuristic / Regex based)
    const textLower = text.toLowerCase();

    // Priority check for specific roles
    if (/devops|sre|reliability|cloud engineer|ci\/cd|terraform|kubernetes/.test(textLower)) {
      setRole('devopsengineer');
    } else if (/data scientist|machine learning|ai engineer|nlp|computer vision|pandas|pytorch|tensorflow/.test(textLower)) {
      setRole('datascientist');
    } else if (/product manager|product owner|scrum master|roadmap/.test(textLower)) {
      setRole('productmanager');
    } else if (/ui\/ux|designer|figma|adobe/.test(textLower)) {
      setRole('designer');
    } else if (/full\s*stack|mern|mean|frontend\s*and\s*backend|back\s*end\s*and\s*front\s*end/.test(textLower)) {
      setRole('fullstack');
    } else if (/front\s*end|frontend|react|vue|angular|web\s*developer|html|css/.test(textLower)) {
      // If it mentions backend strongly, it might be fullstack, but we checked FS first.
      // We can also check count of backend keywords to be sure, but simple regex priority works well for now.
      setRole('frontend');
    } else if (/back\s*end|backend|node|java|spring|go|python|sql|database/.test(textLower)) {
      setRole('backend');
    } else if (/software\s*engineer|developer|programmer/.test(textLower)) {
      setRole('softwareengineer');
    }
  };

  const handleJobDescriptionChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const newDescription = e.target.value;
    setJobDescription(newDescription);
    analyzeJobDescription(newDescription);
  };

  const handlePasteJD = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setJobDescription(text);
      analyzeJobDescription(text);
      setSnackbar({ open: true, message: 'Pasted and analyzed!', severity: 'success' });
    } catch (err) {
      console.error('Clipboard Error:', err);
      setSnackbar({ open: true, message: 'Could not access clipboard. Please paste manually.', severity: 'error' });
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  const handleSend = async () => {
    // 1. Validation Logic
    try {
      const formData = {
        role,
        jobDescription,
        targetEmail: email,
        senderEmail: localStorage.getItem('senderEmail') || 'aamirhannansde@gmail.com',
        appPassword: localStorage.getItem('appPassword') || 'rwax emtz rjwe ahdl'
      };

      // Validate and Sanitize
      const validatedData = applicationSchema.parse(formData);

      setLoading(true);
      const API_URL = 'http://localhost:5002/api/process-application';

      console.log('🚀 Starting Application Flow Test...');
      console.log('Target URL:', API_URL);
      console.log('Sending Sanitized Request:', JSON.stringify(validatedData, null, 2));

      const startTime = Date.now();
      const response = await axios.post(API_URL, JSON.stringify(validatedData), {
        headers: {
          'Content-Type': 'application/json'
        }
      });
      const duration = (Date.now() - startTime) / 1000;

      console.log(`\n✅ Success! (took ${duration.toFixed(2)}s)`);
      console.log('Response Status:', response.status);
      console.log('Response Data:', JSON.stringify(response.data, null, 2));

      setSnackbar({
        open: true,
        message: 'Application processed successfully!',
        severity: 'success'
      });

      // Clear all fields
      setJobDescription('');
      setRole('');
      setEmail('');

    } catch (error: any) {
      console.error('\n❌ Request Failed!');

      // Handle Zod Validation Errors
      if (error instanceof z.ZodError) {
        const firstError = error.issues[0];
        setSnackbar({
          open: true,
          message: firstError.message,
          severity: 'error'
        });
        setLoading(false); // Stop loading if validation fails (though we didn't start it yet strictly, good to be safe)
        return;
      }

      console.error('Full Error:', error);

      let errorMessage = 'Something went wrong. Please try again.';

      if (error.response) {
        console.error('Status:', error.response.status);
        console.error('Data:', JSON.stringify(error.response.data, null, 2));
        errorMessage = error.response.data?.message || `Error: ${error.response.status}`;
      } else if (error.request) {
        console.error('No response received. Request was made.');
        console.error('Error Code:', error.code);
        errorMessage = 'Network error. Please check your connection.';
      } else {
        console.error('Error Message:', error.message);
        errorMessage = error.message;
      }
      console.error('Stack:', error.stack);

      setSnackbar({
        open: true,
        message: errorMessage,
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
        <Paper elevation={3} className="w-full max-w-3xl p-8 md:p-12 space-y-8 bg-white border border-slate-100">

          <Box className="text-center md:text-left">
            <Typography variant="h4" component="h1" className="text-slate-800 mb-2">
              Optimize Your Application
            </Typography>
            <Typography variant="body1" className="text-slate-500">
              Paste the job description and select your role to get started.
            </Typography>
          </Box>

          <Box className="space-y-6">
            {/* 1. Job Description */}
            <Box>
              <Box className="flex justify-between items-center mb-1">
                {/* Label is handled by TextField, but we add a helper button */}
                <Box></Box>
                <Button
                  startIcon={<ContentPasteIcon />}
                  size="small"
                  onClick={handlePasteJD}
                  className="text-slate-500 hover:text-blue-600 normal-case"
                >
                  Auto-Paste & Detect
                </Button>
              </Box>
              <TextField
                fullWidth
                multiline
                rows={8}
                label="Job Description"
                placeholder="Paste your job description here..."
                variant="outlined"
                value={jobDescription}
                onChange={handleJobDescriptionChange}
                InputLabelProps={{ shrink: true }}
                className="bg-slate-50/50"
              />
            </Box>

            {/* 2. Role Selection */}
            <FormControl fullWidth>
              <InputLabel id="role-select-label">Select Role</InputLabel>
              <Select
                labelId="role-select-label"
                id="role-select"
                value={role}
                label="Select Role"
                onChange={handleRoleChange}
              >
                <MenuItem value="softwareengineer">Software Engineer</MenuItem>
                <MenuItem value="frontend">Frontend Developer</MenuItem>
                <MenuItem value="backend">Backend Developer</MenuItem>
                <MenuItem value="fullstack">Full Stack Developer</MenuItem>
              </Select>
            </FormControl>

            {/* 3. Target Email Address */}
            <TextField
              fullWidth
              label="Target Email Address"
              placeholder="Enter the target email address"
              variant="outlined"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              InputLabelProps={{ shrink: true }}
              className="bg-slate-50/50"
            />

            {/* 4. Send Button */}
            <Box className="flex justify-end pt-2">
              <Button
                variant="contained"
                size="large"
                endIcon={loading ? <CircularProgress size={20} color="inherit" /> : <SendIcon />}
                onClick={handleSend}
                disabled={!jobDescription || !role || !email || loading}
                className="w-full md:w-auto shadow-lg shadow-blue-500/30 hover:shadow-blue-500/40 transition-shadow"
              >
                {loading ? 'Processing...' : 'Send Now'}
              </Button>
            </Box>
          </Box>

        </Paper>

        <Snackbar
          open={snackbar.open}
          autoHideDuration={6000}
          onClose={handleCloseSnackbar}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
          <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
            {snackbar.message}
          </Alert>
        </Snackbar>
      </Box>
    </ThemeProvider>
  );
}

export default App;
