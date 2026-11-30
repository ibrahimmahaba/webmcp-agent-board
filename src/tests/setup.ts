import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';
import { resetDemo } from '../services/boardService';
import { useUIStore } from '../store/uiStore';

beforeEach(() => {
  localStorage.clear();
  resetDemo();
  useUIStore.setState({ integrationEnabled: true, notice: null });
});

afterEach(cleanup);
