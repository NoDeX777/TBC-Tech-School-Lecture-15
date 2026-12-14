import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ChefStudioPage from './pages/ChefStudioPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/chef" element={<ChefStudioPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/chef" replace />} />
    </Routes>
  );
}
