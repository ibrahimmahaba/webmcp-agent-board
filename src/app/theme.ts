import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    primary: { main: '#3c54e8', dark: '#2d41c9' },
    background: { default: '#f8f9fc', paper: '#fff' },
    text: { primary: '#171b34', secondary: '#526079' },
    divider: '#e3e7ef',
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: '"Inter Variable", system-ui, sans-serif',
    button: { textTransform: 'none', fontWeight: 650, letterSpacing: 0 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { minHeight: 39, paddingInline: 14, whiteSpace: 'nowrap' },
      },
    },
    MuiDialog: { defaultProps: { fullWidth: true, maxWidth: 'sm' } },
  },
});
