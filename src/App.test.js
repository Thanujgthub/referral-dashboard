import {render, screen} from '@testing-library/react';
import App from './App.jsx';

test('renders the login page for unauthenticated users', () => {
  render(<App />);
  expect(screen.getByText('Go Business')).toBeInTheDocument();
  expect(screen.getByText('Sign in')).toBeInTheDocument();
});
